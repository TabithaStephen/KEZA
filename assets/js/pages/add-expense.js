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
  };

  const PILL_BASE = 'category-pill flex items-center gap-gutter-sm px-3 py-2.5 rounded-DEFAULT border transition-colors duration-state-change ease-state-change peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-light-primary';
  const PILL_ACTIVE = ['border-light-primary', 'bg-light-surface-container', 'text-light-primary'];
  const PILL_IDLE = ['border-light-outline-variant', 'bg-light-surface-container-lowest', 'text-light-on-surface-variant', 'hover:bg-light-surface-container-low'];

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
          '<span data-design-text-token="label-md" class="font-label text-label-md">' + fmt.escapeHtml(cat.short) + '</span>' +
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
