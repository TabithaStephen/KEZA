/*
 * plans.js — storage for data that is NOT expenses:
 *   • KEZA.goals      savings goals            (keza.goals.v1)
 *   • KEZA.recurring  confirmed / dismissed    (keza.recurring.v1)
 *                     recurring-expense suggestions
 *
 * Savings goals are kept completely separate from expenses: they never
 * appear in transactions, totals, budgets or charts.
 * Changes notify the same listeners as the expense store, so every open
 * screen re-renders.
 */
(function () {
  const KEZA = (window.KEZA = window.KEZA || {});

  const GOALS_KEY = 'keza.goals.v1';
  const RECURRING_KEY = 'keza.recurring.v1';
  const MAX_AMOUNT = 1000000000; // ₹100 crore — guards against typos

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (err) {
      console.warn('KEZA: could not read ' + key, err);
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      KEZA.store.emitChange();
      return true;
    } catch (err) {
      console.error('KEZA: could not save ' + key, err);
      if (KEZA.shell) KEZA.shell.toast('Could not save — your browser storage is full or blocked.');
      return false;
    }
  }

  function newId() {
    if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
    return 'goal-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  // ======================= Savings goals =======================

  /**
   * Checks goal form values. `existing` is the goal being edited (if any):
   * an unchanged past target date is allowed so old goals stay editable.
   */
  function validateGoal(input, existing) {
    const errors = {};
    const name = String(input.name || '').trim();
    const target = Math.round(Number(input.target) * 100) / 100;
    const savedRaw = input.saved === '' || input.saved === undefined || input.saved === null ? 0 : input.saved;
    const saved = Math.round(Number(savedRaw) * 100) / 100;
    const targetDate = String(input.targetDate || '').trim();

    if (!name) errors.name = 'Give your goal a name.';
    else if (name.length > 40) errors.name = 'Keep the name under 40 characters.';

    if (!input.target && input.target !== 0) errors.target = 'Enter a target amount.';
    else if (!isFinite(target) || target <= 0) errors.target = 'Target must be more than ₹0.';
    else if (target > MAX_AMOUNT) errors.target = 'That target looks too large.';

    if (!isFinite(saved) || saved < 0) errors.saved = 'Saved amount can’t be negative.';
    else if (saved > MAX_AMOUNT) errors.saved = 'That amount looks too large.';

    if (targetDate) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) errors.targetDate = 'Choose a valid date.';
      else if (targetDate <= KEZA.format.todayISO() && !(existing && existing.targetDate === targetDate)) {
        errors.targetDate = 'Choose a date after today.';
      }
    }

    return {
      ok: Object.keys(errors).length === 0,
      errors: errors,
      value: { name: name, target: target, saved: saved, targetDate: targetDate || null },
    };
  }

  function getGoals() {
    const list = read(GOALS_KEY, []);
    return Array.isArray(list) ? list.slice().sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); }) : [];
  }

  function getGoal(id) {
    return getGoals().find(function (g) { return g.id === id; }) || null;
  }

  function addGoal(input) {
    const result = validateGoal(input, null);
    if (!result.ok) return result;
    const now = Date.now();
    const goal = Object.assign({ id: newId(), createdAt: now, updatedAt: now }, result.value);
    if (!write(GOALS_KEY, getGoals().concat([goal]))) return { ok: false, errors: { form: 'Could not save.' } };
    return { ok: true, goal: goal };
  }

  function updateGoal(id, input) {
    const list = getGoals();
    const index = list.findIndex(function (g) { return g.id === id; });
    if (index === -1) return { ok: false, errors: { form: 'This goal no longer exists.' } };
    const result = validateGoal(input, list[index]);
    if (!result.ok) return result;
    list[index] = Object.assign({}, list[index], result.value, { updatedAt: Date.now() });
    if (!write(GOALS_KEY, list)) return { ok: false, errors: { form: 'Could not save.' } };
    return { ok: true, goal: list[index] };
  }

  function removeGoal(id) {
    const list = getGoals();
    const goal = list.find(function (g) { return g.id === id; });
    if (!goal) return null;
    write(GOALS_KEY, list.filter(function (g) { return g.id !== id; }));
    return goal;
  }

  function restoreGoal(goal) {
    const list = getGoals();
    if (!list.some(function (g) { return g.id === goal.id; })) write(GOALS_KEY, list.concat([goal]));
  }

  /**
   * Progress maths for one goal (pure; `today` is a Date).
   * Monthly plan = remaining ÷ months left until the target date (min. 1).
   */
  function goalProgress(goal, today) {
    const remaining = Math.max(goal.target - goal.saved, 0);
    const pct = goal.target > 0 ? Math.min((goal.saved / goal.target) * 100, 100) : 0;
    const complete = goal.saved >= goal.target;
    let monthsLeft = null;
    let daysLeft = null;
    let overdue = false;
    let monthly = null;

    if (goal.targetDate) {
      const end = KEZA.format.parseISODate(goal.targetDate);
      const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      daysLeft = Math.round((end - start) / 86400000);
      overdue = !complete && daysLeft <= 0;
      if (!complete && daysLeft > 0) {
        monthsLeft = Math.max(1, Math.ceil(daysLeft / 30.44));
        monthly = remaining / monthsLeft;
      }
    }
    return { remaining: remaining, pct: pct, complete: complete, monthsLeft: monthsLeft, daysLeft: daysLeft, overdue: overdue, monthly: monthly };
  }

  // ======================= Recurring preferences =======================

  function getRecurringState() {
    const state = read(RECURRING_KEY, {});
    return {
      confirmed: Array.isArray(state.confirmed) ? state.confirmed : [],
      dismissed: Array.isArray(state.dismissed) ? state.dismissed : [],
    };
  }

  function saveRecurring(state) {
    return write(RECURRING_KEY, state);
  }

  /** Store a user-confirmed commitment (a snapshot of the detected pattern). */
  function confirmRecurring(item) {
    const state = getRecurringState();
    state.confirmed = state.confirmed.filter(function (c) { return c.key !== item.key; }).concat([{
      key: item.key,
      title: item.title,
      category: item.category,
      amount: item.amount,
      intervalDays: item.intervalDays,
      frequency: item.frequency,
      confirmedAt: Date.now(),
    }]);
    state.dismissed = state.dismissed.filter(function (k) { return k !== item.key; });
    saveRecurring(state);
  }

  function unconfirmRecurring(key) {
    const state = getRecurringState();
    const removed = state.confirmed.find(function (c) { return c.key === key; });
    state.confirmed = state.confirmed.filter(function (c) { return c.key !== key; });
    saveRecurring(state);
    return removed || null;
  }

  function restoreConfirmed(entry) {
    const state = getRecurringState();
    if (!state.confirmed.some(function (c) { return c.key === entry.key; })) {
      state.confirmed.push(entry);
      saveRecurring(state);
    }
  }

  function dismissRecurring(key) {
    const state = getRecurringState();
    if (state.dismissed.indexOf(key) === -1) state.dismissed.push(key);
    saveRecurring(state);
  }

  function undismissRecurring(key) {
    const state = getRecurringState();
    state.dismissed = state.dismissed.filter(function (k) { return k !== key; });
    saveRecurring(state);
  }

  KEZA.goals = {
    getAll: getGoals, get: getGoal, add: addGoal, update: updateGoal,
    remove: removeGoal, restore: restoreGoal, validate: validateGoal, progress: goalProgress,
  };
  KEZA.recurring = {
    getState: getRecurringState, confirm: confirmRecurring, unconfirm: unconfirmRecurring,
    restoreConfirmed: restoreConfirmed, dismiss: dismissRecurring, undismiss: undismissRecurring,
  };
})();
