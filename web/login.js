const AUTH_KEY = 'kubevis-auth';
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
    '云原生可视化平台': 'Cloud-Native Visual Platform',
    '系统登录': 'Sign in',
    '请输入账号与密码进入控制台': 'Enter your credentials to access the console',
    '账号锁定策略：连续 {count} 次失败将锁定 {minutes} 分钟。': 'Lockout policy: {count} consecutive failures lock the account for {minutes} minutes.',
    '账号': 'Username',
    '账号/邮箱': 'Username / Email',
    '密码': 'Password',
    '角色': 'Role',
    '确认密码': 'Confirm password',
    '记住登录': 'Remember me',
    '忘记密码': 'Forgot password',
    '登录': 'Sign in',
    '请输入账号': 'Enter username',
    '请输入账号/邮箱': 'Enter username or email',
    '请输入密码': 'Enter password',
    '请再次输入密码': 'Re-enter password',
    '只读': 'Readonly',
    '管理员': 'Admin',
    '或使用以下方式登录': 'Or sign in with',
    '微信': 'WeChat',
    '© 2026 KubeVis · 企业级 Kubernetes 管理平台': '© 2026 KubeVis · Enterprise Kubernetes Platform',
    '账号和密码不能为空': 'Username and password are required',
    '账号已锁定，请在 {time} 后再试': 'Account locked. Try again in {time}.',
    '用户不存在，请联系管理员创建账号': 'User not found. Contact admin to create an account.',
    '该账号未设置密码，请联系管理员': 'Password not set. Contact admin.',
    '首次登录需确认密码': 'First login requires password confirmation.',
    '两次输入的密码不一致': 'Passwords do not match.',
    '密码错误': 'Incorrect password.',
    '登录失败': 'Login failed',
    '登录中...': 'Signing in...',
    '密码至少6位': 'Password must be at least 6 characters',
    '邮箱格式不正确': 'Invalid email address',
    '手机号格式不正确': 'Invalid phone number',
    '请输入手机号或邮箱': 'Enter a valid phone number or email',
    '显示密码': 'Show password',
    '隐藏密码': 'Hide password',
    '弱': 'Weak',
    '中': 'Medium',
    '强': 'Strong',
    '功能暂未开放': 'This feature is not available yet',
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
  const brandTag = document.getElementById('login-brand-tag');
  if (brandTag) brandTag.textContent = t('云原生可视化平台');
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
  if (labelUser) labelUser.textContent = t('账号/邮箱');
  const labelPass = document.getElementById('login-label-pass');
  if (labelPass) labelPass.textContent = t('密码');
  const labelRole = document.getElementById('login-label-role');
  if (labelRole) labelRole.textContent = t('角色');
  const labelConfirm = document.getElementById('login-label-confirm');
  if (labelConfirm) labelConfirm.textContent = t('确认密码');
  const userInput = document.getElementById('login-user');
  if (userInput) userInput.placeholder = t('请输入账号/邮箱');
  const passInput = document.getElementById('login-pass');
  if (passInput) passInput.placeholder = t('请输入密码');
  const confirmInput = document.getElementById('login-confirm');
  if (confirmInput) confirmInput.placeholder = t('请再次输入密码');
  const rememberLabel = document.getElementById('login-remember-label');
  if (rememberLabel) rememberLabel.textContent = t('记住登录');
  const forgotLink = document.getElementById('login-forgot');
  if (forgotLink) forgotLink.textContent = t('忘记密码');
  const submitText = document.getElementById('login-submit-text');
  if (submitText) submitText.textContent = t('登录');
  const footer = document.getElementById('login-footer');
  if (footer) footer.textContent = t('© 2026 KubeVis · 企业级 Kubernetes 管理平台');
  const divider = document.getElementById('login-divider-text');
  if (divider) divider.textContent = t('或使用以下方式登录');
  const wxText = document.getElementById('login-wechat-text');
  if (wxText) wxText.textContent = t('微信');
  const qqText = document.getElementById('login-qq-text');
  if (qqText) qqText.textContent = 'QQ';
  const ghText = document.getElementById('login-github-text');
  if (ghText) ghText.textContent = 'GitHub';
  const roleSelect = document.getElementById('login-role');
  if (roleSelect) {
    const opts = roleSelect.querySelectorAll('option');
    opts.forEach(opt => {
      if (opt.value === 'readonly') opt.textContent = t('只读');
      if (opt.value === 'admin') opt.textContent = t('管理员');
    });
  }
  const passToggle = document.getElementById('login-pass-toggle');
  if (passToggle) {
    const visible = passToggle.getAttribute('data-visible') === 'true';
    passToggle.setAttribute('aria-label', visible ? t('隐藏密码') : t('显示密码'));
  }
}

