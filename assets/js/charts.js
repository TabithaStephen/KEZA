/*
 * charts.js — Chart.js charts in the KEZA dark & gold style, plus tiny
 * SVG helpers (sparkline, mini ring, mini bars) for the stat cards.
 * If Chart.js fails to load (e.g. offline) chart areas show a short note
 * and the rest of the screen still works.
 */
(function () {
  const KEZA = (window.KEZA = window.KEZA || {});
  const fmt = KEZA.format;

  const COLORS = {
    gold: '#E2B65F',
    goldBright: '#F0C566',
    goldDeep: '#B8862F',
    goldDim: '#6E5426',
    goldDimmer: '#2E2414',
    card: '#141415',
    grid: 'rgba(255,255,255,0.06)',
    text: '#A19C93',
    textStrong: '#E7E2D9',
    track: '#262628',
    over: '#E07A5F',
  };
  const FONT = 'Inter, sans-serif';

  /** Y-axis labels: ₹0, ₹500, ₹10k, ₹1.5L — never awkward decimals. */
  function axisInr(v) {
    if (v === 0) return '₹0';
    if (Math.abs(v) >= 100000) return '₹' + Number((v / 100000).toFixed(1)) + 'L';
    if (Math.abs(v) >= 1000) return '₹' + Number((v / 1000).toFixed(1)) + 'k';
    return '₹' + Math.round(v);
  }

  /** A friendly upper bound so empty or tiny datasets still get a sensible axis. */
  function niceMax(values) {
    const max = Math.max.apply(null, values.concat([0]));
    return max > 0 ? undefined : 10000;
  }

  function available() {
    return typeof window.Chart !== 'undefined';
  }

  if (available()) {
    Chart.defaults.font.family = FONT;
    Chart.defaults.font.size = 12;
    Chart.defaults.color = COLORS.text;
  }

  const tooltipStyle = {
    backgroundColor: '#1E1E20',
    borderColor: 'rgba(226,182,95,0.35)',
    borderWidth: 1,
    titleColor: COLORS.text,
    bodyColor: '#F2EEE6',
    titleFont: { family: FONT, size: 11, weight: '500' },
    bodyFont: { family: FONT, size: 13, weight: '600' },
    padding: 10,
    cornerRadius: 10,
    displayColors: false,
    caretSize: 5,
  };

  function showUnavailable(canvas) {
    const box = canvas.parentElement;
    if (box.querySelector('.chart-unavailable')) return;
    canvas.style.display = 'none';
    const note = document.createElement('p');
    note.className = 'chart-unavailable h-full flex items-center justify-center text-center font-body text-body-sm text-light-on-surface-variant';
    note.textContent = 'Charts need an internet connection to load.';
    box.appendChild(note);
  }

  function draw(canvas, config) {
    if (!canvas) return null;
    if (!available()) { showUnavailable(canvas); return null; }
    const existing = Chart.getChart(canvas);
    if (existing) existing.destroy();
    return new Chart(canvas, config);
  }

  /** Vertical gradient helper for scriptable Chart.js colours. */
  function vGradient(chart, stops) {
    const area = chart.chartArea;
    if (!area) return stops[0][1];
    const g = chart.ctx.createLinearGradient(0, area.top, 0, area.bottom);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    return g;
  }

  /** Writes value labels above points (Chart.js has no built-in data labels). */
  const valueLabels = {
    id: 'kezaValueLabels',
    afterDatasetsDraw: function (chart, _args, opts) {
      if (!opts || !opts.enabled) return;
      const ctx = chart.ctx;
      const meta = chart.getDatasetMeta(0);
      const data = chart.data.datasets[0].data;
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      meta.data.forEach(function (el, i) {
        if (opts.only !== undefined && opts.only !== i) return;
        const active = i === opts.activeIndex;
        ctx.font = (active ? '600 12px ' : '500 11px ') + FONT;
        ctx.fillStyle = active ? COLORS.goldBright : COLORS.text;
        ctx.fillText(opts.format(data[i]), el.x, el.y - (chart.config.type === 'bar' ? 8 : 12));
      });
      ctx.restore();
    },
  };

  /** Soft spotlight column behind the highlighted (current) bar. */
  const activeGlow = {
    id: 'kezaActiveGlow',
    beforeDatasetsDraw: function (chart, _args, opts) {
      if (!opts || opts.index === undefined || opts.index < 0) return;
      if (!chart.data.datasets[0].data[opts.index]) return; // no glow on an empty month
      const bar = chart.getDatasetMeta(0).data[opts.index];
      if (!bar) return;
      const area = chart.chartArea;
      const w = bar.width * 1.05;
      const g = chart.ctx.createLinearGradient(0, area.top, 0, area.bottom);
      g.addColorStop(0, 'rgba(226,182,95,0.16)');
      g.addColorStop(1, 'rgba(226,182,95,0)');
      chart.ctx.save();
      chart.ctx.fillStyle = g;
      chart.ctx.fillRect(bar.x - w / 2, area.top, w, area.bottom - area.top);
      chart.ctx.restore();
    },
  };

  /** Overview: monthly bar chart, current month in bright gold. */
  function monthlyBars(canvas, labels, values, activeIndex) {
    return draw(canvas, {
      type: 'bar',
      plugins: [activeGlow, valueLabels],
      data: {
        labels: labels,
        datasets: [{
          data: values,
          backgroundColor: function (c) {
            return c.dataIndex === activeIndex
              ? vGradient(c.chart, [[0, '#F3CB72'], [1, '#C4923A']])
              : vGradient(c.chart, [[0, '#7A5D2B'], [1, '#3A2D17']]);
          },
          hoverBackgroundColor: function (c) {
            return c.dataIndex === activeIndex
              ? vGradient(c.chart, [[0, '#F8D68A'], [1, '#D4A04A']])
              : vGradient(c.chart, [[0, '#9A7636'], [1, '#4A3A1D']]);
          },
          borderRadius: { topLeft: 6, topRight: 6 },
          borderSkipped: 'bottom',
          maxBarThickness: 48,
          categoryPercentage: 0.62,
          barPercentage: 0.95,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 20 } },
        plugins: {
          legend: { display: false },
          tooltip: Object.assign({}, tooltipStyle, {
            callbacks: {
              title: function (items) { return items[0].label; },
              label: function (item) { return fmt.inr(item.raw); },
            },
          }),
          kezaActiveGlow: { index: activeIndex },
          kezaValueLabels: { enabled: true, only: activeIndex, activeIndex: activeIndex, format: fmt.inr },
        },
        scales: {
          x: {
            grid: { display: false },
            border: { color: 'rgba(255,255,255,0.12)' },
            ticks: {
              padding: 6,
              autoSkip: true,
              maxRotation: 0,
              font: { family: FONT, size: 12, weight: '500' },
              color: function (c) { return c.index === activeIndex ? COLORS.textStrong : COLORS.text; },
            },
          },
          y: {
            beginAtZero: true,
            grace: '10%',
            suggestedMax: niceMax(values),
            border: { display: false },
            grid: { color: COLORS.grid, drawTicks: false },
            ticks: {
              padding: 8,
              maxTicksLimit: 5,
              precision: 0,
              font: { family: FONT, size: 11 },
              callback: axisInr,
            },
          },
        },
      },
    });
  }

  /** Analytics: gold area/line trend with labelled points. */
  function trendLine(canvas, labels, values) {
    const last = values.length - 1;
    const nonZero = values.filter(function (v) { return v > 0; });
    const min = nonZero.length ? Math.min.apply(null, nonZero) : 0;
    const max = Math.max.apply(null, values.concat([0]));
    const step = 5000;
    const suggestedMin = max > 0 ? Math.max(0, Math.floor((min * 0.85) / step) * step) : 0;

    return draw(canvas, {
      type: 'line',
      plugins: [valueLabels],
      data: {
        labels: labels,
        datasets: [{
          data: values,
          fill: 'origin',
          backgroundColor: function (c) {
            return vGradient(c.chart, [[0, 'rgba(226,182,95,0.32)'], [1, 'rgba(226,182,95,0)']]);
          },
          borderColor: COLORS.gold,
          borderWidth: 2.5,
          tension: 0.35,
          pointRadius: values.map(function (_v, i) { return i === last ? 6 : 4; }),
          pointHoverRadius: values.map(function (_v, i) { return i === last ? 7 : 6; }),
          pointBackgroundColor: values.map(function (_v, i) { return i === last ? COLORS.goldBright : COLORS.card; }),
          pointBorderColor: values.map(function (_v, i) { return i === last ? '#16120A' : COLORS.gold; }),
          pointBorderWidth: 2,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 26, right: 12, left: 4 } },
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: Object.assign({}, tooltipStyle, {
            callbacks: {
              title: function (items) { return items[0].label; },
              label: function (item) { return fmt.inr(item.raw); },
            },
          }),
          kezaValueLabels: { enabled: true, activeIndex: last, format: fmt.inrShort },
        },
        scales: {
          x: {
            offset: true,
            grid: { display: false },
            border: { color: 'rgba(255,255,255,0.12)' },
            ticks: {
              padding: 6,
              maxRotation: 0,
              font: function (c) { return { family: FONT, size: 12, weight: c.index === last ? '600' : '400' }; },
              color: function (c) { return c.index === last ? COLORS.textStrong : COLORS.text; },
            },
          },
          y: {
            suggestedMin: suggestedMin,
            suggestedMax: max > 0 ? max * 1.06 : 10000,
            border: { display: false },
            grid: { color: COLORS.grid, drawTicks: false },
            ticks: {
              padding: 8,
              maxTicksLimit: 5,
              precision: 0,
              font: { family: FONT, size: 11 },
              callback: axisInr,
            },
          },
        },
      },
    });
  }

  /** Category doughnut in gold shades. `rows` come from stats.categoryBreakdown(). */
  function categoryDoughnut(canvas, rows) {
    const empty = rows.length === 0;
    return draw(canvas, {
      type: 'doughnut',
      data: {
        labels: empty ? ['No spending yet'] : rows.map(function (r) { return r.category.label; }),
        datasets: [{
          data: empty ? [1] : rows.map(function (r) { return r.total; }),
          backgroundColor: empty ? [COLORS.track] : rows.map(function (r) { return r.category.color; }),
          hoverOffset: empty ? 0 : 4,
          borderColor: COLORS.card,
          borderWidth: empty ? 0 : 2,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '72%',
        layout: { padding: 4 },
        plugins: {
          legend: { display: false },
          tooltip: empty ? { enabled: false } : Object.assign({}, tooltipStyle, {
            callbacks: {
              title: function (items) { return items[0].label; },
              label: function (item) {
                const row = rows[item.dataIndex];
                return fmt.inr(row.total) + ' · ' + row.share + '%';
              },
            },
          }),
        },
      },
    });
  }

  /** Budget progress ring: spent vs remaining (turns coral when over budget). */
  function progressRing(canvas, spent, budget) {
    const over = budget > 0 && spent > budget;
    const remaining = Math.max(budget - spent, 0);
    const data = budget > 0 ? (over ? [1] : [spent, remaining]) : [1];
    return draw(canvas, {
      type: 'doughnut',
      data: {
        labels: over ? ['Over budget'] : ['Spent', 'Remaining'],
        datasets: [{
          data: data,
          backgroundColor: over ? [COLORS.over] : [
            function (c) {
              const area = c.chart.chartArea;
              if (!area) return COLORS.gold;
              const g = c.chart.ctx.createLinearGradient(area.left, area.top, area.right, area.bottom);
              g.addColorStop(0, '#F3CB72');
              g.addColorStop(1, '#A87A2C');
              return g;
            },
            COLORS.track,
          ],
          borderWidth: 0,
          borderRadius: over || remaining === 0 ? 0 : 20,
          hoverOffset: 0,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '82%',
        layout: { padding: 4 },
        plugins: {
          legend: { display: false },
          tooltip: Object.assign({}, tooltipStyle, {
            callbacks: {
              label: function (item) {
                if (over) return fmt.inr(spent - budget) + ' over';
                return item.dataIndex === 0 ? fmt.inr(spent) + ' spent' : fmt.inr(remaining) + ' left';
              },
            },
          }),
        },
      },
    });
  }

  // ---------- tiny SVG graphics for stat cards ----------

  let svgId = 0;

  /** Smooth gold sparkline with a soft fill underneath. */
  function sparkline(values, width, height) {
    const w = width || 96;
    const h = height || 48;
    const id = 'spk' + (++svgId);
    if (!values.length || Math.max.apply(null, values) === 0) {
      return '<svg width="' + w + '" height="' + h + '" aria-hidden="true"></svg>';
    }
    const max = Math.max.apply(null, values);
    const min = Math.min.apply(null, values);
    const range = max - min || 1;
    const pts = values.map(function (v, i) {
      return [
        (i / Math.max(values.length - 1, 1)) * (w - 6) + 3,
        h - 6 - ((v - min) / range) * (h - 14),
      ];
    });
    let d = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      const cx = (pts[i - 1][0] + pts[i][0]) / 2;
      d += ' C' + cx + ' ' + pts[i - 1][1] + ' ' + cx + ' ' + pts[i][1] + ' ' + pts[i][0] + ' ' + pts[i][1];
    }
    const area = d + ' L' + pts[pts.length - 1][0] + ' ' + h + ' L' + pts[0][0] + ' ' + h + ' Z';
    const last = pts[pts.length - 1];
    return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#E2B65F" stop-opacity="0.35"/><stop offset="1" stop-color="#E2B65F" stop-opacity="0"/>' +
      '</linearGradient></defs>' +
      '<path d="' + area + '" fill="url(#' + id + ')"/>' +
      '<path d="' + d + '" fill="none" stroke="#E2B65F" stroke-width="2" stroke-linecap="round"/>' +
      '<circle cx="' + last[0] + '" cy="' + last[1] + '" r="3" fill="#F3CB72"/>' +
      '</svg>';
  }

  /** Mini progress ring (0–100+%). */
  function miniRing(pct, size) {
    const s = size || 72;
    const r = s / 2 - 6;
    const c = 2 * Math.PI * r;
    const shown = Math.max(0, Math.min(pct, 100));
    const color = pct > 100 ? COLORS.over : 'url(#ringg)';
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 ' + s + ' ' + s + '" aria-hidden="true">' +
      '<defs><linearGradient id="ringg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F3CB72"/><stop offset="1" stop-color="#A87A2C"/></linearGradient></defs>' +
      '<circle cx="' + s / 2 + '" cy="' + s / 2 + '" r="' + r + '" fill="none" stroke="#2B2B2E" stroke-width="7"/>' +
      '<circle cx="' + s / 2 + '" cy="' + s / 2 + '" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="7" stroke-linecap="round"' +
        ' stroke-dasharray="' + (c * shown / 100) + ' ' + c + '" transform="rotate(-90 ' + s / 2 + ' ' + s / 2 + ')"/>' +
      '</svg>';
  }

  /** Mini bar set (e.g. daily spend for the last few days). */
  function miniBars(values, width, height) {
    const w = width || 64;
    const h = height || 52;
    const n = values.length || 1;
    const gap = 5;
    const bw = (w - gap * (n - 1)) / n;
    const max = Math.max.apply(null, values.concat([1]));
    return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true">' +
      values.map(function (v, i) {
        const bh = Math.max(3, (v / max) * (h - 2));
        const opacity = 0.35 + 0.65 * ((i + 1) / n);
        return '<rect x="' + (i * (bw + gap)) + '" y="' + (h - bh) + '" width="' + bw + '" height="' + bh + '" rx="1.5" fill="#D4A04A" fill-opacity="' + opacity.toFixed(2) + '"/>';
      }).join('') +
      '</svg>';
  }

  KEZA.charts = {
    available, monthlyBars, trendLine, categoryDoughnut, progressRing,
    sparkline, miniRing, miniBars,
  };
})();
