/* ══════════════════════════════════════════════════
   MoneyTrack — separate login page logic
   Saves the signed-in account and opens index.html
══════════════════════════════════════════════════ */

function apiBase() {
  // When served from the backend (phone / http), use that same address.
  if (location.protocol === 'http:' || location.protocol === 'https:') {
    return location.origin + '/api';
  }
  const saved = localStorage.getItem('mt_backendUrl');
  if (!saved) return 'http://localhost:8080/api';
  return saved.replace(/\/$/, '') + (saved.endsWith('/api') ? '' : '/api');
}

function togglePassword() {
  const input = document.getElementById('loginPass');
  const eye = document.getElementById('passEye');
  const nowVisible = input.type === 'password';
  input.type = nowVisible ? 'text' : 'password';
  eye.textContent = nowVisible ? '🙈' : '👁';
}

async function doLogin(event) {
  if (event) event.preventDefault();
  const username = (document.getElementById('loginUser').value || '').trim();
  const password = document.getElementById('loginPass').value;
  const err = document.getElementById('loginError');

  if (!username || !password) { err.textContent = 'Enter username and password'; return; }
  err.textContent = 'Signing in...';

  try {
    const res = await fetch(apiBase() + '/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    if (!res.ok) {
      err.textContent = res.status === 401
        ? 'Wrong username or password'
        : 'Could not reach the backend (error ' + res.status + ')';
      return;
    }
    const user = await res.json();
    localStorage.setItem('moneytrack_user', JSON.stringify(user));
    localStorage.setItem('moneytrack_token', user.token || '');
    err.textContent = '✅ Signed in! Opening app...';
    location.href = 'index.html' + location.hash;
  } catch (e) {
    err.textContent = 'Backend not running — double-click desktop GO first';
  }
}

// Already signed in (with a token)? Skip the login page.
if (localStorage.getItem('moneytrack_user') && localStorage.getItem('moneytrack_token')) {
  location.replace('index.html' + location.hash);
}
