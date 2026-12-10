/*
 * charts.js — Chart.js wrappers styled to match the Stitch charts
 * (forest/sage palette, Commissioner labels, dashed gridlines).
 * If Chart.js fails to load (e.g. offline) the chart area shows a note
 * instead and the rest of the screen still works.
 */
(function () {
  const KEZA = (window.KEZA = window.KEZA || {});
  const fmt = KEZA.format;

  const COLORS = {
    forest: '#193D32',
    darker: '#102B24',
    mid: '#5A7E71',
    sage: '#B7C7B2',
    divider: '#DEE4DB',
    text: '#424842',
    empty: '#EDF2E9',
  };
  const FONT = 'Commissioner, sans-serif';

  function available() {
    return typeof window.Chart !== 'undefined';
  }

  if (available()) {
    Chart.defaults.font.family = FONT;
    Chart.defaults.font.size = 12;
    Chart.defaults.color = COLORS.text;
  }

  const tooltipStyle = {
    backgroundColor: COLORS.darker,
    titleColor: '#B7C7B2',
    bodyColor: '#FFFFFF',
    titleFont: { family: FONT, size: 11, weight: '500' },
    bodyFont: { family: FONT, size: 13, weight: '600' },
    padding: 10,
    cornerRadius: 10,
    displayColors: false,
    caretSize: 5,
  };

  /** Show a friendly note when Chart.js is unavailable. */
  function showUnavailable(canvas) {
    const box = canvas.parentElement;
    if (box.querySelector('.chart-unavailable')) return;
    canvas.style.display = 'none';
    const note = document.createElement('p');
    note.className = 'chart-unavailable h-full flex items-center justify-center text-center font-body text-body-sm text-light-on-surface-variant';
    note.textContent = 'Charts need an internet connection to load.';
    box.appendChild(note);
  }

  /** Create (or replace) the chart on a canvas. */
  function draw(canvas, config) {
    if (!canvas) return null;
    if (!available()) { showUnavailable(canvas); return null; }
    const existing = Chart.getChart(canvas);
    if (existing) existing.destroy();
    return new Chart(canvas, config);
  }

  /**
   * Small plugin that writes value labels above bars / points
   * (Chart.js has no built-in data labels).
   * options: { indexes: 'all' | number[], activeIndex, format }
   */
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
        ctx.fillStyle = active ? COLORS.forest : COLORS.text;
        const offset = chart.config.type === 'bar' ? 6 : 10;
        ctx.fillText(opts.format(data[i]), el.x, el.y - offset);
      });
      ctx.restore();
    },
  };

  /** Overview: six-month bar chart, current month highlighted. */
  function monthlyBars(canvas, labels, values, activeIndex) {
    const isActive = function (i) { return i === activeIndex; };
    return draw(canvas, {
      type: 'bar',
      plugins: [valueLabels],
      data: {
        labels: labels,
        datasets: [{
          data: values,
          backgroundColor: values.map(function (_v, i) { return isActive(i) ? COLORS.forest : COLORS.sage; }),
          hoverBackgroundColor: values.map(function (_v, i) { return isActive(i) ? COLORS.darker : COLORS.mid; }),
          borderRadius: { topLeft: 6, topRight: 6 },
          borderSkipped: 'bottom',
          maxBarThickness: 44,
          categoryPercentage: 0.72,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 24 } },
        plugins: {
          legend: { display: false },
          tooltip: Object.assign({}, tooltipStyle, {
            callbacks: {
              title: function (items) { return items[0].label; },
              label: function (item) { return fmt.inr(item.raw); },
            },
          }),
          kezaValueLabels: { enabled: true, only: activeIndex, activeIndex: activeIndex, format: fmt.inr },
        },
        scales: {
          x: {
            grid: { display: false },
            border: { color: COLORS.divider },
            ticks: {
              font: { family: FONT, size: 12, weight: '500' },
              color: function (c) { return c.index === activeIndex ? COLORS.forest : COLORS.text; },
            },
          },
          y: {
            beginAtZero: true,
            grace: '8%',
            border: { display: false, dash: [4, 4] },
            grid: { color: COLORS.divider, drawTicks: false },
            ticks: { display: false, maxTicksLimit: 4 },
          },
        },
      },
    });
  }

  /** Analytics: six-month area/line trend with labelled points. */
  function trendLine(canvas, labels, values) {
    const last = values.length - 1;
    const nonZero = values.filter(function (v) { return v > 0; });
    const min = nonZero.length ? Math.min.apply(null, nonZero) : 0;
    const max = Math.max.apply(null, values.concat([0]));
    const step = 5000;
    const suggestedMin = Math.max(0, Math.floor((min * 0.85) / step) * step);

    return draw(canvas, {
      type: 'line',
      plugins: [valueLabels],
      data: {
        labels: labels,
        datasets: [{
          data: values,
          fill: 'origin',
          backgroundColor: 'rgba(183, 199, 178, 0.28)',
          borderColor: COLORS.forest,
          borderWidth: 2.5,
          tension: 0,
          pointRadius: values.map(function (_v, i) { return i === last ? 6 : 4.5; }),
          pointHoverRadius: values.map(function (_v, i) { return i === last ? 7 : 6; }),
          pointBackgroundColor: values.map(function (_v, i) { return i === last ? COLORS.forest : '#FFFFFF'; }),
          pointBorderColor: values.map(function (_v, i) { return i === last ? '#FFFFFF' : COLORS.forest; }),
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
            border: { color: COLORS.divider },
            ticks: {
              font: function (c) { return { family: FONT, size: 12, weight: c.index === last ? '600' : '400' }; },
              color: function (c) { return c.index === last ? COLORS.forest : COLORS.text; },
            },
          },
          y: {
            suggestedMin: suggestedMin,
            suggestedMax: max * 1.04,
            border: { display: false, dash: [4, 4] },
            grid: { color: COLORS.divider, drawTicks: false },
            ticks: {
              padding: 8,
              maxTicksLimit: 4,
              font: { family: FONT, size: 11 },
              callback: function (v) { return fmt.inrShort(v); },
            },
          },
        },
      },
    });
  }

  /** Category doughnut. `rows` come from stats.categoryBreakdown(). */
  function categoryDoughnut(canvas, rows) {
    const empty = rows.length === 0;
    return draw(canvas, {
      type: 'doughnut',
      data: {
        labels: empty ? ['No spending yet'] : rows.map(function (r) { return r.category.label; }),
        datasets: [{
          data: empty ? [1] : rows.map(function (r) { return r.total; }),
          backgroundColor: empty ? [COLORS.empty] : rows.map(function (r) { return r.category.color; }),
          hoverOffset: empty ? 0 : 4,
          borderWidth: 0,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '71%',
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

  KEZA.charts = { available, monthlyBars, trendLine, categoryDoughnut };
})();
