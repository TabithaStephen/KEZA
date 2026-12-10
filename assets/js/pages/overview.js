/*
 * Overview screen: this month's totals, budget pacing, supporting stats,
 * six-month bar chart, category doughnut and the latest expenses.
 * Everything is recalculated from KEZA.store on every change.
 */
(function () {
  const KEZA = window.KEZA;
  const fmt = KEZA.format;
  const stats = KEZA.stats;

  function $(id) { return document.getElementById(id); }

  function greeting(hour) {
    if (hour < 12) return 'Good morning, Alex.';
    if (hour < 17) return 'Good afternoon, Alex.';
    return 'Good evening, Alex.';
  }

  /** Arrow icon + wording for "4 more than Nov" style deltas. */
  function setDelta(iconEl, textEl, diff, prevLabel, formatter, upWord, downWord) {
    if (diff === 0) {
      iconEl.textContent = 'east';
      textEl.textContent = 'Same as ' + prevLabel;
      return;
    }
    iconEl.textContent = diff > 0 ? 'north_east' : 'south_east';
    textEl.textContent = formatter(Math.abs(diff)) + ' ' + (diff > 0 ? upWord : downWord) + ' than ' + prevLabel;
  }

  function renderHero(summary, today) {
    const budget = KEZA.store.getSettings().monthlyBudget;
    const monthShort = fmt.monthLabel(summary.key, 'short');
    const prevName = fmt.monthLabel(summary.prevKey, 'name');

    $('hero-period').textContent = '1 – ' + today.getDate() + ' ' + monthShort + ' ' + today.getFullYear();
    $('hero-total').textContent = fmt.inr(summary.total);

    const badge = $('hero-badge');
    if (summary.change === null) {
      badge.classList.add('hidden');
      $('hero-compare').textContent = 'No spending recorded in ' + prevName;
    } else {
      badge.classList.remove('hidden');
      $('hero-badge-icon').textContent = summary.change <= 0 ? 'trending_down' : 'trending_up';
      $('hero-badge-text').textContent = fmt.pct(summary.change) + (summary.change <= 0 ? ' less' : ' more');
      $('hero-compare').textContent = 'Compared to ' + fmt.inr(summary.prevTotal) + ' in ' + prevName;
    }

    const used = budget > 0 ? (summary.total / budget) * 100 : 0;
    const left = budget - summary.total;
    $('budget-text').textContent = left >= 0
      ? fmt.inr(left) + ' left of ' + fmt.inr(budget)
      : fmt.inr(-left) + ' over ' + fmt.inr(budget);
    const bar = $('budget-bar');
    bar.style.width = Math.min(used, 100) + '%';
    bar.classList.toggle('bg-soft-sage', used <= 100);
    bar.classList.toggle('bg-earth-terracotta', used > 100);
    $('budget-progress').setAttribute('aria-valuenow', String(Math.round(used)));
  }

  function renderStats(summary) {
    const prevShort = fmt.monthLabel(summary.prevKey, 'short');

    $('stat-count').textContent = summary.count;
    setDelta($('stat-count-icon'), $('stat-count-delta'), summary.count - summary.prevCount, prevShort,
      function (n) { return String(n); }, 'more', 'fewer');

    $('stat-avg').textContent = fmt.inr(Math.round(summary.avgExpense));
    if (summary.prevCount === 0) {
      $('stat-avg-icon').textContent = 'east';
      $('stat-avg-delta').textContent = 'No data for ' + prevShort;
    } else {
      setDelta($('stat-avg-icon'), $('stat-avg-delta'), Math.round(summary.avgExpense) - Math.round(summary.prevAvgExpense), prevShort,
        fmt.inr, 'higher', 'lower');
    }

    const top = summary.categories[0];
    $('stat-top-icon').textContent = top ? top.category.icon : 'category';
    $('stat-top-name').textContent = top ? top.category.label : 'No spending yet';
    $('stat-top-amount').textContent = top ? fmt.inr(top.total) + ' spent' : 'Add an expense to see this';
    $('stat-top-share').textContent = top ? top.share + '% of monthly total' : '—';
  }

  function renderMonthlyChart(expenses, summary) {
    const keys = stats.lastMonths(6, summary.key);
    const series = stats.monthlySeries(expenses, keys);
    const values = series.map(function (s) { return s.total; });

    const avg = values.reduce(function (a, b) { return a + b; }, 0) / values.length;
    $('six-month-avg').textContent = fmt.inr(Math.round(avg));

    KEZA.charts.monthlyBars($('monthly-bar-chart'),
      keys.map(function (k) { return fmt.monthLabel(k, 'short'); }), values, values.length - 1);

    // Footer: pace vs last month + lowest month with spending.
    const prevName = fmt.monthLabel(summary.prevKey, 'name');
    const pace = $('pace-text');
    if (summary.change === null) {
      pace.textContent = 'Add a few months of expenses to see how your pace changes.';
    } else {
      const lower = summary.change <= 0;
      pace.innerHTML = 'Spending so far is <span class="' + (lower ? 'text-light-primary' : 'text-earth-terracotta') + ' font-medium">' +
        fmt.pct(summary.change) + (lower ? ' lower' : ' higher') + '</span> than ' + fmt.escapeHtml(prevName) + '’s total.';
    }

    const withSpend = series.filter(function (s) { return s.total > 0; });
    if (withSpend.length) {
      const low = withSpend.reduce(function (a, b) { return b.total < a.total ? b : a; });
      $('lowest-month').textContent = 'Lowest: ' + fmt.inr(low.total) + ' (' + fmt.monthLabel(low.key, 'short') + ')';
    } else {
      $('lowest-month').textContent = '';
    }
  }

  function renderCategories(summary) {
    const rows = summary.categories;
    $('category-subtitle').textContent = fmt.monthLabel(summary.key, 'name') + ' breakdown across ' +
      rows.length + (rows.length === 1 ? ' category' : ' categories');
    $('doughnut-total').textContent = fmt.inr(summary.total);
    KEZA.charts.categoryDoughnut($('category-doughnut'), rows);

    $('category-legend').innerHTML = rows.length ? rows.map(function (r) {
      return '<li class="flex items-center justify-between gap-gutter-sm">' +
        '<div class="flex items-center gap-gutter-sm min-w-0">' +
          '<span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:' + r.category.color + '" aria-hidden="true"></span>' +
          '<span data-design-text-token="body-sm" class="font-body text-body-sm text-light-on-surface truncate">' + fmt.escapeHtml(r.category.label) + '</span>' +
        '</div>' +
        '<span data-design-text-token="label-md" class="font-label text-label-md text-light-on-surface tabular-nums shrink-0" title="' + fmt.inr(r.total) + '">' + r.share + '%</span>' +
      '</li>';
    }).join('') : '<li class="font-body text-body-sm text-light-on-surface-variant">No spending recorded this month.</li>';

    if (rows.length >= 2) {
      const two = rows[0].total + rows[1].total;
      $('top-two').textContent = fmt.inr(two) + ' (' + (rows[0].share + rows[1].share) + '%)';
    } else if (rows.length === 1) {
      $('top-two').textContent = fmt.inr(rows[0].total) + ' (100%)';
    } else {
      $('top-two').textContent = '—';
    }
  }

  function renderRecent(expenses) {
    const recent = expenses.slice(0, 6);
    const list = $('recent-list');
    const empty = $('recent-empty');

    list.innerHTML = recent.map(function (tx) {
      const cat = KEZA.getCategory(tx.category);
      return '<li><a href="transactions.html?month=' + tx.date.slice(0, 7) + '" class="flex items-center justify-between gap-gutter-md px-gutter-lg py-gutter-md hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-light-primary">' +
        '<div class="flex items-center gap-gutter-md min-w-0">' +
          '<span class="w-10 h-10 rounded-DEFAULT bg-light-surface-container flex items-center justify-center text-light-primary shrink-0" aria-hidden="true">' +
            '<span class="material-symbols-outlined text-[20px]">' + cat.icon + '</span>' +
          '</span>' +
          '<div class="min-w-0">' +
            '<p data-design-text-token="title-md" class="font-title text-title-md text-light-on-surface truncate">' + fmt.escapeHtml(tx.title) + '</p>' +
            '<p data-design-text-token="body-sm" class="font-body text-body-sm text-light-on-surface-variant">' + fmt.escapeHtml(cat.label) + ' · ' + fmt.dateLabel(tx.date) + '</p>' +
          '</div>' +
        '</div>' +
        '<span data-design-text-token="title-md" class="font-title text-title-md text-light-on-surface tabular-nums shrink-0">' + fmt.inr(tx.amount) + '</span>' +
      '</a></li>';
    }).join('');

    const isEmpty = recent.length === 0;
    list.classList.toggle('hidden', isEmpty);
    empty.classList.toggle('hidden', !isEmpty);
    empty.classList.toggle('flex', isEmpty);
  }

  function render() {
    const today = new Date();
    const expenses = KEZA.store.getAll();
    const summary = stats.monthSummary(expenses, stats.monthKey(today), today);

    $('today-label').textContent = fmt.longDate(today);
    $('greeting').textContent = greeting(today.getHours());

    renderHero(summary, today);
    renderStats(summary);
    renderMonthlyChart(expenses, summary);
    renderCategories(summary);
    renderRecent(expenses);
  }

  document.addEventListener('DOMContentLoaded', function () {
    KEZA.store.subscribe(render);
    render();
  });
})();
