/*
 * Transactions screen: search, filter, sort, edit and delete (with Undo).
 * Optional URL filters: transactions.html?month=2026-11&category=dining
 */
(function () {
  const KEZA = window.KEZA;
  const fmt = KEZA.format;
  const store = KEZA.store;

  let els = {};
  let closeEditModal = null;
  let defaultMonth = '';

  /** Month options: current month, every month that has data, then "All months". */
  function renderMonthOptions() {
    const keep = els.month.value;
    const months = new Set([defaultMonth]);
    if (keep && keep !== 'all') months.add(keep);
    store.getAll().forEach(function (e) { months.add(e.date.slice(0, 7)); });
    const sorted = Array.from(months).sort().reverse();

    els.month.innerHTML = sorted.map(function (key) {
      return '<option value="' + key + '">' + fmt.monthLabel(key) + '</option>';
    }).join('') + '<option value="all">All months</option>';

    if (keep && (keep === 'all' || months.has(keep))) els.month.value = keep;
  }

  function readFilters() {
    return {
      query: els.search.value.trim().toLowerCase(),
      category: els.category.value,
      month: els.month.value,
      sort: els.sort.value,
    };
  }

  function applyFilters(list, f) {
    const filtered = list.filter(function (tx) {
      const cat = KEZA.getCategory(tx.category);
      const haystack = (tx.title + ' ' + cat.label + ' ' + (tx.notes || '')).toLowerCase();
      return (!f.query || haystack.includes(f.query)) &&
        (f.category === 'all' || tx.category === f.category) &&
        (f.month === 'all' || tx.date.slice(0, 7) === f.month);
    });

    // getAll() is already newest-first; only re-sort for other orders.
    if (f.sort === 'date-asc') filtered.reverse();
    if (f.sort === 'amount-desc') filtered.sort(function (a, b) { return b.amount - a.amount; });
    if (f.sort === 'amount-asc') filtered.sort(function (a, b) { return a.amount - b.amount; });
    return filtered;
  }

  function rowHtml(tx) {
    const cat = KEZA.getCategory(tx.category);
    const title = fmt.escapeHtml(tx.title);
    const notes = tx.notes ? fmt.escapeHtml(tx.notes) : '';
    return '<li data-id="' + tx.id + '" class="grid grid-cols-1 md:grid-cols-12 items-center gap-gutter-sm md:gap-gutter-md px-gutter-lg py-gutter-md hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change">' +
      '<div class="md:col-span-5 flex items-center gap-gutter-md min-w-0">' +
        '<span class="w-10 h-10 rounded-DEFAULT bg-light-surface-container flex items-center justify-center text-light-primary shrink-0" aria-hidden="true">' +
          '<span class="material-symbols-outlined text-[20px]">' + cat.icon + '</span>' +
        '</span>' +
        '<div class="min-w-0">' +
          '<p data-design-text-token="title-md" class="font-title text-title-md text-light-on-surface truncate">' + title + '</p>' +
          '<p data-design-text-token="body-sm" class="font-body text-body-sm text-light-on-surface-variant md:hidden">' + fmt.escapeHtml(cat.label) + ' · ' + fmt.dateLabel(tx.date) + '</p>' +
          (notes ? '<p data-design-text-token="body-sm" class="font-body text-body-sm text-light-on-surface-variant/80 truncate" title="' + notes + '">' + notes + '</p>' : '') +
        '</div>' +
      '</div>' +
      '<div class="hidden md:block md:col-span-3">' +
        '<span data-design-text-token="body-sm" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-light-surface-container-low border border-light-outline-variant font-body text-body-sm text-light-on-surface-variant">' +
          '<span class="w-2 h-2 rounded-full shrink-0" style="background:' + cat.color + '" aria-hidden="true"></span>' + fmt.escapeHtml(cat.label) +
        '</span>' +
      '</div>' +
      '<div class="hidden md:block md:col-span-2">' +
        '<span data-design-text-token="body-sm" class="font-body text-body-sm text-light-on-surface-variant tabular-nums">' + fmt.dateLabel(tx.date) + '</span>' +
      '</div>' +
      '<div class="md:col-span-2 flex items-center justify-between md:justify-end gap-gutter-sm">' +
        '<span data-design-text-token="title-md" class="font-title text-title-md text-light-on-surface tabular-nums">' + fmt.inr(tx.amount) + '</span>' +
        '<div class="flex items-center gap-1 shrink-0">' +
          '<button type="button" data-action="edit" class="w-8 h-8 rounded-DEFAULT flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-primary transition-colors duration-state-change" aria-label="Edit ' + title + '">' +
            '<span class="material-symbols-outlined text-[18px]" aria-hidden="true">edit</span>' +
          '</button>' +
          '<button type="button" data-action="delete" class="w-8 h-8 rounded-DEFAULT flex items-center justify-center text-light-on-surface-variant hover:bg-light-error-container hover:text-light-error transition-colors duration-state-change" aria-label="Delete ' + title + '">' +
            '<span class="material-symbols-outlined text-[18px]" aria-hidden="true">delete_outline</span>' +
          '</button>' +
        '</div>' +
      '</div>' +
    '</li>';
  }

  function render() {
    renderMonthOptions();
    const f = readFilters();
    const all = store.getAll();
    const list = applyFilters(all, f);

    const custom = f.query !== '' || f.category !== 'all' || f.month !== defaultMonth || f.sort !== 'date-desc';
    els.clearBtn.classList.toggle('hidden', !custom);

    const sum = KEZA.stats.total(list);
    els.summary.textContent = 'Showing ' + list.length + (list.length === 1 ? ' transaction' : ' transactions') + ' · Total ' + fmt.inr(sum);

    els.list.innerHTML = list.map(rowHtml).join('');
    const isEmpty = list.length === 0;
    els.list.classList.toggle('hidden', isEmpty);
    els.empty.classList.toggle('hidden', !isEmpty);
    els.empty.classList.toggle('flex', isEmpty);

    // Different empty message when there is no data at all.
    const noData = all.length === 0;
    els.emptyTitle.textContent = noData ? 'No expenses yet' : 'No matching transactions';
    els.emptyText.textContent = noData
      ? 'Record your first expense and it will appear here.'
      : 'Try clearing your search or adjusting the category and month filters.';
    els.emptyReset.classList.toggle('hidden', noData);
    els.emptyAdd.classList.toggle('hidden', !noData);
    els.emptyAdd.classList.toggle('inline-flex', noData);
  }

  function resetFilters() {
    els.search.value = '';
    els.category.value = 'all';
    els.month.value = defaultMonth;
    els.sort.value = 'date-desc';
    render();
  }

  function openEdit(id) {
    const tx = store.get(id);
    if (!tx) return;
    els.editForm.reset();
    KEZA.shell.showErrors(els.editForm, {});
    els.editForm.elements.id.value = tx.id;
    els.editForm.elements.title.value = tx.title;
    els.editForm.elements.amount.value = tx.amount;
    els.editForm.elements.category.value = tx.category;
    els.editForm.elements.date.value = tx.date;
    els.editForm.elements.notes.value = tx.notes || '';
    closeEditModal = KEZA.shell.openModal(els.editModal);
  }

  function deleteTx(id) {
    const removed = store.remove(id);
    if (!removed) return;
    KEZA.shell.toast('Deleted “' + removed.title + '” (' + fmt.inr(removed.amount) + ').', {
      actionLabel: 'Undo',
      onAction: function () { store.restore(removed); },
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    els = {
      search: document.getElementById('search-input'),
      category: document.getElementById('category-filter'),
      month: document.getElementById('month-filter'),
      sort: document.getElementById('sort-select'),
      summary: document.getElementById('results-summary'),
      clearBtn: document.getElementById('clear-filters-btn'),
      list: document.getElementById('ledger-list'),
      empty: document.getElementById('empty-state'),
      emptyTitle: document.getElementById('empty-title'),
      emptyText: document.getElementById('empty-text'),
      emptyReset: document.getElementById('empty-reset-btn'),
      emptyAdd: document.getElementById('empty-add-link'),
      editModal: document.getElementById('edit-modal'),
      editForm: document.getElementById('edit-form'),
    };

    defaultMonth = KEZA.stats.monthKey(new Date());
    els.category.innerHTML = KEZA.shell.categoryOptions(true);
    document.getElementById('edit-category').innerHTML = KEZA.shell.categoryOptions(false);
    document.getElementById('edit-date').max = fmt.todayISO();

    // Optional filters from the URL (used by Analytics links).
    const params = new URLSearchParams(window.location.search);
    renderMonthOptions();
    els.month.value = defaultMonth;
    if (params.get('month')) {
      const m = params.get('month');
      if (m === 'all' || /^\d{4}-\d{2}$/.test(m)) {
        if (!Array.from(els.month.options).some(function (o) { return o.value === m; })) {
          els.month.insertAdjacentHTML('afterbegin', '<option value="' + m + '">' + fmt.monthLabel(m) + '</option>');
        }
        els.month.value = m;
      }
    }
    if (params.get('category') && KEZA.CATEGORIES.some(function (c) { return c.id === params.get('category'); })) {
      els.category.value = params.get('category');
    }

    els.search.addEventListener('input', render);
    els.category.addEventListener('change', render);
    els.month.addEventListener('change', render);
    els.sort.addEventListener('change', render);
    els.clearBtn.addEventListener('click', resetFilters);
    els.emptyReset.addEventListener('click', resetFilters);

    // One click handler for every row's edit/delete buttons.
    els.list.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const id = btn.closest('li').getAttribute('data-id');
      if (btn.getAttribute('data-action') === 'edit') openEdit(id);
      else deleteTx(id);
    });

    function close() { if (closeEditModal) { closeEditModal(); closeEditModal = null; } }
    document.getElementById('close-edit-btn').addEventListener('click', close);
    document.getElementById('cancel-edit-btn').addEventListener('click', close);

    els.editForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const f = els.editForm.elements;
      const result = store.update(f.id.value, {
        title: f.title.value,
        amount: f.amount.value,
        category: f.category.value,
        date: f.date.value,
        notes: f.notes.value,
      });
      if (!result.ok) {
        KEZA.shell.showErrors(els.editForm, result.errors);
        return;
      }
      close();
      KEZA.shell.toast('Saved changes to “' + result.expense.title + '”.');
    });

    store.subscribe(render);
    render();
  });
})();
