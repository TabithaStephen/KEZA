/*
 * intelligence.js — KEZA Intelligence: transparent, local calculations.
 *
 *   KEZA.intel.detectRecurring(expenses, today)
 *   KEZA.intel.forecast(expenses, { today, budget, confirmed })
 *   KEZA.intel.insights(expenses, { today, recurringKeys })
 *
 * Everything here is plain arithmetic on the saved expenses — no AI
 * service and nothing leaves the device. Each function reports when there
 * isn't enough history instead of guessing.
 */
(function () {
  const KEZA = (window.KEZA = window.KEZA || {});
  const fmt = KEZA.format;
  const stats = KEZA.stats;

  // ---------------- small helpers ----------------

  /** Whole-day number for an ISO date (UTC based, so no DST surprises). */
  function dayNumber(iso) {
    const p = String(iso).split('-').map(Number);
    return Math.round(Date.UTC(p[0], p[1] - 1, p[2]) / 86400000);
  }
  function todayNumber(today) {
    return Math.round(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86400000);
  }
  function isoFromDayNumber(n) {
    const d = new Date(n * 86400000);
    return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
  }
  function sum(list) { return list.reduce(function (a, b) { return a + b; }, 0); }
  function mean(list) { return list.length ? sum(list) / list.length : 0; }
  function median(list) {
    if (!list.length) return 0;
    const s = list.slice().sort(function (a, b) { return a - b; });
    const mid = Math.floor(s.length / 2);
    return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
  }
  function stdDev(list) {
    const m = mean(list);
    return Math.sqrt(mean(list.map(function (v) { return (v - m) * (v - m); })));
  }
  function dayOfMonth(iso) { return Number(String(iso).slice(8, 10)); }

  /** Monthly bills land on the same day of the month: 12 Nov → 12 Dec (clamped for short months). */
  function sameDayNextMonth(iso) {
    const p = String(iso).split('-').map(Number);
    const lastDay = new Date(p[0], p[1] + 1, 0).getDate();
    return fmt.toISODate(new Date(p[0], p[1], Math.min(p[2], lastDay)));
  }

  /** "Uber Premier — Indiranagar" → "uber premier" (merchant part only). */
  function merchantKey(title) {
    return String(title).split(/\s[—–|-]\s/)[0]
      .toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function recurringKey(expense) {
    return expense.category + ':' + merchantKey(expense.title);
  }

  /** Previous month keys (newest first) that actually have expenses, up to `max`. */
  function previousMonthsWithData(expenses, key, max) {
    const months = new Set(expenses.map(function (e) { return e.date.slice(0, 7); }));
    const out = [];
    for (let i = 1; i <= 12 && out.length < max; i++) {
      const k = stats.shiftMonth(key, -i);
      if (months.has(k)) out.push(k);
    }
    return out;
  }

  /** Expenses of month `key` on days 1..uptoDay (clamped to month length). */
  function monthWindow(expenses, key, uptoDay) {
    const limit = Math.min(uptoDay, stats.daysInMonth(key));
    return stats.inMonth(expenses, key).filter(function (e) { return dayOfMonth(e.date) <= limit; });
  }

  // ======================= Recurring detection =======================

  const FREQUENCIES = [
    { id: 'weekly', label: 'Weekly', min: 6, max: 8, tolerance: 2 },
    { id: 'fortnightly', label: 'Every 2 weeks', min: 12, max: 16, tolerance: 3 },
    { id: 'monthly', label: 'Monthly', min: 26, max: 35, tolerance: 5 },
    { id: 'quarterly', label: 'Quarterly', min: 85, max: 100, tolerance: 10 },
  ];

  /**
   * Finds expenses that look like repeated commitments: same merchant and
   * category, at least 3 payments, regular gaps between them and a stable
   * amount. Repeated one-off purchases (irregular gaps or very different
   * amounts) are rejected. Returns suggestions sorted by monthly cost.
   */
  function detectRecurring(expenses, today) {
    const now = todayNumber(today || new Date());
    const groups = {};
    expenses.forEach(function (e) {
      const k = recurringKey(e);
      (groups[k] = groups[k] || []).push(e);
    });

    const found = [];
    Object.keys(groups).forEach(function (key) {
      // One entry per day (two charges on the same day count once).
      const byDay = {};
      groups[key].forEach(function (e) {
        const d = dayNumber(e.date);
        if (!byDay[d]) byDay[d] = { day: d, date: e.date, amount: 0, title: e.title, category: e.category };
        byDay[d].amount += Number(e.amount);
      });
      const items = Object.keys(byDay).map(function (d) { return byDay[d]; }).sort(function (a, b) { return a.day - b.day; });
      if (items.length < 3) return;

      const gaps = [];
      for (let i = 1; i < items.length; i++) gaps.push(items[i].day - items[i - 1].day);
      const typicalGap = median(gaps);
      const freq = FREQUENCIES.find(function (f) { return typicalGap >= f.min && typicalGap <= f.max; });
      if (!freq) return;

      // Regular timing: every gap close to the typical gap (one slip allowed with 5+ payments).
      const off = gaps.filter(function (g) { return Math.abs(g - typicalGap) > freq.tolerance; }).length;
      if (off > (items.length >= 5 ? 1 : 0)) return;

      // Stable amount: coefficient of variation ≤ 15 %.
      const amounts = items.map(function (it) { return it.amount; });
      const typicalAmount = median(amounts);
      const variation = mean(amounts) ? stdDev(amounts) / mean(amounts) : 1;
      if (variation > 0.15) return;

      // Still active: the last payment isn't long overdue.
      const last = items[items.length - 1];
      if (now - last.day > typicalGap * 1.5 + 7) return;

      const confidence = items.length >= 4 && variation <= 0.03 && off === 0 ? 'high' : 'possible';
      const latest = items[items.length - 1];
      found.push({
        key: key,
        title: latest.title.split(/\s[—–|-]\s/)[0],
        category: latest.category,
        amount: Math.round(typicalAmount),
        amountStable: variation <= 0.03,
        intervalDays: Math.round(typicalGap),
        frequency: freq.label,
        monthly: Math.round(typicalAmount * (30.44 / typicalGap)),
        count: items.length,
        confidence: confidence,
        firstDate: items[0].date,
        lastDate: last.date,
        nextDate: freq.id === 'monthly' ? sameDayNextMonth(last.date) : isoFromDayNumber(last.day + Math.round(typicalGap)),
        gapRange: [Math.min.apply(null, gaps), Math.max.apply(null, gaps)],
        amountRange: [Math.min.apply(null, amounts), Math.max.apply(null, amounts)],
        occurrences: items.map(function (it) { return { date: it.date, amount: it.amount }; }).reverse(),
      });
    });

    return found.sort(function (a, b) { return b.monthly - a.monthly; });
  }

  // ======================= Month-end forecast =======================

  /**
   * Estimates this month's total spend.
   *   Pace estimate  = spent so far ÷ days elapsed × days in month
   * Refined (only when the user has confirmed recurring commitments):
   *   = spent so far
   *   + (everyday spend so far ÷ days elapsed) × days remaining
   *   + confirmed commitments still expected this month
   * In the first week the estimate is blended with the previous months'
   * average, because a few days of data are not a reliable pace.
   */
  function forecast(expenses, opts) {
    const today = opts.today || new Date();
    const budget = Number(opts.budget) || 0;
    const confirmed = opts.confirmed || [];
    const key = stats.monthKey(today);
    const days = stats.daysInMonth(key);
    const elapsed = today.getDate();
    const remainingDays = days - elapsed;
    const items = stats.inMonth(expenses, key);
    const spent = stats.total(items);
    const dailyAvg = spent / elapsed;
    const paceEstimate = dailyAvg * days;

    const prevKeys = previousMonthsWithData(expenses, key, 3);
    const history = prevKeys.map(function (k) { return stats.total(stats.inMonth(expenses, k)); });
    const historyAvg = history.length ? mean(history) : null;

    const steps = [];
    const result = {
      key: key, days: days, elapsed: elapsed, remainingDays: remainingDays, budget: budget,
      spent: spent, dailyAvg: dailyAvg, paceEstimate: paceEstimate,
      historyAvg: historyAvg, historyMonths: prevKeys, method: 'pace',
      fixedPaid: 0, upcoming: [], upcomingTotal: 0, estimate: null, status: 'ok', steps: steps,
    };

    if (spent === 0 && historyAvg === null) {
      result.status = 'insufficient';
      return result;
    }

    let estimate = paceEstimate;
    steps.push(fmt.inr(spent) + ' spent ÷ ' + elapsed + (elapsed === 1 ? ' day' : ' days') + ' = ' + fmt.inr(Math.round(dailyAvg)) + ' a day; × ' + days + ' days = ' + fmt.inr(Math.round(paceEstimate)));

    // Refine with confirmed commitments: separate fixed costs from everyday pace.
    if (confirmed.length && spent > 0) {
      const confirmedKeys = {};
      confirmed.forEach(function (c) { confirmedKeys[c.key] = c; });
      const paidKeys = {};
      let fixedPaid = 0;
      items.forEach(function (e) {
        const k = recurringKey(e);
        if (confirmedKeys[k]) { fixedPaid += Number(e.amount); paidKeys[k] = true; }
      });
      const monthEnd = key + '-' + String(days).padStart(2, '0');
      const lastByKey = {};
      expenses.forEach(function (e) {
        const k = recurringKey(e);
        if (confirmedKeys[k] && (!lastByKey[k] || e.date > lastByKey[k])) lastByKey[k] = e.date;
      });
      const nextFor = function (c) {
        return c.intervalDays >= 26 ? sameDayNextMonth(lastByKey[c.key]) : isoFromDayNumber(dayNumber(lastByKey[c.key]) + c.intervalDays);
      };
      const upcoming = confirmed.filter(function (c) {
        if (paidKeys[c.key] || c.intervalDays > 35 || !lastByKey[c.key]) return false;
        return nextFor(c) <= monthEnd;
      }).map(function (c) {
        return { title: c.title, amount: c.amount, date: nextFor(c) };
      });
      const upcomingTotal = sum(upcoming.map(function (u) { return u.amount; }));
      const everyday = spent - fixedPaid;
      estimate = spent + (everyday / elapsed) * remainingDays + upcomingTotal;

      result.method = 'refined';
      result.fixedPaid = fixedPaid;
      result.upcoming = upcoming;
      result.upcomingTotal = upcomingTotal;
      steps.push('Refined: ' + fmt.inr(fixedPaid) + ' of this is confirmed commitments, so only ' + fmt.inr(Math.round(everyday)) +
        ' everyday spend is projected forward (' + fmt.inr(Math.round(everyday / elapsed)) + '/day × ' + remainingDays + ' days left)' +
        (upcomingTotal ? ', plus ' + fmt.inr(upcomingTotal) + ' in commitments still due' : '') + ' = ' + fmt.inr(Math.round(estimate)));
    }

    // Early in the month a pace is unreliable: lean on recent history.
    if (elapsed < 7 && historyAvg !== null) {
      const weight = elapsed / 7;
      const blended = weight * estimate + (1 - weight) * historyAvg;
      steps.push('Early-month adjustment: ' + Math.round(weight * 100) + '% this month’s pace + ' + Math.round((1 - weight) * 100) +
        '% your recent average of ' + fmt.inr(Math.round(historyAvg)) + ' = ' + fmt.inr(Math.round(blended)));
      estimate = blended;
      result.method = result.method + '+history';
    }

    estimate = Math.max(estimate, spent); // can never be below what is already spent
    result.estimate = Math.round(estimate);
    result.confidence = elapsed < 7 ? 'Low' : elapsed < 15 ? 'Moderate' : 'Good';
    result.vsBudget = budget > 0 ? result.estimate - budget : null;
    result.outlook = budget <= 0 ? 'none' : result.estimate > budget ? 'over' : result.estimate > budget * 0.9 ? 'close' : 'under';
    result.paceVsHistory = historyAvg ? paceEstimate / historyAvg : null;
    return result;
  }

  // ======================= Spending insights =======================

  function rangeLabel(key, uptoDay) {
    return '1–' + uptoDay + ' ' + fmt.monthLabel(key, 'short');
  }
  function monthsLabel(keys) {
    if (!keys.length) return '';
    const sorted = keys.slice().sort();
    return sorted.length === 1 ? fmt.monthLabel(sorted[0], 'short')
      : fmt.monthLabel(sorted[0], 'short') + '–' + fmt.monthLabel(sorted[sorted.length - 1], 'short');
  }

  /**
   * Builds plain-language observations from real transactions. Every
   * comparison is like-for-like (the same days of earlier months), and only
   * changes that are large in both % and ₹ are reported.
   * Returns { status, message, insights[] } sorted by importance.
   */
  function insights(expenses, opts) {
    const today = opts.today || new Date();
    const recurringKeys = opts.recurringKeys || {};
    const key = stats.monthKey(today);
    const elapsed = today.getDate();
    const out = [];

    if (!expenses.length) {
      return { status: 'empty', message: 'Add a few expenses and KEZA will start explaining your patterns here.', insights: [] };
    }

    const prevKeys = previousMonthsWithData(expenses, key, 3);
    const current = monthWindow(expenses, key, elapsed);
    const period = rangeLabel(key, elapsed) + ' vs the same days of ' + monthsLabel(prevKeys) + (prevKeys.length > 1 ? ' (average)' : '');
    const canCompareMonths = prevKeys.length >= 1 && elapsed >= 5 && current.length >= 3;

    if (canCompareMonths) {
      const baseWindows = prevKeys.map(function (k) { return monthWindow(expenses, k, elapsed); });
      const baseTotal = mean(baseWindows.map(stats.total));
      const curTotal = stats.total(current);

      // 1. Overall pace vs the same point in previous months.
      const diff = curTotal - baseTotal;
      const pct = baseTotal ? (diff / baseTotal) * 100 : null;
      if (pct !== null && Math.abs(pct) >= 10 && Math.abs(diff) >= 1000) {
        const up = diff > 0;
        out.push({
          id: 'pace', tone: up ? 'up' : 'down', icon: up ? 'trending_up' : 'trending_down', weight: Math.abs(diff),
          title: 'You’ve spent ' + fmt.pct(pct, 0) + (up ? ' more' : ' less') + ' than usual by this point in the month',
          figures: [{ label: 'This month so far', value: fmt.inr(curTotal) }, { label: 'Usual by day ' + elapsed, value: fmt.inr(Math.round(baseTotal)) }],
          period: period,
          explanation: 'Comparing the same days removes the effect of the month being only partly over — unlike a full-month comparison.',
          suggestion: up ? 'See which categories are driving it below, and use your daily allowance on Overview to pace the rest of the month.'
            : 'You’re ' + fmt.inr(Math.abs(Math.round(diff))) + ' ahead of your usual pace — a good moment to move some of it into a savings goal.',
          link: up ? { href: 'index.html', label: 'Open Overview' } : { href: 'goals.html', label: 'Savings goals' },
        });
      }

      // 2. Category changes (amount), with frequency folded in.
      const catInsights = [];
      KEZA.CATEGORIES.forEach(function (cat) {
        const cur = current.filter(function (e) { return e.category === cat.id; });
        const curSum = stats.total(cur);
        const baseSums = baseWindows.map(function (w) { return stats.total(w.filter(function (e) { return e.category === cat.id; })); });
        const baseCounts = baseWindows.map(function (w) { return w.filter(function (e) { return e.category === cat.id; }).length; });
        const base = mean(baseSums);
        const baseCount = mean(baseCounts);
        const d = curSum - base;
        const p = base ? (d / base) * 100 : null;
        const freqUp = cur.length >= 3 && baseCount > 0 && cur.length >= baseCount * 2 && cur.length - baseCount >= 2;

        if ((base >= 300 && Math.abs(d) >= 500 && Math.abs(p) >= 25) || (base === 0 && curSum >= 1500)) {
          const up = d > 0;
          catInsights.push({
            id: 'cat-' + cat.id, tone: up ? 'up' : 'down', icon: cat.icon, color: cat.color, weight: Math.abs(d),
            title: base === 0 ? cat.label + ': ' + fmt.inr(curSum) + ' so far, usually nothing by now'
              : cat.label + ' spending is ' + (up ? 'up ' : 'down ') + fmt.pct(p, 0) + ' on your usual pace',
            figures: [
              { label: 'So far', value: fmt.inr(curSum) + ' · ' + cur.length + (cur.length === 1 ? ' entry' : ' entries') },
              { label: 'Usual', value: fmt.inr(Math.round(base)) + ' · ' + baseCount.toFixed(1).replace(/\.0$/, '') + ' entries' },
            ],
            period: period,
            explanation: up
              ? (freqUp ? 'You’re buying more often, not just spending more per purchase.' : 'The increase comes mainly from larger purchases rather than more of them.')
              : 'Less spent here than usual by this point in the month.',
            suggestion: up ? 'Review recent ' + cat.label.toLowerCase() + ' expenses to see whether this is a one-off or a new habit.' : null,
            link: { href: 'transactions.html?month=' + key + '&category=' + cat.id, label: 'View transactions' },
          });
        } else if (freqUp) {
          catInsights.push({
            id: 'freq-' + cat.id, tone: 'up', icon: cat.icon, color: cat.color, weight: (cur.length - baseCount) * 200,
            title: cat.label + ' purchases are becoming more frequent',
            figures: [{ label: 'So far', value: cur.length + ' purchases' }, { label: 'Usual', value: baseCount.toFixed(1).replace(/\.0$/, '') + ' purchases' }],
            period: period,
            explanation: 'The total is in line with usual, but it’s spread across more, smaller purchases.',
            suggestion: 'Small, frequent purchases are easy to miss — grouping them can make them easier to control.',
            link: { href: 'transactions.html?month=' + key + '&category=' + cat.id, label: 'View transactions' },
          });
        }
      });
      catInsights.sort(function (a, b) { return b.weight - a.weight; });
      Array.prototype.push.apply(out, catInsights.slice(0, 3));

      // 3. Transaction size and frequency overall.
      const baseCountAll = mean(baseWindows.map(function (w) { return w.length; }));
      const baseAvg = baseCountAll ? baseTotal / baseCountAll : 0;
      const curAvg = curTotal / current.length;
      if (baseCountAll >= 5 && current.length >= 5 && baseAvg > 0) {
        const avgPct = ((curAvg - baseAvg) / baseAvg) * 100;
        const countPct = ((current.length - baseCountAll) / baseCountAll) * 100;
        if (Math.abs(avgPct) >= 25 && Math.abs(curAvg - baseAvg) >= 150) {
          const smaller = avgPct < 0;
          out.push({
            id: 'size', tone: 'neutral', icon: smaller ? 'grain' : 'paid', weight: Math.abs(curAvg - baseAvg) * current.length * 0.5,
            title: smaller && countPct > 15 ? 'You’re making more, smaller purchases than usual'
              : 'Your average purchase is ' + fmt.pct(avgPct, 0) + (smaller ? ' smaller' : ' larger') + ' than usual',
            figures: [
              { label: 'Avg purchase now', value: fmt.inr(Math.round(curAvg)) + ' · ' + current.length + ' entries' },
              { label: 'Usual', value: fmt.inr(Math.round(baseAvg)) + ' · ' + baseCountAll.toFixed(1).replace(/\.0$/, '') + ' entries' },
            ],
            period: period,
            explanation: smaller ? 'Frequent small purchases add up quietly even when no single one feels significant.'
              : 'Fewer, bigger purchases make the month lumpier and harder to pace.',
            suggestion: null,
          });
        }
      }

      // 4. Concentration: a category taking a clearly bigger share than usual.
      if (curTotal > 0 && baseTotal > 0) {
        const shares = KEZA.CATEGORIES.map(function (cat) {
          const curShare = stats.total(current.filter(function (e) { return e.category === cat.id; })) / curTotal * 100;
          const baseShare = mean(baseWindows.map(function (w) {
            const t = stats.total(w);
            return t ? stats.total(w.filter(function (e) { return e.category === cat.id; })) / t * 100 : 0;
          }));
          return { cat: cat, curShare: curShare, baseShare: baseShare };
        }).sort(function (a, b) { return (b.curShare - b.baseShare) - (a.curShare - a.baseShare); });
        const top = shares[0];
        const already = out.some(function (i) { return i.id === 'cat-' + top.cat.id || i.id === 'freq-' + top.cat.id; });
        if (!already && top.curShare >= 30 && top.curShare - top.baseShare >= 8) {
          out.push({
            id: 'share', tone: 'neutral', icon: 'donut_large', color: top.cat.color, weight: (top.curShare - top.baseShare) * 100,
            title: top.cat.label + ' is taking a bigger share of your spending',
            figures: [{ label: 'Share now', value: Math.round(top.curShare) + '%' }, { label: 'Usual share', value: Math.round(top.baseShare) + '%' }],
            period: period,
            explanation: 'When one category grows its share, other parts of the budget usually get squeezed.',
            suggestion: null,
          });
        }
      }
    }

    // 5. Unusually large purchases in the last 30 days.
    const now = todayNumber(today);
    const recent = expenses.filter(function (e) { return now - dayNumber(e.date) < 30 && !recurringKeys[recurringKey(e)]; });
    const unusual = [];
    recent.forEach(function (e) {
      const amount = Number(e.amount);
      // Prefer the merchant's own history (e.g. your usual BigBasket bill)…
      const sameMerchant = expenses.filter(function (h) { return h.id !== e.id && recurringKey(h) === recurringKey(e) && h.date < e.date; })
        .map(function (h) { return Number(h.amount); });
      if (sameMerchant.length >= 2) {
        const usual = median(sameMerchant);
        if (usual > 0 && amount >= usual * 1.5 && amount - usual >= 1000) {
          unusual.push({ e: e, typical: usual, ratio: amount / usual, basis: 'merchant', merchantCount: sameMerchant.length });
        }
        return;
      }
      // …otherwise compare with the category's typical purchase.
      const history = expenses.filter(function (h) { return h.category === e.category && now - dayNumber(h.date) >= 30; })
        .map(function (h) { return Number(h.amount); });
      if (history.length < 5) return;
      const typical = median(history);
      if (typical > 0 && amount >= typical * 2.5 && amount - typical >= 1000) {
        unusual.push({ e: e, typical: typical, ratio: amount / typical, basis: 'category' });
      }
    });
    unusual.sort(function (a, b) { return b.ratio - a.ratio; }).slice(0, 2).forEach(function (u) {
      const cat = KEZA.getCategory(u.e.category);
      out.push({
        id: 'unusual-' + u.e.id, tone: 'up', icon: 'priority_high', color: cat.color, weight: u.e.amount - u.typical,
        title: u.basis === 'merchant'
          ? u.e.title.split(/\s[—–|-]\s/)[0] + ' cost more than usual'
          : 'Unusually large ' + cat.label.toLowerCase() + ' purchase: ' + u.e.title,
        figures: [
          { label: 'This purchase', value: fmt.inr(u.e.amount) + ' · ' + fmt.dateLabel(u.e.date) },
          { label: u.basis === 'merchant' ? 'Usual here' : 'Typical ' + cat.short.toLowerCase(), value: fmt.inr(Math.round(u.typical)) },
        ],
        period: u.basis === 'merchant' ? 'Last 30 days vs your ' + u.merchantCount + ' earlier payments here'
          : 'Last 30 days vs your earlier ' + cat.label.toLowerCase() + ' purchases',
        explanation: 'About ' + u.ratio.toFixed(1) + '× ' + (u.basis === 'merchant' ? 'what you usually spend here.' : 'your typical ' + cat.label.toLowerCase() + ' purchase.'),
        suggestion: 'If it was a one-off, no action is needed — just note it also lifts this month’s forecast.',
      });
    });

    // 6. Last 7 days vs your usual week (needs 5+ weeks of history).
    const earliest = Math.min.apply(null, expenses.map(function (e) { return dayNumber(e.date); }));
    if (now - earliest >= 35) {
      const lastWeek = stats.total(expenses.filter(function (e) { const d = now - dayNumber(e.date); return d >= 0 && d < 7; }));
      const weeks = Math.min(8, Math.floor((now - earliest - 6) / 7));
      const weekTotals = [];
      for (let w = 1; w <= weeks; w++) {
        weekTotals.push(stats.total(expenses.filter(function (e) { const d = now - dayNumber(e.date); return d >= w * 7 && d < (w + 1) * 7; })));
      }
      const usual = mean(weekTotals);
      const d = lastWeek - usual;
      const up = d > 0;
      // Skip when it would only repeat the month-pace insight (same direction, same days).
      const repeatsPace = elapsed >= 7 && out.some(function (i) { return i.id === 'pace' && (i.tone === 'up') === up; });
      if (!repeatsPace && weekTotals.length >= 4 && usual > 0 && Math.abs(d) >= 1000 && Math.abs(d / usual) >= 0.2) {
        out.push({
          id: 'week', tone: up ? 'up' : 'down', icon: 'date_range', weight: Math.abs(d) * 0.8,
          title: 'You spent ' + fmt.inr(Math.abs(Math.round(d))) + (up ? ' more' : ' less') + ' than your usual week',
          figures: [{ label: 'Last 7 days', value: fmt.inr(lastWeek) }, { label: weekTotals.length + '-week average', value: fmt.inr(Math.round(usual)) }],
          period: fmt.dateLabel(isoFromDayNumber(now - 6)).slice(0, 6) + ' – ' + fmt.dateLabel(isoFromDayNumber(now)).slice(0, 6) + ' vs the previous ' + weekTotals.length + ' weeks',
          explanation: up ? 'A heavier week — bills or a few larger purchases often explain it.' : 'A lighter week than usual.',
          suggestion: up ? 'A quieter few days would bring the month back to your usual rhythm.' : null,
        });
      }
    }

    // 7. Weekend vs weekday everyday spending (last 90 days, excluding recurring bills).
    if (now - earliest >= 60) {
      const window = expenses.filter(function (e) { const d = now - dayNumber(e.date); return d >= 0 && d < 90 && !recurringKeys[recurringKey(e)]; });
      if (window.length >= 20) {
        let weekendDays = 0;
        let weekdayDays = 0;
        const span = Math.min(90, now - earliest + 1);
        for (let i = 0; i < span; i++) {
          const dow = new Date((now - i) * 86400000).getUTCDay();
          if (dow === 0 || dow === 6) weekendDays++; else weekdayDays++;
        }
        const isWeekend = function (e) { const dow = new Date(dayNumber(e.date) * 86400000).getUTCDay(); return dow === 0 || dow === 6; };
        const weekendPerDay = stats.total(window.filter(isWeekend)) / weekendDays;
        const weekdayPerDay = stats.total(window.filter(function (e) { return !isWeekend(e); })) / weekdayDays;
        const ratio = weekdayPerDay ? weekendPerDay / weekdayPerDay : 0;
        if (ratio >= 1.4 || (ratio > 0 && ratio <= 0.6)) {
          const heavier = ratio >= 1.4;
          out.push({
            id: 'weekend', tone: 'neutral', icon: 'weekend', weight: Math.abs(weekendPerDay - weekdayPerDay) * 4,
            title: heavier ? 'Weekends cost you ' + ratio.toFixed(1) + '× more per day than weekdays'
              : 'You spend less per day at weekends than on weekdays',
            figures: [{ label: 'Weekend day', value: fmt.inr(Math.round(weekendPerDay)) }, { label: 'Weekday', value: fmt.inr(Math.round(weekdayPerDay)) }],
            period: 'Last ' + span + ' days · everyday spending (recurring bills excluded)',
            explanation: heavier ? 'Leisure, dining out and rides tend to cluster at weekends.' : 'Most of your everyday spending happens during the working week.',
            suggestion: heavier ? 'Planning weekend plans ahead is where small changes go furthest.' : null,
          });
        }
      }
    }

    const order = { up: 3, neutral: 2, down: 1 };
    out.sort(function (a, b) { return (order[b.tone] - order[a.tone]) || (b.weight - a.weight); });

    let status = 'ok';
    let message = '';
    if (!out.length) {
      if (!prevKeys.length) { status = 'insufficient'; message = 'Insights need at least one previous month to compare with. They’ll appear once KEZA has more history.'; }
      else if (elapsed < 5) { status = 'early'; message = 'It’s early in the month — monthly comparisons start from day 5 so a few days don’t look like a trend.'; }
      else { status = 'steady'; message = 'Nothing unusual: your spending is in line with your recent months.'; }
    }
    return { status: status, message: message, insights: out };
  }

  KEZA.intel = {
    detectRecurring: detectRecurring,
    forecast: forecast,
    insights: insights,
    recurringKey: recurringKey,
  };
})();
