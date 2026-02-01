const AUTH_KEY = 'kubevis-auth';
const USERS_KEY = 'kubevis-users';
const LOCK_KEY = 'kubevis-lockout';
const LOCK_THRESHOLD = 5;
const LOCK_WINDOW_MS = 10 * 60 * 1000;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const LOCALE_KEY = 'kubevis-locale';
const SUPPORTED_LOCALES = ['zh-CN', 'en-US'];
const I18N = {
  'en-US': {
    '语言:': 'Language:',
    'KubeVis 登录': 'KubeVis Login',
    '环境：Prod · 版本 v1.0.0': 'Environment: Prod · Version v1.0.0',
    'KubeVis 集群可视化控制台': 'KubeVis Cluster Console',
    '统一管理集群、工作负载、服务与 Helm 应用。': 'Unified management of clusters, workloads, services, and Helm apps.',
    '实时资源监控与告警视图': 'Real-time resource monitoring and alerts',
    '统一 Helm Chart 管理与回滚': 'Unified Helm Chart management and rollback',
    '多命名空间与多集群切换': 'Multi-namespace and multi-cluster switching',
    '系统登录': 'Sign in',
    '请输入账号与密码进入控制台': 'Enter your credentials to access the console',
    '账号锁定策略：连续 {count} 次失败将锁定 {minutes} 分钟。': 'Lockout policy: {count} consecutive failures lock the account for {minutes} minutes.',
    '账号': 'Username',
    '密码': 'Password',
    '角色': 'Role',
    '确认密码': 'Confirm password',
    '记住登录': 'Remember me',
    '忘记密码': 'Forgot password',
    '登录': 'Sign in',
    '请输入账号': 'Enter username',
    '请输入密码': 'Enter password',
    '请再次输入密码': 'Re-enter password',
    '只读': 'Readonly',
    '管理员': 'Admin',
    '© 2026 KubeVis · 企业级 Kubernetes 管理平台': '© 2026 KubeVis · Enterprise Kubernetes Platform',
    '账号和密码不能为空': 'Username and password are required',
    '账号已锁定，请在 {time} 后再试': 'Account locked. Try again in {time}.',
    '用户不存在，请联系管理员创建账号': 'User not found. Contact admin to create an account.',
    '该账号未设置密码，请联系管理员': 'Password not set. Contact admin.',
    '首次登录需确认密码': 'First login requires password confirmation.',
    '两次输入的密码不一致': 'Passwords do not match.',
    '密码错误': 'Incorrect password.',
    '登录失败': 'Login failed',
    '锁定提示': '{message}, account locked for {minutes} minutes',
    '尝试次数提示': '{message}, {remaining} attempts left',
    '分钟': 'min',
    '秒': 's'
  }
};
let currentLocale = 'zh-CN';

function initLocale() {
  const queryLocale = new URLSearchParams(window.location.search).get('lang');
  const stored = localStorage.getItem(LOCALE_KEY);
  if (SUPPORTED_LOCALES.includes(queryLocale)) {
    currentLocale = queryLocale;
  } else if (SUPPORTED_LOCALES.includes(stored)) {
    currentLocale = stored;
  }
}

function t(key, vars) {
  const dict = I18N[currentLocale] || {};
  let str = dict[key] || key;
  if (vars) {
    str = str.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : `{${k}}`));
  }
  return str;
}

function setLocale(locale) {
  if (!SUPPORTED_LOCALES.includes(locale)) return;
  currentLocale = locale;
  localStorage.setItem(LOCALE_KEY, locale);
  applyLoginI18n();
}