function saveAuth(storage, payload) {
  storage.setItem(AUTH_KEY, JSON.stringify(payload));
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
  if (!row) return;
  row.classList.toggle('hidden', !show);
}

function setRole(role) {
  const roleSelect = document.getElementById('login-role');
  roleSelect.value = role || 'readonly';
}

async function loginRequest(username, password) {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || t('登录失败'));
  }
  return res.json();
}

initLocale();
const langSelect = document.getElementById('login-lang-select');
if (langSelect) {
  langSelect.value = currentLocale;
  langSelect.addEventListener('change', (e) => setLocale(e.target.value));
}
applyLoginI18n();

setRole('readonly');
const roleSelect = document.getElementById('login-role');
if (roleSelect) {
  roleSelect.disabled = true;
}
toggleConfirm(false);

const userInput = document.getElementById('login-user');
const passInput = document.getElementById('login-pass');
const userError = document.getElementById('login-user-error');
const passError = document.getElementById('login-pass-error');
const strengthRow = document.getElementById('login-pass-strength');
const strengthText = document.getElementById('login-pass-strength-text');
const submitBtn = document.getElementById('login-submit');
const submitText = document.getElementById('login-submit-text');
const passToggle = document.getElementById('login-pass-toggle');

const eyeOpenIcon = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 5c-7 0-10 7-10 7s3 7 10 7 10-7 10-7-3-7-10-7Zm0 12a5 5 0 1 1 5-5 5 5 0 0 1-5 5Zm0-8a3 3 0 1 0 3 3 3 3 0 0 0-3-3Z"/></svg>';
const eyeClosedIcon = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4.3 3.6 3 5l3.1 3.1A12.5 12.5 0 0 0 2 12s3 7 10 7a9.8 9.8 0 0 0 5.1-1.4L20 20l1.4-1.4ZM12 17c-4.1 0-6.6-3.4-7.5-5 .5-.8 1.4-2.1 2.7-3.2l1.9 1.9a4 4 0 0 0 5.6 5.6l1.7 1.7A7.6 7.6 0 0 1 12 17Zm-2.6-7.6L12.6 12c0 .1 0 .3 0 .4a1.6 1.6 0 0 1-1.6 1.6c-.1 0-.3 0-.4 0l-2-2Zm3.6-1.2-1.6-1.6a4.1 4.1 0 0 1 .6 0 4 4 0 0 1 4 4 4.1 4.1 0 0 1-.1 1l-1.6-1.6a2.1 2.1 0 0 0-1.3-1.8Zm7.5 3.8a15.3 15.3 0 0 1-3.3 4l-1.4-1.4A12.1 12.1 0 0 0 18 12c-.8-1.3-3.2-4-6-4a6.7 6.7 0 0 0-1.7.2L8.7 6.6A8.4 8.4 0 0 1 12 6c7 0 10 6 10 6a12.7 12.7 0 0 1-1.5 2Z"/></svg>';

function setFieldError(input, errorEl, message) {
  if (!errorEl || !input) return;
  if (!message) {
    errorEl.textContent = '';
    errorEl.classList.add('hidden');
    input.setAttribute('aria-invalid', 'false');
    return;
  }
  errorEl.textContent = message;
  errorEl.classList.remove('hidden');
  input.setAttribute('aria-invalid', 'true');
}

function validateUserValue(value) {
  const trimmed = value.trim();
  if (!trimmed) return t('账号和密码不能为空');
  if (trimmed.includes('@')) {
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
    if (!ok) return t('邮箱格式不正确');
    return '';
  }
  if (/^\d+$/.test(trimmed)) {
    if (trimmed.length < 6 || trimmed.length > 15) {
      return t('手机号格式不正确');
    }
  }
  return '';
}

function validatePasswordValue(value) {
  if (!value) return t('账号和密码不能为空');
  if (value.length < 6) return t('密码至少6位');
  return '';
}

