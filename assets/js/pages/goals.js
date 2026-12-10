/*
 * Savings Goals screen: create, edit and delete goals; track progress and
 * a suggested monthly amount. Goals live in KEZA.goals (keza.goals.v1) and
 * are never mixed with expenses.
 */
(function () {
  const KEZA = window.KEZA;
  const fmt = KEZA.format;

  let closeModal = null;

  function $(id) { return document.getElementById(id); }

  function statusBadge(p) {
    if (p.complete) return '<span class="inline-flex items-center gap-1 px-2 rounded-full bg-gold-400/15 border border-gold-400/30 font-body text-[11px] leading-5 text-gold-200 whitespace-nowrap"><span class="material-symbols-outlined icon-filled text-[13px]" aria-hidden="true">verified</span>Completed</span>';
    if (p.overdue) return '<span class="px-2 rounded-full bg-earth-terracotta/10 border border-earth-terracotta/30 font-body text-[11px] leading-5 text-earth-terracotta whitespace-nowrap">Target date passed</span>';
    return '';
  }

  function goalHtml(goal, today) {
    const p = KEZA.goals.progress(goal, today);
    let timeline;
    if (p.complete) timeline = 'Goal reached — ' + fmt.inr(goal.saved) + ' saved.';
    else if (!goal.targetDate) timeline = 'No target date · add one to get a monthly plan.';
    else if (p.overdue) timeline = 'Target was ' + fmt.dateLabel(goal.targetDate) + ' · ' + fmt.inr(p.remaining) + ' still to go.';
    else timeline = 'By ' + fmt.dateLabel(goal.targetDate) + ' · ' + p.monthsLeft + (p.monthsLeft === 1 ? ' month' : ' months') + ' left';

    return '<li class="k-card p-5 flex flex-col gap-4" data-id="' + goal.id + '">' +
      '<div class="flex items-start justify-between gap-3">' +
        '<div class="min-w-0">' +
          '<h2 class="font-body text-[16px] font-medium text-light-on-surface truncate">' + fmt.escapeHtml(goal.name) + '</h2>' +
          '<p class="font-body text-[12.5px] text-light-on-surface-variant mt-0.5">' + fmt.escapeHtml(timeline) + '</p>' +
        '</div>' +
        statusBadge(p) +
      '</div>' +
      '<div class="flex items-center gap-4">' +
        '<div class="relative shrink-0">' + KEZA.charts.miniRing(p.pct, 72) +
          '<span class="absolute inset-0 flex items-center justify-center font-body text-[13px] font-semibold text-gold-200 tabular-nums">' + Math.floor(p.pct) + '%</span>' +
        '</div>' +
        '<dl class="flex-1 min-w-0 grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1.5">' +
          '<dt class="font-body text-[13px] text-[#CFC9BE]">Saved</dt><dd class="font-body text-[13.5px] font-medium text-light-on-surface tabular-nums text-right whitespace-nowrap">' + fmt.inr(goal.saved) + '</dd>' +
          '<dt class="font-body text-[13px] text-[#CFC9BE]">Target</dt><dd class="font-body text-[13.5px] font-medium text-light-on-surface tabular-nums text-right whitespace-nowrap">' + fmt.inr(goal.target) + '</dd>' +
          '<dt class="font-body text-[13px] text-[#CFC9BE]">Remaining</dt><dd class="font-body text-[13.5px] font-medium tabular-nums text-right whitespace-nowrap ' + (p.complete ? 'text-gold-200' : 'text-light-on-surface') + '">' + fmt.inr(p.remaining) + '</dd>' +
        '</dl>' +
      '</div>' +
      (p.monthly !== null
        ? '<p class="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-gold-800/70 to-gold-800/20 border border-gold-400/10 font-body text-[13px] text-gold-200"><span class="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">event_available</span><span>Set aside <strong class="font-semibold tabular-nums">' + fmt.inr(Math.ceil(p.monthly)) + '</strong> a month to reach it on time.</span></p>'
        : '') +
      '<div class="flex items-center justify-end gap-1.5 pt-2.5 border-t border-white/[0.06]">' +
        '<button type="button" data-edit class="btn-ghost inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full font-label text-[12.5px] whitespace-nowrap"><span class="material-symbols-outlined text-[16px] text-gold-300" aria-hidden="true">edit</span>' + (p.complete ? 'Edit' : 'Update') + '</button>' +
        '<button type="button" data-delete class="w-8 h-8 rounded-full flex items-center justify-center text-light-outline hover:bg-light-error-container hover:text-light-error transition-colors" aria-label="Delete ' + fmt.escapeHtml(goal.name) + '"><span class="material-symbols-outlined text-[18px]" aria-hidden="true">delete_outline</span></button>' +
      '</div>' +
    '</li>';
  }

  function render() {
    const today = new Date();
    const goals = KEZA.goals.getAll();
    const has = goals.length > 0;

    $('goals-list').innerHTML = goals.map(function (g) { return goalHtml(g, today); }).join('');
    $('goals-list').classList.toggle('hidden', !has);
    $('goals-empty').classList.toggle('hidden', has);
    $('goals-empty').classList.toggle('flex', !has);
    $('goals-summary').classList.toggle('hidden', !has);
    $('goals-summary').classList.toggle('grid', has);
    if (!has) return;

    let saved = 0;
    let remaining = 0;
    let monthly = 0;
    let planned = 0;
    let undated = 0;
    goals.forEach(function (g) {
      const p = KEZA.goals.progress(g, today);
      saved += Math.min(g.saved, g.target);
      remaining += p.remaining;
      if (p.monthly !== null) { monthly += Math.ceil(p.monthly); planned++; }
      else if (!p.complete && !g.targetDate) undated++;
    });
    $('sum-saved').textContent = fmt.inr(saved);
    $('sum-remaining').textContent = fmt.inr(remaining);
    $('sum-monthly').textContent = planned ? fmt.inr(monthly) : '—';
    $('sum-monthly-note').textContent = planned
      ? 'across ' + planned + (planned === 1 ? ' dated goal' : ' dated goals') + (undated ? ' · ' + undated + ' without a date' : '')
      : 'Add target dates to get a plan';
  }

  // ---------------- form ----------------

  function openForm(goal, preset) {
    const form = $('goal-form');
    form.reset();
    KEZA.shell.showErrors(form, {});
    $('goal-modal-title').textContent = goal ? 'Edit goal' : 'New goal';
    form.elements.id.value = goal ? goal.id : '';
    form.elements.name.value = goal ? goal.name : (preset ? preset.name : '');
    form.elements.target.value = goal ? goal.target : (preset ? preset.target : '');
    form.elements.saved.value = goal ? goal.saved : '';
    form.elements.targetDate.value = goal && goal.targetDate ? goal.targetDate : '';
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    form.elements.targetDate.min = fmt.toISODate(tomorrow);
    closeModal = KEZA.shell.openModal($('goal-modal'));
    (goal ? form.elements.saved : preset ? form.elements.saved : form.elements.name).focus();
  }

  function close() {
    if (closeModal) { closeModal(); closeModal = null; }
  }

  document.addEventListener('DOMContentLoaded', function () {
    const form = $('goal-form');
    $('new-goal-btn').addEventListener('click', function () { openForm(null); });
    $('goal-close').addEventListener('click', close);
    $('goal-cancel').addEventListener('click', close);

    $('goal-examples').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-example]');
      if (!btn) return;
      const parts = btn.getAttribute('data-example').split('|');
      openForm(null, { name: parts[0], target: parts[1] });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const f = form.elements;
      const input = { name: f.name.value, target: f.target.value, saved: f.saved.value, targetDate: f.targetDate.value };
      const result = f.id.value ? KEZA.goals.update(f.id.value, input) : KEZA.goals.add(input);
      if (!result.ok) {
        KEZA.shell.showErrors(form, result.errors);
        return;
      }
      close();
      const p = KEZA.goals.progress(result.goal, new Date());
      KEZA.shell.toast(p.complete ? 'Goal “' + result.goal.name + '” reached!' : (f.id.value ? 'Updated “' : 'Created “') + result.goal.name + '”.');
    });
    form.addEventListener('input', function (e) {
      const msg = form.querySelector('[data-error-for="' + e.target.name + '"]');
      if (msg) { msg.textContent = ''; msg.classList.add('hidden'); }
    });

    $('goals-list').addEventListener('click', function (e) {
      const card = e.target.closest('[data-id]');
      if (!card) return;
      const id = card.getAttribute('data-id');
      if (e.target.closest('[data-edit]')) openForm(KEZA.goals.get(id));
      if (e.target.closest('[data-delete]')) {
        const removed = KEZA.goals.remove(id);
        if (removed) {
          KEZA.shell.toast('Deleted goal “' + removed.name + '”.', {
            actionLabel: 'Undo', onAction: function () { KEZA.goals.restore(removed); },
          });
        }
      }
    });

    KEZA.store.subscribe(render);
    render();
  });
})();