function applyLoginI18n() {
  document.documentElement.lang = currentLocale;
  document.title = t('KubeVis 登录');
  const env = document.getElementById('login-env');
  if (env) env.textContent = t('环境：Prod · 版本 v1.0.0');
  const langLabel = document.getElementById('login-lang-label');
  if (langLabel) langLabel.textContent = t('语言:');
  const heroTitle = document.getElementById('login-hero-title');
  if (heroTitle) heroTitle.textContent = t('KubeVis 集群可视化控制台');
  const heroDesc = document.getElementById('login-hero-desc');
  if (heroDesc) heroDesc.textContent = t('统一管理集群、工作负载、服务与 Helm 应用。');
  const hero1 = document.getElementById('login-hero-item-1');
  if (hero1) hero1.textContent = t('实时资源监控与告警视图');
  const hero2 = document.getElementById('login-hero-item-2');
  if (hero2) hero2.textContent = t('统一 Helm Chart 管理与回滚');
  const hero3 = document.getElementById('login-hero-item-3');
  if (hero3) hero3.textContent = t('多命名空间与多集群切换');
  const title = document.getElementById('login-title');
  if (title) title.textContent = t('系统登录');
  const subtitle = document.getElementById('login-subtitle');
  if (subtitle) subtitle.textContent = t('请输入账号与密码进入控制台');
  const hint = document.getElementById('login-hint');
  if (hint) {
    hint.textContent = t('账号锁定策略：连续 {count} 次失败将锁定 {minutes} 分钟。', {
      count: LOCK_THRESHOLD,
      minutes: Math.ceil(LOCK_DURATION_MS / 60000)
    });
  }
  const labelUser = document.getElementById('login-label-user');
  if (labelUser) labelUser.textContent = t('账号');
  const labelPass = document.getElementById('login-label-pass');
  if (labelPass) labelPass.textContent = t('密码');
  const labelRole = document.getElementById('login-label-role');
  if (labelRole) labelRole.textContent = t('角色');
  const labelConfirm = document.getElementById('login-label-confirm');
  if (labelConfirm) labelConfirm.textContent = t('确认密码');
  const userInput = document.getElementById('login-user');
  if (userInput) userInput.placeholder = t('请输入账号');
  const passInput = document.getElementById('login-pass');
  if (passInput) passInput.placeholder = t('请输入密码');
  const confirmInput = document.getElementById('login-confirm');
  if (confirmInput) confirmInput.placeholder = t('请再次输入密码');
  const rememberLabel = document.getElementById('login-remember-label');
  if (rememberLabel) rememberLabel.textContent = t('记住登录');
  const forgotLink = document.getElementById('login-forgot');
  if (forgotLink) forgotLink.textContent = t('忘记密码');
  const submitBtn = document.getElementById('login-submit');
  if (submitBtn) submitBtn.textContent = t('登录');
  const footer = document.getElementById('login-footer');
  if (footer) footer.textContent = t('© 2026 KubeVis · 企业级 Kubernetes 管理平台');
  const roleSelect = document.getElementById('login-role');
  if (roleSelect) {
    const opts = roleSelect.querySelectorAll('option');
    opts.forEach(opt => {
      if (opt.value === 'readonly') opt.textContent = t('只读');
      if (opt.value === 'admin') opt.textContent = t('管理员');
    });
  }
}

function saveAuth(storage, payload) {
  storage.setItem(AUTH_KEY, JSON.stringify(payload));
}

function loadUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (err) {
    // ignore
  }
  const initial = {
    users: {
      admin: { password: '', role: 'admin' }
    }
  };
  localStorage.setItem(USERS_KEY, JSON.stringify(initial));
  return initial;
}

function saveUsers(data) {
  localStorage.setItem(USERS_KEY, JSON.stringify(data));
}

