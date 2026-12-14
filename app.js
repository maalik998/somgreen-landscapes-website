(() => {
  const $ = (s) => document.querySelector(s);
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
  const usersKey = 'somgreen_users_v1';
  let authMode = 'signup';
  const usernameKey = 'somgreen_current_user_v1';
  $('#year').textContent = new Date().getFullYear();
  const themeToggle = $('#theme-toggle');
  const savedTheme = localStorage.getItem('somgreen_theme_v1');
  if (savedTheme === 'dark') document.documentElement.dataset.theme = 'dark';
  function renderThemeButton() {
    const dark = document.documentElement.dataset.theme === 'dark';
    themeToggle.querySelector('.theme-icon').textContent = dark ? '☀' : '☾';
    themeToggle.querySelector('.theme-text').textContent = dark ? 'Light' : 'Dark';
    themeToggle.setAttribute('aria-label', dark ? 'U beddel habka iftiinka' : 'U beddel habka madow');
  }
  themeToggle.addEventListener('click', () => {
    const dark = document.documentElement.dataset.theme !== 'dark';
    if (dark) document.documentElement.dataset.theme = 'dark';
    else delete document.documentElement.dataset.theme;
    localStorage.setItem('somgreen_theme_v1', dark ? 'dark' : 'light');
    renderThemeButton();
  });
  renderThemeButton();

  async function digest(text) {
    if (window.crypto?.subtle) {
      const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    // A local demo fallback for browsers that do not expose Web Crypto on file URLs.
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return `demo-${(h >>> 0).toString(16)}`;
  }
  function currentUser() { return localStorage.getItem(usernameKey); }
  function renderUser() {
    const name = currentUser();
    $('#account-actions').classList.toggle('hidden', !!name);
    $('#user-menu').classList.toggle('hidden', !name);
    $('#user-greeting').textContent = name ? `Salaan, ${name}` : '';
  }
  function openAuth(mode = 'signup') {
    setMode(mode);
    $('#auth-status').textContent = '';
    $('#auth-status').className = 'form-status';
    $('#auth-modal').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }
  function closeAuth() { $('#auth-modal').classList.add('hidden'); document.body.style.overflow = ''; }
  function setMode(mode) {
    authMode = mode;
    const signup = mode === 'signup';
    $('#name-field').classList.toggle('hidden', !signup);
    $('#name-field').querySelector('input').required = signup;
    $('#auth-title').textContent = signup ? 'Akoon sameyso' : 'Ku gal akoonkaaga';
    $('#auth-subtitle').textContent = signup ? 'Sameyso akoon si aad u isticmaasho qaybta cabashada.' : 'Geli username-kaaga iyo password-kaaga.';
    $('#auth-submit').innerHTML = signup ? 'Akoon sameyso <span>↗</span>' : 'Gal <span>↗</span>';
    $('#auth-form').querySelector('[name="password"]').autocomplete = signup ? 'new-password' : 'current-password';
    document.querySelectorAll('[data-auth-tab]').forEach((b) => b.classList.toggle('active', b.dataset.authTab === mode));
  }
  document.querySelectorAll('[data-open-auth]').forEach((b) => b.addEventListener('click', () => openAuth(b.dataset.openAuth)));
  document.querySelectorAll('[data-close-modal]').forEach((b) => b.addEventListener('click', closeAuth));
  document.querySelectorAll('[data-auth-tab]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.authTab)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#auth-modal').classList.contains('hidden')) closeAuth(); });
  $('#logout').addEventListener('click', () => { localStorage.removeItem(usernameKey); renderUser(); });
  $('#menu-toggle').addEventListener('click', () => $('#nav').classList.toggle('open'));
  document.querySelectorAll('#nav a').forEach((a) => a.addEventListener('click', () => $('#nav').classList.remove('open')));

  $('#auth-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const username = String(data.get('username')).trim().toLowerCase();
    const password = String(data.get('password'));
    const status = $('#auth-status');
    status.className = 'form-status'; status.textContent = 'Sug...';
    const users = read(usersKey, {});
    if (authMode === 'signup') {
      if (users[username]) { status.classList.add('error'); status.textContent = 'Username-kan hor ayaa loo isticmaalay.'; return; }
      users[username] = { name: String(data.get('name')).trim(), passwordHash: await digest(`${username}:${password}`) };
      localStorage.setItem(usersKey, JSON.stringify(users));
    } else {
      const user = users[username];
      if (!user || user.passwordHash !== await digest(`${username}:${password}`)) { status.classList.add('error'); status.textContent = 'Username ama password waa khalad.'; return; }
    }
    localStorage.setItem(usernameKey, username);
    renderUser();
    status.textContent = authMode === 'signup' ? 'Akoonka waa la sameeyay.' : 'Waad soo gashay.';
    setTimeout(closeAuth, 450);
  });

  $('#complaint-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!currentUser()) { openAuth('signup'); $('#auth-status').textContent = 'Fadlan akoon sameyso ama gal si aad fariin u dirto.'; return; }
    const data = new FormData(e.currentTarget);
    const message = [
      'Fariin SomGreen Landscapes',
      `Nooca: ${String(data.get('type')).trim()}`,
      `Magac: ${String(data.get('name')).trim()}`,
      `Xiriir: ${String(data.get('contact')).trim()}`,
      `Faahfaahin: ${String(data.get('message')).trim()}`
    ].join('\n');
    const url = `https://wa.me/252617002854?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    const status = $('#form-status'); status.className = 'form-status'; status.textContent = 'WhatsApp ayaa kuu furmaya. Dib u eeg fariinta oo adigu dir.';
  });
  renderUser();
})();