/*
 * stats.js — every number shown in KEZA is calculated here from the
 * saved expenses. Pure functions: give them a list, get figures back.
 */
(function () {
  const KEZA = (window.KEZA = window.KEZA || {});

  /** "2026-12-10" or Date -> "2026-12" */
  function monthKey(value) {
    if (value instanceof Date) return KEZA.format.toISODate(value).slice(0, 7);
    return String(value).slice(0, 7);
  }

  /** Month key `offset` months away from `key` ("2026-12", -1 -> "2026-11"). */
  function shiftMonth(key, offset) {
    const parts = key.split('-').map(Number);
    return monthKey(new Date(parts[0], parts[1] - 1 + offset, 1));
  }

  function daysInMonth(key) {
    const parts = key.split('-').map(Number);
    return new Date(parts[0], parts[1], 0).getDate();
  }

  /** The n month keys ending at `endKey`, oldest first. */
  function lastMonths(n, endKey) {
    const keys = [];
    for (let i = n - 1; i >= 0; i--) keys.push(shiftMonth(endKey, -i));
    return keys;
  }

  function inMonth(expenses, key) {
    return expenses.filter(function (e) { return e.date.slice(0, 7) === key; });
  }

  function total(expenses) {
    return expenses.reduce(function (sum, e) { return sum + Number(e.amount); }, 0);
  }

  /** Percentage change; null when there is nothing to compare against. */
  function percentChange(current, previous) {
    if (!previous) return null;
    return ((current - previous) / previous) * 100;
  }

  /**
   * Spend per category, largest first, zero categories removed.
   * Percentages use the largest-remainder method so they add up to 100.
   */
  function categoryBreakdown(expenses) {
    const sum = total(expenses);
    const rows = KEZA.CATEGORIES.map(function (cat) {
      const items = expenses.filter(function (e) { return e.category === cat.id; });
      return { category: cat, total: total(items), count: items.length, share: 0 };
    }).filter(function (row) { return row.total > 0; });

    if (sum > 0) {
      const raw = rows.map(function (r) { return (r.total / sum) * 100; });
      const floors = raw.map(Math.floor);
      let remaining = 100 - floors.reduce(function (a, b) { return a + b; }, 0);
      const order = raw.map(function (v, i) { return { i: i, frac: v - floors[i] }; })
        .sort(function (a, b) { return b.frac - a.frac; });
      order.forEach(function (o) {
        if (remaining > 0) { floors[o.i] += 1; remaining -= 1; }
      });
      rows.forEach(function (r, i) { r.share = floors[i]; });
    }

    return rows.sort(function (a, b) { return b.total - a.total; });
  }

  /** [{ key, total, count }] for each month key. */
  function monthlySeries(expenses, keys) {
    return keys.map(function (key) {
      const items = inMonth(expenses, key);
      return { key: key, total: total(items), count: items.length };
    });
  }

  /**
   * Everything the Overview and Analytics screens need for one month.
   * `today` decides how many days have passed in the current month.
   */
  function monthSummary(expenses, key, today) {
    const items = inMonth(expenses, key);
    const prevKey = shiftMonth(key, -1);
    const prevItems = inMonth(expenses, prevKey);

    const isCurrent = key === monthKey(today);
    const daysElapsed = isCurrent ? today.getDate() : daysInMonth(key);

    const sum = total(items);
    const prevSum = total(prevItems);
    const count = items.length;
    const prevCount = prevItems.length;
    const avg = count ? sum / count : 0;
    const prevAvg = prevCount ? prevSum / prevCount : 0;

    return {
      key: key,
      prevKey: prevKey,
      isCurrent: isCurrent,
      daysElapsed: daysElapsed,
      total: sum,
      prevTotal: prevSum,
      change: percentChange(sum, prevSum),
      count: count,
      prevCount: prevCount,
      avgExpense: avg,
      prevAvgExpense: prevAvg,
      dailyAvg: daysElapsed ? sum / daysElapsed : 0,
      prevDailyAvg: prevSum / daysInMonth(prevKey),
      categories: categoryBreakdown(items),
    };
  }

  KEZA.stats = {
    monthKey, shiftMonth, daysInMonth, lastMonths, inMonth, total,
    percentChange, categoryBreakdown, monthlySeries, monthSummary,
  };
})();