function loadLockouts() {
  try {
    const raw = localStorage.getItem(LOCK_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (err) {
    // ignore
  }
  const initial = { users: {} };
  localStorage.setItem(LOCK_KEY, JSON.stringify(initial));
  return initial;
}

function saveLockouts(data) {
  localStorage.setItem(LOCK_KEY, JSON.stringify(data));
}

function formatRemain(ms) {
  const totalSeconds = Math.max(1, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes > 0) {
    return `${minutes}${t('分钟')}${seconds ? `${seconds}${t('秒')}` : ''}`;
  }
  return `${seconds}${t('秒')}`;
}

function recordFailure(user, message) {
  const now = Date.now();
  const data = loadLockouts();
  const record = data.users[user] || { count: 0, firstAt: 0, lockedUntil: 0 };
  if (!record.firstAt || now - record.firstAt > LOCK_WINDOW_MS) {
    record.count = 0;
    record.firstAt = now;
  }
  record.count += 1;
  let result = message || t('登录失败');
  if (record.count >= LOCK_THRESHOLD) {
    record.lockedUntil = now + LOCK_DURATION_MS;
    record.count = 0;
    record.firstAt = 0;
    result = t('锁定提示', {
      message: message || t('登录失败'),
      minutes: Math.ceil(LOCK_DURATION_MS / 60000)
    });
  } else {
    const remaining = LOCK_THRESHOLD - record.count;
    result = t('尝试次数提示', {
      message: message || t('登录失败'),
      remaining
    });
  }
  data.users[user] = record;
  saveLockouts(data);
  return result;
}

function clearLockout(user) {
  const data = loadLockouts();
  if (data.users[user]) {
    delete data.users[user];
    saveLockouts(data);
  }
}

function showError(message) {
  const errorEl = document.getElementById('login-error');
  errorEl.textContent = message;
  errorEl.classList.remove('hidden');
}

function clearError() {
  const errorEl = document.getElementById('login-error');
  errorEl.textContent = '';
  errorEl.classList.add('hidden');
}

function toggleConfirm(show) {
  const row = document.getElementById('login-confirm-row');
  row.classList.toggle('hidden', !show);
}

function setRole(role) {
  const roleSelect = document.getElementById('login-role');
  roleSelect.value = role || 'readonly';
}

initLocale();
const langSelect = document.getElementById('login-lang-select');
if (langSelect) {
  langSelect.value = currentLocale;
  langSelect.addEventListener('change', (e) => setLocale(e.target.value));
}
applyLoginI18n();

const usersData = loadUsers();
setRole((usersData.users.admin || {}).role || 'admin');

document.getElementById('login-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const user = document.getElementById('login-user').value.trim();
  const pass = document.getElementById('login-pass').value.trim();
  const confirmPass = document.getElementById('login-confirm').value.trim();
  const remember = document.getElementById('login-remember').checked;
  clearError();

  if (!user || !pass) {
    showError(t('账号和密码不能为空'));
    return;
  }

  const lockData = loadLockouts();
  const lockRecord = lockData.users[user];
  if (lockRecord && lockRecord.lockedUntil && Date.now() < lockRecord.lockedUntil) {
    showError(t('账号已锁定，请在 {time} 后再试', { time: formatRemain(lockRecord.lockedUntil - Date.now()) }));
    return;
  }

  const data = loadUsers();
  const record = data.users[user];
  if (!record) {
    showError(recordFailure(user, t('用户不存在，请联系管理员创建账号')));
    return;
  }

  if (!record.password) {
    if (user !== 'admin') {
      showError(t('该账号未设置密码，请联系管理员'));
      return;
    }
    toggleConfirm(true);
    if (!confirmPass) {
      showError(t('首次登录需确认密码'));
      return;
    }
    if (confirmPass !== pass) {
      showError(t('两次输入的密码不一致'));
      return;
    }
    record.password = pass;
    data.users[user] = record;
    saveUsers(data);
  } else if (record.password !== pass) {
    showError(recordFailure(user, t('密码错误')));
    return;
  }

  clearLockout(user);
  const role = record.role || 'readonly';
  const payload = {
    user,
    role,
    token: `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  };
  if (remember) {
    saveAuth(localStorage, payload);
    sessionStorage.removeItem(AUTH_KEY);
  } else {
    saveAuth(sessionStorage, payload);
    localStorage.removeItem(AUTH_KEY);
  }
  window.location.href = '/';
});

document.getElementById('login-user').addEventListener('input', (e) => {
  const username = e.target.value.trim();
  const data = loadUsers();
  const record = data.users[username];
  setRole((record || {}).role || 'readonly');
  toggleConfirm(username === 'admin' && (!record || !record.password));
});
