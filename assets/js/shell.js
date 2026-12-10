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

  const NAV = [
    { id: 'overview', label: 'Overview', icon: 'dashboard', href: 'index.html' },
    { id: 'transactions', label: 'Transactions', icon: 'receipt_long', href: 'transactions.html' },
    { id: 'analytics', label: 'Analytics', icon: 'bar_chart', href: 'analytics.html' },
    { id: 'categories', label: 'Categories', icon: 'category', soon: true },
    { id: 'settings', label: 'Settings', icon: 'settings', soon: true },
  ];

  const LINK_BASE = 'flex items-center gap-gutter-md px-gutter-md py-2.5 rounded-DEFAULT font-label text-label-lg';
  const LINK_IDLE = LINK_BASE + ' text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary';
  const LINK_ACTIVE = 'relative ' + LINK_BASE + ' bg-light-surface-container text-light-primary';

  function navItem(item, active) {
    if (item.soon) {
      return '<li><span aria-disabled="true" title="Coming soon" class="' + LINK_BASE + ' text-light-outline cursor-not-allowed">' +
        '<span class="material-symbols-outlined text-[20px]" aria-hidden="true">' + item.icon + '</span>' +
        '<span data-design-text-token="label-lg" class="flex-1">' + item.label + '</span>' +
        '<span data-design-text-token="label-sm" class="font-label text-label-sm text-light-outline">Soon</span>' +
        '</span></li>';
    }
    if (item.id === active) {
      return '<li><a href="' + item.href + '" aria-current="page" class="' + LINK_ACTIVE + '">' +
        '<span class="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-light-primary" aria-hidden="true"></span>' +
        '<span class="material-symbols-outlined icon-filled text-[20px]" aria-hidden="true">' + item.icon + '</span>' +
        '<span data-design-text-token="label-lg">' + item.label + '</span></a></li>';
    }
    return '<li><a href="' + item.href + '" class="' + LINK_IDLE + '">' +
      '<span class="material-symbols-outlined text-[20px]" aria-hidden="true">' + item.icon + '</span>' +
      '<span data-design-text-token="label-lg">' + item.label + '</span></a></li>';
  }

  /** Renders the sidebar into <div id="app-sidebar-slot" data-active="…">. */
  function renderSidebar() {
    const slot = document.getElementById('app-sidebar-slot');
    if (!slot) return;
    const active = slot.getAttribute('data-active');

    slot.outerHTML =
      '<div id="sidebar-backdrop" class="fixed inset-0 bg-darker-forest/40 z-30 hidden lg:hidden" aria-hidden="true"></div>' +
      '<aside id="app-sidebar" aria-label="Primary navigation" class="fixed inset-y-0 left-0 z-40 w-64 bg-light-surface-container-lowest border-r border-light-outline-variant flex flex-col justify-between p-gutter-lg overflow-y-auto transform -translate-x-full lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 transition-transform duration-surface-enter ease-surface-enter">' +
        '<div class="flex flex-col gap-gutter-xl">' +
          '<div class="flex items-start justify-between gap-gutter-sm px-gutter-sm pt-gutter-xs">' +
            '<div>' +
              '<a href="index.html" class="inline-block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary rounded-sm">' +
                '<span data-design-text-token="headline-lg" class="font-display text-headline-lg tracking-wide text-light-primary">KEZA</span>' +
              '</a>' +
              '<p data-design-text-token="label-md" class="font-label text-label-md text-light-on-surface-variant mt-1">A clearer relationship with money.</p>' +
            '</div>' +
            '<button id="close-sidebar-btn" type="button" aria-label="Close navigation menu" class="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-DEFAULT text-light-on-surface-variant hover:bg-light-surface-container">' +
              '<span class="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>' +
            '</button>' +
          '</div>' +
          '<nav aria-label="Main menu"><ul class="flex flex-col gap-gutter-xs">' +
            NAV.map(function (item) { return navItem(item, active); }).join('') +
          '</ul></nav>' +
        '</div>' +
        '<div class="flex flex-col gap-gutter-sm">' +
          '<button id="sample-data-btn" type="button" class="self-start mx-gutter-sm inline-flex items-center gap-1.5 font-label text-label-md text-light-on-surface-variant hover:text-light-primary rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-state-change">' +
            '<span class="material-symbols-outlined text-[16px]" aria-hidden="true">dataset</span>' +
            '<span id="sample-data-label" data-design-text-token="label-md"></span>' +
          '</button>' +
          '<div class="pt-gutter-lg border-t border-light-outline-variant">' +
            '<div class="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded-DEFAULT">' +
              '<div class="flex items-center gap-gutter-md min-w-0">' +
                '<span class="w-10 h-10 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center font-label text-label-lg shrink-0" aria-hidden="true">AM</span>' +
                '<div class="min-w-0">' +
                  '<p data-design-text-token="title-md" class="font-title text-title-md text-light-on-surface">Alex Mehta</p>' +
                  '<p data-design-text-token="label-md" class="font-label text-label-md text-light-on-surface-variant">Personal Ledger</p>' +
                '</div>' +
              '</div>' +
              '<span class="material-symbols-outlined text-[18px] text-light-outline shrink-0" aria-hidden="true">unfold_more</span>' +
            '</div>' +
          '</div>' +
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

    // Sample data: clear (with Undo) or load it again.
    const sampleBtn = document.getElementById('sample-data-btn');
    sampleBtn.addEventListener('click', function () {
      if (KEZA.store.hasSampleData()) {
        const removed = KEZA.store.clearSampleData();
        toast('Sample data cleared (' + removed.length + ' entries).', {
          actionLabel: 'Undo',
          onAction: function () { KEZA.store.restore(removed); },
        });
      } else {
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
    el.className = 'keza-toast fixed bottom-gutter-lg left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-32px)] max-w-md flex items-center justify-between gap-gutter-md px-gutter-md py-3 rounded-DEFAULT bg-darker-forest text-light-on-primary shadow-lg';
    el.innerHTML =
      '<div class="flex items-center gap-gutter-sm min-w-0">' +
        '<span class="material-symbols-outlined text-[18px] text-soft-sage shrink-0" aria-hidden="true">check_circle</span>' +
        '<p data-design-text-token="body-sm" class="font-body text-body-sm toast-text"></p>' +
      '</div>';
    el.querySelector('.toast-text').textContent = message;

    if (opts.actionLabel && opts.onAction) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'shrink-0 px-3 py-1.5 rounded-sm font-label text-label-lg text-soft-sage hover:bg-deep-forest hover:text-light-on-primary transition-colors duration-state-change';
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

  KEZA.shell = { renderSidebar, toast, setFlash, showFlash, openModal, categoryOptions, showErrors };

  document.addEventListener('DOMContentLoaded', function () {
    renderSidebar();
    showFlash();
  });
})();