function evaluateStrength(value) {
  let score = 0;
  if (value.length >= 6) score += 1;
  if (value.length >= 10) score += 1;
  if (/[A-Z]/.test(value)) score += 1;
  if (/[0-9]/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;
  if (score <= 2) return 'weak';
  if (score <= 4) return 'medium';
  return 'strong';
}

function updateStrength(value) {
  if (!strengthRow || !strengthText) return;
  if (!value) {
    strengthRow.classList.remove('weak', 'medium', 'strong');
    strengthText.textContent = '';
    strengthRow.classList.add('hidden');
    return;
  }
  strengthRow.classList.remove('hidden');
  const level = evaluateStrength(value);
  strengthRow.classList.remove('weak', 'medium', 'strong');
  strengthRow.classList.add(level);
  strengthText.textContent = level === 'strong' ? t('强') : level === 'medium' ? t('中') : t('弱');
}

function updateSubmitState() {
  if (!submitBtn) return;
  const userVal = userInput ? userInput.value.trim() : '';
  const passVal = passInput ? passInput.value : '';
  const userErr = userVal ? validateUserValue(userVal) : '';
  const passErr = passVal ? validatePasswordValue(passVal) : '';
  submitBtn.disabled = !!userErr || !!passErr || !userVal || !passVal;
}

function setSubmitLoading(loading) {
  if (!submitBtn) return;
  if (loading) {
    submitBtn.disabled = true;
  } else {
    updateSubmitState();
  }
  submitBtn.classList.toggle('loading', loading);
  if (submitText) {
    submitText.textContent = loading ? t('登录中...') : t('登录');
  }
}

if (passToggle) {
  passToggle.innerHTML = eyeOpenIcon;
  passToggle.setAttribute('aria-label', t('显示密码'));
  passToggle.setAttribute('data-visible', 'false');
  passToggle.addEventListener('click', () => {
    if (!passInput) return;
    const isText = passInput.type === 'text';
    passInput.type = isText ? 'password' : 'text';
    passToggle.innerHTML = isText ? eyeOpenIcon : eyeClosedIcon;
    passToggle.setAttribute('aria-label', isText ? t('显示密码') : t('隐藏密码'));
    passToggle.setAttribute('data-visible', isText ? 'false' : 'true');
  });
}

if (userInput) {
  userInput.addEventListener('input', () => {
    const msg = validateUserValue(userInput.value);
    setFieldError(userInput, userError, userInput.value ? msg : '');
    updateSubmitState();
  });
}

if (passInput) {
  passInput.addEventListener('input', () => {
    const msg = validatePasswordValue(passInput.value);
    setFieldError(passInput, passError, passInput.value ? msg : '');
    updateStrength(passInput.value);
    updateSubmitState();
  });
}

document.querySelectorAll('.login-social .social-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    showError(t('功能暂未开放'));
  });
});

document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const user = document.getElementById('login-user').value.trim();
  const pass = document.getElementById('login-pass').value.trim();
  const remember = document.getElementById('login-remember').checked;
  clearError();

  const userErr = validateUserValue(user);
  const passErr = validatePasswordValue(pass);
  setFieldError(userInput, userError, user ? userErr : t('账号和密码不能为空'));
  setFieldError(passInput, passError, pass ? passErr : t('账号和密码不能为空'));
  if (userErr || passErr) {
    showError(userErr || passErr || t('账号和密码不能为空'));
    updateSubmitState();
    return;
  }

  const lockData = loadLockouts();
  const lockRecord = lockData.users[user];
  if (lockRecord && lockRecord.lockedUntil && Date.now() < lockRecord.lockedUntil) {
    showError(t('账号已锁定，请在 {time} 后再试', { time: formatRemain(lockRecord.lockedUntil - Date.now()) }));
    return;
  }

  setSubmitLoading(true);
  try {
    const resp = await loginRequest(user, pass);
    clearLockout(user);
    const payload = {
      user: resp.user || user,
      role: resp.role || 'readonly',
      token: resp.token || ''
    };
    if (!payload.token) {
      throw new Error(t('登录失败'));
    }
    if (remember) {
      saveAuth(localStorage, payload);
      sessionStorage.removeItem(AUTH_KEY);
    } else {
      saveAuth(sessionStorage, payload);
      localStorage.removeItem(AUTH_KEY);
    }
    window.location.href = '/';
  } catch (err) {
    showError(recordFailure(user, err.message || t('登录失败')));
  } finally {
    setSubmitLoading(false);
  }
});

document.getElementById('login-user').addEventListener('input', () => {
  setRole('readonly');
  toggleConfirm(false);
});

updateStrength(passInput ? passInput.value : '');
updateSubmitState();
