/*
 * shell.js — the parts shared by every screen:
 *   • the sidebar (built once here, identical on every page)
 *   • the mobile menu
 *   • toast messages with an optional Undo button
 *   • "flash" messages that survive a page change (e.g. after saving)
 *   • simple modal open/close helpers
 */
(function () {
  const KEZA = (window.KEZA = window.KEZA || {});
  const FLASH_KEY = 'keza.flash';

  /** The person this ledger belongs to (from the demo session, see auth.js). */
  const session = KEZA.auth && KEZA.auth.getSession();
  const PROFILE = {
    name: (session && session.name) || 'Tabitha',
    initials: (session && session.initials) || 'TS',
  };

  const NAV = [
    { id: 'overview', label: 'Overview', icon: 'home', href: 'index.html' },
    { id: 'transactions', label: 'Transactions', icon: 'tune', href: 'transactions.html' },
    { id: 'analytics', label: 'Analytics', icon: 'bar_chart', href: 'analytics.html' },
    { id: 'intelligence', label: 'Intelligence', icon: 'auto_awesome', href: 'intelligence.html' },
    { id: 'goals', label: 'Savings Goals', icon: 'savings', href: 'goals.html' },
    { id: 'categories', label: 'Categories', icon: 'grid_view', href: 'categories.html' },
    { id: 'settings', label: 'Settings', icon: 'settings', href: 'settings.html' },
  ];

  const LINK_BASE = 'flex items-center gap-3 px-4 py-2.5 rounded-full font-label text-[14px] leading-5 whitespace-nowrap';
  const LINK_IDLE = LINK_BASE + ' text-light-on-surface-variant hover:bg-white/[0.04] hover:text-light-on-surface transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary';
  const LINK_ACTIVE = LINK_BASE + ' btn-gold font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-200';

  function navItem(item, active) {
    if (item.id === active) {
      return '<li><a href="' + item.href + '" aria-current="page" class="' + LINK_ACTIVE + '">' +
        '<span class="material-symbols-outlined icon-filled text-[20px]" aria-hidden="true">' + item.icon + '</span>' +
        '<span>' + item.label + '</span></a></li>';
    }
    return '<li><a href="' + item.href + '" class="' + LINK_IDLE + '">' +
      '<span class="material-symbols-outlined text-[20px]" aria-hidden="true">' + item.icon + '</span>' +
      '<span>' + item.label + '</span></a></li>';
  }

  /** Renders the sidebar into <div id="app-sidebar-slot" data-active="…">. */
  function renderSidebar() {
    const slot = document.getElementById('app-sidebar-slot');
    if (!slot) return;
    const active = slot.getAttribute('data-active');

    slot.outerHTML =
      '<div id="sidebar-backdrop" class="fixed inset-0 bg-black/70 backdrop-blur-sm z-30 hidden lg:hidden" aria-hidden="true"></div>' +
      '<aside id="app-sidebar" aria-label="Primary navigation" class="k-card fixed inset-y-0 left-0 z-40 w-[232px] !rounded-none lg:!rounded-[22px] flex flex-col justify-between px-3 py-6 overflow-y-auto transform -translate-x-full lg:translate-x-0 lg:sticky lg:top-3 lg:m-3 lg:mr-0 lg:h-[calc(100vh-24px)] lg:shrink-0 transition-transform duration-surface-enter ease-surface-enter">' +
        '<div class="flex flex-col gap-6">' +
          '<div class="flex items-start justify-between gap-gutter-sm px-4">' +
            '<div>' +
              '<a href="index.html" class="inline-block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-light-primary rounded-sm">' +
                '<span class="font-brand text-[30px] leading-none tracking-[0.08em] text-gold-gradient font-medium">KEZA</span>' +
              '</a>' +
              '<p class="font-body text-[12.5px] text-light-on-surface-variant mt-1.5 whitespace-nowrap">Wealth, with intention.</p>' +
            '</div>' +
            '<button id="close-sidebar-btn" type="button" aria-label="Close navigation menu" class="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-full text-light-on-surface-variant hover:bg-white/[0.06]">' +
              '<span class="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>' +
            '</button>' +
          '</div>' +

          // Profile beneath the branding
          '<div class="flex flex-col items-center text-center gap-3">' +
            '<span class="w-[76px] h-[76px] rounded-full p-[2.5px] bg-gradient-to-b from-gold-300 via-gold-600 to-gold-800 shadow-gold" aria-hidden="true">' +
              '<span class="w-full h-full rounded-full bg-gradient-to-b from-ink-700 to-ink-900 flex items-center justify-center font-display text-[28px] font-semibold text-gold-200">' + PROFILE.initials + '</span>' +
            '</span>' +
            '<div>' +
              '<p class="font-body text-[13px] text-light-on-surface-variant">Welcome back,</p>' +
              '<p class="font-body text-[17px] font-medium text-light-on-surface">' + PROFILE.name + '</p>' +
            '</div>' +
          '</div>' +

          '<nav aria-label="Main menu"><ul class="flex flex-col gap-1">' +
            NAV.map(function (item) { return navItem(item, active); }).join('') +
          '</ul></nav>' +
        '</div>' +

        '<div class="pt-4 mt-6 border-t border-white/[0.06]">' +
          '<button id="sample-data-btn" type="button" class="w-full flex items-center gap-3 px-4 py-2.5 rounded-full font-label text-[14px] whitespace-nowrap text-light-on-surface-variant hover:bg-white/[0.04] hover:text-light-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-state-change">' +
            '<span class="material-symbols-outlined text-[20px]" aria-hidden="true">database</span>' +
            '<span id="sample-data-label"></span>' +
          '</button>' +
          '<button id="logout-btn" type="button" class="w-full flex items-center gap-3 px-4 py-2.5 rounded-full font-label text-[14px] whitespace-nowrap text-light-on-surface-variant hover:bg-white/[0.04] hover:text-light-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-state-change">' +
            '<span class="material-symbols-outlined text-[20px]" aria-hidden="true">logout</span>' +
            '<span>Log out</span>' +
          '</button>' +
        '</div>' +
      '</aside>';

    wireSidebar();
  }

  function wireSidebar() {
    const sidebar = document.getElementById('app-sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    const openBtn = document.getElementById('open-sidebar-btn');
    const closeBtn = document.getElementById('close-sidebar-btn');

    function open() {
      sidebar.classList.remove('-translate-x-full');
      backdrop.classList.remove('hidden');
      document.body.classList.add('no-scroll');
    }
    function close() {
      sidebar.classList.add('-translate-x-full');
      backdrop.classList.add('hidden');
      document.body.classList.remove('no-scroll');
    }

    if (openBtn) openBtn.addEventListener('click', open);
    if (closeBtn) closeBtn.addEventListener('click', close);
    backdrop.addEventListener('click', close);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !backdrop.classList.contains('hidden')) close();
    });

    // Log out: clears only the demo session (all financial data stays).
    document.getElementById('logout-btn').addEventListener('click', function () {
      if (KEZA.auth) KEZA.auth.logout();
    });

    // Sample data: clear (after confirmation, with Undo) or load it again.
    const sampleBtn = document.getElementById('sample-data-btn');
    sampleBtn.addEventListener('click', function () {
      if (KEZA.store.hasSampleData()) confirmClearSample();
      else {
        KEZA.store.loadSampleData();
        toast('Sample data loaded.');
      }
    });
    updateSampleButton();
    KEZA.store.subscribe(updateSampleButton);
  }

  function updateSampleButton() {
    const label = document.getElementById('sample-data-label');
    if (label) label.textContent = KEZA.store.hasSampleData() ? 'Clear sample data' : 'Load sample data';
  }

  // ---------- confirmation dialog ----------

  /**
   * Shared confirm dialog in the KEZA style (window.confirm is avoided).
   * confirmDialog({ title, text, confirmLabel, onConfirm })
   */
  function confirmDialog(opts) {
    let modal = document.getElementById('confirm-modal');
    if (modal) modal.remove();
    modal = document.createElement('div');
    modal.id = 'confirm-modal';
    modal.className = 'fixed inset-0 z-50 hidden items-center justify-center p-4 bg-black/70 backdrop-blur-sm';
    modal.setAttribute('role', 'alertdialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'confirm-title');
    modal.setAttribute('aria-describedby', 'confirm-text');
    modal.innerHTML =
      '<div class="k-card w-full max-w-sm p-5 md:p-6 flex flex-col gap-4">' +
        '<div class="flex items-start gap-3">' +
          '<span class="w-10 h-10 rounded-full flex items-center justify-center shrink-0 bg-earth-terracotta/15 text-earth-terracotta" aria-hidden="true">' +
            '<span class="material-symbols-outlined text-[20px]">delete_sweep</span>' +
          '</span>' +
          '<div class="min-w-0">' +
            '<h2 id="confirm-title" class="font-body text-title-lg text-light-on-surface"></h2>' +
            '<p id="confirm-text" class="font-body text-[13.5px] text-light-on-surface-variant mt-1"></p>' +
          '</div>' +
        '</div>' +
        '<div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">' +
          '<button id="confirm-cancel" type="button" class="btn-ghost px-5 py-2.5 rounded-full font-label text-[14px]">Cancel</button>' +
          '<button id="confirm-ok" type="button" class="px-5 py-2.5 rounded-full font-label text-[14px] font-semibold bg-earth-terracotta text-ink-900 hover:brightness-110 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-earth-terracotta"></button>' +
        '</div>' +
      '</div>';
    modal.querySelector('#confirm-title').textContent = opts.title;
    modal.querySelector('#confirm-text').textContent = opts.text;
    modal.querySelector('#confirm-ok').textContent = opts.confirmLabel || 'Confirm';
    document.body.appendChild(modal);

    const close = openModal(modal);
    modal.querySelector('#confirm-cancel').focus();
    modal.querySelector('#confirm-cancel').addEventListener('click', close);
    modal.querySelector('#confirm-ok').addEventListener('click', function () {
      close();
      opts.onConfirm();
    });
  }

  /** Asks first, then removes demo entries (your own are kept) with Undo. */
  function confirmClearSample() {
    const sample = KEZA.store.sampleCount();
    const own = KEZA.store.getAll().length - sample;
    confirmDialog({
      title: 'Clear sample data?',
      text: 'This removes ' + sample + ' sample ' + (sample === 1 ? 'entry' : 'entries') + '. Your own ' +
        own + (own === 1 ? ' expense is' : ' expenses are') + ' kept.',
      confirmLabel: 'Clear sample data',
      onConfirm: function () {
        const removed = KEZA.store.clearSampleData();
        toast('Sample data cleared (' + removed.length + ' entries).', {
          actionLabel: 'Undo',
          onAction: function () { KEZA.store.restore(removed); },
        });
      },
    });
  }

  // ---------- toast ----------

  let toastTimer = null;

  /** toast('Deleted', { actionLabel: 'Undo', onAction: fn, duration: 6000 }) */
  function toast(message, options) {
    const opts = options || {};
    let el = document.getElementById('keza-toast');
    if (el) el.remove();
    clearTimeout(toastTimer);

    el = document.createElement('div');
    el.id = 'keza-toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.className = 'keza-toast fixed bottom-gutter-lg left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-32px)] max-w-md flex items-center justify-between gap-gutter-md px-gutter-md py-3 rounded-2xl bg-ink-700 border border-gold-400/30 text-light-on-surface shadow-[0_20px_40px_-12px_rgba(0,0,0,0.8)]';
    el.innerHTML =
      '<div class="flex items-center gap-gutter-sm min-w-0">' +
        '<span class="material-symbols-outlined icon-filled text-[18px] text-gold-300 shrink-0" aria-hidden="true">check_circle</span>' +
        '<p class="font-body text-body-sm toast-text"></p>' +
      '</div>';
    el.querySelector('.toast-text').textContent = message;

    if (opts.actionLabel && opts.onAction) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'shrink-0 px-3 py-1.5 rounded-full font-label text-label-lg text-gold-300 hover:bg-gold-400/10 transition-colors duration-state-change';
      btn.textContent = opts.actionLabel;
      btn.addEventListener('click', function () {
        opts.onAction();
        el.remove();
      });
      el.appendChild(btn);
    }

    document.body.appendChild(el);
    toastTimer = setTimeout(function () { el.remove(); }, opts.duration || (opts.actionLabel ? 6000 : 3500));
  }

  /** Store a message to show on the next page that loads. */
  function setFlash(message) {
    try { sessionStorage.setItem(FLASH_KEY, message); } catch (e) { /* ignore */ }
  }

  function showFlash() {
    try {
      const message = sessionStorage.getItem(FLASH_KEY);
      if (message) {
        sessionStorage.removeItem(FLASH_KEY);
        toast(message);
      }
    } catch (e) { /* ignore */ }
  }

  // ---------- modals ----------

  /** Open a modal (element with `hidden` + flex layout). Esc / backdrop close it. */
  function openModal(modal, onClose) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.body.classList.add('no-scroll');
    const first = modal.querySelector('input:not([type=hidden]), select, textarea, button');
    if (first) first.focus();

    function close() {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      document.body.classList.remove('no-scroll');
      document.removeEventListener('keydown', onKey);
      modal.removeEventListener('mousedown', onBackdrop);
      if (onClose) onClose();
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    function onBackdrop(e) { if (e.target === modal) close(); }

    document.addEventListener('keydown', onKey);
    modal.addEventListener('mousedown', onBackdrop);
    return close;
  }

  /** <option>s for every category (used by filters and the edit modal). */
  function categoryOptions(includeAll) {
    const opts = includeAll ? ['<option value="all">All categories</option>'] : [];
    KEZA.CATEGORIES.forEach(function (c) {
      opts.push('<option value="' + c.id + '">' + KEZA.format.escapeHtml(c.label) + '</option>');
    });
    return opts.join('');
  }

  /** Shows/clears inline error text under form fields: <p data-error-for="amount">. */
  function showErrors(form, errors) {
    form.querySelectorAll('[data-error-for]').forEach(function (p) {
      const msg = errors[p.getAttribute('data-error-for')];
      p.textContent = msg || '';
      p.classList.toggle('hidden', !msg);
    });
    const firstField = Object.keys(errors)[0];
    if (firstField) {
      const input = form.querySelector('[name="' + firstField + '"]');
      if (input) input.focus();
    }
  }

  KEZA.PROFILE = PROFILE;
  KEZA.shell = { renderSidebar, confirmDialog, confirmClearSample, toast, setFlash, showFlash, openModal, categoryOptions, showErrors };

  document.addEventListener('DOMContentLoaded', function () {
    renderSidebar();
    showFlash();
  });
})();
