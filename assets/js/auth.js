/*
 * auth.js — KEZA demo authentication (single, central place).
 *
 * ⚠ DEMONSTRATION ONLY. Credentials live in this file and the session is a
 * flag in browser storage. This gates the UI for a demo; it does NOT protect
 * financial data from anyone with access to this browser or its storage.
 *
 *  • Change the demo account in DEMO_ACCOUNT below — nowhere else.
 *  • Session key: keza.session.v1
 *      "Remember me" on  → localStorage   (kept for 30 days, survives restarts)
 *      "Remember me" off → sessionStorage (kept until the tab/browser closes)
 *    Either way a refresh keeps you signed in.
 *  • Signing out removes ONLY the session key — expenses, budget, goals and
 *    preferences are never touched.
 *
 * Loaded first in <head> on every page. Pages are protected by default;
 * login.html opts out with <html data-auth="public">.
 */
(function () {
  const KEZA = (window.KEZA = window.KEZA || {});

  // ---- The one configurable demo account ----
  const DEMO_ACCOUNT = {
    email: 'demo@keza.app',
    username: 'demo',
    password: 'Keza@2026',
    name: 'Tabitha',
    initials: 'TS',
  };

  const SESSION_KEY = 'keza.session.v1';
  const REMEMBER_DAYS = 30;
  const LOGIN_PAGE = 'login.html';
  const HOME_PAGE = 'index.html';

  function storages() {
    const list = [];
    try { list.push(window.localStorage); } catch (e) { /* storage blocked */ }
    try { list.push(window.sessionStorage); } catch (e) { /* storage blocked */ }
    return list;
  }

  /** Returns the active session or null (expired / malformed sessions are cleared). */
  function getSession() {
    const list = storages();
    for (let i = 0; i < list.length; i++) {
      let raw = null;
      try { raw = list[i].getItem(SESSION_KEY); } catch (e) { continue; }
      if (!raw) continue;
      try {
        const s = JSON.parse(raw);
        const valid = s && s.email === DEMO_ACCOUNT.email && (!s.expiresAt || s.expiresAt > Date.now());
        if (valid) return s;
      } catch (e) { /* fall through and clear */ }
      try { list[i].removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
    }
    return null;
  }

  /**
   * Checks credentials against the demo account. Accepts the email or the
   * username (case-insensitive); the password is case-sensitive.
   */
  function signIn(identifier, password, remember) {
    const id = String(identifier || '').trim().toLowerCase();
    const errors = {};
    if (!id) errors.identifier = 'Enter your email or username.';
    if (!password) errors.password = 'Enter your password.';
    if (Object.keys(errors).length) return { ok: false, errors: errors };

    const idMatches = id === DEMO_ACCOUNT.email.toLowerCase() || id === DEMO_ACCOUNT.username.toLowerCase();
    if (!idMatches || password !== DEMO_ACCOUNT.password) {
      return { ok: false, error: 'Those details don’t match the demo account. Check them, or use “Use demo account” below.' };
    }

    const now = Date.now();
    const session = {
      email: DEMO_ACCOUNT.email,
      name: DEMO_ACCOUNT.name,
      initials: DEMO_ACCOUNT.initials,
      remember: !!remember,
      createdAt: now,
      expiresAt: remember ? now + REMEMBER_DAYS * 86400000 : null,
    };
    signOut(); // never keep two sessions
    try {
      (remember ? window.localStorage : window.sessionStorage).setItem(SESSION_KEY, JSON.stringify(session));
    } catch (e) {
      return { ok: false, error: 'Your browser is blocking storage, so KEZA can’t keep you signed in.' };
    }
    return { ok: true, session: session };
  }

  /** Clears the session only. No expense, budget, goal or preference data is touched. */
  function signOut() {
    storages().forEach(function (s) {
      try { s.removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
    });
  }

  /** Only allow redirects to KEZA's own pages (e.g. "transactions.html?month=2026-11"). */
  function safeNext(next) {
    return /^[a-z-]+\.html(\?[\w=&%.-]*)?$/i.test(next || '') && next.indexOf(LOGIN_PAGE) !== 0 ? next : HOME_PAGE;
  }

  function currentPage() {
    const path = window.location.pathname.split('/').pop() || HOME_PAGE;
    return path + window.location.search;
  }

  /** Redirect to login if there is no session (runs before the page renders). */
  function guard() {
    if (getSession()) return true;
    document.documentElement.style.visibility = 'hidden'; // avoid a flash of the protected page
    window.location.replace(LOGIN_PAGE + '?next=' + encodeURIComponent(currentPage()));
    return false;
  }

  function logout() {
    signOut();
    window.location.replace(LOGIN_PAGE + '?signedout=1');
  }

  KEZA.auth = {
    DEMO_ACCOUNT: { email: DEMO_ACCOUNT.email, username: DEMO_ACCOUNT.username, password: DEMO_ACCOUNT.password },
    getSession: getSession,
    signIn: signIn,
    signOut: signOut,
    logout: logout,
    safeNext: safeNext,
    HOME_PAGE: HOME_PAGE,
  };

  if (document.documentElement.getAttribute('data-auth') !== 'public') guard();

  // Signing out in another tab signs this tab out too.
  window.addEventListener('storage', function (e) {
    if (e.key === SESSION_KEY && !getSession() && document.documentElement.getAttribute('data-auth') !== 'public') {
      window.location.replace(LOGIN_PAGE + '?signedout=1');
    }
  });
})();
