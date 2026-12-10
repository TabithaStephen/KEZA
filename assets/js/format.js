/*
 * format.js — formatting helpers for money, dates and safe HTML.
 * Everything in KEZA is shown in Indian Rupees (₹) with en-IN grouping.
 */
(function () {
  const KEZA = (window.KEZA = window.KEZA || {});

  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];
  const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  /** ₹24,850  (keeps up to 2 decimals only when needed) */
  function inr(amount) {
    const value = Number(amount) || 0;
    return '₹' + value.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  }

  /** ₹24.9k — compact form used on chart labels. */
  function inrShort(amount) {
    const value = Number(amount) || 0;
    if (Math.abs(value) >= 100000) return '₹' + (value / 100000).toFixed(1).replace(/\.0$/, '') + 'L';
    if (Math.abs(value) >= 1000) return '₹' + (value / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    return '₹' + Math.round(value);
  }

  /** -₹990 / +₹1,200 */
  function signedInr(amount) {
    const sign = amount < 0 ? '-' : amount > 0 ? '+' : '';
    return sign + inr(Math.abs(amount));
  }

  /** 8.4% (absolute) — use the sign separately for wording. */
  function pct(value, digits) {
    return Math.abs(value).toFixed(digits === undefined ? 1 : digits) + '%';
  }

  /** -8.4% / +3.0% */
  function signedPct(value, digits) {
    const sign = value < 0 ? '-' : value > 0 ? '+' : '';
    return sign + pct(value, digits);
  }

  /** Date object -> "2026-12-10" using the local timezone. */
  function toISODate(date) {
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  }

  /** "2026-12-10" -> Date at local midnight (avoids UTC shift bugs). */
  function parseISODate(iso) {
    const parts = String(iso).split('-').map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function todayISO() {
    return toISODate(new Date());
  }

  /** "2026-12-10" -> "10 Dec 2026" */
  function dateLabel(iso) {
    const d = parseISODate(iso);
    return pad(d.getDate()) + ' ' + MONTHS_SHORT[d.getMonth()] + ' ' + d.getFullYear();
  }

  /** Date -> "Thursday, 10 Dec 2026" */
  function longDate(date) {
    return WEEKDAYS[date.getDay()] + ', ' + date.getDate() + ' ' + MONTHS_SHORT[date.getMonth()] + ' ' + date.getFullYear();
  }

  /** "2026-12" -> "December 2026" | "Dec" | "Dec 2026" | "December" */
  function monthLabel(key, style) {
    const parts = key.split('-').map(Number);
    const year = parts[0];
    const m = parts[1] - 1;
    if (style === 'short') return MONTHS_SHORT[m];
    if (style === 'short-year') return MONTHS_SHORT[m] + ' ' + year;
    if (style === 'name') return MONTHS_LONG[m];
    return MONTHS_LONG[m] + ' ' + year;
  }

  /** Escape user text before putting it into an HTML string. */
  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  KEZA.format = {
    inr, inrShort, signedInr, pct, signedPct,
    toISODate, parseISODate, todayISO, dateLabel, longDate, monthLabel,
    escapeHtml, MONTHS_SHORT,
  };
})();
