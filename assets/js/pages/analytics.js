/*
 * Analytics screen: key indicators, six-month trend, category breakdown
 * and a monthly summary table — all calculated from KEZA.store.
 */
(function () {
  const KEZA = window.KEZA;
  const fmt = KEZA.format;
  const stats = KEZA.stats;

  function $(id) { return document.getElementById(id); }

  function renderMetrics(summary, today, budget) {
    const monthShort = fmt.monthLabel(summary.key, 'short');
    const prevShort = fmt.monthLabel(summary.prevKey, 'short');
    const prevName = fmt.monthLabel(summary.prevKey, 'name');

    // 1. Monthly expenditure vs budget
    $('m-total').textContent = fmt.inr(summary.total);
    $('m-budget-share').textContent = budget > 0
      ? Math.round((summary.total / budget) * 100) + '% of ' + fmt.inr(budget) + ' budget'
      : 'No budget set';
    $('m-period').textContent = '1 – ' + today.getDate() + ' ' + monthShort + ' ' + today.getFullYear();
    const left = budget - summary.total;
    $('m-left').textContent = left >= 0 ? fmt.inr(left) + ' left' : fmt.inr(-left) + ' over';

    // 2. vs previous month
    const change = $('c-change');
    if (summary.change === null) {
      change.textContent = '—';
      $('c-diff').textContent = 'No spending in ' + prevName;
      $('c-icon').textContent = 'trending_flat';
    } else {
      const lower = summary.change <= 0;
      change.textContent = fmt.signedPct(summary.change);
      change.classList.toggle('text-light-primary', lower);
      change.classList.toggle('text-earth-terracotta', !lower);
      $('c-icon').textContent = lower ? 'trending_down' : 'trending_up';
      $('c-diff').textContent = fmt.inr(Math.abs(summary.total - summary.prevTotal)) + (lower ? ' less' : ' more') + ' than ' + prevShort;
    }
    $('c-prev-label').textContent = prevName + ' total';
    $('c-prev-total').textContent = fmt.inr(summary.prevTotal);

    // 3. Average daily spend
    $('d-avg').textContent = fmt.inr(Math.round(summary.dailyAvg));
    $('d-days').textContent = 'Across ' + summary.daysElapsed + (summary.daysElapsed === 1 ? ' day' : ' days') + ' in ' + monthShort;
    $('d-prev-label').textContent = prevShort + ' daily pace';
    $('d-prev').textContent = fmt.inr(Math.round(summary.prevDailyAvg));

    // 4. Highest category
    const top = summary.categories[0];
    $('h-icon').textContent = top ? top.category.icon : 'category';
    $('h-name').textContent = top ? top.category.label : 'No spending yet';
    $('h-detail').textContent = top ? fmt.inr(top.total) + ' · ' + top.share + '% of spend' : 'Add an expense to see this';
    $('h-count').textContent = top ? top.count + (top.count === 1 ? ' entry' : ' entries') : '—';
  }

  function renderTrend(series, summary) {
    const first = series[0].key;
    const last = series[series.length - 1].key;
    $('trend-subtitle').textContent = 'Six-month expenditure trajectory (' + fmt.monthLabel(first, 'short') + ' – ' + fmt.monthLabel(last, 'short-year') + ')';

    const values = series.map(function (s) { return s.total; });
    const avg = values.reduce(function (a, b) { return a + b; }, 0) / values.length;
    $('trend-avg').textContent = fmt.inr(Math.round(avg));

    KEZA.charts.trendLine($('trend-chart'), series.map(function (s) { return fmt.monthLabel(s.key, 'short'); }), values);

    const withSpend = series.filter(function (s) { return s.total > 0; });
    if (withSpend.length) {
      const peak = withSpend.reduce(function (a, b) { return b.total > a.total ? b : a; });
      const low = withSpend.reduce(function (a, b) { return b.total < a.total ? b : a; });
      $('peak-month').textContent = fmt.monthLabel(peak.key, 'short') + ' · ' + fmt.inr(peak.total);
      $('low-month').textContent = fmt.monthLabel(low.key, 'short') + ' · ' + fmt.inr(low.total);
    } else {
      $('peak-month').textContent = '—';
      $('low-month').textContent = '—';
    }

    $('vs-avg-label').textContent = fmt.monthLabel(summary.key, 'short') + ' vs. 6-mo avg';
    const vsAvg = $('vs-avg');
    if (avg > 0) {
      const diff = summary.total - avg;
      vsAvg.textContent = fmt.signedInr(Math.round(diff)) + ' (' + fmt.signedPct((diff / avg) * 100) + ')';
      vsAvg.classList.toggle('text-light-primary', diff <= 0);
      vsAvg.classList.toggle('text-earth-terracotta', diff > 0);
    } else {
      vsAvg.textContent = '—';
    }
  }

  function renderBreakdown(summary) {
    const rows = summary.categories;
    $('breakdown-subtitle').textContent = fmt.monthLabel(summary.key, 'name') + ' share and INR totals across ' +
      rows.length + (rows.length === 1 ? ' category' : ' categories');
    $('breakdown-month').textContent = fmt.monthLabel(summary.key, 'name') + ' total';
    $('breakdown-total').textContent = fmt.inr(summary.total);
    KEZA.charts.categoryDoughnut($('breakdown-doughnut'), rows);

    $('breakdown-list').innerHTML = rows.length ? rows.map(function (r) {
      return '<li><a href="transactions.html?month=' + summary.key + '&category=' + r.category.id + '" class="flex flex-col gap-1.5 rounded-sm group focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-light-primary">' +
        '<div class="flex items-center justify-between gap-gutter-sm">' +
          '<div class="flex items-center gap-gutter-sm min-w-0">' +
            '<span class="material-symbols-outlined text-[19px] shrink-0" style="color:' + r.category.color + '" aria-hidden="true">' + r.category.icon + '</span>' +
            '<span data-design-text-token="body-md" class="font-body text-body-md text-light-on-surface truncate group-hover:text-light-primary group-hover:underline">' + fmt.escapeHtml(r.category.label) + '</span>' +
          '</div>' +
          '<div class="flex items-center gap-gutter-sm shrink-0 tabular-nums">' +
            '<span data-design-text-token="title-md" class="font-title text-title-md text-light-on-surface">' + fmt.inr(r.total) + '</span>' +
            '<span data-design-text-token="label-md" class="font-label text-label-md text-light-on-surface-variant w-9 text-right">' + r.share + '%</span>' +
          '</div>' +
        '</div>' +
        '<div class="w-full h-1.5 rounded-full bg-white/[0.06] overflow-hidden">' +
          '<div class="h-full rounded-full" style="width:' + r.share + '%; background:' + r.category.color + '"></div>' +
        '</div>' +
      '</a></li>';
    }).join('') : '<li class="font-body text-body-md text-light-on-surface-variant text-center">No spending recorded this month yet.</li>';
  }

  function renderMonthlySummaries(expenses, series, budget, currentKey) {
    // Newest month first.
    $('monthly-summary-list').innerHTML = series.slice().reverse().map(function (s) {
      const top = stats.categoryBreakdown(stats.inMonth(expenses, s.key))[0];
      const used = budget > 0 ? Math.round((s.total / budget) * 100) : 0;
      const isCurrent = s.key === currentKey;
      return '<li><a href="transactions.html?month=' + s.key + '" class="grid grid-cols-2 md:grid-cols-12 items-center gap-gutter-sm md:gap-gutter-md px-gutter-lg py-gutter-md hover:bg-white/[0.02] transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-light-primary">' +
        '<div class="md:col-span-3 flex items-center gap-gutter-sm">' +
          '<span data-design-text-token="title-md" class="font-title text-title-md ' + (isCurrent ? 'text-light-primary' : 'text-light-on-surface') + '">' + fmt.monthLabel(s.key) + '</span>' +
          (isCurrent ? '<span data-design-text-token="label-sm" class="px-2 py-0.5 rounded-full bg-gold-400/10 border border-gold-400/20 font-label text-label-sm text-gold-300">So far</span>' : '') +
        '</div>' +
        '<span data-design-text-token="title-md" class="col-span-2 order-last md:order-none md:col-span-2 font-body text-body-sm text-light-on-surface-variant tabular-nums">' +
          s.count + (s.count === 1 ? ' entry' : ' entries') +
          '<span class="md:hidden"> · ' + (top ? fmt.escapeHtml(top.category.label) : 'No spending') + ' · ' + used + '% of budget</span>' +
        '</span>' +
        '<span class="hidden md:flex md:col-span-3 items-center gap-gutter-sm font-body text-body-sm text-light-on-surface-variant min-w-0">' +
          (top ? '<span class="w-2 h-2 rounded-full shrink-0" style="background:' + top.category.color + '" aria-hidden="true"></span><span class="truncate">' + fmt.escapeHtml(top.category.label) + '</span>' : '—') +
        '</span>' +
        '<div class="hidden md:flex md:col-span-2 items-center gap-gutter-sm">' +
          '<div class="flex-1 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">' +
            '<div class="h-full rounded-full ' + (used > 100 ? 'bg-earth-terracotta' : 'bg-gradient-to-r from-gold-500 to-gold-300') + '" style="width:' + Math.min(used, 100) + '%"></div>' +
          '</div>' +
          '<span data-design-text-token="label-md" class="font-label text-label-md text-light-on-surface-variant tabular-nums w-10 text-right">' + used + '%</span>' +
        '</div>' +
        '<span data-design-text-token="title-md" class="md:col-span-2 text-right font-title text-title-md text-light-on-surface tabular-nums">' + fmt.inr(s.total) + '</span>' +
      '</a></li>';
    }).join('');
  }

  function render() {
    const today = new Date();
    const key = stats.monthKey(today);
    const expenses = KEZA.store.getAll();
    const budget = KEZA.store.getSettings().monthlyBudget;
    const summary = stats.monthSummary(expenses, key, today);
    const series = stats.monthlySeries(expenses, stats.lastMonths(6, key));

    $('period-label').textContent = fmt.monthLabel(key) + ' · 6-Month Window';
    renderMetrics(summary, today, budget);
    renderTrend(series, summary);
    renderBreakdown(summary);
    renderMonthlySummaries(expenses, series, budget, key);
  }

  document.addEventListener('DOMContentLoaded', function () {
    KEZA.store.subscribe(render);
    render();
  });
})();
