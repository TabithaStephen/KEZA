/*
 * Login screen: validation, show/hide password, demo credentials,
 * forgot-password view and redirect to the dashboard on success.
 * All credential and session logic lives in assets/js/auth.js.
 */
(function () {
  const auth = window.KEZA.auth;

  function $(id) { return document.getElementById(id); }

  const params = new URLSearchParams(window.location.search);
  const next = auth.safeNext(params.get('next'));

  // Already signed in? Go straight to the app.
  if (auth.getSession()) {
    window.location.replace(next);
    return;
  }

  function fieldError(name, message) {
    const err = $('err-' + name);
    const field = document.querySelector('[data-field="' + name + '"]');
    const input = field.querySelector('input');
    err.textContent = message || '';
    err.classList.toggle('hidden', !message);
    field.classList.toggle('is-invalid', !!message);
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
  }

  function showAlert(type, message) {
    const el = $('form-alert');
    el.className = 'k-alert mt-4 ' + type + (message ? '' : ' hidden');
    el.textContent = message || '';
  }

  function showView(name) {
    $('view-signin').hidden = name !== 'signin';
    $('view-forgot').hidden = name !== 'forgot';
    if (name === 'forgot') $('forgot-title').focus();
    else $('login-id').focus();
  }

  function fillDemo() {
    $('login-id').value = auth.DEMO_ACCOUNT.email;
    $('login-password').value = auth.DEMO_ACCOUNT.password;
    fieldError('identifier', '');
    fieldError('password', '');
    showAlert('info', 'Demo details filled in — select Sign in to continue.');
    $('signin-btn').focus();
  }

  document.addEventListener('DOMContentLoaded', function () {
    // Demo credentials come from auth.js only.
    document.querySelectorAll('[data-demo]').forEach(function (el) {
      el.textContent = auth.DEMO_ACCOUNT[el.getAttribute('data-demo')];
    });

    if (params.get('signedout')) showAlert('info', 'You’ve signed out. Your expenses, budget and goals are still saved on this device.');
    else if (params.get('next') && params.get('next') !== 'index.html') showAlert('info', 'Please sign in to continue.');

    // Show / hide password
    $('toggle-password').addEventListener('click', function () {
      const input = $('login-password');
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      this.setAttribute('aria-pressed', show ? 'true' : 'false');
      this.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      this.querySelector('span').textContent = show ? 'visibility_off' : 'visibility';
      input.focus();
    });

    // Demo account reveal
    $('demo-toggle').addEventListener('click', function () {
      const panel = $('demo-panel');
      const open = panel.classList.contains('hidden');
      panel.classList.toggle('hidden', !open);
      panel.classList.toggle('flex', open);
      this.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    $('demo-fill').addEventListener('click', fillDemo);

    // Forgot password view
    $('forgot-link').addEventListener('click', function () { showView('forgot'); });
    $('forgot-back-top').addEventListener('click', function () { showView('signin'); });
    $('forgot-use').addEventListener('click', function () { showView('signin'); fillDemo(); });

    // Clear a field's error as the user types
    ['login-id', 'login-password'].forEach(function (id) {
      $(id).addEventListener('input', function () {
        fieldError(id === 'login-id' ? 'identifier' : 'password', '');
        if ($('form-alert').classList.contains('error')) showAlert('error', '');
      });
    });

    // Sign in
    $('login-form').addEventListener('submit', function (e) {
      e.preventDefault();
      const result = auth.signIn($('login-id').value, $('login-password').value, $('remember').checked);
      fieldError('identifier', result.errors && result.errors.identifier);
      fieldError('password', result.errors && result.errors.password);

      if (!result.ok) {
        if (result.error) {
          showAlert('error', result.error);
          const panel = document.querySelector('.k-panel');
          panel.classList.remove('k-shake');
          void panel.offsetWidth; // restart the animation
          panel.classList.add('k-shake');
          $('login-password').select();
        } else {
          showAlert('error', '');
          $(result.errors.identifier ? 'login-id' : 'login-password').focus();
        }
        return;
      }

      const btn = $('signin-btn');
      btn.disabled = true;
      $('signin-label').textContent = 'Signing in…';
      setTimeout(function () { window.location.replace(next); }, 350);
    });

    $('login-id').focus();
  });
})();
