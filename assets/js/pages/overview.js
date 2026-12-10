/*
 * Overview screen: monthly stat cards, spending overview chart, budget
 * progress ring, recent transactions, top categories and an insight banner.
 * Everything is recalculated from KEZA.store on every change.
 */
(function () {
  const KEZA = window.KEZA;
  const fmt = KEZA.format;
  const stats = KEZA.stats;

  function $(id) { return document.getElementById(id); }

  function greeting(hour) {
    const name = (KEZA.PROFILE && KEZA.PROFILE.name) || 'there';
    if (hour < 12) return 'Good morning, ' + name + '.';
    if (hour < 17) return 'Good afternoon, ' + name + '.';
    return 'Good evening, ' + name + '.';
  }

  /** Daily totals for the last `n` days (oldest first). */
  function dailyTotals(expenses, today, n) {
    const out = [];
    for (let i = n - 1; i >= 0; i--) {
      const iso = fmt.toISODate(new Date(today.getFullYear(), today.getMonth(), today.getDate() - i));
      out.push(stats.total(expenses.filter(function (e) { return e.date === iso; })));
    }
    return out;
  }

  function renderStatCards(expenses, summary, today, budget, sixMonths) {
    const prevShort = fmt.monthLabel(summary.prevKey, 'short');

    // Total spending
    $('total-spend').textContent = fmt.inr(summary.total);
    if (summary.change === null) {
      $('total-change-icon').textContent = 'remove';
      $('total-change').textContent = 'No data for ' + prevShort;
    } else {
      $('total-change-icon').textContent = summary.change <= 0 ? 'arrow_downward' : 'arrow_upward';
      $('total-change').textContent = fmt.pct(summary.change) + ' vs last month';
    }
    $('total-spark').innerHTML = KEZA.charts.sparkline(sixMonths.map(function (s) { return s.total; }), 80, 44);

    // Monthly budget
    const used = budget > 0 ? (summary.total / budget) * 100 : 0;
    $('budget-amount').textContent = fmt.inr(budget);
    $('budget-used').textContent = Math.round(used) + '% utilised';
    $('budget-used').classList.toggle('text-gold-300', used <= 100);
    $('budget-used').classList.toggle('text-earth-terracotta', used > 100);
    $('budget-mini-ring').innerHTML = KEZA.charts.miniRing(used, 58);

    // Average daily spend
    $('daily-avg').textContent = fmt.inr(Math.round(summary.dailyAvg));
    $('daily-sub').textContent = summary.count + (summary.count === 1 ? ' entry' : ' entries') +
      ' · ' + fmt.inr(Math.round(summary.avgExpense)) + ' avg';
    $('daily-bars').innerHTML = KEZA.charts.miniBars(dailyTotals(expenses, today, 7), 54, 42);
  }

  function renderOverviewChart(expenses, summary) {
    const months = Number($('range-select').value) || 6;
    const keys = stats.lastMonths(months, summary.key);
    const series = stats.monthlySeries(expenses, keys);
    const values = series.map(function (s) { return s.total; });
    const withSpend = series.filter(function (s) { return s.total > 0; });
    const avg = withSpend.length ? stats.total(withSpend.map(function (s) { return { amount: s.total }; })) / withSpend.length : 0;

    KEZA.charts.monthlyBars($('monthly-bar-chart'),
      keys.map(function (k) { return fmt.monthLabel(k, 'short'); }), values, values.length - 1);

    let text = months + '-month average ' + fmt.inr(Math.round(avg));
    if (withSpend.length) {
      const low = withSpend.reduce(function (a, b) { return b.total < a.total ? b : a; });
      text += ' · Lowest ' + fmt.monthLabel(low.key, 'short') + ' ' + fmt.inr(low.total);
    }
    $('overview-sub').textContent = text;
  }

  function renderProgress(summary, budget, today) {
    const used = budget > 0 ? (summary.total / budget) * 100 : 0;
    const remaining = budget - summary.total;
    const daysLeft = stats.daysInMonth(summary.key) - today.getDate() + 1;
    const allowance = remaining > 0 ? remaining / daysLeft : 0;

    $('progress-sub').textContent = "You've used " + Math.round(used) + '% of your budget';
    $('ring-spent').textContent = fmt.inr(summary.total);
    $('ring-of').textContent = 'of ' + fmt.inr(budget);
    KEZA.charts.progressRing($('progress-ring'), summary.total, budget);

    $('legend-spent').textContent = fmt.inr(summary.total);
    $('legend-remaining-label').textContent = remaining >= 0 ? 'Remaining' : 'Over budget';
    $('legend-remaining').textContent = fmt.inr(Math.abs(remaining));
    $('legend-remaining-dot').classList.toggle('bg-gold-600', remaining >= 0);
    $('legend-remaining-dot').classList.toggle('bg-earth-terracotta', remaining < 0);
    $('legend-projected').textContent = fmt.inr(Math.floor(allowance)) + '/day';

    // Guidance uses the same month-end forecast as the Intelligence page.
    const f = KEZA.intel.forecast(KEZA.store.getAll(), { today: today, budget: budget, confirmed: KEZA.recurring.getState().confirmed });
    let icon = 'lightbulb';
    let tip = "You're on track this month!";
    let link = false;
    if (summary.total === 0) {
      tip = 'No spending recorded yet this month.';
    } else if (remaining < 0) {
      icon = 'warning';
      tip = "You're " + fmt.inr(-remaining) + ' over budget this month.';
    } else if (f.outlook === 'over') {
      icon = 'query_stats';
      tip = 'At this pace you may spend ' + fmt.inr(f.estimate) + ' by month-end.';
      link = true;
    } else if (used >= 90) {
      icon = 'priority_high';
      tip = 'Almost at your limit: ' + fmt.inr(remaining) + ' left for ' + daysLeft + (daysLeft === 1 ? ' day.' : ' days.');
    }
    $('progress-tip-icon').textContent = icon;
    $('progress-tip-text').innerHTML = fmt.escapeHtml(tip) +
      (link ? ' <a href="intelligence.html" class="underline decoration-gold-400/50 underline-offset-2 hover:text-gold-100 whitespace-nowrap">See forecast</a>' : '');
  }

  function renderCategories(expenses, currentKey) {
    const offset = Number($('category-month-select').value) || 0;
    const key = stats.shiftMonth(currentKey, offset);
    const items = stats.inMonth(expenses, key);
    const rows = stats.categoryBreakdown(items);

    $('doughnut-total').textContent = fmt.inr(stats.total(items));
    KEZA.charts.categoryDoughnut($('category-doughnut'), rows);

    $('category-legend').innerHTML = rows.length ? rows.map(function (r) {
      return '<li><a href="transactions.html?month=' + key + '&category=' + r.category.id + '" class="flex items-center justify-between gap-3 rounded-sm group focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary">' +
        '<span class="flex items-center gap-2.5 min-w-0">' +
          '<span class="material-symbols-outlined text-[17px] shrink-0" style="color:' + r.category.color + '" aria-hidden="true">' + r.category.icon + '</span>' +
          '<span class="font-body text-[13.5px] text-[#E7E2D9] truncate group-hover:text-gold-200">' + fmt.escapeHtml(r.category.label) + '</span>' +
        '</span>' +
        '<span class="font-body text-[13.5px] text-light-on-surface tabular-nums shrink-0" title="' + fmt.inr(r.total) + '">' + r.share + '%</span>' +
      '</a></li>';
    }).join('') : '<li class="font-body text-[13px] text-light-on-surface-variant text-center">No spending recorded for ' + fmt.monthLabel(key, 'name') + '.</li>';
  }

  /** Banner: the single most important Intelligence insight (full list on Intelligence). */
  function renderInsight(expenses, summary, sixMonths, today) {
    $('insight-spark').innerHTML = KEZA.charts.sparkline(sixMonths.map(function (s) { return s.total; }), 96, 40);
    const recurringKeys = {};
    KEZA.recurring.getState().confirmed.forEach(function (c) { recurringKeys[c.key] = true; });
    const result = KEZA.intel.insights(expenses, { today: today, recurringKeys: recurringKeys });
    const top = result.insights[0];
    if (top) {
      $('insight-icon').textContent = top.tone === 'down' ? 'trending_down' : top.tone === 'up' ? 'trending_up' : 'insights';
      $('insight-title').textContent = top.title;
      $('insight-text').textContent = result.insights.length > 1
        ? 'Top insight · ' + (result.insights.length - 1) + ' more in Intelligence'
        : 'From KEZA Intelligence';
      return;
    }
    $('insight-icon').textContent = 'auto_awesome';
    $('insight-title').textContent = result.status === 'steady' ? 'Your spending is in line with usual' : 'KEZA Intelligence';
    $('insight-text').textContent = result.message || 'Insights, forecast and recurring expenses.';
  }

  function renderRecent(expenses) {
    const recent = expenses.slice(0, 5);
    const list = $('recent-list');
    const empty = $('recent-empty');

    list.innerHTML = recent.map(function (tx) {
      const cat = KEZA.getCategory(tx.category);
      return '<li data-id="' + tx.id + '" class="relative flex items-center gap-3 py-2.5">' +
        '<span class="w-9 h-9 rounded-full icon-chip flex items-center justify-center shrink-0" aria-hidden="true">' +
          '<span class="material-symbols-outlined icon-filled text-[18px]">' + cat.icon + '</span>' +
        '</span>' +
        '<div class="min-w-0 flex-1">' +
          '<p class="font-body text-[14px] font-medium text-light-on-surface truncate">' + fmt.escapeHtml(cat.label) + '</p>' +
          '<p class="font-body text-[12.5px] text-light-on-surface-variant truncate">' + fmt.escapeHtml(tx.title) +
            '<span class="sm:hidden"> · ' + fmt.dateLabel(tx.date) + '</span></p>' +
        '</div>' +
        '<span class="hidden sm:block w-24 text-center font-body text-[12.5px] text-light-on-surface-variant tabular-nums shrink-0">' + fmt.dateLabel(tx.date) + '</span>' +
        '<span class="sm:w-20 text-right font-body text-[14px] font-medium text-light-on-surface tabular-nums shrink-0">-' + fmt.inr(tx.amount) + '</span>' +
        '<button type="button" data-menu class="w-7 h-7 rounded-full flex items-center justify-center text-light-outline hover:text-gold-300 hover:bg-white/[0.05] shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary" aria-label="Actions for ' + fmt.escapeHtml(tx.title) + '" aria-haspopup="menu" aria-expanded="false">' +
          '<span class="material-symbols-outlined text-[18px]" aria-hidden="true">more_vert</span>' +
        '</button>' +
      '</li>';
    }).join('');

    const isEmpty = recent.length === 0;
    list.classList.toggle('hidden', isEmpty);
    empty.classList.toggle('hidden', !isEmpty);
    empty.classList.toggle('flex', isEmpty);
  }

  // ---------- small actions menu on recent transactions ----------

  function closeMenu() {
    const open = document.getElementById('row-menu');
    if (open) {
      const btn = open.parentElement.querySelector('[data-menu]');
      if (btn) btn.setAttribute('aria-expanded', 'false');
      open.remove();
    }
  }

  function openMenu(li) {
    closeMenu();
    const tx = KEZA.store.get(li.getAttribute('data-id'));
    if (!tx) return;
    const menu = document.createElement('div');
    menu.id = 'row-menu';
    menu.setAttribute('role', 'menu');
    menu.className = 'absolute right-0 top-[calc(100%-6px)] z-20 w-48 py-1.5 rounded-2xl bg-ink-700 border border-white/[0.08] shadow-[0_20px_40px_-12px_rgba(0,0,0,0.8)]';
    menu.innerHTML =
      '<a role="menuitem" href="transactions.html?month=' + tx.date.slice(0, 7) + '" class="flex items-center gap-2.5 px-4 py-2.5 font-body text-body-md text-light-on-surface hover:bg-white/[0.05]">' +
        '<span class="material-symbols-outlined text-[18px] text-gold-300" aria-hidden="true">edit</span>Edit in Transactions</a>' +
      '<button role="menuitem" type="button" data-delete class="w-full flex items-center gap-2.5 px-4 py-2.5 font-body text-body-md text-light-error hover:bg-white/[0.05]">' +
        '<span class="material-symbols-outlined text-[18px]" aria-hidden="true">delete_outline</span>Delete</button>';
    menu.querySelector('[data-delete]').addEventListener('click', function () {
      closeMenu();
      const removed = KEZA.store.remove(tx.id);
      if (removed) {
        KEZA.shell.toast('Deleted “' + removed.title + '” (' + fmt.inr(removed.amount) + ').', {
          actionLabel: 'Undo',
          onAction: function () { KEZA.store.restore(removed); },
        });
      }
    });
    li.appendChild(menu);
    li.querySelector('[data-menu]').setAttribute('aria-expanded', 'true');
    menu.querySelector('[role=menuitem]').focus();
  }

  function render() {
    const today = new Date();
    const expenses = KEZA.store.getAll();
    const key = stats.monthKey(today);
    const summary = stats.monthSummary(expenses, key, today);
    const budget = KEZA.store.getSettings().monthlyBudget;
    const sixMonths = stats.monthlySeries(expenses, stats.lastMonths(6, key));

    $('month-eyebrow').textContent = fmt.monthLabel(key);
    $('greeting').textContent = greeting(today.getHours());

    renderStatCards(expenses, summary, today, budget, sixMonths);
    renderOverviewChart(expenses, summary);
    renderProgress(summary, budget, today);
    renderCategories(expenses, key);
    renderInsight(expenses, summary, sixMonths, today);
    renderRecent(expenses);
  }

  document.addEventListener('DOMContentLoaded', function () {
    $('range-select').addEventListener('change', render);
    $('category-month-select').addEventListener('change', render);

    $('recent-list').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-menu]');
      if (!btn) return;
      e.stopPropagation();
      if (btn.getAttribute('aria-expanded') === 'true') closeMenu();
      else openMenu(btn.closest('li'));
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('#row-menu')) closeMenu();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

    KEZA.store.subscribe(render);
    render();
  });
})();
