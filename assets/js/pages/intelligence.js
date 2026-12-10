/*
 * Intelligence screen: spending insights, month-end forecast and
 * recurring-expense detection. All figures come from KEZA.intel, which
 * reads the same saved expenses as every other screen.
 */
(function () {
  const KEZA = window.KEZA;
  const fmt = KEZA.format;
  const stats = KEZA.stats;

  const SHOW_FIRST = 4;
  let showAllInsights = false;
  let tab = 'suggested';
  let showDismissed = false;

  function $(id) { return document.getElementById(id); }

  const TONES = {
    up: { chip: 'bg-earth-terracotta/10 text-earth-terracotta border-earth-terracotta/25', label: 'Needs attention' },
    down: { chip: 'bg-gold-400/10 text-gold-300 border-gold-400/25', label: 'Positive' },
    neutral: { chip: 'bg-white/[0.05] text-[#CFC9BE] border-white/[0.1]', label: 'Pattern' },
  };

  // ---------------- Insights ----------------

  function insightHtml(item) {
    const tone = TONES[item.tone];
    const iconColor = item.color ? ' style="color:' + item.color + '"' : '';
    return '<li class="rounded-xl bg-white/[0.02] border border-white/[0.06] p-4 flex gap-3">' +
      '<span class="w-9 h-9 rounded-full icon-chip flex items-center justify-center shrink-0" aria-hidden="true">' +
        '<span class="material-symbols-outlined text-[19px]"' + iconColor + '>' + item.icon + '</span>' +
      '</span>' +
      '<div class="min-w-0 flex-1 flex flex-col gap-2">' +
        '<div class="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">' +
          '<h3 class="font-body text-[14.5px] font-medium text-light-on-surface min-w-0">' + fmt.escapeHtml(item.title) + '</h3>' +
          '<span class="shrink-0 px-2 rounded-full border font-body text-[11px] leading-5 ' + tone.chip + '">' + tone.label + '</span>' +
        '</div>' +
        '<div class="flex flex-wrap gap-2">' +
          item.figures.map(function (f) {
            return '<span class="inline-flex items-baseline gap-1.5 px-2.5 py-1 rounded-lg bg-ink-900 border border-white/[0.06] font-body text-[12.5px] tabular-nums">' +
              '<span class="text-light-on-surface-variant">' + fmt.escapeHtml(f.label) + '</span>' +
              '<span class="text-light-on-surface font-medium">' + fmt.escapeHtml(f.value) + '</span></span>';
          }).join('') +
        '</div>' +
        '<p class="font-body text-[12px] text-light-outline tabular-nums">' + fmt.escapeHtml(item.period) + '</p>' +
        '<p class="font-body text-[13px] text-[#CFC9BE]">' + fmt.escapeHtml(item.explanation) + '</p>' +
        (item.suggestion ? '<p class="flex items-start gap-1.5 font-body text-[13px] text-gold-200"><span class="material-symbols-outlined text-[16px] mt-px shrink-0" aria-hidden="true">tips_and_updates</span><span>' + fmt.escapeHtml(item.suggestion) + '</span></p>' : '') +
        (item.link ? '<a href="' + item.link.href + '" class="self-start inline-flex items-center gap-1 font-label text-[12.5px] text-gold-300 hover:text-gold-200 rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary">' + fmt.escapeHtml(item.link.label) + '<span class="material-symbols-outlined text-[15px]" aria-hidden="true">arrow_forward</span></a>' : '') +
      '</div>' +
    '</li>';
  }

  function renderInsights(expenses, today, recurringKeys) {
    const result = KEZA.intel.insights(expenses, { today: today, recurringKeys: recurringKeys });
    const list = result.insights;
    const shown = showAllInsights ? list : list.slice(0, SHOW_FIRST);

    $('insights-list').innerHTML = shown.map(insightHtml).join('');
    $('insights-list').classList.toggle('hidden', list.length === 0);
    $('insights-message').textContent = result.message;
    $('insights-message').classList.toggle('hidden', list.length > 0);
    $('insights-count').textContent = list.length + (list.length === 1 ? ' insight' : ' insights');
    $('insights-count').classList.toggle('hidden', list.length === 0);

    const more = $('insights-more');
    const hiddenCount = list.length - SHOW_FIRST;
    more.classList.toggle('hidden', hiddenCount <= 0);
    more.classList.toggle('inline-flex', hiddenCount > 0);
    $('insights-more-label').textContent = showAllInsights ? 'Show fewer' : 'Show ' + hiddenCount + ' more';
    $('insights-more-icon').textContent = showAllInsights ? 'expand_less' : 'expand_more';
  }

  // ---------------- Forecast ----------------

  function renderForecast(expenses, today, confirmed) {
    const budget = KEZA.store.getSettings().monthlyBudget;
    const f = KEZA.intel.forecast(expenses, { today: today, budget: budget, confirmed: confirmed });
    const empty = f.status === 'insufficient';
    $('forecast-body').classList.toggle('hidden', empty);
    $('forecast-empty').classList.toggle('hidden', !empty);
    $('forecast-confidence').textContent = empty ? 'No data yet' : f.confidence + ' confidence';
    if (empty) return;

    const endLabel = f.days + ' ' + fmt.monthLabel(f.key, 'short');
    $('forecast-end').textContent = endLabel;
    $('forecast-estimate').textContent = fmt.inr(f.estimate);
    $('forecast-estimate').classList.toggle('text-gold-200', f.outlook !== 'over');
    $('forecast-estimate').classList.toggle('text-earth-terracotta', f.outlook === 'over');
    $('forecast-sentence').textContent = f.spent === 0
      ? 'Nothing spent yet this month, so this estimate is based on your recent months.'
      : 'Based on your current spending pace, you may spend ' + fmt.inr(f.estimate) + ' by the end of ' + fmt.monthLabel(f.key, 'name') + '.';

    // Bar: actual, projected remainder and the budget marker on one scale.
    const scale = Math.max(f.estimate, budget, 1) * 1.06;
    const actualPct = (f.spent / scale) * 100;
    $('bar-actual').style.width = actualPct + '%';
    $('bar-projected').style.left = actualPct + '%';
    $('bar-projected').style.width = Math.max(((f.estimate - f.spent) / scale) * 100, 0) + '%';
    $('bar-budget').style.left = 'calc(' + ((budget / scale) * 100) + '% - 1px)';
    $('bar-budget').classList.toggle('hidden', budget <= 0);
    $('forecast-bar').setAttribute('aria-label', 'Actual ' + fmt.inr(f.spent) + ', estimated ' + fmt.inr(f.estimate) + ', budget ' + fmt.inr(budget));

    $('f-spent').textContent = fmt.inr(f.spent);
    $('f-daily').textContent = fmt.inr(Math.round(f.dailyAvg));
    $('f-days').textContent = f.remainingDays + ' of ' + f.days;
    $('f-budget').textContent = fmt.inr(budget);
    const vs = $('f-vs');
    if (f.vsBudget === null) {
      $('f-vs-label').textContent = 'Estimate vs budget';
      vs.textContent = 'No budget set';
    } else {
      $('f-vs-label').textContent = f.vsBudget > 0 ? 'Estimated over budget' : 'Estimated left in budget';
      vs.textContent = fmt.inr(Math.abs(f.vsBudget));
    }
    vs.classList.toggle('text-earth-terracotta', f.outlook === 'over');
    vs.classList.toggle('text-gold-200', f.outlook !== 'over');

    // Guidance that helps interpret the number.
    let hint = '';
    if (f.method.indexOf('refined') === -1 && f.paceVsHistory && f.paceVsHistory > 1.4) {
      hint = 'This pace is ' + f.paceVsHistory.toFixed(1) + '× your recent months. Bills paid early in the month can inflate a pace estimate — confirm your recurring expenses below to refine it.';
    } else if (f.method.indexOf('refined') !== -1) {
      hint = 'Refined using ' + confirmed.length + ' confirmed recurring ' + (confirmed.length === 1 ? 'commitment' : 'commitments') +
        (f.upcoming.length ? ', including ' + f.upcoming.map(function (u) { return u.title + ' (' + fmt.inr(u.amount) + ', ~' + fmt.dateLabel(u.date).slice(0, 6) + ')'; }).join(', ') + ' still due' : '') + '.';
    } else if (f.elapsed < 7) {
      hint = 'Only ' + f.elapsed + (f.elapsed === 1 ? ' day' : ' days') + ' into the month, so the estimate leans on your recent months.';
    }
    $('forecast-hint').textContent = hint;
    $('forecast-hint').classList.toggle('hidden', !hint);

    $('forecast-steps').innerHTML = f.steps.map(function (s) { return '<li>' + fmt.escapeHtml(s) + '</li>'; }).join('');
    $('forecast-history').textContent = f.historyAvg !== null
      ? 'For reference, ' + (f.historyMonths.length === 1 ? 'last month' : 'your last ' + f.historyMonths.length + ' months') + ' averaged ' + fmt.inr(Math.round(f.historyAvg)) + '.'
      : 'There’s no earlier month yet to compare with.';
  }

  // ---------------- Recurring ----------------

  function confidenceBadge(c) {
    return c === 'high'
      ? '<span class="px-2 rounded-full border border-gold-400/25 bg-gold-400/10 font-body text-[11px] leading-5 text-gold-300 whitespace-nowrap">Strong pattern</span>'
      : '<span class="px-2 rounded-full border border-white/[0.1] bg-white/[0.04] font-body text-[11px] leading-5 text-[#CFC9BE] whitespace-nowrap">Possible</span>';
  }

  function evidenceText(r) {
    const gap = r.gapRange[0] === r.gapRange[1] ? r.gapRange[0] + ' days' : r.gapRange[0] + '–' + r.gapRange[1] + ' days';
    const amount = r.amountStable ? 'same amount each time' : 'amount ' + fmt.inr(r.amountRange[0]) + '–' + fmt.inr(r.amountRange[1]);
    return r.count + ' payments since ' + fmt.monthLabel(r.firstDate.slice(0, 7), 'short-year') + ' · every ' + gap + ' · ' + amount;
  }

  function suggestionHtml(r) {
    const cat = KEZA.getCategory(r.category);
    return '<li class="py-3.5 flex flex-col gap-2.5">' +
      '<div class="flex flex-col md:flex-row md:items-center gap-3">' +
        '<div class="flex items-center gap-3 min-w-0 flex-1">' +
          '<span class="w-9 h-9 rounded-full icon-chip flex items-center justify-center shrink-0" aria-hidden="true">' +
            '<span class="material-symbols-outlined icon-filled text-[18px]">' + cat.icon + '</span></span>' +
          '<div class="min-w-0">' +
            '<div class="flex flex-wrap items-center gap-2"><p class="font-body text-[14px] font-medium text-light-on-surface truncate">' + fmt.escapeHtml(r.title) + '</p>' + confidenceBadge(r.confidence) + '</div>' +
            '<p class="font-body text-[12.5px] text-light-on-surface-variant">' + fmt.escapeHtml(evidenceText(r)) + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="flex flex-wrap items-center justify-between md:justify-end gap-x-5 gap-y-2.5 md:gap-6 min-w-0 md:shrink-0 pl-12 md:pl-0">' +
          '<div class="text-left md:text-right"><p class="font-body text-[14px] font-medium text-light-on-surface tabular-nums whitespace-nowrap">' + fmt.inr(r.amount) + '</p><p class="font-body text-[12px] text-light-on-surface-variant whitespace-nowrap">' + r.frequency + '</p></div>' +
          '<div class="text-left md:text-right"><p class="font-body text-[14px] font-medium text-gold-200 tabular-nums whitespace-nowrap">≈' + fmt.inr(r.monthly) + '</p><p class="font-body text-[12px] text-light-on-surface-variant whitespace-nowrap">per month</p></div>' +
          '<div class="flex items-center gap-1.5">' +
            '<button type="button" data-confirm="' + r.key + '" class="btn-gold inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full font-label text-[12.5px] font-semibold whitespace-nowrap"><span class="material-symbols-outlined text-[16px]" aria-hidden="true">check</span>Confirm</button>' +
            '<button type="button" data-dismiss="' + r.key + '" class="btn-ghost px-3.5 py-1.5 rounded-full font-label text-[12.5px] whitespace-nowrap">Dismiss</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<details class="pl-12 group">' +
        '<summary class="cursor-pointer list-none inline-flex items-center gap-1 font-body text-[12px] text-gold-300 hover:text-gold-200">Evidence<span class="material-symbols-outlined text-[16px] transition-transform group-open:rotate-180" aria-hidden="true">expand_more</span></summary>' +
        '<ul class="mt-2 flex flex-wrap gap-1.5">' + r.occurrences.map(function (o) {
          return '<li class="px-2 py-0.5 rounded-md bg-ink-900 border border-white/[0.06] font-body text-[11.5px] text-[#CFC9BE] tabular-nums whitespace-nowrap">' + fmt.dateLabel(o.date) + ' · ' + fmt.inr(o.amount) + '</li>';
        }).join('') + '</ul>' +
        '<p class="mt-1.5 font-body text-[11.5px] text-light-outline">Next expected around ' + fmt.dateLabel(r.nextDate) + ' if the pattern continues.</p>' +
      '</details>' +
    '</li>';
  }

  function confirmedHtml(c, live) {
    const cat = KEZA.getCategory(c.category);
    const amount = live ? live.amount : c.amount;
    const monthly = Math.round(amount * (30.44 / c.intervalDays));
    const status = live
      ? 'Last paid ' + fmt.dateLabel(live.lastDate) + ' · next around ' + fmt.dateLabel(live.nextDate)
      : 'No recent payment matching this pattern';
    return '<li class="py-3.5 flex flex-col md:flex-row md:items-center gap-3">' +
      '<div class="flex items-center gap-3 min-w-0 flex-1">' +
        '<span class="w-9 h-9 rounded-full icon-chip flex items-center justify-center shrink-0" aria-hidden="true">' +
          '<span class="material-symbols-outlined icon-filled text-[18px]">' + cat.icon + '</span></span>' +
        '<div class="min-w-0">' +
          '<div class="flex flex-wrap items-center gap-2"><p class="font-body text-[14px] font-medium text-light-on-surface truncate">' + fmt.escapeHtml(c.title) + '</p>' +
            '<span class="inline-flex items-center gap-1 px-2 rounded-full bg-gold-400/15 border border-gold-400/30 font-body text-[11px] leading-5 text-gold-200 whitespace-nowrap"><span class="material-symbols-outlined icon-filled text-[13px]" aria-hidden="true">verified</span>Confirmed</span></div>' +
          '<p class="font-body text-[12.5px] ' + (live ? 'text-light-on-surface-variant' : 'text-earth-terracotta') + '">' + status + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="flex flex-wrap items-center justify-between md:justify-end gap-x-5 gap-y-2.5 md:gap-6 min-w-0 md:shrink-0 pl-12 md:pl-0">' +
        '<div class="text-left md:text-right"><p class="font-body text-[14px] font-medium text-light-on-surface tabular-nums whitespace-nowrap">' + fmt.inr(amount) + '</p><p class="font-body text-[12px] text-light-on-surface-variant whitespace-nowrap">' + c.frequency + '</p></div>' +
        '<div class="text-left md:text-right"><p class="font-body text-[14px] font-medium text-gold-200 tabular-nums whitespace-nowrap">≈' + fmt.inr(monthly) + '</p><p class="font-body text-[12px] text-light-on-surface-variant whitespace-nowrap">per month</p></div>' +
        '<button type="button" data-unconfirm="' + c.key + '" class="btn-ghost px-3.5 py-1.5 rounded-full font-label text-[12.5px] whitespace-nowrap">Remove</button>' +
      '</div>' +
    '</li>';
  }

  function renderRecurring(detected, state) {
    const confirmedKeys = {};
    state.confirmed.forEach(function (c) { confirmedKeys[c.key] = true; });
    const dismissed = {};
    state.dismissed.forEach(function (k) { dismissed[k] = true; });
    const liveByKey = {};
    detected.forEach(function (r) { liveByKey[r.key] = r; });

    const suggestions = detected.filter(function (r) { return !confirmedKeys[r.key] && !dismissed[r.key]; });
    const confirmed = state.confirmed;

    document.querySelectorAll('.rec-tab').forEach(function (b) {
      const active = b.getAttribute('data-tab') === tab;
      b.setAttribute('aria-selected', active ? 'true' : 'false');
      b.className = 'rec-tab px-3.5 py-1.5 rounded-full font-label text-[13px] whitespace-nowrap transition-colors ' +
        (active ? 'btn-gold font-semibold' : 'text-light-on-surface-variant hover:text-light-on-surface');
    });
    $('tab-suggested').textContent = 'Suggestions (' + suggestions.length + ')';
    $('tab-confirmed').textContent = 'Confirmed (' + confirmed.length + ')';

    const confirmedMonthly = confirmed.reduce(function (sum, c) {
      const amount = liveByKey[c.key] ? liveByKey[c.key].amount : c.amount;
      return sum + Math.round(amount * (30.44 / c.intervalDays));
    }, 0);

    let html = '';
    let emptyText = '';
    if (tab === 'suggested') {
      html = suggestions.map(suggestionHtml).join('');
      $('recurring-summary').textContent = suggestions.length
        ? suggestions.length + ' possible ' + (suggestions.length === 1 ? 'commitment' : 'commitments') + ' found · review and confirm the ones that are real.'
        : '';
      emptyText = detected.length
        ? 'All detected patterns have been reviewed.'
        : 'No recurring patterns yet. KEZA needs at least 3 payments to the same merchant at regular intervals.';
    } else {
      html = confirmed.map(function (c) { return confirmedHtml(c, liveByKey[c.key]); }).join('');
      $('recurring-summary').textContent = confirmed.length
        ? 'Confirmed commitments: about ' + fmt.inr(confirmedMonthly) + ' per month. They also refine the month-end forecast.'
        : '';
      emptyText = 'Nothing confirmed yet. Confirm suggestions you recognise to track them here.';
    }
    $('recurring-list').innerHTML = html;
    $('recurring-list').classList.toggle('hidden', !html);
    $('recurring-empty').textContent = emptyText;
    $('recurring-empty').classList.toggle('hidden', !!html);
    $('recurring-summary').classList.toggle('hidden', !$('recurring-summary').textContent);

    // Dismissed suggestions can be restored.
    const dismissedItems = state.dismissed.map(function (k) { return liveByKey[k] || { key: k, title: k.split(':').slice(1).join(':') }; });
    const toggle = $('dismissed-toggle');
    toggle.classList.toggle('hidden', dismissedItems.length === 0);
    toggle.textContent = (showDismissed ? 'Hide ' : 'Show ') + dismissedItems.length + ' dismissed';
    const list = $('dismissed-list');
    const open = showDismissed && dismissedItems.length > 0;
    list.classList.toggle('hidden', !open);
    list.classList.toggle('flex', open);
    list.innerHTML = dismissedItems.map(function (d) {
      return '<li class="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-white/[0.02] border border-white/[0.05]">' +
        '<span class="font-body text-[13px] text-light-on-surface-variant truncate">' + fmt.escapeHtml(d.title) + '</span>' +
        '<button type="button" data-undismiss="' + d.key + '" class="shrink-0 font-label text-[12.5px] text-gold-300 hover:text-gold-200">Restore</button></li>';
    }).join('');
  }

  // ---------------- render + events ----------------

  function render() {
    const today = new Date();
    const expenses = KEZA.store.getAll();
    const detected = KEZA.intel.detectRecurring(expenses, today);
    const state = KEZA.recurring.getState();

    // Insights skip known recurring bills (they aren't behaviour changes).
    const recurringKeys = {};
    detected.forEach(function (r) { if (r.confidence === 'high') recurringKeys[r.key] = true; });
    state.confirmed.forEach(function (c) { recurringKeys[c.key] = true; });

    renderInsights(expenses, today, recurringKeys);
    renderForecast(expenses, today, state.confirmed);
    renderRecurring(detected, state);
  }

  document.addEventListener('DOMContentLoaded', function () {
    $('insights-more').addEventListener('click', function () { showAllInsights = !showAllInsights; render(); });
    document.querySelectorAll('.rec-tab').forEach(function (b) {
      b.addEventListener('click', function () { tab = b.getAttribute('data-tab'); render(); });
    });
    $('dismissed-toggle').addEventListener('click', function () { showDismissed = !showDismissed; render(); });

    document.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-confirm],[data-dismiss],[data-unconfirm],[data-undismiss]');
      if (!btn) return;
      const detected = KEZA.intel.detectRecurring(KEZA.store.getAll(), new Date());
      const find = function (k) { return detected.find(function (r) { return r.key === k; }); };

      if (btn.hasAttribute('data-confirm')) {
        const item = find(btn.getAttribute('data-confirm'));
        if (item) {
          KEZA.recurring.confirm(item);
          KEZA.shell.toast('Confirmed “' + item.title + '” as a recurring expense.');
        }
      } else if (btn.hasAttribute('data-dismiss')) {
        const key = btn.getAttribute('data-dismiss');
        const item = find(key);
        KEZA.recurring.dismiss(key);
        KEZA.shell.toast('Dismissed “' + (item ? item.title : 'suggestion') + '”.', {
          actionLabel: 'Undo', onAction: function () { KEZA.recurring.undismiss(key); },
        });
      } else if (btn.hasAttribute('data-unconfirm')) {
        const removed = KEZA.recurring.unconfirm(btn.getAttribute('data-unconfirm'));
        if (removed) {
          KEZA.shell.toast('Removed “' + removed.title + '” from confirmed.', {
            actionLabel: 'Undo', onAction: function () { KEZA.recurring.restoreConfirmed(removed); },
          });
        }
      } else if (btn.hasAttribute('data-undismiss')) {
        KEZA.recurring.undismiss(btn.getAttribute('data-undismiss'));
      }
    });

    KEZA.store.subscribe(render);
    render();
  });
})();
