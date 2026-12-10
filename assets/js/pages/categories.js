/*
 * Categories screen: every category from categories.js with its icon,
 * colour, total, share of the month and change vs the previous month.
 * Optional URL: categories.html?month=2026-11
 */
(function () {
  const KEZA = window.KEZA;
  const fmt = KEZA.format;
  const stats = KEZA.stats;

  function $(id) { return document.getElementById(id); }

  /** Current month plus every month that has data, newest first. */
  function renderMonthOptions(select, currentKey) {
    const keep = select.value;
    const months = new Set([currentKey]);
    if (keep) months.add(keep);
    KEZA.store.getAll().forEach(function (e) { months.add(e.date.slice(0, 7)); });
    select.innerHTML = Array.from(months).sort().reverse().map(function (key) {
      return '<option value="' + key + '">' + fmt.monthLabel(key) + '</option>';
    }).join('');
    select.value = keep && months.has(keep) ? keep : currentKey;
  }

  /** "↑ 12% vs Nov", "New this month", or "No spending yet". */
  function changeText(total, prevTotal, prevShort) {
    if (!total && !prevTotal) return { text: 'No spending yet', tone: 'muted' };
    if (!prevTotal) return { text: 'New vs ' + prevShort, tone: 'muted' };
    const pct = stats.percentChange(total, prevTotal);
    if (Math.abs(pct) < 0.05) return { text: 'Same as ' + prevShort, tone: 'muted' };
    return {
      text: (pct < 0 ? '↓ ' : '↑ ') + fmt.pct(pct) + ' vs ' + prevShort,
      tone: pct < 0 ? 'good' : 'up',
    };
  }

  function cardHtml(cat, row, prevRow, key, prevShort) {
    const total = row ? row.total : 0;
    const share = row ? row.share : 0;
    const count = row ? row.count : 0;
    const change = changeText(total, prevRow ? prevRow.total : 0, prevShort);
    const toneClass = change.tone === 'good' ? 'text-gold-300' : change.tone === 'up' ? 'text-earth-terracotta' : 'text-light-outline';
    const idle = total === 0;

    return '<li class="k-card p-5 flex flex-col gap-3' + (idle ? ' opacity-70' : '') + '">' +
      '<div class="flex items-center justify-between gap-3">' +
        '<div class="flex items-center gap-3 min-w-0">' +
          '<span class="w-10 h-10 rounded-full flex items-center justify-center shrink-0 border border-white/[0.06]" style="background:' + cat.color + '1f;color:' + cat.color + '" aria-hidden="true">' +
            '<span class="material-symbols-outlined icon-filled text-[20px]">' + cat.icon + '</span>' +
          '</span>' +
          '<h2 class="font-body text-[15px] font-medium text-light-on-surface truncate">' + fmt.escapeHtml(cat.label) + '</h2>' +
        '</div>' +
        '<span class="shrink-0 px-2.5 py-0.5 rounded-full bg-white/[0.04] border border-white/[0.07] font-body text-[13px] font-medium tabular-nums ' + (idle ? 'text-light-outline' : 'text-gold-200') + '">' + share + '%</span>' +
      '</div>' +
      '<div>' +
        '<p class="font-body text-stat-md text-light-on-surface tabular-nums whitespace-nowrap">' + fmt.inr(total) + '</p>' +
        '<p class="font-body text-[12.5px] text-light-on-surface-variant tabular-nums">' +
          count + (count === 1 ? ' entry' : ' entries') + (count ? ' · avg ' + fmt.inr(Math.round(total / count)) : '') +
        '</p>' +
      '</div>' +
      '<div class="w-full h-1.5 rounded-full bg-white/[0.06] overflow-hidden" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + share + '" aria-label="' + fmt.escapeHtml(cat.label) + ' share of spending">' +
        '<div class="h-full rounded-full" style="width:' + share + '%;background:' + cat.color + '"></div>' +
      '</div>' +
      '<div class="flex items-center justify-between gap-3 pt-2.5 border-t border-white/[0.06]">' +
        '<span class="font-body text-[12.5px] tabular-nums whitespace-nowrap ' + toneClass + '">' + change.text + '</span>' +
        '<a href="transactions.html?month=' + key + '&category=' + cat.id + '" class="inline-flex items-center gap-1 whitespace-nowrap font-label text-[13px] text-gold-300 hover:text-gold-200 rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary">' +
          'View<span class="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span>' +
        '</a>' +
      '</div>' +
    '</li>';
  }

  function render() {
    const select = $('month-select');
    const currentKey = stats.monthKey(new Date());
    renderMonthOptions(select, currentKey);

    const key = select.value;
    const prevKey = stats.shiftMonth(key, -1);
    const prevShort = fmt.monthLabel(prevKey, 'short');
    const all = KEZA.store.getAll();
    const items = stats.inMonth(all, key);
    const rows = stats.categoryBreakdown(items);
    const prevRows = stats.categoryBreakdown(stats.inMonth(all, prevKey));
    const total = stats.total(items);
    const prevTotal = stats.total(stats.inMonth(all, prevKey));

    // Summary card
    $('sum-total').textContent = fmt.inr(total);
    $('sum-total-2').textContent = fmt.inr(total);
    $('sum-month').textContent = fmt.monthLabel(key, 'name');
    const change = changeText(total, prevTotal, prevShort);
    $('sum-change').textContent = change.text;
    const top = rows[0];
    $('sum-top').textContent = top ? top.category.label : 'No spending yet';
    $('sum-top-share').textContent = top ? top.share + '% · ' + fmt.inr(top.total) : '';
    $('sum-used').textContent = rows.length + ' of ' + KEZA.CATEGORIES.length;
    $('sum-entries').textContent = items.length + (items.length === 1 ? ' entry' : ' entries') + ' in ' + fmt.monthLabel(key, 'short');
    KEZA.charts.categoryDoughnut($('categories-doughnut'), rows);

    // Cards: categories with spending first (largest first), then the rest in list order.
    const byId = {};
    rows.forEach(function (r) { byId[r.category.id] = r; });
    const prevById = {};
    prevRows.forEach(function (r) { prevById[r.category.id] = r; });
    const ordered = rows.map(function (r) { return r.category; })
      .concat(KEZA.CATEGORIES.filter(function (c) { return !byId[c.id]; }));

    $('category-cards').innerHTML = ordered.map(function (cat) {
      return cardHtml(cat, byId[cat.id], prevById[cat.id], key, prevShort);
    }).join('');
  }

  document.addEventListener('DOMContentLoaded', function () {
    const select = $('month-select');
    const param = new URLSearchParams(window.location.search).get('month');
    if (param && /^\d{4}-\d{2}$/.test(param)) {
      select.innerHTML = '<option value="' + param + '">' + fmt.monthLabel(param) + '</option>';
      select.value = param;
    }
    select.addEventListener('change', render);
    KEZA.store.subscribe(render);
    render();
  });
})();
