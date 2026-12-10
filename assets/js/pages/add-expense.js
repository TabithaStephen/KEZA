/*
 * Add Expense screen.
 * Saves through KEZA.store, then returns to the screen you came from
 * (?from=transactions | analytics | overview) and shows a confirmation.
 */
(function () {
  const KEZA = window.KEZA;
  const fmt = KEZA.format;

  const RETURN_PAGES = {
    overview: { href: 'index.html', label: 'Overview' },
    transactions: { href: 'transactions.html', label: 'Transactions' },
    analytics: { href: 'analytics.html', label: 'Analytics' },
    categories: { href: 'categories.html', label: 'Categories' },
    intelligence: { href: 'intelligence.html', label: 'Intelligence' },
    settings: { href: 'settings.html', label: 'Settings' },
  };

  const PILL_BASE = 'category-pill flex items-center gap-2 px-3.5 py-2 rounded-full border whitespace-nowrap transition-colors duration-state-change ease-state-change peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gold-300';
  const PILL_ACTIVE = ['border-gold-300', 'bg-gold-400/15', 'text-gold-200', 'shadow-gold'];
  const PILL_IDLE = ['border-white/[0.08]', 'bg-ink-900', 'text-light-on-surface-variant', 'hover:border-gold-400/40', 'hover:text-light-on-surface'];

  function returnTarget() {
    const from = new URLSearchParams(window.location.search).get('from');
    return RETURN_PAGES[from] || RETURN_PAGES.overview;
  }

  function renderCategoryPills(grid) {
    grid.innerHTML = KEZA.CATEGORIES.map(function (cat, i) {
      return '<label class="category-option cursor-pointer">' +
        '<input type="radio" name="category" value="' + cat.id + '" class="sr-only peer"' + (i === 0 ? ' checked' : '') + '>' +
        '<span class="' + PILL_BASE + '">' +
          '<span class="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">' + cat.icon + '</span>' +
          '<span class="font-label text-[13.5px] truncate">' + fmt.escapeHtml(cat.short) + '</span>' +
        '</span></label>';
    }).join('');
  }

  function syncPills(grid) {
    grid.querySelectorAll('input[name="category"]').forEach(function (radio) {
      const pill = radio.parentElement.querySelector('.category-pill');
      pill.classList.remove.apply(pill.classList, radio.checked ? PILL_IDLE : PILL_ACTIVE);
      pill.classList.add.apply(pill.classList, radio.checked ? PILL_ACTIVE : PILL_IDLE);
    });
  }

  /** Live "Budget check" panel: how this expense affects its month. */
  function updatePanel(form) {
    const data = new FormData(form);
    const amount = Math.max(0, Number(data.get('amount')) || 0);
    const date = /^\d{4}-\d{2}-\d{2}$/.test(data.get('date')) ? data.get('date') : fmt.todayISO();
    const key = date.slice(0, 7);
    const all = KEZA.store.getAll();
    const monthItems = KEZA.stats.inMonth(all, key);
    const spent = KEZA.stats.total(monthItems);
    const budget = KEZA.store.getSettings().monthlyBudget;
    const after = spent + amount;
    const left = budget - after;
    const pct = budget > 0 ? (after / budget) * 100 : 0;

    document.getElementById('panel-month').textContent = fmt.monthLabel(key) + ' budget';
    document.getElementById('panel-ring').innerHTML = KEZA.charts.miniRing(pct, 76);
    const leftEl = document.getElementById('panel-left');
    leftEl.textContent = left >= 0 ? fmt.inr(left) : '-' + fmt.inr(-left);
    leftEl.classList.toggle('text-gold-200', left >= 0);
    leftEl.classList.toggle('text-earth-terracotta', left < 0);
    document.getElementById('panel-used').textContent = Math.round(pct) + '% of budget used' + (left < 0 ? ' · over budget' : '');
    document.getElementById('panel-spent').textContent = fmt.inr(spent);
    document.getElementById('panel-this').textContent = fmt.inr(amount);
    document.getElementById('panel-budget').textContent = fmt.inr(budget);

    const cat = KEZA.getCategory(data.get('category'));
    const catItems = monthItems.filter(function (e) { return e.category === cat.id; });
    document.getElementById('panel-cat-title').textContent = cat.label + ' in ' + fmt.monthLabel(key, 'name');
    document.getElementById('panel-cat-text').textContent = catItems.length
      ? fmt.inr(KEZA.stats.total(catItems)) + ' across ' + catItems.length + (catItems.length === 1 ? ' entry' : ' entries') + ' so far.' + (amount > 0 ? ' This would make it ' + fmt.inr(KEZA.stats.total(catItems) + amount) + '.' : '')
      : 'No ' + cat.label.toLowerCase() + ' expenses recorded this month yet.';
  }

  document.addEventListener('DOMContentLoaded', function () {
    const target = returnTarget();
    document.getElementById('return-label').textContent = target.label;
    document.querySelectorAll('[data-return-link]').forEach(function (a) { a.href = target.href; });

    const today = fmt.todayISO();
    document.getElementById('ledger-month').textContent = fmt.monthLabel(today.slice(0, 7), 'name');

    const dateInput = document.getElementById('expense-date');
    dateInput.value = today;
    dateInput.max = today;

    const grid = document.getElementById('category-grid');
    renderCategoryPills(grid);
    syncPills(grid);
    grid.addEventListener('change', function () { syncPills(grid); });

    const form = document.getElementById('add-expense-form');
    updatePanel(form);
    form.addEventListener('input', function () { updatePanel(form); });
    form.addEventListener('change', function () { updatePanel(form); });
    KEZA.store.subscribe(function () { updatePanel(form); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const data = new FormData(form);
      const result = KEZA.store.add({
        amount: data.get('amount'),
        title: data.get('title'),
        category: data.get('category'),
        date: data.get('date'),
        notes: data.get('notes'),
      });

      if (!result.ok) {
        KEZA.shell.showErrors(form, result.errors);
        return;
      }

      const saved = result.expense;
      KEZA.shell.setFlash('Recorded “' + saved.title + '” (' + fmt.inr(saved.amount) + ') under ' + KEZA.getCategory(saved.category).label + '.');
      window.location.href = target.href;
    });

    // Clear a field's error as soon as the user edits it.
    form.addEventListener('input', function (e) {
      const name = e.target.name;
      const msg = form.querySelector('[data-error-for="' + name + '"]');
      if (msg) { msg.textContent = ''; msg.classList.add('hidden'); }
    });
  });
})();
