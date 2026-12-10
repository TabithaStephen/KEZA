/*
 * Settings screen: monthly budget (saved via KEZA.store.updateSettings),
 * currency information, and sample data with a confirmation step.
 */
(function () {
  const KEZA = window.KEZA;
  const fmt = KEZA.format;
  const stats = KEZA.stats;

  function $(id) { return document.getElementById(id); }

  /** Usage summary for the current month against a budget. */
  function renderUsage(budget) {
    const today = new Date();
    const key = stats.monthKey(today);
    const spent = stats.total(stats.inMonth(KEZA.store.getAll(), key));
    const left = budget - spent;
    const pct = budget > 0 ? (spent / budget) * 100 : 0;

    $('budget-ring').innerHTML = KEZA.charts.miniRing(pct, 76);
    $('usage-month').textContent = 'Spent in ' + fmt.monthLabel(key, 'short');
    $('usage-spent').textContent = fmt.inr(spent) + ' · ' + Math.round(pct) + '%';
    $('usage-budget').textContent = fmt.inr(budget);
    $('usage-left-label').textContent = left >= 0 ? 'Remaining' : 'Over budget';
    $('usage-left').textContent = fmt.inr(Math.abs(left));
    $('usage-left').classList.toggle('text-gold-200', left >= 0);
    $('usage-left').classList.toggle('text-earth-terracotta', left < 0);
  }

  /** Live hint under the input while typing a new budget. */
  function renderPreview() {
    const saved = KEZA.store.getSettings().monthlyBudget;
    const value = Math.round(Number($('budget-input').value));
    const preview = $('budget-preview');
    if (!value || value === saved) {
      preview.textContent = 'Saved budget: ' + fmt.inr(saved) + ' per month.';
      return;
    }
    const spent = stats.total(stats.inMonth(KEZA.store.getAll(), stats.monthKey(new Date())));
    preview.textContent = 'New budget ' + fmt.inr(value) + ' → ' +
      (value > 0 ? Math.round((spent / value) * 100) + '% used this month' : '') + ' (not saved yet).';
  }

  function renderData() {
    const sample = KEZA.store.sampleCount();
    const own = KEZA.store.getAll().length - sample;
    $('data-own').textContent = own + (own === 1 ? ' entry' : ' entries');
    $('data-sample').textContent = sample + (sample === 1 ? ' entry' : ' entries');
    const goals = KEZA.goals.getAll().length;
    $('data-goals').textContent = goals + (goals === 1 ? ' goal' : ' goals');
    $('clear-sample-btn').classList.toggle('hidden', sample === 0);
    $('clear-sample-btn').classList.toggle('inline-flex', sample > 0);
    $('load-sample-btn').classList.toggle('hidden', sample > 0);
    $('load-sample-btn').classList.toggle('inline-flex', sample === 0);
  }

  function render() {
    const budget = KEZA.store.getSettings().monthlyBudget;
    const input = $('budget-input');
    if (document.activeElement !== input) input.value = budget;
    renderUsage(budget);
    renderPreview();
    renderData();
  }

  document.addEventListener('DOMContentLoaded', function () {
    $('currency-example').textContent = fmt.inr(123456.5);

    const form = $('budget-form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const result = KEZA.store.updateSettings({ monthlyBudget: $('budget-input').value });
      if (!result.ok) {
        KEZA.shell.showErrors(form, result.errors);
        return;
      }
      KEZA.shell.showErrors(form, {});
      $('budget-input').blur();
      KEZA.shell.toast('Monthly budget set to ' + fmt.inr(result.settings.monthlyBudget) + '.');
    });
    $('budget-input').addEventListener('input', function () {
      KEZA.shell.showErrors(form, {});
      renderPreview();
    });

    // Clear sample data — shared confirmation dialog, then Undo.
    $('clear-sample-btn').addEventListener('click', KEZA.shell.confirmClearSample);
    $('load-sample-btn').addEventListener('click', function () {
      KEZA.store.loadSampleData();
      KEZA.shell.toast('Sample data loaded.');
    });

    KEZA.store.subscribe(render);
    render();
  });
})();
