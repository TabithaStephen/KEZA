/*
 * store.js — the ONLY place that reads or writes expense data.
 *
 * Every screen goes through KEZA.store, so Overview, Transactions,
 * Analytics and Add Expense always see the same expenses. Data lives in
 * LocalStorage and pages re-render through store.subscribe() whenever
 * it changes (including changes made in another open tab).
 *
 * Expense shape:
 *   { id, title, amount, category, date: 'YYYY-MM-DD', notes,
 *     sample, createdAt, updatedAt }
 */
(function () {
  const KEZA = (window.KEZA = window.KEZA || {});

  const EXPENSES_KEY = 'keza.expenses.v1';
  const SETTINGS_KEY = 'keza.settings.v1';
  const DEFAULT_SETTINGS = { monthlyBudget: 35000 };

  let expenses = [];
  const listeners = [];

  // ---------- helpers ----------

  function newId() {
    if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
    return 'exp-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (err) {
      console.warn('KEZA: could not read ' + key, err);
      return fallback;
    }
  }

  function persist() {
    try {
      localStorage.setItem(EXPENSES_KEY, JSON.stringify(expenses));
      return true;
    } catch (err) {
      console.error('KEZA: could not save expenses', err);
      if (KEZA.shell) KEZA.shell.toast('Could not save — your browser storage is full or blocked.');
      return false;
    }
  }

  function notify() {
    listeners.forEach(function (fn) { fn(); });
  }

  /** Newest date first; same date → most recently created first. */
  function compareNewest(a, b) {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return (b.createdAt || 0) - (a.createdAt || 0);
  }

  function stamp(list) {
    // Give seeded entries increasing timestamps so their order is stable.
    const base = Date.now() - list.length;
    return list.map(function (item, i) {
      return Object.assign({ id: newId(), createdAt: base + i, updatedAt: base + i }, item);
    });
  }

  // ---------- validation ----------

  /**
   * Cleans and checks raw form values.
   * Returns { ok, errors: { field: message }, value }.
   */
  function validate(input) {
    const errors = {};
    const title = String(input.title || '').trim();
    const amount = Math.round(Number(input.amount) * 100) / 100;
    const category = String(input.category || '');
    const date = String(input.date || '');
    const notes = String(input.notes || '').trim();

    if (!title) errors.title = 'Give this expense a title.';
    else if (title.length > 80) errors.title = 'Keep the title under 80 characters.';

    if (!input.amount && input.amount !== 0) errors.amount = 'Enter an amount.';
    else if (!isFinite(amount) || amount <= 0) errors.amount = 'Amount must be more than ₹0.';
    else if (amount > 10000000) errors.amount = 'That amount looks too large.';

    if (!KEZA.CATEGORIES.some(function (c) { return c.id === category; })) {
      errors.category = 'Choose a category.';
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) errors.date = 'Choose a valid date.';
    else if (date > KEZA.format.todayISO()) errors.date = 'Date can’t be in the future.';

    if (notes.length > 240) errors.notes = 'Keep notes under 240 characters.';

    return {
      ok: Object.keys(errors).length === 0,
      errors: errors,
      value: { title: title, amount: amount, category: category, date: date, notes: notes },
    };
  }

  // ---------- public API ----------

  function load() {
    const saved = readJSON(EXPENSES_KEY, null);
    if (Array.isArray(saved)) {
      expenses = saved;
    } else {
      // First launch: load the demo data once.
      expenses = stamp(KEZA.buildSampleData(new Date()));
      persist();
    }
  }

  function getAll() {
    return expenses.slice().sort(compareNewest);
  }

  function get(id) {
    const found = expenses.find(function (e) { return e.id === id; });
    return found ? Object.assign({}, found) : null;
  }

  function add(input) {
    const result = validate(input);
    if (!result.ok) return result;
    const now = Date.now();
    const expense = Object.assign({ id: newId(), sample: false, createdAt: now, updatedAt: now }, result.value);
    expenses.push(expense);
    persist();
    notify();
    return { ok: true, expense: expense };
  }

  function update(id, input) {
    const result = validate(input);
    if (!result.ok) return result;
    const index = expenses.findIndex(function (e) { return e.id === id; });
    if (index === -1) return { ok: false, errors: { form: 'This expense no longer exists.' } };
    expenses[index] = Object.assign({}, expenses[index], result.value, { updatedAt: Date.now() });
    persist();
    notify();
    return { ok: true, expense: expenses[index] };
  }

  /** Deletes and returns the removed expense (so it can be restored). */
  function remove(id) {
    const index = expenses.findIndex(function (e) { return e.id === id; });
    if (index === -1) return null;
    const removed = expenses.splice(index, 1)[0];
    persist();
    notify();
    return removed;
  }

  /** Puts previously removed expenses back (used by Undo). */
  function restore(items) {
    const list = Array.isArray(items) ? items : [items];
    list.forEach(function (item) {
      if (item && !expenses.some(function (e) { return e.id === item.id; })) expenses.push(item);
    });
    persist();
    notify();
  }

  function hasSampleData() {
    return expenses.some(function (e) { return e.sample; });
  }

  /** Removes demo entries only; your own expenses are kept. */
  function clearSampleData() {
    const removed = expenses.filter(function (e) { return e.sample; });
    expenses = expenses.filter(function (e) { return !e.sample; });
    persist();
    notify();
    return removed;
  }

  function loadSampleData() {
    expenses = expenses.filter(function (e) { return !e.sample; }).concat(stamp(KEZA.buildSampleData(new Date())));
    persist();
    notify();
  }

  function getSettings() {
    return Object.assign({}, DEFAULT_SETTINGS, readJSON(SETTINGS_KEY, {}));
  }

  /**
   * Updates settings (currently the monthly budget, in ₹).
   * Returns { ok, errors, settings } like add/update do.
   */
  function updateSettings(input) {
    const budget = Math.round(Number(input.monthlyBudget));
    if (!input.monthlyBudget && input.monthlyBudget !== 0) {
      return { ok: false, errors: { monthlyBudget: 'Enter a monthly budget.' } };
    }
    if (!isFinite(budget) || budget < 100) {
      return { ok: false, errors: { monthlyBudget: 'Budget must be at least ₹100.' } };
    }
    if (budget > 100000000) {
      return { ok: false, errors: { monthlyBudget: 'That budget looks too large.' } };
    }
    const next = Object.assign(getSettings(), { monthlyBudget: budget });
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    } catch (err) {
      return { ok: false, errors: { monthlyBudget: 'Could not save — browser storage is unavailable.' } };
    }
    notify();
    return { ok: true, settings: next };
  }

  /** Number of demo entries currently stored. */
  function sampleCount() {
    return expenses.filter(function (e) { return e.sample; }).length;
  }

  function subscribe(fn) {
    listeners.push(fn);
  }

  // Keep other open tabs in sync.
  window.addEventListener('storage', function (event) {
    if (event.key === EXPENSES_KEY || event.key === null) {
      load();
      notify();
    } else if (event.key === SETTINGS_KEY || (event.key && event.key.indexOf('keza.') === 0)) {
      notify(); // settings, goals or recurring preferences changed in another tab
    }
  });

  load();

  KEZA.store = {
    getAll, get, add, update, remove, restore, validate,
    hasSampleData, sampleCount, clearSampleData, loadSampleData, getSettings, updateSettings, subscribe,
    emitChange: notify, // lets goals / recurring storage trigger the same re-render
  };
})();
