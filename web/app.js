const content = document.getElementById('content');
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');
const modalClose = document.getElementById('modal-close');
let modalCleanup = null;

const AUTH_KEY = 'kubevis-auth';
const USERS_KEY = 'kubevis-users';
const authState = {
  user: 'demo',
  role: 'readonly',
  token: '',
  storage: 'local'
};

const state = {
  view: 'dashboard',
  namespace: 'default',
  role: 'readonly',
  namespaces: [],
  helmRemarks: {},
  helmCurrentVersions: {},
  search: {
    pods: '',
    services: '',
    pvcs: '',
    configmaps: '',
    secrets: ''
  },
  helmLocal: {
    name: '',
    version: '',
    filePath: ''
  }
};

const API_BASE = '/api';

const LOCALE_KEY = 'kubevis-locale';
const SUPPORTED_LOCALES = ['zh-CN', 'en-US'];
const I18N = {
  'en-US': {
    '仪表盘': 'Dashboard',
    '集群': 'Clusters',
    '节点': 'Nodes',
    '工作负载': 'Workloads',
    '服务/Ingress': 'Services/Ingress',
    '存储': 'Storage',
    'ConfigMap/Secret': 'ConfigMap/Secret',
    'Helm 应用市场': 'Helm Marketplace',
    '用户管理': 'User Management',
    '单集群模式': 'Single Cluster',
    '暗色模式': 'Dark Mode',
    '语言:': 'Language:',
    '角色:': 'Role:',
    '只读': 'Readonly',
    '管理员': 'Admin',
    '退出登录': 'Logout',
    '修改密码': 'Change Password',
    '用户:': 'User:',
    '未登录': 'Not logged in',
    '创建工作负载': 'Create Workload',
    '创建新的工作负载与服务配置': 'Create workload and optional Service',
    '表单': 'Form',
    '1 基本信息': '1 Basic',
    '2 容器镜像': '2 Image',
    '3 容器设置': '3 Container',
    '4 高级设置': '4 Advanced',
    '控制器': 'Controller',
    '名称': 'Name',
    '命名空间': 'Namespace',
    '副本数': 'Replicas',
    'Cron 调度': 'Cron Schedule',
    '描述': 'Description',
    '标签': 'Labels',
    '污点': 'Taints',
    '注解': 'Annotations',
    '容器名称': 'Container Name',
    '镜像': 'Image',
    '镜像拉取策略': 'Image Pull Policy',
    '容器端口': 'Container Ports',
    '环境变量': 'Environment Variables',
    '资源请求': 'Resource Requests',
    '资源限制': 'Resource Limits',
    'ConfigMap 关联': 'ConfigMap Bindings',
    'Secret 关联': 'Secret Bindings',
    '挂载 PVC': 'PVC Mounts',
    'Service 类型': 'Service Type',
    '不创建 Service': 'No Service',
    '上一步': 'Previous',
    '下一步': 'Next',
    '创建': 'Create',
    '创建中...': 'Creating...',
    '创建成功': 'Created',
    '名称必填': 'Name is required',
    '命名空间必选': 'Namespace is required',
    '镜像必填': 'Image is required',
    'CronJob 需要填写调度表达式': 'CronJob requires schedule',
    '名称和镜像为必填项': 'Name and image are required',
    'YAML 内容不能为空': 'YAML cannot be empty',
    '添加': 'Add',
    '请选择': 'Select',
    '添加标签': 'Add label',
    '添加注解': 'Add annotation',
    '添加变量': 'Add variable',
    '添加请求': 'Add request',
    '添加限制': 'Add limit',
    '添加选择器': 'Add selector',
    '添加端口': 'Add port',
    '添加端口映射': 'Add port mapping',
    '添加挂载': 'Add mount',
    '应用到表单': 'Apply to Form',
    '输入或粘贴 YAML': 'Paste YAML here',
    '切换模式会校验 YAML。': 'Switching validates YAML.',
    '选择器': 'Selector',
    '端口映射': 'Port Mappings',
    '保存': 'Save',
    '保存中...': 'Saving...',
    '创建 Service': 'Create Service',
    '编辑 Service': 'Edit Service',
    '更新 Service 配置': 'Update Service',
    '创建新的 Service': 'Create new Service',
    '请至少添加一个端口映射': 'Add at least one port mapping',
    '请填写选择器标签': 'Selector is required',
    '创建 ConfigMap': 'Create ConfigMap',
    '编辑 ConfigMap': 'Edit ConfigMap',
    '更新 ConfigMap 数据': 'Update ConfigMap',
    '创建新的 ConfigMap': 'Create new ConfigMap',
    '数据项': 'Data Items',
    '添加数据项': 'Add Item',
    '创建 Secret': 'Create Secret',
    '编辑 Secret': 'Edit Secret',
    '更新 Secret 数据': 'Update Secret',
    '创建新的 Secret': 'Create new Secret',
    '创建 PVC': 'Create PVC',
    '编辑 PVC': 'Edit PVC',
    '更新 PVC 配置': 'Update PVC',
    '创建新的 PVC': 'Create new PVC',
    '访问模式': 'Access Modes',
    '类型': 'Type',
    '不修改': 'Keep',
    '容量': 'Capacity',
    '单节点读写 (RWO)': 'ReadWriteOnce (RWO)',
    '多节点只读 (ROX)': 'ReadOnlyMany (ROX)',
    '多节点读写 (RWX)': 'ReadWriteMany (RWX)',
    '单 Pod 读写 (RWOP)': 'ReadWriteOncePod (RWOP)',
    '创建完成': 'Created',
    '更新完成': 'Updated',
    '操作失败': 'Operation failed',
    '创建失败': 'Create failed',
    '保存失败': 'Save failed',
    '删除完成': 'Deleted',
    '删除失败': 'Delete failed',
    '更新失败': 'Update failed',
    '名称和命名空间必填': 'Name and namespace are required',
    '名称和容量必填': 'Name and size are required',
    '请至少选择一个访问模式': 'Select at least one access mode',
    '当前密码不正确': 'Current password is incorrect',
    '新密码不能为空': 'New password is required',
    '两次输入的密码不一致': 'Passwords do not match',
    '更多操作': 'More actions',
    'JSON 必须是对象格式': 'JSON must be an object',
    '删除': 'Delete',
    '端口名称': 'Port name',
    '容器端口': 'Container port',
    '服务端口': 'Service port',
    '目标端口': 'Target port',
    'PVC 名称': 'PVC name',
    '挂载路径 (/data)': 'Mount path (/data)',
    '日志': 'Logs',
    '日志流已断开': 'Log stream disconnected',
    '终端': 'Terminal',
    '点击这里输入（实时）': 'Click here to type (live)',
    '清屏': 'Clear',
    '快速命令（回车发送）': 'Quick command (Enter to send)',
    '发送': 'Send',
    '错误': 'Error',
    '终端连接异常': 'Terminal connection error',
    '终端需要管理员角色，请在右上角切换角色为管理员': 'Terminal requires admin role. Switch to admin in the top right.',
    'CPU 使用': 'CPU Usage',
    '内存使用': 'Memory Usage',
    '原因': 'Reason',
    '消息': 'Message',
    '时间': 'Time',
    '状态': 'Status',
    '异常 Pod': 'Abnormal Pods',
    '24h 警告事件': '24h Warning Events',
    '加载失败': 'Load failed',
    '添加集群': 'Add Cluster',
    '集群名称': 'Cluster Name',
    'kubeconfig 路径': 'kubeconfig path',
    '备注': 'Notes',
    '生产集群': 'Production cluster',
    '绑定新的集群配置': 'Bind new cluster config',
    '集群名称必填': 'Cluster name is required',
    '保存完成': 'Saved',
    '集群管理': 'Cluster Management',
    '切换集群': 'Switch Cluster',
    '刷新': 'Refresh',
    '当前': 'Current',
    '添加时间': 'Added at',
    '操作': 'Actions',
    '当前集群': 'Current cluster',
    '切换完成': 'Switched',
    '切换失败': 'Switch failed',
    '确认删除集群': 'Confirm delete cluster',
    '添加节点': 'Add Node',
    '节点名称': 'Node name',
    '标签 (key=value,key2=value2)': 'Labels (key=value,key2=value2)',
    '污点 (key=value:NoSchedule,...)': 'Taints (key=value:NoSchedule,...)',
    '允许调度 Pod': 'Schedulable',
    '取消': 'Cancel',
    '填写节点基础信息': 'Fill node basics',
    '节点名称必填': 'Node name is required',
    '新增节点': 'Node added',
    '新增失败': 'Create failed',
    '更新标签': 'Update labels',
    '设置节点标签键值对': 'Set node labels',
    '标签已更新': 'Labels updated',
    '更新污点': 'Update taints',
    '设置节点污点策略': 'Set node taints',
    '污点已更新': 'Taints updated',
    '可调度': 'Schedulable',
    '不可调度': 'Unschedulable',
    '角色': 'Role',
    '运行时': 'Runtime',
    '运行时长': 'Age',
    '调度': 'Scheduling',
    '节点管理': 'Node Management',
    '确认删除节点': 'Confirm delete node',
    '确认执行': 'Confirm action',
    '操作成功': 'Action succeeded',
    '请求失败': 'Request failed',
    '基础信息': 'Basic info',
    '状态：': 'Status:',
    '调度：': 'Scheduling:',
    '运行时：': 'Runtime:',
    '内核：': 'Kernel:',
    '内核': 'Kernel',
    '资源使用': 'Resource Usage',
    '内存 (Mi)': 'Memory (Mi)',
    '磁盘 (Mi)': 'Disk (Mi)',
    'Pod 列表': 'Pod List',
    '节点详情': 'Node Detail',
    '节点详情加载失败': 'Node detail load failed',
    '扩缩容': 'Scale',
    '更新镜像': 'Update image',
    '扩缩容完成': 'Scaled',
    '新的镜像地址': 'New image',
    '镜像更新完成': 'Image updated',
    '调整副本数': 'Adjust replicas',
    '副本数必填': 'Replicas is required',
    '当前镜像': 'Current image',
    '更新镜像 Tag': 'Update image tag',
    '切换命名空间': 'Switch namespace',
    '新建 Deployment': 'New Deployment',
    '副本': 'Replicas',
    '运行状态': 'Status',
    '重启次数': 'Restarts',
    'Pod 详情': 'Pod Detail',
    'Pod 详情获取失败': 'Pod detail fetch failed',
    'Pod IP': 'Pod IP',
    'Service 地址': 'Service address',
    '端口': 'Ports',
    '关联 Pods': 'Related Pods',
    '磁盘使用': 'Disk usage',
    '用于展示的描述信息': 'Description for display',
    '默认同应用名称': 'Default to app name',
    'CronJob 必填，如 */5 * * * *': 'CronJob required, e.g. */5 * * * *',
    '格式：registry/namespace/image:tag': 'Format: registry/namespace/image:tag',
    '容器对外暴露的端口': 'Ports exposed by container',
    '例如 cpu=500m, memory=128Mi': 'e.g. cpu=500m, memory=128Mi',
    '至少添加一个服务端口': 'Add at least one service port',
    '搜索 Pod (全局)': 'Search Pods (global)',
    '搜索': 'Search',
    '创建 Pod': 'Create Pod',
    '详情': 'Details',
    '重启': 'Restart',
    '确认重启': 'Confirm restart',
    '重启确认': 'Confirm restart',
    '重启成功': 'Restarted',
    '重启失败': 'Restart failed',
    '删除确认': 'Confirm deletion',
    '删除工作负载': 'Delete workload',
    '删除工作负载确认': 'Confirm workload deletion',
    '删除 Service': 'Delete Service',
    '删除 ConfigMap': 'Delete ConfigMap',
    '删除 Secret': 'Delete Secret',
    '删除存储卷': 'Delete Volume',
    'Service 详情': 'Service Detail',
    'Service 详情获取失败': 'Service detail fetch failed',
    '修改': 'Edit',
    '服务 / Ingress': 'Services / Ingress',
    '获取失败': 'Fetch failed',
    '确认删除': 'Confirm delete',
    '创建 Ingress': 'Create Ingress',
    '创建新的 Ingress 路由': 'Create new Ingress route',
    'Ingress Class': 'Ingress Class',
    '不指定': 'Not specified',
    '规则集': 'Rules',
    '添加规则': 'Add rule',
    '域名': 'Host',
    '路径': 'Path',
    '路径类型': 'Path type',
    '前缀匹配': 'Prefix',
    '精确匹配': 'Exact',
    '服务名称': 'Service name',
    '服务端口': 'Service port',
    '添加路径': 'Add path',
    'TLS 设置': 'TLS',
    '启用 TLS': 'Enable TLS',
    '密钥': 'Secret',
    '至少添加一条规则': 'Add at least one rule',
    '至少添加一个路径': 'Add at least one path',
    '域名必填': 'Host is required',
    '路径必填': 'Path is required',
    '请选择服务': 'Select a service',
    '请选择服务端口': 'Select a service port',
    'TLS 域名必选': 'TLS hosts required',
    'TLS Secret 必选': 'TLS secret required',
    'ConfigMap 详情': 'ConfigMap Detail',
    'ConfigMap 详情获取失败': 'ConfigMap detail fetch failed',
    '可多行内容，支持配置文件内容': 'Multi-line supported, including config files',
    '值将以 Base64 写入 Secret': 'Values will be base64-encoded',
    'Secret 详情': 'Secret Detail',
    'Secret 详情获取失败': 'Secret detail fetch failed',
    '配置管理': 'Config Management',
    'PVC 详情': 'PVC Detail',
    'PVC 详情获取失败': 'PVC detail fetch failed',
    '绑定卷': 'Bound Volume',
    '存储 (PVC)': 'Storage (PVC)',
    '仓库': 'Repositories',
    '本地 Charts': 'Local Charts',
    '搜索结果': 'Search Results',
    '请输入关键字并搜索': 'Enter keywords and search',
    '仓库名称': 'Repository name',
    '仓库 URL': 'Repository URL',
    '添加失败': 'Add failed',
    '安装': 'Install',
    '版本': 'Version',
    'Release 名称': 'Release name',
    'values.yaml (可选)': 'values.yaml (optional)',
    '安装成功': 'Install succeeded',
    '安装失败': 'Install failed',
    '搜索失败': 'Search failed',
    '确认卸载': 'Confirm uninstall',
    '卸载完成': 'Uninstalled',
    '卸载失败': 'Uninstall failed',
    '无法回滚': 'Cannot rollback',
    '当前已是最早版本': 'Already earliest version',
    '回滚完成': 'Rollback completed',
    '回滚失败': 'Rollback failed',
    '提示': 'Notice',
    '该 Release 不是本地 Chart，无法编辑': 'Release is not a local chart',
    '该 Chart 不是本地版本，无法删除': 'Chart is not a local version',
    '确认删除本地版本': 'Confirm delete local version',
    '上传成功': 'Upload succeeded',
    '上传失败': 'Upload failed',
    '选择版本': 'Select version',
    '返回应用版本列表': 'Back to releases',
    '当前版本：': 'Current version:',
    '保存新版本': 'Save new version',
    'Chart 资源目录': 'Chart resources',
    '输入关键字': 'Enter keywords',
    '请选择文件': 'Select a file',
    '请选择要保存的文件': 'Select a file to save',
    '撤销编辑': 'Revert changes',
    '选择文件进行编辑': 'Select a file to edit',
    '保存将创建新版本，版本号必填。': 'Saving creates a new version; version is required.',
    '保存为新版本': 'Save as new version',
    'Chart 版本号 *': 'Chart version *',
    '可选填写本次修改说明': 'Optional change notes',
    '确定': 'Confirm',
    '请填写新的 Chart 版本号': 'Enter new chart version',
    'Chart 版本号必填': 'Chart version is required',
    '版本已生成': 'Version created',
    '新增用户': 'Add User',
    '用户名': 'Username',
    '密码': 'Password',
    '设置初始密码': 'Set initial password',
    '权限': 'Permission',
    '创建新账号并分配权限': 'Create account and assign permission',
    '用户名和密码必填': 'Username and password required',
    '用户名已存在': 'Username already exists',
    '保存成功': 'Saved',
    '用户不存在': 'User not found',
    '编辑用户': 'Edit User',
    '重置密码（可选）': 'Reset password (optional)',
    '留空不修改': 'Leave blank to keep',
    '更新用户权限与密码': 'Update user role and password',
    '当前账号不存在，请重新登录': 'Current user missing, please login again',
    '当前账号未设置密码，可直接设置新密码。': 'Password not set; you can set a new one directly.',
    '当前密码': 'Current password',
    '请输入当前密码': 'Enter current password',
    '新密码': 'New password',
    '请输入新密码': 'Enter new password',
    '确认新密码': 'Confirm new password',
    '请再次输入新密码': 'Please enter new password again',
    '确认修改': 'Confirm change',
    '修改成功': 'Updated',
    '密码已更新': 'Password updated',
    '更新当前账号密码': 'Update account password',
    '仅管理员可查看与管理用户。': 'Admins only.',
    '编辑权限': 'Edit role',
    '无法删除': 'Cannot delete',
    'admin 用户不可删除': 'admin cannot be deleted',
    '确认删除用户': 'Confirm delete user',
    '搜索 Service (全局)': 'Search Services (global)',
    '搜索 ConfigMap (全局)': 'Search ConfigMaps (global)',
    '搜索 Secret (全局)': 'Search Secrets (global)',
    '搜索 PVC (全局)': 'Search PVCs (global)',
    '搜索 Chart': 'Search Chart',
    '新增仓库': 'Add repository',
    '回滚上一个版本': 'Rollback previous',
    '编辑文件': 'Edit files',
    '删除版本': 'Delete version',
    '卸载': 'Uninstall',
    '编辑最新版本': 'Edit latest version',
    '版本列表': 'Version list',
    '更新时间': 'Updated at',
    '关闭': 'Close',
    '请输入名称关键词': 'Search by name',
    '处理中...': 'Processing...',
    '参数缺失，无法打开编辑器': 'Missing parameters, cannot open editor'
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

function t(key) {
  const dict = I18N[currentLocale] || {};
  return dict[key] || key;
}

function setLocale(locale) {
  if (!SUPPORTED_LOCALES.includes(locale)) return;
  currentLocale = locale;
  localStorage.setItem(LOCALE_KEY, locale);
  applyStaticI18n();
  renderView(state.view);
}

function applyStaticI18n() {
  const navLabels = {
    dashboard: '仪表盘',
    clusters: '集群',
    nodes: '节点',
    workloads: '工作负载',
    pods: 'Pods',
    services: '服务/Ingress',
    storage: '存储',
    config: 'ConfigMap/Secret',
    helm: 'Helm 应用市场',
    users: '用户管理'
  };
  Object.entries(navLabels).forEach(([view, label]) => {
    const node = document.querySelector(`.nav-item[data-view="${view}"]`);
    if (node) node.textContent = t(label);
  });
  const clusterLabel = document.getElementById('cluster-label');
  if (clusterLabel) clusterLabel.textContent = t('单集群模式');
  const themeLabel = document.getElementById('theme-label');
  if (themeLabel) themeLabel.textContent = t('暗色模式');
  const roleLabel = document.getElementById('role-label');
  if (roleLabel) roleLabel.textContent = t('角色:');
  const langLabel = document.getElementById('lang-label');
  if (langLabel) langLabel.textContent = t('语言:');
  const roleSelect = document.getElementById('role-select');
  if (roleSelect) {
    const options = roleSelect.querySelectorAll('option');
    options.forEach(opt => {
      if (opt.value === 'readonly') opt.textContent = t('只读');
      if (opt.value === 'admin') opt.textContent = t('管理员');
    });
  }
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) logoutBtn.textContent = t('退出登录');
  const changePassBtn = document.getElementById('change-pass-btn');
  if (changePassBtn) changePassBtn.textContent = t('修改密码');
  const searchInput = document.getElementById('global-search');
  if (searchInput) searchInput.placeholder = t('请输入名称关键词');
  const modalCloseBtn = document.getElementById('modal-close');
  if (modalCloseBtn) modalCloseBtn.textContent = t('关闭');
  const userLabel = document.getElementById('user-label');
  if (userLabel) {
    const label = authState.token ? `${t('用户:')} ${authState.user}` : t('未登录');
    userLabel.textContent = label;
  }
}

function setActiveNav(view) {
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === view);
  });
}

function readAuth(storage) {
  try {
    const raw = storage.getItem(AUTH_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    return null;
  }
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

function loadAuthState() {
  const fromLocal = readAuth(localStorage);
  const fromSession = readAuth(sessionStorage);
  const source = fromLocal || fromSession;
  if (!source) return;
  authState.user = source.user || authState.user;
  authState.role = source.role || authState.role;
  authState.token = source.token || '';
  authState.storage = fromLocal ? 'local' : 'session';
}

function persistAuthState() {
  const payload = JSON.stringify({
    user: authState.user,
    role: authState.role,
    token: authState.token
  });
  const storage = authState.storage === 'session' ? sessionStorage : localStorage;
  storage.setItem(AUTH_KEY, payload);
}

function clearAuthState() {
  authState.token = '';
  localStorage.removeItem(AUTH_KEY);
  sessionStorage.removeItem(AUTH_KEY);
}

function ensureAuthenticated() {
  if (!authState.token) {
    window.location.href = '/login.html';
    return false;
  }
  return true;
}

function authUser() {
  return authState.user || 'demo';
}

function setModalTitle(title, icon = '', subtitle = '') {
  let html = '';
  if (icon) {
    html += `<span class="modal-title-icon">${icon}</span>`;
  }
  html += `<span>${t(title)}</span>`;
  if (subtitle) {
    html += `<small class="modal-subtitle">${t(subtitle)}</small>`;
  }
  modalTitle.innerHTML = html;
}

function openModal(title, body, asHtml = false, onClose = null, icon = '', subtitle = '') {
  setModalTitle(title, icon, subtitle);
  if (asHtml) {
    modalBody.innerHTML = body || '';
    modalBody.style.whiteSpace = 'normal';
  } else {
    modalBody.textContent = body || '';
    modalBody.style.whiteSpace = 'pre-wrap';
  }
  modalCleanup = onClose;
  modal.classList.remove('hidden');
}

function openConfirmModal(options) {
  const title = options.title || t('提示');
  const message = options.message || '';
  const icon = options.icon || '⚠️';
  const subtitle = options.subtitle || '';
  const confirmText = options.confirmText || t('确定');
  const cancelText = options.cancelText || t('取消');
  const body = `
    <form id="confirm-form">
      <div class="form-row">
        <div class="form-hint">${message}</div>
      </div>
      <div id="confirm-error" class="form-error hidden"></div>
      <div class="form-actions">
        <button class="button" type="button" id="confirm-cancel">${cancelText}</button>
        <button class="button primary" type="submit" id="confirm-submit">${confirmText}</button>
      </div>
    </form>
  `;
  openModal(title, body, true, null, icon, subtitle);
  const form = document.getElementById('confirm-form');
  const errorEl = document.getElementById('confirm-error');
  const submitBtn = document.getElementById('confirm-submit');
  const cancelBtn = document.getElementById('confirm-cancel');
  const showError = (msg) => {
    errorEl.textContent = msg;
    errorEl.classList.remove('hidden');
  };
  const clearError = () => {
    errorEl.textContent = '';
    errorEl.classList.add('hidden');
  };
  cancelBtn.addEventListener('click', closeModal);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError();
    submitBtn.disabled = true;
    const originalText = submitBtn.textContent;
    submitBtn.textContent = t('处理中...');
    try {
      await (options.onConfirm ? options.onConfirm() : Promise.resolve());
      closeModal();
    } catch (err) {
      showError(err.message || String(err));
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });
}

function closeModal() {
  modal.classList.add('hidden');
  if (modalCleanup) {
    modalCleanup();
    modalCleanup = null;
  }
}

modalClose.addEventListener('click', closeModal);

function toggleTheme() {
  document.body.classList.toggle('dark');
}

document.getElementById('toggle-theme').addEventListener('change', toggleTheme);

function request(path, options = {}) {
  const headers = Object.assign({
    'Content-Type': 'application/json',
    'X-User': authUser(),
    'X-Role': state.role
  }, options.headers || {});
  if (options.body instanceof FormData) {
    delete headers['Content-Type'];
  }
  return fetch(`${API_BASE}${path}`, { ...options, headers });
}

async function fetchJSON(path) {
  const res = await request(path);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || res.statusText);
  }
  return res.json();
}

async function requestJSON(path, options = {}) {
  const res = await request(path, options);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || res.statusText);
  }
  return res.json();
}

function renderSection(title, bodyHTML) {
  content.innerHTML = `<h2>${t(title)}</h2>${bodyHTML}`;
}

function renderTable(headers, rows, options = {}) {
  const head = headers.map(h => {
    if (typeof h === 'string') {
      return `<th>${t(h)}</th>`;
    }
    const label = h.label || '';
    const cls = h.className ? ` class="${h.className}"` : '';
    const style = h.style ? ` style="${h.style}"` : '';
    return `<th${cls}${style}>${t(label)}</th>`;
  }).join('');
  const body = rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('');
  const tableClass = options.className || 'table';
  return `<table class="${tableClass}"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

function renderTableWithIcons(headers, rows) {
  return renderTable(headers, rows, { className: 'table table-with-icons' });
}

function renderBar(used, total) {
  const safeTotal = total > 0 ? total : 1;
  const percent = Math.min(100, Math.max(0, Math.round((used / safeTotal) * 100)));
  return `
    <div>${used} / ${total}</div>
    <div class="progress"><span style="width:${percent}%"></span></div>
  `;
}

function iconCell(symbol, label = '') {
  const title = label ? ` title="${label}"` : '';
  return `<span class="list-icon"${title}>${symbol}</span>`;
}

function buildActionMenu(items) {
  const list = items.map(item => {
    const attrs = Object.entries(item.attrs || {})
      .map(([key, value]) => ` data-${key}="${String(value)}"`).join('');
    return `<button class="action-item" type="button" data-action="${item.action}"${attrs}>${item.label}</button>`;
  }).join('');
  return `
    <div class="action-menu">
      <button class="button action-toggle" type="button">${t('更多操作')}</button>
      <div class="action-list">${list}</div>
    </div>
  `;
}

const HELM_REMARKS_KEY = 'kubevis-helm-remarks';

function loadHelmRemarks() {
  if (Object.keys(state.helmRemarks || {}).length > 0) {
    return state.helmRemarks;
  }
  try {
    const raw = localStorage.getItem(HELM_REMARKS_KEY);
    state.helmRemarks = raw ? JSON.parse(raw) : {};
  } catch (err) {
    state.helmRemarks = {};
  }
  return state.helmRemarks;
}

function getHelmRemark(name, version) {
  const remarks = loadHelmRemarks();
  return remarks[`${name}@${version}`] || '';
}

function setHelmRemark(name, version, remark) {
  if (!remark) return;
  const remarks = loadHelmRemarks();
  remarks[`${name}@${version}`] = remark;
  try {
    localStorage.setItem(HELM_REMARKS_KEY, JSON.stringify(remarks));
  } catch (err) {
    // ignore persistence errors
  }
}

function renderVersionChips(name, versions) {
  return (versions || []).map(v => {
    const remark = getHelmRemark(name, v);
    const title = remark ? ` title="${remark}"` : '';
    const current = state.helmCurrentVersions && state.helmCurrentVersions[name] && state.helmCurrentVersions[name].has(v);
    const cls = current ? 'version-chip current' : 'version-chip';
    const currentLabel = current ? ` data-current="true" data-label="${t('当前')}"` : '';
    return `<button class="${cls}" data-action="local-open" data-name="${name}" data-version="${v}"${currentLabel}${title}>${v}</button>`;
  }).join('');
}

function normalizeChartName(chart) {
  if (!chart) return '';
  let name = chart;
  if (name.includes('local:')) {
    name = name.split('local:')[1];
  }
  if (name.includes('@')) {
    name = name.split('@')[0];
  }
  if (name.includes('/')) {
    name = name.split('/').pop();
  }
  return name;
}

function buildCurrentVersionMap(releases) {
  const map = {};
  (releases || []).forEach((rel) => {
    const name = normalizeChartName(rel.chart || '');
    const version = rel.chart_version || rel.chartVersion || '';
    if (!name || !version) return;
    if (!map[name]) map[name] = new Set();
    map[name].add(version);
  });
  return map;
}

function parseKeyValue(input) {
  const out = {};
  if (!input) return out;
  input.split(',').map(s => s.trim()).filter(Boolean).forEach(pair => {
    const [key, value] = pair.split('=');
    if (key) out[key.trim()] = (value || '').trim();
  });
  return out;
}

function parseTaintsInput(input) {
  if (!input) return [];
  return input.split(',').map(s => s.trim()).filter(Boolean);
}

function parseListInput(input) {
  if (!input) return [];
  return input.split(',').map(s => s.trim()).filter(Boolean);
}

function parsePortsInput(input) {
  if (!input) return [];
  return input.split(',').map(raw => raw.trim()).filter(Boolean).map(segment => {
    const [portPart, protoPart] = segment.split('/');
    const [portStr, targetStr] = portPart.split(':');
    const port = parseInt(portStr, 10);
    if (!port) return null;
    const target = targetStr ? parseInt(targetStr, 10) : 0;
    const protocol = protoPart ? protoPart.toUpperCase() : 'TCP';
    return { port, target_port: target, protocol };
  }).filter(Boolean);
}

function parsePVCMounts(input) {
  if (!input) return [];
  return input.split(',').map(raw => raw.trim()).filter(Boolean).map(pair => {
    const [claim, mount] = pair.split(':');
    if (!claim || !mount) return null;
    return { claim_name: claim.trim(), mount_path: mount.trim() };
  }).filter(Boolean);
}

function parseJSONMap(input) {
  if (!input) return {};
  const parsed = JSON.parse(input);
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    const out = {};
    Object.entries(parsed).forEach(([key, value]) => {
      out[key] = value === null || value === undefined ? '' : String(value);
    });
    return out;
  }
  throw new Error(t('JSON 必须是对象格式'));
}

function helpIcon(text) {
  const safe = (text || '').replace(/"/g, '&quot;');
  return `<span class="help" title="${safe}">?</span>`;
}

function renderKeyValueRow(key = '', value = '', options = {}) {
  const keyPlaceholder = options.keyPlaceholder || 'key';
  const valuePlaceholder = options.valuePlaceholder || 'value';
  const valueTag = options.valueTag || 'input';
  const valueType = options.valueType || 'text';
  const valueAttr = valueTag === 'input' ? ` type="${valueType}"` : '';
  const valueField = valueTag === 'textarea'
    ? `<textarea class="kv-value" rows="2" placeholder="${valuePlaceholder}">${value || ''}</textarea>`
    : `<input class="kv-value"${valueAttr} placeholder="${valuePlaceholder}" value="${value || ''}" />`;
  return `
    <div class="kv-row">
      <input class="kv-key" placeholder="${keyPlaceholder}" value="${key || ''}" />
      ${valueField}
      <button class="button ghost kv-remove" type="button">${t('删除')}</button>
    </div>
  `;
}

function renderKeyValueEditor(id, rows = [], options = {}) {
  const rendered = rows.length > 0
    ? rows.map(r => renderKeyValueRow(r.key, r.value, options)).join('')
    : renderKeyValueRow('', '', options);
  const addLabel = options.addLabel || t('添加');
  return `
    <div class="kv-wrapper" data-editor="${id}">
      <div class="kv-editor" id="${id}">${rendered}</div>
      <button class="button ghost kv-add" type="button" data-target="${id}">${addLabel}</button>
    </div>
  `;
}

function bindKeyValueEditor(id, options = {}) {
  const container = document.getElementById(id);
  if (!container) return;
  const wrapper = container.closest('.kv-wrapper');
  const addBtn = wrapper ? wrapper.querySelector('.kv-add') : null;
  container.addEventListener('click', (e) => {
    const removeBtn = e.target.closest('.kv-remove');
    if (removeBtn) {
      const row = removeBtn.closest('.kv-row');
      if (row) row.remove();
    }
  });
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      container.insertAdjacentHTML('beforeend', renderKeyValueRow('', '', options));
    });
  }
}

function readKeyValueEditor(id) {
  const container = document.getElementById(id);
  if (!container) return {};
  const out = {};
  container.querySelectorAll('.kv-row').forEach(row => {
    const key = row.querySelector('.kv-key')?.value.trim();
    const valueEl = row.querySelector('.kv-value');
    const value = valueEl ? valueEl.value.trim() : '';
    if (key) out[key] = value;
  });
  return out;
}

function setKeyValueEditor(id, values = {}, options = {}) {
  const container = document.getElementById(id);
  if (!container) return;
  const rows = Object.entries(values || {}).map(([key, value]) => renderKeyValueRow(key, value, options));
  container.innerHTML = rows.length > 0 ? rows.join('') : renderKeyValueRow('', '', options);
}

function renderPortRow(data = {}, mode = 'service') {
  const name = data.name || '';
  const port = data.port || data.container_port || '';
  const target = data.target_port || '';
  const protocol = (data.protocol || 'TCP').toUpperCase();
  const nodePort = data.node_port || '';
  if (mode === 'container') {
    return `
      <div class="port-row port-row-container">
        <input class="port-name" placeholder="${t('端口名称')}" value="${name}" />
        <input class="port-number" type="number" min="1" max="65535" placeholder="${t('容器端口')}" value="${port}" />
        <select class="port-protocol">
          <option value="TCP" ${protocol === 'TCP' ? 'selected' : ''}>TCP</option>
          <option value="UDP" ${protocol === 'UDP' ? 'selected' : ''}>UDP</option>
        </select>
        <button class="button ghost port-remove" type="button">${t('删除')}</button>
      </div>
    `;
  }
  return `
    <div class="port-row">
      <input class="port-name" placeholder="${t('名称')}" value="${name}" />
      <input class="port-number" type="number" min="1" max="65535" placeholder="${t('服务端口')}" value="${port}" />
      <input class="port-target" type="number" min="1" max="65535" placeholder="${t('目标端口')}" value="${target}" />
      <select class="port-protocol">
        <option value="TCP" ${protocol === 'TCP' ? 'selected' : ''}>TCP</option>
        <option value="UDP" ${protocol === 'UDP' ? 'selected' : ''}>UDP</option>
      </select>
      <input class="port-node" type="number" min="30000" max="32767" placeholder="NodePort" value="${nodePort}" />
      <button class="button ghost port-remove" type="button">${t('删除')}</button>
    </div>
  `;
}

function renderPortEditor(id, rows = [], mode = 'service') {
  const rendered = rows.length > 0
    ? rows.map(r => renderPortRow(r, mode)).join('')
    : renderPortRow({}, mode);
  const addLabel = mode === 'container' ? t('添加端口') : t('添加端口映射');
  return `
    <div class="port-wrapper" data-editor="${id}">
      <div class="port-editor" id="${id}">${rendered}</div>
      <button class="button ghost port-add" type="button" data-target="${id}" data-mode="${mode}">${addLabel}</button>
    </div>
  `;
}

function bindPortEditor(id) {
  const container = document.getElementById(id);
  if (!container) return;
  const wrapper = container.closest('.port-wrapper');
  const addBtn = wrapper ? wrapper.querySelector('.port-add') : null;
  const mode = addBtn ? addBtn.dataset.mode : 'service';
  container.addEventListener('click', (e) => {
    const removeBtn = e.target.closest('.port-remove');
    if (removeBtn) {
      const row = removeBtn.closest('.port-row');
      if (row) row.remove();
    }
  });
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      container.insertAdjacentHTML('beforeend', renderPortRow({}, mode));
    });
  }
}

function readPortEditor(id, mode = 'service') {
  const container = document.getElementById(id);
  if (!container) return [];
  const rows = [];
  container.querySelectorAll('.port-row').forEach(row => {
    const name = row.querySelector('.port-name')?.value.trim();
    const port = parseInt(row.querySelector('.port-number')?.value, 10);
    const protocol = row.querySelector('.port-protocol')?.value || 'TCP';
    if (!port) return;
    if (mode === 'container') {
      rows.push({
        name,
        container_port: port,
        protocol
      });
      return;
    }
    const target = parseInt(row.querySelector('.port-target')?.value, 10);
    const nodePort = parseInt(row.querySelector('.port-node')?.value, 10);
    rows.push({
      name,
      port,
      target_port: target || 0,
      protocol,
      node_port: nodePort || 0
    });
  });
  return rows;
}

function setPortEditor(id, rows = [], mode = 'service') {
  const container = document.getElementById(id);
  if (!container) return;
  const rendered = rows.length > 0
    ? rows.map(r => renderPortRow(r, mode)).join('')
    : renderPortRow({}, mode);
  container.innerHTML = rendered;
}

function renderMountRow(data = {}) {
  return `
    <div class="mount-row">
      <input class="mount-claim" placeholder="${t('PVC 名称')}" value="${data.claim_name || ''}" />
      <input class="mount-path" placeholder="${t('挂载路径 (/data)')}" value="${data.mount_path || ''}" />
      <button class="button ghost mount-remove" type="button">${t('删除')}</button>
    </div>
  `;
}

function setMountEditor(id, rows = []) {
  const container = document.getElementById(id);
  if (!container) return;
  const rendered = rows.length > 0 ? rows.map(r => renderMountRow(r)).join('') : renderMountRow({});
  container.innerHTML = rendered;
}

function renderMountEditor(id, rows = []) {
  const rendered = rows.length > 0 ? rows.map(r => renderMountRow(r)).join('') : renderMountRow({});
  return `
    <div class="mount-wrapper" data-editor="${id}">
      <div class="mount-editor" id="${id}">${rendered}</div>
      <button class="button ghost mount-add" type="button" data-target="${id}">${t('添加挂载')}</button>
    </div>
  `;
}

function bindMountEditor(id) {
  const container = document.getElementById(id);
  if (!container) return;
  const wrapper = container.closest('.mount-wrapper');
  const addBtn = wrapper ? wrapper.querySelector('.mount-add') : null;
  container.addEventListener('click', (e) => {
    const removeBtn = e.target.closest('.mount-remove');
    if (removeBtn) {
      const row = removeBtn.closest('.mount-row');
      if (row) row.remove();
    }
  });
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      container.insertAdjacentHTML('beforeend', renderMountRow({}));
    });
  }
}

function readMountEditor(id) {
  const container = document.getElementById(id);
  if (!container) return [];
  const rows = [];
  container.querySelectorAll('.mount-row').forEach(row => {
    const claim = row.querySelector('.mount-claim')?.value.trim();
    const path = row.querySelector('.mount-path')?.value.trim();
    if (claim && path) {
      rows.push({ claim_name: claim, mount_path: path });
    }
  });
  return rows;
}

function normalizeNamespace(value) {
  if (!value || value === 'all') return 'default';
  return value;
}

async function getNamespaces() {
  if (state.namespaces && state.namespaces.length > 0) {
    return state.namespaces;
  }
  try {
    const data = await fetchJSON('/namespaces');
    const items = (data.items || []).filter(Boolean);
    state.namespaces = items;
    return items;
  } catch (err) {
    return ['default'];
  }
}

function buildNamespaceOptions(namespaces, current, includeAll = true) {
  const unique = new Set((namespaces || []).filter(Boolean));
  if (current && current !== 'all' && !unique.has(current)) {
    unique.add(current);
  }
  const items = Array.from(unique).sort();
  const options = includeAll ? ['all', ...items] : items;
  return options.map(ns => `<option value="${ns}" ${ns === current ? 'selected' : ''}>${ns}</option>`).join('');
}

async function resolveContainer(ns, name, container) {
  if (container) return container;
  try {
    const detail = await fetchJSON(`/pods/${ns}/${name}`);
    const containers = detail.containers || [];
    return containers[0] || '';
  } catch (err) {
    return '';
  }
}

function buildDatalist(id, items) {
  const options = (items || []).map(item => `<option value="${item}"></option>`).join('');
  return `<datalist id="${id}">${options}</datalist>`;
}

function closeAllActionMenus() {
  document.querySelectorAll('.action-menu.open').forEach(menu => menu.classList.remove('open'));
}

function apiWebsocketURL(path, params = {}) {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  const url = new URL(`${proto}://${location.host}${API_BASE}${path}`);
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    url.searchParams.set(key, value);
  });
  return url.toString();
}

function podStatusBadge(pod) {
  const phase = (pod.phase || '').toLowerCase();
  const reason = (pod.reason || '').toLowerCase();
  if (reason.includes('crashloopbackoff') || reason.includes('imagepullbackoff') || reason.includes('errimagepull') || phase === 'failed') {
    return badge('Error', pod.reason || 'Error');
  }
  if (phase === 'pending' || reason.includes('containercreating') || reason.includes('podinitializing') || reason.includes('terminating') || phase === 'unknown') {
    return badge('Pending', pod.reason || 'Pending');
  }
  if (phase === 'running') {
    return badge('Running');
  }
  if (phase === 'succeeded' || reason.includes('completed') || reason.includes('stopped') || reason.includes('terminated')) {
    return badge('Stopped', pod.reason || 'Stopped');
  }
  return badge(pod.phase || 'Unknown', pod.reason || '');
}

function podStatusDot(pod) {
  const phase = (pod.phase || '').toLowerCase();
  const reason = (pod.reason || '').toLowerCase();
  if (reason.includes('crashloopbackoff') || reason.includes('imagepullbackoff') || reason.includes('errimagepull') || phase === 'failed') {
    return statusDot('Error', pod.reason || 'Error');
  }
  if (phase === 'pending' || reason.includes('containercreating') || reason.includes('podinitializing') || reason.includes('terminating') || phase === 'unknown') {
    return statusDot('Pending', pod.reason || 'Pending');
  }
  if (phase === 'running') {
    return statusDot('Running');
  }
  if (phase === 'succeeded' || reason.includes('completed') || reason.includes('stopped') || reason.includes('terminated')) {
    return statusDot('Stopped', pod.reason || 'Stopped');
  }
  return statusDot(pod.phase || 'Unknown', pod.reason || '');
}

function statusClass(status) {
  const normalized = (status || '').toLowerCase();
  if (normalized === 'ready' || normalized === 'running' || normalized === 'bound') return 'success';
  if (normalized === 'pending' || normalized === 'progressing' || normalized === 'terminating' || normalized === 'idle' || normalized === 'stopped') return 'warning';
  if (normalized === 'error' || normalized === 'failed') return 'error';
  if (normalized === 'notready' || normalized === 'unknown' || normalized === 'offline') return 'offline';
  return '';
}

function badge(status, detail = '') {
  const cls = statusClass(status);
  const label = detail ? `${status} (${detail})` : status;
  return `<span class="badge ${cls}">${label}</span>`;
}

function statusDot(status, detail = '') {
  const cls = statusClass(status);
  const label = detail ? `${status} (${detail})` : status;
  return `<span class="status-dot ${cls}">${label}</span>`;
}

function replicaStatusBadge(item) {
  const ready = item.ready || 0;
  const replicas = item.replicas || 0;
  const status = (item.status || '').toLowerCase();
  let cls = 'warning';
  if (status === 'failed') {
    cls = 'error';
  } else if (status === 'running' || (ready === replicas && replicas > 0)) {
    cls = 'success';
  }
  const label = `${ready}/${replicas}`;
  return `<span class="badge ${cls}">${label}</span>`;
}

function highlightYAML(text) {
  const escapeHTML = (str) => str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const applyToken = (line, regex, cls) => {
    return line.split(/(<[^>]+>)/g).map(segment => {
      if (segment.startsWith('<') && segment.endsWith('>')) return segment;
      return segment.replace(regex, (match) => `<span class="${cls}">${match}</span>`);
    }).join('');
  };

  const lines = (text || '').split('\n').map((raw) => {
    const escaped = escapeHTML(raw);
    const commentIndex = escaped.indexOf('#');
    let codePart = escaped;
    let commentPart = '';
    if (commentIndex >= 0) {
      codePart = escaped.slice(0, commentIndex);
      commentPart = escaped.slice(commentIndex);
    }
    codePart = codePart.replace(/^(\s*)([^:\s][^:]*?)(\s*):/, (m, indent, key, space) => {
      return `${indent}<span class="tok-key">${key}</span>${space}:`;
    });
    codePart = applyToken(codePart, /(\"[^\"]*\"|\'[^\']*\')/g, 'tok-string');
    codePart = applyToken(codePart, /\b(true|false|null)\b/gi, 'tok-bool');
    codePart = applyToken(codePart, /\b\d+(\.\d+)?\b/g, 'tok-number');
    if (commentPart) {
      commentPart = `<span class="tok-comment">${commentPart}</span>`;
    }
    return `${codePart}${commentPart}`;
  });
  return lines.join('\n');
}

function renderInfoList(pairs) {
  return pairs.map(([key, value]) => `
    <div class="form-row">
      <strong>${t(key)}</strong>
      <div>${value || '-'}</div>
    </div>
  `).join('');
}

async function openLogStream(ns, name, container) {
  let source = null;
  const selected = await resolveContainer(ns, name, container);
  const qs = selected ? `&container=${encodeURIComponent(selected)}` : '';
  openModal(`${t('日志')} ${ns}/${name}`, `<div class="log-stream" id="log-stream"></div>`, true, () => {
    if (source) source.close();
  });
  const target = document.getElementById('log-stream');
  source = new EventSource(`${API_BASE}/pods/${ns}/${name}/logs?follow=1&tail=200${qs}`);
  source.onmessage = (evt) => {
    target.textContent += `${evt.data}\n`;
    target.scrollTop = target.scrollHeight;
  };
  source.onerror = () => {
    target.textContent += `\n[${t('日志流已断开')}]\n`;
  };
}

function computeTerminalSize(el) {
  const width = el.clientWidth || 640;
  const height = el.clientHeight || 320;
  const cols = Math.max(40, Math.floor(width / 8));
  const rows = Math.max(12, Math.floor(height / 18));
  return { rows, cols };
}

async function openTerminal(ns, name, container) {
  let socket = null;
  let history = [];
  let historyIndex = 0;
  const selected = await resolveContainer(ns, name, container);
  const qs = selected ? `?container=${encodeURIComponent(selected)}` : '';
  openModal(`${t('终端')} ${ns}/${name}`, `
    <div class="terminal-output" id="terminal-output" tabindex="0"></div>
    <div class="terminal-bar">
      <input id="terminal-capture" class="terminal-capture" type="text" autocomplete="off" />
      <button class="button" id="terminal-ctrlc">Ctrl+C</button>
      <button class="button" id="terminal-clear">${t('清屏')}</button>
    </div>
    <div class="terminal-bar">
      <input id="terminal-command" type="text" placeholder="${t('快速命令（回车发送）')}" autocomplete="off" />
      <button class="button" id="terminal-send">${t('发送')}</button>
    </div>
  `, true, () => {
    window.removeEventListener('resize', handleResize);
    if (socket) socket.close();
  });
  const output = document.getElementById('terminal-output');
  const capture = document.getElementById('terminal-capture');
  const commandInput = document.getElementById('terminal-command');
  const sendBtn = document.getElementById('terminal-send');
  const ctrlBtn = document.getElementById('terminal-ctrlc');
  const clearBtn = document.getElementById('terminal-clear');
  output.addEventListener('click', () => capture.focus());
  output.addEventListener('focus', () => capture.focus());
  socket = new WebSocket(apiWebsocketURL(`/pods/${ns}/${name}/exec${qs}`, { role: state.role, user: authUser() }));
  const handleResize = () => {
    if (!socket || socket.readyState !== WebSocket.OPEN) return;
    const size = computeTerminalSize(output);
    socket.send(JSON.stringify({ type: 'resize', rows: size.rows, cols: size.cols }));
  };
  socket.onopen = () => {
    handleResize();
    capture.focus();
  };
  socket.onmessage = (evt) => {
    try {
      const msg = JSON.parse(evt.data);
      if (msg.type === 'stdout' || msg.type === 'stderr') {
        output.textContent += msg.data;
        if (output.textContent.length > 50000) {
          output.textContent = output.textContent.slice(-20000);
        }
      } else if (msg.type === 'error') {
        output.textContent += `\n[${t('错误')}] ${msg.data}\n`;
      }
    } catch (err) {
      output.textContent += evt.data;
    }
    output.scrollTop = output.scrollHeight;
  };
  socket.onerror = () => {
    output.textContent += `\n[${t('终端连接异常')}]\n`;
  };
  socket.onclose = () => {
    if (!output.textContent.trim() && state.role !== 'admin') {
      output.textContent = `[${t('终端需要管理员角色，请在右上角切换角色为管理员')}]`;
    }
  };
  const sendRaw = (value) => {
    if (!value || !socket || socket.readyState !== WebSocket.OPEN) return;
    socket.send(JSON.stringify({ type: 'stdin', data: value }));
  };
  const sendCommand = () => {
    const value = commandInput.value;
    if (!value || !socket || socket.readyState !== WebSocket.OPEN) return;
    socket.send(JSON.stringify({ type: 'stdin', data: `${value}\n` }));
    history.push(value);
    historyIndex = history.length;
    commandInput.value = '';
  };
  const sendKey = (e) => {
    if (e.isComposing) return;
    const key = e.key;
    if (e.ctrlKey && key.length === 1) {
      const code = key.toUpperCase().charCodeAt(0) & 31;
      sendRaw(String.fromCharCode(code));
      e.preventDefault();
      return;
    }
    if (e.metaKey || e.altKey) return;
    if (key.length === 1) {
      sendRaw(key);
      e.preventDefault();
      return;
    }
    switch (key) {
      case 'Enter':
        sendRaw('\n');
        e.preventDefault();
        break;
      case 'Backspace':
        sendRaw('\x7f');
        e.preventDefault();
        break;
      case 'Tab':
        sendRaw('\t');
        e.preventDefault();
        break;
      case 'Escape':
        sendRaw('\x1b');
        e.preventDefault();
        break;
      case 'ArrowUp':
        sendRaw('\x1b[A');
        e.preventDefault();
        break;
      case 'ArrowDown':
        sendRaw('\x1b[B');
        e.preventDefault();
        break;
      case 'ArrowRight':
        sendRaw('\x1b[C');
        e.preventDefault();
        break;
      case 'ArrowLeft':
        sendRaw('\x1b[D');
        e.preventDefault();
        break;
      case 'Delete':
        sendRaw('\x1b[3~');
        e.preventDefault();
        break;
      case 'Home':
        sendRaw('\x1b[H');
        e.preventDefault();
        break;
      case 'End':
        sendRaw('\x1b[F');
        e.preventDefault();
        break;
      case 'PageUp':
        sendRaw('\x1b[5~');
        e.preventDefault();
        break;
      case 'PageDown':
        sendRaw('\x1b[6~');
        e.preventDefault();
        break;
      default:
        break;
    }
  };
  capture.addEventListener('keydown', sendKey);
  capture.addEventListener('compositionend', (e) => {
    if (e.data) {
      sendRaw(e.data);
    }
    capture.value = '';
  });
  capture.addEventListener('paste', (e) => {
    const text = e.clipboardData ? e.clipboardData.getData('text') : '';
    if (text) sendRaw(text);
    e.preventDefault();
  });
  capture.addEventListener('input', () => {
    capture.value = '';
  });

  commandInput.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp') {
      if (historyIndex > 0) {
        historyIndex -= 1;
        commandInput.value = history[historyIndex] || '';
      }
      e.preventDefault();
      return;
    }
    if (e.key === 'ArrowDown') {
      if (historyIndex < history.length - 1) {
        historyIndex += 1;
        commandInput.value = history[historyIndex] || '';
      } else {
        historyIndex = history.length;
        commandInput.value = '';
      }
      e.preventDefault();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      sendCommand();
    }
  });
  sendBtn.addEventListener('click', sendCommand);
  ctrlBtn.addEventListener('click', () => {
    if (!socket || socket.readyState !== WebSocket.OPEN) return;
    socket.send(JSON.stringify({ type: 'stdin', data: '\u0003' }));
  });
  clearBtn.addEventListener('click', () => {
    output.textContent = '';
  });
  window.addEventListener('resize', handleResize);
}

async function renderDashboard() {
  try {
    const data = await fetchJSON('/dashboard');
    const cards = `
      <div class="card-grid">
        <div class="card stat-card">
          <div class="stat-header">
            <div class="stat-title"><span class="stat-icon">🖥️</span><span>Nodes</span></div>
            <span class="trend up">↑</span>
          </div>
          <div class="stat">${data.counts.nodes}</div>
        </div>
        <div class="card stat-card">
          <div class="stat-header">
            <div class="stat-title"><span class="stat-icon">🧊</span><span>Pods</span></div>
            <span class="trend neutral">→</span>
          </div>
          <div class="stat">${data.counts.pods}</div>
        </div>
        <div class="card stat-card">
          <div class="stat-header">
            <div class="stat-title"><span class="stat-icon">📦</span><span>Deployments</span></div>
            <span class="trend up">↑</span>
          </div>
          <div class="stat">${data.counts.deployments}</div>
        </div>
        <div class="card stat-card">
          <div class="stat-header">
            <div class="stat-title"><span class="stat-icon">🔗</span><span>Services</span></div>
            <span class="trend down">↓</span>
          </div>
          <div class="stat">${data.counts.services}</div>
        </div>
      </div>
    `;
    const usage = `
      <div class="card-grid" style="margin-top:16px;">
        <div class="card"><h4>${t('CPU 使用')} (m)</h4><div class="stat">${data.usage.cpu_usage_milli} / ${data.usage.cpu_capacity_milli}</div></div>
        <div class="card"><h4>${t('内存使用')} (Mi)</h4><div class="stat">${data.usage.mem_usage_mi} / ${data.usage.mem_capacity_mi}</div></div>
      </div>
    `;
    const warnings = data.warnings || [];
    const warningRows = warnings.map(w => [
      iconCell('⚠️', 'Warning'),
      w.namespace,
      statusDot('Warning', w.reason || ''),
      w.message,
      w.last_seen
    ]);
    const warningTable = renderTableWithIcons(['', t('命名空间'), t('原因'), t('消息'), t('时间')], warningRows);
    const abnormal = data.abnormal_pods || [];
    const abnormalRows = abnormal.map(p => [
      iconCell('🚨', 'Abnormal'),
      p.namespace,
      p.name,
      podStatusDot(p),
      p.reason || '-'
    ]);
    const abnormalTable = renderTableWithIcons(['', t('命名空间'), 'Pod', t('状态'), t('原因')], abnormalRows);

    renderSection(t('仪表盘'), `${cards}${usage}<div class="card" style="margin-top:16px;"><h4>${t('24h 警告事件')}</h4>${warningTable}</div><div class="card" style="margin-top:16px;"><h4>${t('异常 Pod')}</h4>${abnormalTable}</div>`);
  } catch (err) {
    renderSection(t('仪表盘'), `<div class="card">${t('加载失败')}: ${err.message}</div>`);
  }
}

function openClusterForm() {
  openModal(t('添加集群'), `
    <form id="cluster-form">
      <div class="form-grid">
        <div class="form-row">
          <label>${t('集群名称')}</label>
          <input id="cluster-name" type="text" placeholder="prod-cluster" required />
        </div>
        <div class="form-row">
          <label>${t('kubeconfig 路径')}</label>
          <input id="cluster-kubeconfig" type="text" placeholder="/var/run/kubeconfig" />
        </div>
        <div class="form-row">
          <label>Context</label>
          <input id="cluster-context" type="text" placeholder="context-name" />
        </div>
        <div class="form-row">
          <label>${t('备注')}</label>
          <input id="cluster-desc" type="text" placeholder="${t('生产集群')}" />
        </div>
      </div>
      <div class="form-actions">
        <button class="button primary" type="submit">${t('保存')}</button>
      </div>
    </form>
  `, true, null, '🧭', t('绑定新的集群配置'));

  const form = document.getElementById('cluster-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: document.getElementById('cluster-name').value.trim(),
        kubeconfig: document.getElementById('cluster-kubeconfig').value.trim(),
        context: document.getElementById('cluster-context').value.trim(),
        description: document.getElementById('cluster-desc').value.trim()
      };
      if (!payload.name) {
        openModal(t('保存失败'), t('集群名称必填'));
        return;
      }
      await requestJSON('/clusters', { method: 'POST', body: JSON.stringify(payload) });
      openModal(t('保存完成'), payload.name);
      renderClusters();
    } catch (err) {
      openModal(t('保存失败'), err.message);
    }
  });
}

async function renderClusters() {
  try {
    const data = await fetchJSON('/clusters');
    const items = data.items || [];
    const current = data.current || 'default';
    const options = Array.from(new Set(['default', ...items.map(c => c.name)]));
    const rows = items.map(c => [
      iconCell('🧭', 'Cluster'),
      c.name,
      c.name === current ? badge('Running') : '-',
      c.kubeconfig || '-',
      c.context || '-',
      c.description || '-',
      c.added_at || '-',
      buildActionMenu([
        { label: t('删除'), action: 'cluster-delete', attrs: { name: c.name } }
      ])
    ]);
    const toolbar = `
      <div class="toolbar">
        <select id="cluster-current">
          ${options.map(name => `<option value="${name}" ${name === current ? 'selected' : ''}>${name}</option>`).join('')}
        </select>
        <button class="button" id="cluster-switch">${t('切换集群')}</button>
        <button class="button" id="cluster-refresh">${t('刷新')}</button>
        <button class="button primary" id="cluster-add">${t('添加集群')}</button>
      </div>
    `;
    const table = renderTableWithIcons(['', t('名称'), t('当前'), 'kubeconfig', 'Context', t('备注'), t('添加时间'), t('操作')], rows);
    const currentInfo = `<div class="card" style="margin-bottom:12px;">${t('当前集群')}: <strong>${current}</strong></div>`;
    renderSection(t('集群管理'), `${currentInfo}${toolbar}<div class="card">${table}</div>`);

    document.getElementById('cluster-refresh').addEventListener('click', renderClusters);
    document.getElementById('cluster-add').addEventListener('click', openClusterForm);
    document.getElementById('cluster-switch').addEventListener('click', async () => {
      const selected = document.getElementById('cluster-current').value;
      if (!selected) return;
      try {
        await requestJSON('/clusters/current', { method: 'POST', body: JSON.stringify({ name: selected }) });
        openModal(t('切换完成'), selected);
        renderClusters();
      } catch (err) {
        openModal(t('切换失败'), err.message);
      }
    });
    content.querySelectorAll('button[data-action="cluster-delete"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const name = btn.dataset.name;
        if (!confirm(`${t('确认删除集群')} ${name} ?`)) return;
        try {
          await requestJSON(`/clusters/${encodeURIComponent(name)}`, { method: 'DELETE' });
          openModal(t('删除完成'), name);
          renderClusters();
        } catch (err) {
          openModal(t('删除失败'), err.message);
        }
      });
    });
  } catch (err) {
    renderSection(t('集群管理'), `<div class="card">${t('加载失败')}: ${err.message}</div>`);
  }
}

function openNodeCreateForm() {
  openModal(t('添加节点'), `
    <form id="node-create-form">
      <div class="form-grid">
        <div class="form-row">
          <label>${t('节点名称')}</label>
          <input id="node-name" type="text" placeholder="node-1" required />
        </div>
        <div class="form-row">
          <label>${t('标签 (key=value,key2=value2)')}</label>
          <input id="node-labels" type="text" placeholder="role=worker,zone=cn-hz" />
        </div>
        <div class="form-row">
          <label>${t('污点 (key=value:NoSchedule,...)')}</label>
          <input id="node-taints" type="text" placeholder="dedicated=infra:NoSchedule" />
        </div>
      </div>
      <div class="form-row checkbox-row">
        <label class="checkbox">
          <input id="node-schedulable" type="checkbox" checked />
          <span>${t('允许调度 Pod')}</span>
        </label>
      </div>
      <div class="form-actions">
        <button class="button" type="button" id="node-cancel">${t('取消')}</button>
        <button class="button primary" type="submit">${t('保存')}</button>
      </div>
    </form>
  `, true, null, '🧩', t('填写节点基础信息'));

  document.getElementById('node-cancel').addEventListener('click', closeModal);
  const form = document.getElementById('node-create-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const name = document.getElementById('node-name').value.trim();
      const labelsInput = document.getElementById('node-labels').value.trim();
      const taintsInput = document.getElementById('node-taints').value.trim();
      const schedulable = document.getElementById('node-schedulable').checked;
      if (!name) {
        openModal(t('保存失败'), t('节点名称必填'));
        return;
      }
      await requestJSON('/nodes', {
        method: 'POST',
        body: JSON.stringify({
          name,
          labels: parseKeyValue(labelsInput),
          taints: parseTaintsInput(taintsInput),
          schedulable
        })
      });
      openModal(t('新增节点'), name);
      renderNodes();
    } catch (err) {
      openModal(t('新增失败'), err.message);
    }
  });
}

function openNodeLabelsForm(node) {
  openModal(`${t('更新标签')} - ${node}`, `
    <form id="node-label-form">
      <div class="form-row">
        <label>${t('标签 (key=value,key2=value2)')}</label>
        <input id="node-labels-input" type="text" placeholder="role=worker,zone=cn-hz" />
      </div>
      <div class="form-actions">
        <button class="button" type="button" id="node-label-cancel">${t('取消')}</button>
        <button class="button primary" type="submit">${t('保存')}</button>
      </div>
    </form>
  `, true, null, '🏷️', t('设置节点标签键值对'));

  document.getElementById('node-label-cancel').addEventListener('click', closeModal);
  const form = document.getElementById('node-label-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const input = document.getElementById('node-labels-input').value.trim();
      await requestJSON(`/nodes/${node}/labels`, {
        method: 'PATCH',
        body: JSON.stringify({ labels: parseKeyValue(input) })
      });
      openModal(t('标签已更新'), node);
      renderNodes();
    } catch (err) {
      openModal(t('更新失败'), err.message);
    }
  });
}

function openNodeTaintsForm(node) {
  openModal(`${t('更新污点')} - ${node}`, `
    <form id="node-taint-form">
      <div class="form-row">
        <label>${t('污点 (key=value:NoSchedule,...)')}</label>
        <input id="node-taints-input" type="text" placeholder="dedicated=infra:NoSchedule" />
      </div>
      <div class="form-actions">
        <button class="button" type="button" id="node-taint-cancel">${t('取消')}</button>
        <button class="button primary" type="submit">${t('保存')}</button>
      </div>
    </form>
  `, true, null, '🧷', t('设置节点污点策略'));

  document.getElementById('node-taint-cancel').addEventListener('click', closeModal);
  const form = document.getElementById('node-taint-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const input = document.getElementById('node-taints-input').value.trim();
      await requestJSON(`/nodes/${node}/taints`, {
        method: 'PATCH',
        body: JSON.stringify({ taints: parseTaintsInput(input) })
      });
      openModal(t('污点已更新'), node);
      renderNodes();
    } catch (err) {
      openModal(t('更新失败'), err.message);
    }
  });
}

async function renderNodes() {
  try {
    const data = await fetchJSON('/nodes');
    const rows = data.items.map(n => [
      iconCell('🖥️', 'Node'),
      `<button class="button" data-action="detail" data-node="${n.name}">${n.name}</button>`,
      statusDot(n.status),
      n.roles,
      n.ip,
      n.version,
      n.proxy_version || '-',
      n.runtime,
      n.os_image,
      n.kernel,
      n.age,
      n.schedulable ? t('可调度') : t('不可调度'),
      buildActionMenu([
        { label: 'Cordon', action: 'cordon', attrs: { node: n.name } },
        { label: 'Uncordon', action: 'uncordon', attrs: { node: n.name } },
        { label: 'Drain', action: 'drain', attrs: { node: n.name } },
        { label: t('标签'), action: 'labels', attrs: { node: n.name } },
        { label: t('污点'), action: 'taints', attrs: { node: n.name } },
        { label: t('删除'), action: 'delete', attrs: { node: n.name } }
      ])
    ]);
    const table = renderTableWithIcons(['', t('名称'), t('状态'), t('角色'), 'IP', 'Kubelet', 'KubeProxy', t('运行时'), 'OS', t('内核'), t('运行时长'), t('调度'), t('操作')], rows);
    const toolbar = `
      <div class="toolbar">
        <button class="button primary" id="node-add">${t('添加节点')}</button>
      </div>
    `;
    renderSection(t('节点管理'), `${toolbar}<div class="card">${table}</div>`);

    document.getElementById('node-add').addEventListener('click', openNodeCreateForm);

    content.querySelectorAll('button[data-action]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const action = btn.dataset.action;
        const node = btn.dataset.node;
        if (action === 'detail') {
          await showNodeDetail(node);
          return;
        }
        if (action === 'labels') {
          openNodeLabelsForm(node);
          return;
        }
        if (action === 'taints') {
          openNodeTaintsForm(node);
          return;
        }
        if (action === 'delete') {
          if (!confirm(`${t('确认删除节点')} ${node} ?`)) return;
          try {
            await requestJSON(`/nodes/${node}`, { method: 'DELETE' });
            openModal(t('删除完成'), node);
            renderNodes();
          } catch (err) {
            openModal(t('删除失败'), err.message);
          }
          return;
        }
        if (!confirm(`${t('确认执行')} ${action} ${node} ?`)) return;
        try {
          await requestJSON(`/nodes/${node}/${action}`, { method: 'POST' });
          openModal(t('操作成功'), `${action} ${node}`);
        } catch (err) {
          openModal(t('操作失败'), err.message || t('请求失败'));
        }
      });
    });
  } catch (err) {
    renderSection(t('节点管理'), `<div class="card">${t('加载失败')}: ${err.message}</div>`);
  }
}

async function showNodeDetail(node) {
  try {
    const data = await fetchJSON(`/nodes/${node}`);
    const labels = Object.entries(data.labels || {}).map(([k, v]) => `${k}=${v}`).join(', ') || '-';
    const taints = (data.taints || []).join(', ') || '-';
    const usage = data.usage || {};
    const alloc = data.allocatable || {};
    const cap = data.capacity || {};
    const cpu = renderBar(usage.cpu_usage_milli || 0, alloc.cpu_capacity_milli || cap.cpu_capacity_milli || 0);
    const mem = renderBar(usage.mem_usage_mi || 0, alloc.mem_capacity_mi || cap.mem_capacity_mi || 0);
    const storage = renderBar(usage.storage_usage_mi || 0, alloc.storage_capacity_mi || cap.storage_capacity_mi || 0);
    const pods = (data.pods || []).map(p => [
      p.namespace,
      p.name,
      podStatusDot(p),
      p.reason || '-'
    ]);
    const podsTable = renderTable([t('命名空间'), 'Pod', t('状态'), t('原因')], pods);

    const detail = `
      <div class="card">
        <h4>${t('基础信息')}</h4>
        <div>${t('状态：')}${badge(data.status || 'Unknown')}</div>
        <div>${t('调度：')}${data.schedulable ? t('可调度') : t('不可调度')}</div>
        <div>Kubelet：${data.version || '-'}</div>
        <div>KubeProxy：${data.proxy_version || '-'}</div>
        <div>${t('运行时：')}${data.runtime || '-'}</div>
        <div>OS：${data.os_image || '-'}</div>
        <div>${t('内核：')}${data.kernel || '-'}</div>
      </div>
      <div class="card" style="margin-top:12px;">
        <h4>${t('资源使用')}</h4>
        <div>CPU (m): ${cpu}</div>
        <div>${t('内存 (Mi)')}: ${mem}</div>
        <div>${t('磁盘 (Mi)')}: ${storage}</div>
      </div>
      <div class="card" style="margin-top:12px;">
        <h4>${t('标签')}</h4>
        <div>${labels}</div>
      </div>
      <div class="card" style="margin-top:12px;">
        <h4>${t('污点')}</h4>
        <div>${taints}</div>
      </div>
      <div class="card" style="margin-top:12px;">
        <h4>${t('Pod 列表')}</h4>
        ${podsTable}
      </div>
    `;
    openModal(`${t('节点详情')} ${node}`, detail, true);
  } catch (err) {
    openModal(t('节点详情加载失败'), err.message);
  }
}

async function renderWorkloads() {
  try {
    const nsValue = normalizeNamespace(state.namespace);
    if (nsValue !== state.namespace) {
      state.namespace = nsValue;
    }
    const [data, namespaces] = await Promise.all([
      fetchJSON(`/workloads/deployments?namespace=${state.namespace}`),
      getNamespaces()
    ]);
    const nsOptions = buildNamespaceOptions(namespaces, state.namespace, false);
    const rows = data.items.map(d => [
      iconCell('📦', 'Deployment'),
      d.namespace,
      d.name,
      replicaStatusBadge(d),
      `${d.replicas}`,
      d.images.join(', '),
      d.age,
      buildActionMenu([
        { label: t('扩缩容'), action: 'scale', attrs: { name: d.name, ns: d.namespace, replicas: d.replicas } },
        { label: t('更新镜像'), action: 'image', attrs: { name: d.name, ns: d.namespace, image: (d.images || [])[0] || '' } },
        { label: t('删除'), action: 'delete', attrs: { name: d.name, ns: d.namespace } }
      ])
    ]);
    const toolbar = `
      <div class="toolbar">
        <select id="ns-select">${nsOptions}</select>
        <button class="button" id="ns-apply">${t('切换命名空间')}</button>
        <button class="button primary" id="create-deploy">${t('新建 Deployment')}</button>
      </div>
    `;
    const table = renderTableWithIcons(['', t('命名空间'), t('名称'), t('运行状态'), t('副本'), t('镜像'), t('运行时长'), t('操作')], rows);
    renderSection(t('工作负载'), `${toolbar}<div class="card">${table}</div>`);

    document.getElementById('ns-apply').addEventListener('click', () => {
      state.namespace = document.getElementById('ns-select').value || 'default';
      renderWorkloads();
    });
    document.getElementById('ns-select').addEventListener('change', () => {
      state.namespace = document.getElementById('ns-select').value || 'default';
      renderWorkloads();
    });

    document.getElementById('create-deploy').addEventListener('click', async () => {
      openWorkloadCreateModal({ type: 'deployment', refresh: 'workloads' });
    });

    content.querySelectorAll('button[data-action]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const action = btn.dataset.action;
        const name = btn.dataset.name;
        const ns = btn.dataset.ns;
        if (action === 'scale') {
          openDeploymentScaleForm(ns, name, btn.dataset.replicas);
          return;
        }
        if (action === 'image') {
          openDeploymentImageForm(ns, name, btn.dataset.image);
          return;
        }
        if (action === 'delete') {
          openConfirmModal({
            title: t('删除工作负载'),
            subtitle: t('删除工作负载确认'),
            message: `${t('确认删除')} ${ns}/${name} ?`,
            icon: '🗑️',
            confirmText: t('删除'),
            onConfirm: async () => {
              await requestJSON(`/workloads/deployments/${ns}/${name}`, { method: 'DELETE' });
              openModal(t('删除完成'), `${ns}/${name}`);
              renderWorkloads();
            }
          });
          return;
        }
      });
    });
  } catch (err) {
    renderSection(t('工作负载'), `<div class="card">${t('加载失败')}: ${err.message}</div>`);
  }
}

async function openPodDetail(ns, name) {
  try {
    const data = await fetchJSON(`/pods/${ns}/${name}`);
    const body = renderInfoList([
      ['名称', `${data.namespace}/${data.name}`],
      ['状态', badge(data.phase, data.reason)],
      ['Pod IP', data.ip],
      ['Service 地址', (data.services || []).join(', ') || '-'],
      ['镜像', (data.images || []).join(', ') || '-'],
      ['副本', `${data.ready}/${data.total}`],
      ['CPU 使用', `${data.cpu_usage_milli} m`],
      ['内存使用', `${data.mem_usage_mi} Mi`],
      ['磁盘使用', `${data.storage_usage_mi} Mi`],
      ['节点', data.node]
    ]);
    openModal(`${t('Pod 详情')} ${ns}/${name}`, body, true);
  } catch (err) {
    openModal(t('Pod 详情获取失败'), err.message);
  }
}

function openDeploymentScaleForm(ns, name, currentReplicas) {
  const current = currentReplicas !== undefined && currentReplicas !== null ? String(currentReplicas) : '';
  openModal(t('扩缩容'), `
    <form id="scale-form">
      <div class="form-grid">
        <div class="form-row">
          <label>${t('副本数')}</label>
          <input id="scale-replicas" type="number" min="0" value="${current}" placeholder="1" required />
        </div>
      </div>
      <div id="scale-error" class="form-error hidden"></div>
      <div class="form-actions">
        <button class="button" type="button" id="scale-cancel">${t('取消')}</button>
        <button class="button primary" type="submit">${t('保存')}</button>
      </div>
    </form>
  `, true, null, '📈', t('调整副本数'));

  const form = document.getElementById('scale-form');
  const errorEl = document.getElementById('scale-error');
  const submitBtn = form.querySelector('button[type="submit"]');
  const showError = (msg) => {
    errorEl.textContent = msg;
    errorEl.classList.remove('hidden');
  };
  const clearError = () => {
    errorEl.textContent = '';
    errorEl.classList.add('hidden');
  };
  document.getElementById('scale-cancel').addEventListener('click', closeModal);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError();
    const replicas = parseInt(document.getElementById('scale-replicas').value, 10);
    if (!Number.isFinite(replicas)) {
      showError(t('副本数必填'));
      return;
    }
    submitBtn.disabled = true;
    submitBtn.textContent = t('保存中...');
    try {
      await request(`/workloads/deployments/${ns}/${name}/scale`, {
        method: 'POST',
        body: JSON.stringify({ replicas })
      });
      openModal(t('扩缩容完成'), `${name} -> ${replicas}`);
      renderWorkloads();
    } catch (err) {
      showError(err.message);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = t('保存');
    }
  });
}

function openDeploymentImageForm(ns, name, currentImage) {
  const current = currentImage || '';
  openModal(t('更新镜像'), `
    <form id="image-form">
      <div class="form-grid">
        <div class="form-row">
          <label>${t('镜像')}</label>
          <input id="image-value" type="text" value="${current}" placeholder="${t('新的镜像地址')}" required />
          ${current ? `<div class="form-hint">${t('当前镜像')}: ${current}</div>` : ''}
        </div>
      </div>
      <div id="image-error" class="form-error hidden"></div>
      <div class="form-actions">
        <button class="button" type="button" id="image-cancel">${t('取消')}</button>
        <button class="button primary" type="submit">${t('保存')}</button>
      </div>
    </form>
  `, true, null, '🧪', t('更新镜像 Tag'));

  const form = document.getElementById('image-form');
  const errorEl = document.getElementById('image-error');
  const submitBtn = form.querySelector('button[type="submit"]');
  const showError = (msg) => {
    errorEl.textContent = msg;
    errorEl.classList.remove('hidden');
  };
  const clearError = () => {
    errorEl.textContent = '';
    errorEl.classList.add('hidden');
  };
  document.getElementById('image-cancel').addEventListener('click', closeModal);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError();
    const image = document.getElementById('image-value').value.trim();
    if (!image) {
      showError(t('镜像必填'));
      return;
    }
    submitBtn.disabled = true;
    submitBtn.textContent = t('保存中...');
    try {
      await request(`/workloads/deployments/${ns}/${name}/image`, {
        method: 'POST',
        body: JSON.stringify({ image })
      });
      openModal(t('镜像更新完成'), image);
      renderWorkloads();
    } catch (err) {
      showError(err.message);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = t('保存');
    }
  });
}

async function openWorkloadCreateModal(preset = {}) {
  const namespaces = await getNamespaces();
  const nsValue = normalizeNamespace(preset.namespace || state.namespace);
  const nsOptions = buildNamespaceOptions(namespaces, nsValue, false);
  const typeValue = preset.type || 'deployment';
  const refreshTarget = preset.refresh || 'pods';
  const labelRows = Object.entries(preset.labels || {}).map(([key, value]) => ({ key, value }));
  const annotationRows = Object.entries(preset.annotations || {}).map(([key, value]) => ({ key, value }));
  openModal(t('创建工作负载'), `
    <form id="workload-create-form">
      <div class="mode-toggle">
        <button class="button ghost active" type="button" id="workload-mode-form">${t('表单')}</button>
        <button class="button ghost" type="button" id="workload-mode-yaml">YAML</button>
      </div>
      <div id="workload-form-panel">
        <div class="wizard">
          <div class="wizard-steps">
            <button class="wizard-step active" type="button" data-step="1">${t('1 基本信息')}</button>
            <button class="wizard-step" type="button" data-step="2">${t('2 容器镜像')}</button>
            <button class="wizard-step" type="button" data-step="3">${t('3 容器设置')}</button>
            <button class="wizard-step" type="button" data-step="4">${t('4 高级设置')}</button>
          </div>
          <div class="wizard-panel active" data-step="1">
            <div class="form-grid">
              <div class="form-row">
                <label>${t('控制器')}</label>
                <select id="workload-type">
                  <option value="deployment" ${typeValue === 'deployment' ? 'selected' : ''}>Deployment</option>
                  <option value="statefulset" ${typeValue === 'statefulset' ? 'selected' : ''}>StatefulSet</option>
                  <option value="cronjob" ${typeValue === 'cronjob' ? 'selected' : ''}>CronJob</option>
                </select>
              </div>
              <div class="form-row">
                <label>${t('名称')}</label>
                <input id="workload-name" type="text" placeholder="app-name" required />
              </div>
              <div class="form-row">
                <label>${t('命名空间')}</label>
                <select id="workload-ns">${nsOptions}</select>
              </div>
              <div class="form-row">
                <label>${t('副本数')}</label>
                <input id="workload-replicas" type="number" min="0" placeholder="1" />
              </div>
              <div class="form-row">
                <label>${t('Cron 调度')} ${helpIcon(t('CronJob 必填，如 */5 * * * *'))}</label>
                <input id="workload-schedule" type="text" placeholder="*/5 * * * *" />
              </div>
            </div>
            <div class="form-row">
              <label>${t('描述')}</label>
              <textarea id="workload-desc" rows="3" placeholder="${t('用于展示的描述信息')}"></textarea>
            </div>
            <div class="form-row">
              <label>${t('标签')}</label>
              ${renderKeyValueEditor('workload-labels', labelRows, { keyPlaceholder: 'key', valuePlaceholder: 'value', addLabel: t('添加标签') })}
            </div>
            <div class="form-row">
              <label>${t('注解')}</label>
              ${renderKeyValueEditor('workload-annotations', annotationRows, { keyPlaceholder: 'key', valuePlaceholder: 'value', addLabel: t('添加注解') })}
            </div>
          </div>
          <div class="wizard-panel" data-step="2">
            <div class="form-grid">
              <div class="form-row">
                <label>${t('容器名称')}</label>
                <input id="workload-container-name" type="text" placeholder="${t('默认同应用名称')}" />
              </div>
              <div class="form-row">
                <label>${t('镜像')} ${helpIcon(t('格式：registry/namespace/image:tag'))}</label>
                <input id="workload-image" type="text" placeholder="nginx:latest" required />
              </div>
              <div class="form-row">
                <label>${t('镜像拉取策略')}</label>
                <select id="workload-pull-policy">
                  <option value="">IfNotPresent</option>
                  <option value="Always">Always</option>
                  <option value="IfNotPresent">IfNotPresent</option>
                  <option value="Never">Never</option>
                </select>
              </div>
            </div>
            <div class="form-row">
              <label>${t('容器端口')} ${helpIcon(t('容器对外暴露的端口'))}</label>
              ${renderPortEditor('workload-ports', [], 'container')}
            </div>
            <div class="form-row">
              <label>${t('环境变量')}</label>
              ${renderKeyValueEditor('workload-env', [], { keyPlaceholder: 'name', valuePlaceholder: 'value', addLabel: t('添加变量') })}
            </div>
          </div>
          <div class="wizard-panel" data-step="3">
            <div class="form-row">
              <label>${t('资源请求')} ${helpIcon(t('例如 cpu=500m, memory=128Mi'))}</label>
              ${renderKeyValueEditor('workload-req', [], { keyPlaceholder: 'cpu/memory', valuePlaceholder: 'value', addLabel: t('添加请求') })}
            </div>
            <div class="form-row">
              <label>${t('资源限制')}</label>
              ${renderKeyValueEditor('workload-limit', [], { keyPlaceholder: 'cpu/memory', valuePlaceholder: 'value', addLabel: t('添加限制') })}
            </div>
            <div class="form-row">
              <label>${t('ConfigMap 关联')}</label>
              <input id="workload-configmaps" type="text" placeholder="cm-a,cm-b" />
            </div>
            <div class="form-row">
              <label>${t('Secret 关联')}</label>
              <input id="workload-secrets" type="text" placeholder="secret-a,secret-b" />
            </div>
          </div>
          <div class="wizard-panel" data-step="4">
            <div class="form-row">
              <label>${t('挂载 PVC')}</label>
              ${renderMountEditor('workload-mounts')}
            </div>
            <div class="form-row">
              <label>${t('Service 类型')}</label>
              <select id="workload-service-type">
                <option value="">${t('不创建 Service')}</option>
                <option value="clusterip">ClusterIP</option>
                <option value="nodeport">NodePort</option>
                <option value="loadbalancer">LoadBalancer</option>
              </select>
            </div>
          </div>
          <div class="wizard-actions">
            <button class="button" type="button" id="wizard-prev">${t('上一步')}</button>
            <button class="button" type="button" id="wizard-next">${t('下一步')}</button>
            <button class="button primary" type="submit" id="wizard-submit">${t('创建')}</button>
          </div>
        </div>
      </div>
      <div id="workload-yaml-panel" class="hidden">
        <div class="code-editor">
          <pre id="workload-yaml-highlight" class="code-highlight"></pre>
          <textarea id="workload-yaml-input" rows="18" placeholder="${t('输入或粘贴 YAML')}"></textarea>
        </div>
        <div class="editor-footer">
          <div class="editor-hint">${t('切换模式会校验 YAML。')}</div>
          <div class="editor-footer-actions">
            <button class="button" type="button" id="workload-yaml-apply">${t('应用到表单')}</button>
            <button class="button primary" type="button" id="workload-yaml-create">${t('创建')}</button>
          </div>
        </div>
      </div>
      <div id="workload-error" class="form-error hidden"></div>
    </form>
  `, true, null, '📦', t('创建新的工作负载与服务配置'));

  bindKeyValueEditor('workload-labels', { keyPlaceholder: 'key', valuePlaceholder: 'value' });
  bindKeyValueEditor('workload-annotations', { keyPlaceholder: 'key', valuePlaceholder: 'value' });
  bindKeyValueEditor('workload-env', { keyPlaceholder: 'name', valuePlaceholder: 'value' });
  bindKeyValueEditor('workload-req', { keyPlaceholder: 'cpu/memory', valuePlaceholder: 'value' });
  bindKeyValueEditor('workload-limit', { keyPlaceholder: 'cpu/memory', valuePlaceholder: 'value' });
  bindPortEditor('workload-ports');
  bindMountEditor('workload-mounts');

  const formPanel = document.getElementById('workload-form-panel');
  const yamlPanel = document.getElementById('workload-yaml-panel');
  const yamlInput = document.getElementById('workload-yaml-input');
  const yamlHighlight = document.getElementById('workload-yaml-highlight');
  const yamlApplyBtn = document.getElementById('workload-yaml-apply');
  const yamlCreateBtn = document.getElementById('workload-yaml-create');
  const modeFormBtn = document.getElementById('workload-mode-form');
  const modeYamlBtn = document.getElementById('workload-mode-yaml');

  const steps = Array.from(document.querySelectorAll('.wizard-step'));
  const panels = Array.from(document.querySelectorAll('.wizard-panel'));
  const prevBtn = document.getElementById('wizard-prev');
  const nextBtn = document.getElementById('wizard-next');
  const submitBtn = document.getElementById('wizard-submit');
  const errorEl = document.getElementById('workload-error');
  const typeSelect = document.getElementById('workload-type');
  const scheduleRow = document.getElementById('workload-schedule').closest('.form-row');
  let currentStep = 1;
  const totalSteps = 4;

  const showError = (msg) => {
    errorEl.textContent = msg;
    errorEl.classList.remove('hidden');
  };
  const clearError = () => {
    errorEl.textContent = '';
    errorEl.classList.add('hidden');
  };

  const setStep = (step) => {
    currentStep = Math.max(1, Math.min(totalSteps, step));
    panels.forEach(panel => panel.classList.toggle('active', Number(panel.dataset.step) === currentStep));
    steps.forEach(btn => btn.classList.toggle('active', Number(btn.dataset.step) === currentStep));
    prevBtn.disabled = currentStep === 1;
    nextBtn.style.display = currentStep === totalSteps ? 'none' : 'inline-flex';
    submitBtn.style.display = currentStep === totalSteps ? 'inline-flex' : 'none';
  };

  const validateStep = () => {
    clearError();
    const type = typeSelect.value;
    if (currentStep === 1) {
      const name = document.getElementById('workload-name').value.trim();
      const ns = document.getElementById('workload-ns').value || state.namespace;
      if (!name) {
        showError(t('名称必填'));
        return false;
      }
      if (!ns) {
        showError(t('命名空间必选'));
        return false;
      }
      if (type === 'cronjob') {
        const schedule = document.getElementById('workload-schedule').value.trim();
        if (!schedule) {
          showError(t('CronJob 需要填写调度表达式'));
          return false;
        }
      }
    }
    if (currentStep === 2) {
      const image = document.getElementById('workload-image').value.trim();
      if (!image) {
        showError(t('镜像必填'));
        return false;
      }
    }
    return true;
  };

  const validateAll = () => {
    clearError();
    const type = typeSelect.value;
    const name = document.getElementById('workload-name').value.trim();
    const ns = document.getElementById('workload-ns').value || state.namespace;
    const image = document.getElementById('workload-image').value.trim();
    if (!name) {
      showError(t('名称必填'));
      return false;
    }
    if (!ns) {
      showError(t('命名空间必选'));
      return false;
    }
    if (!image) {
      showError(t('镜像必填'));
      return false;
    }
    if (type === 'cronjob') {
      const schedule = document.getElementById('workload-schedule').value.trim();
      if (!schedule) {
        showError(t('CronJob 需要填写调度表达式'));
        return false;
      }
    }
    return true;
  };

  const buildPayload = () => {
    const labels = readKeyValueEditor('workload-labels');
    const annotations = readKeyValueEditor('workload-annotations');
    const description = document.getElementById('workload-desc').value.trim();
    return {
      type: typeSelect.value,
      namespace: document.getElementById('workload-ns').value || state.namespace,
      name: document.getElementById('workload-name').value.trim(),
      image: document.getElementById('workload-image').value.trim(),
      container_name: document.getElementById('workload-container-name').value.trim(),
      image_pull_policy: document.getElementById('workload-pull-policy').value,
      schedule: document.getElementById('workload-schedule').value.trim(),
      service_type: document.getElementById('workload-service-type').value,
      env: readKeyValueEditor('workload-env'),
      requests: readKeyValueEditor('workload-req'),
      limits: readKeyValueEditor('workload-limit'),
      configmaps: parseListInput(document.getElementById('workload-configmaps').value),
      secrets: parseListInput(document.getElementById('workload-secrets').value),
      pvcs: readMountEditor('workload-mounts'),
      labels,
      annotations,
      description: description || undefined,
      ports: readPortEditor('workload-ports', 'container')
    };
  };

  const applyPayload = (payload = {}) => {
    const annotations = { ...(payload.annotations || {}) };
    if (payload.description && !annotations['kubesphere.io/description']) {
      document.getElementById('workload-desc').value = payload.description;
    }
    if (annotations['kubesphere.io/description']) {
      document.getElementById('workload-desc').value = annotations['kubesphere.io/description'];
      delete annotations['kubesphere.io/description'];
    }
    document.getElementById('workload-type').value = payload.type || 'deployment';
    document.getElementById('workload-name').value = payload.name || '';
    document.getElementById('workload-ns').value = payload.namespace || state.namespace;
    document.getElementById('workload-image').value = payload.image || '';
    document.getElementById('workload-container-name').value = payload.container_name || '';
    document.getElementById('workload-pull-policy').value = payload.image_pull_policy || '';
    document.getElementById('workload-service-type').value = payload.service_type || '';
    document.getElementById('workload-schedule').value = payload.schedule || '';
    document.getElementById('workload-replicas').value = payload.replicas !== undefined ? payload.replicas : '';
    document.getElementById('workload-configmaps').value = (payload.configmaps || []).join(',');
    document.getElementById('workload-secrets').value = (payload.secrets || []).join(',');
    setKeyValueEditor('workload-labels', payload.labels || {}, { keyPlaceholder: 'key', valuePlaceholder: 'value' });
    setKeyValueEditor('workload-annotations', annotations || {}, { keyPlaceholder: 'key', valuePlaceholder: 'value' });
    setKeyValueEditor('workload-env', payload.env || {}, { keyPlaceholder: 'name', valuePlaceholder: 'value' });
    setKeyValueEditor('workload-req', payload.requests || {}, { keyPlaceholder: 'cpu/memory', valuePlaceholder: 'value' });
    setKeyValueEditor('workload-limit', payload.limits || {}, { keyPlaceholder: 'cpu/memory', valuePlaceholder: 'value' });
    setPortEditor('workload-ports', payload.ports || [], 'container');
    setMountEditor('workload-mounts', payload.pvcs || []);
    updateScheduleVisible();
  };

  steps.forEach(btn => {
    btn.addEventListener('click', () => {
      const next = Number(btn.dataset.step);
      if (next > currentStep && !validateStep()) return;
      setStep(next);
    });
  });
  prevBtn.addEventListener('click', () => setStep(currentStep - 1));
  nextBtn.addEventListener('click', () => {
    if (!validateStep()) return;
    setStep(currentStep + 1);
  });

  const updateScheduleVisible = () => {
    const type = typeSelect.value;
    scheduleRow.style.display = type === 'cronjob' ? 'flex' : 'none';
  };
  updateScheduleVisible();
  typeSelect.addEventListener('change', updateScheduleVisible);

  const updateYamlHighlight = () => {
    if (!yamlHighlight) return;
    yamlHighlight.innerHTML = `${highlightYAML(yamlInput.value)}\n`;
  };
  if (yamlInput) {
    yamlInput.addEventListener('input', updateYamlHighlight);
  }

  const setMode = (mode) => {
    const isYaml = mode === 'yaml';
    formPanel.classList.toggle('hidden', isYaml);
    yamlPanel.classList.toggle('hidden', !isYaml);
    modeFormBtn.classList.toggle('active', !isYaml);
    modeYamlBtn.classList.toggle('active', isYaml);
  };

  const loadYamlPreview = async () => {
    if (!validateAll()) return false;
    try {
      const payload = buildPayload();
      const preview = await requestJSON('/workloads/create?preview=true', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      yamlInput.value = preview.yaml || '';
      updateYamlHighlight();
      return true;
    } catch (err) {
      showError(err.message);
      return false;
    }
  };

  const parseYamlToForm = async () => {
    clearError();
    const yamlText = yamlInput.value.trim();
    if (!yamlText) {
      showError(t('YAML 内容不能为空'));
      return null;
    }
    try {
      const payload = await requestJSON('/workloads/parse', {
        method: 'POST',
        body: JSON.stringify({ yaml: yamlText })
      });
      applyPayload(payload);
      return payload;
    } catch (err) {
      showError(err.message);
      return null;
    }
  };

  modeFormBtn.addEventListener('click', async () => {
    if (!yamlPanel.classList.contains('hidden')) {
      const payload = await parseYamlToForm();
      if (!payload) return;
    }
    setMode('form');
  });
  modeYamlBtn.addEventListener('click', async () => {
    const ok = await loadYamlPreview();
    if (!ok) return;
    setMode('yaml');
  });

  yamlApplyBtn.addEventListener('click', async () => {
    const payload = await parseYamlToForm();
    if (!payload) return;
    setMode('form');
  });

  yamlCreateBtn.addEventListener('click', async () => {
    const payload = await parseYamlToForm();
    if (!payload) return;
    try {
      yamlCreateBtn.disabled = true;
      yamlCreateBtn.textContent = t('创建中...');
      await requestJSON('/workloads/create', { method: 'POST', body: JSON.stringify(payload) });
      openModal(t('创建成功'), `${payload.namespace}/${payload.name}`);
      if (refreshTarget === 'workloads') {
        renderWorkloads();
      } else {
        renderPods();
      }
    } catch (err) {
      showError(err.message);
    } finally {
      yamlCreateBtn.disabled = false;
      yamlCreateBtn.textContent = t('创建');
    }
  });

  const form = document.getElementById('workload-create-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateAll()) return;
    try {
      submitBtn.disabled = true;
      submitBtn.textContent = t('创建中...');
      const payload = buildPayload();
      const replicas = parseInt(document.getElementById('workload-replicas').value, 10);
      if (!Number.isNaN(replicas)) payload.replicas = replicas;
      if (!payload.name || !payload.image) {
      showError(t('名称和镜像为必填项'));
        return;
      }
      await requestJSON('/workloads/create', { method: 'POST', body: JSON.stringify(payload) });
      openModal(t('创建成功'), `${payload.namespace}/${payload.name}`);
      if (refreshTarget === 'workloads') {
        renderWorkloads();
      } else {
        renderPods();
      }
    } catch (err) {
      showError(err.message);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = t('创建');
    }
  });
}

async function renderPods() {
  try {
    const query = state.search.pods || '';
    const ns = state.namespace || 'default';
    const listNamespace = query ? 'all' : ns;
    const [data, allPods, namespaces] = await Promise.all([
      fetchJSON(`/pods?namespace=${encodeURIComponent(listNamespace)}&q=${encodeURIComponent(query)}`),
      fetchJSON('/pods?namespace=all'),
      getNamespaces()
    ]);
    const suggestions = (allPods.items || []).map(p => p.name);
    const nsOptions = buildNamespaceOptions(namespaces, ns, true);
    const toolbar = `
      <div class="toolbar">
        <select id="pods-ns-select">${nsOptions}</select>
        <input id="pods-query" list="pod-suggestions" placeholder="${t('搜索 Pod (全局)')}" value="${query}" />
        <button class="button" id="pods-search">${t('搜索')}</button>
        <button class="button" id="pods-refresh">${t('刷新')}</button>
        <button class="button primary" id="pods-create">${t('创建 Pod')}</button>
        ${buildDatalist('pod-suggestions', suggestions)}
      </div>
    `;
    const rows = (data.items || []).map(p => [
      iconCell('🧊', 'Pod'),
      p.namespace,
      p.name,
      podStatusBadge(p),
      `${p.ready}/${p.total}`,
      p.node || '-',
      p.restarts,
      p.age,
      buildActionMenu([
        { label: t('详情'), action: 'pod-detail', attrs: { name: p.name, ns: p.namespace } },
        { label: t('日志'), action: 'pod-logs', attrs: { name: p.name, ns: p.namespace } },
        { label: t('终端'), action: 'pod-exec', attrs: { name: p.name, ns: p.namespace } },
        { label: t('重启'), action: 'pod-restart', attrs: { name: p.name, ns: p.namespace } }
      ])
    ]);
    const table = renderTableWithIcons(['', t('命名空间'), t('名称'), t('状态'), t('副本'), t('节点'), t('重启次数'), t('运行时长'), t('操作')], rows);
    renderSection('Pods', `${toolbar}<div class="card">${table}</div>`);

    document.getElementById('pods-search').addEventListener('click', () => {
      state.namespace = document.getElementById('pods-ns-select').value || 'default';
      state.search.pods = document.getElementById('pods-query').value.trim();
      renderPods();
    });
    document.getElementById('pods-ns-select').addEventListener('change', () => {
      state.namespace = document.getElementById('pods-ns-select').value || 'default';
      renderPods();
    });
    document.getElementById('pods-refresh').addEventListener('click', renderPods);
    document.getElementById('pods-create').addEventListener('click', () => {
      openWorkloadCreateModal();
    });

    content.querySelectorAll('button[data-action="pod-detail"]').forEach(btn => {
      btn.addEventListener('click', () => openPodDetail(btn.dataset.ns, btn.dataset.name));
    });
    content.querySelectorAll('button[data-action="pod-logs"]').forEach(btn => {
      btn.addEventListener('click', () => {
        openLogStream(btn.dataset.ns, btn.dataset.name);
      });
    });
    content.querySelectorAll('button[data-action="pod-exec"]').forEach(btn => {
      btn.addEventListener('click', () => {
        openTerminal(btn.dataset.ns, btn.dataset.name);
      });
    });
    content.querySelectorAll('button[data-action="pod-restart"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const ns = btn.dataset.ns;
        const name = btn.dataset.name;
        openConfirmModal({
          title: t('重启'),
          subtitle: t('重启确认'),
          message: `${t('确认重启')} ${ns}/${name} ?`,
          icon: '🔁',
          confirmText: t('重启'),
          onConfirm: async () => {
            await requestJSON(`/pods/${ns}/${name}/restart`, { method: 'POST' });
            openModal(t('重启成功'), `${ns}/${name}`);
            renderPods();
          }
        });
      });
    });
  } catch (err) {
    renderSection('Pods', `<div class="card">${t('加载失败')}: ${err.message}</div>`);
  }
}

async function openServiceDetail(ns, name) {
  try {
    const data = await fetchJSON(`/services/${ns}/${name}`);
    const body = renderInfoList([
      ['名称', `${data.namespace}/${data.name}`],
      ['类型', data.type],
      ['ClusterIP', data.cluster_ip],
      ['端口', data.ports],
      ['关联 Pods', (data.pods || []).join(', ') || '-']
    ]);
    openModal(`${t('Service 详情')} ${ns}/${name}`, body, true);
  } catch (err) {
    openModal(t('Service 详情获取失败'), err.message);
  }
}

async function openServiceForm(mode, preset = {}) {
  const isEdit = mode === 'edit';
  const title = isEdit ? `${t('编辑 Service')} ${preset.namespace}/${preset.name}` : t('创建 Service');
  const nameAttr = isEdit ? `value="${preset.name}" disabled` : `value="${preset.name || ''}"`;
  const nsValue = isEdit ? preset.namespace : normalizeNamespace(preset.namespace || state.namespace);
  const nsAttr = `value="${nsValue}"`;
  const namespaces = await getNamespaces();
  const nsOptions = buildNamespaceOptions(namespaces, nsValue, false);
  const nsField = isEdit
    ? `<input id="svc-ns" type="text" ${nsAttr} disabled />`
    : `<select id="svc-ns">${nsOptions}</select>`;
  const typeValue = (preset.type || '').toLowerCase();
  const portRows = preset.ports_detail || [];
  const selectorRows = Object.entries(preset.selector || {}).map(([key, value]) => ({ key, value }));
  openModal(title, `
    <form id="service-form">
      <div class="form-grid">
        <div class="form-row">
          <label>${t('名称')}</label>
          <input id="svc-name" type="text" ${nameAttr} required />
        </div>
        <div class="form-row">
          <label>${t('命名空间')}</label>
          ${nsField}
        </div>
        <div class="form-row">
          <label>${t('类型')}</label>
          <select id="svc-type">
            <option value="">${t('不修改')}</option>
            <option value="clusterip" ${typeValue === 'clusterip' ? 'selected' : ''}>ClusterIP</option>
            <option value="nodeport" ${typeValue === 'nodeport' ? 'selected' : ''}>NodePort</option>
            <option value="loadbalancer" ${typeValue === 'loadbalancer' ? 'selected' : ''}>LoadBalancer</option>
            <option value="externalname" ${typeValue === 'externalname' ? 'selected' : ''}>ExternalName</option>
          </select>
        </div>
      </div>
      <div class="form-row">
        <label>${t('选择器')}</label>
        ${renderKeyValueEditor('svc-selector', selectorRows, { keyPlaceholder: 'label', valuePlaceholder: 'value', addLabel: t('添加选择器') })}
      </div>
      <div class="form-row">
        <label>${t('端口映射')} ${helpIcon(t('至少添加一个服务端口'))}</label>
        ${renderPortEditor('svc-ports', portRows, 'service')}
      </div>
      <div id="service-error" class="form-error hidden"></div>
      <div class="form-actions">
        <button class="button primary" type="submit">${isEdit ? t('保存') : t('创建')}</button>
      </div>
    </form>
  `, true, null, '🔗', isEdit ? t('更新 Service 配置') : t('创建新的 Service'));

  const form = document.getElementById('service-form');
  bindKeyValueEditor('svc-selector');
  bindPortEditor('svc-ports');
  const errorEl = document.getElementById('service-error');
  const submitBtn = form.querySelector('button[type="submit"]');
  const showError = (msg) => {
    errorEl.textContent = msg;
    errorEl.classList.remove('hidden');
  };
  const clearError = () => {
    errorEl.textContent = '';
    errorEl.classList.add('hidden');
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError();
    try {
      const ns = document.getElementById('svc-ns').value || state.namespace;
      const name = document.getElementById('svc-name').value.trim();
      const type = document.getElementById('svc-type').value;
      const ports = readPortEditor('svc-ports', 'service');
      const selector = readKeyValueEditor('svc-selector');

      const payload = {};
      if (!isEdit) {
        payload.namespace = ns;
        payload.name = name;
      }
      if (type) payload.type = type;
      if (ports.length > 0) payload.ports = ports;
      if (Object.keys(selector).length > 0) payload.selector = selector;

      if (!isEdit && (!name || !ns)) {
        showError(t('名称和命名空间必填'));
        return;
      }
      if (!isEdit && ports.length === 0) {
        showError(t('请至少添加一个端口映射'));
        return;
      }
      if (!isEdit && Object.keys(selector).length === 0) {
        showError(t('请填写选择器标签'));
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = isEdit ? t('保存中...') : t('创建中...');
      if (isEdit) {
        await requestJSON(`/services/${preset.namespace}/${preset.name}`, { method: 'PUT', body: JSON.stringify(payload) });
        openModal(t('更新完成'), `${preset.namespace}/${preset.name}`);
      } else {
        await requestJSON('/services', { method: 'POST', body: JSON.stringify(payload) });
        openModal(t('创建完成'), `${ns}/${name}`);
      }
      renderServices();
    } catch (err) {
      showError(err.message);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = isEdit ? t('保存') : t('创建');
    }
  });
}

async function openIngressCreateForm(preset = {}) {
  const namespaces = await getNamespaces();
  const nsValue = normalizeNamespace(preset.namespace || state.namespace);
  let serviceCache = {};
  let servicesList = [];
  let ingressClasses = [];
  let tlsSecrets = [];

  const loadIngressData = async (ns) => {
    const [services, classes, secrets] = await Promise.all([
      fetchJSON(`/services?namespace=${encodeURIComponent(ns)}`),
      fetchJSON('/ingressclasses'),
      fetchJSON(`/secrets?namespace=${encodeURIComponent(ns)}&type=tls`)
    ]);
    servicesList = services.items || [];
    ingressClasses = classes.items || [];
    tlsSecrets = secrets.items || [];
    serviceCache = {};
  };

  const buildServiceOptions = (selected = '') => {
    const options = servicesList.map(s => `<option value="${s.name}" ${s.name === selected ? 'selected' : ''}>${s.name}</option>`).join('');
    return `<option value="">${t('请选择服务')}</option>${options}`;
  };

  const buildIngressClassOptions = (selected = '') => {
    const options = ingressClasses.map(c => `<option value="${c.name}" ${c.name === selected ? 'selected' : ''}>${c.name}</option>`).join('');
    return `<option value="">${t('不指定')}</option>${options}`;
  };

  const buildTLSSecretOptions = (selected = '') => {
    const options = tlsSecrets.map(s => `<option value="${s.name}" ${s.name === selected ? 'selected' : ''}>${s.name}</option>`).join('');
    return `<option value="">${t('请选择')}</option>${options}`;
  };

  const ensureServicePorts = async (ns, serviceName) => {
    if (!serviceName) return [];
    if (serviceCache[serviceName]) return serviceCache[serviceName];
    const detail = await fetchJSON(`/services/${ns}/${serviceName}`);
    const ports = (detail.ports_detail || []).map(p => p.port).filter(Boolean);
    serviceCache[serviceName] = ports;
    return ports;
  };

  const buildPortOptions = (ports, selected = '') => {
    const options = (ports || []).map(p => `<option value="${p}" ${String(p) === String(selected) ? 'selected' : ''}>${p}</option>`).join('');
    return `<option value="">${t('请选择服务端口')}</option>${options}`;
  };

  const renderPathRow = (ruleId, index, data = {}) => {
    return `
      <div class="ingress-path" data-rule="${ruleId}" data-index="${index}">
        <input class="ingress-path-value" type="text" placeholder="/api" value="${data.path || ''}" />
        <select class="ingress-path-type">
          <option value="Prefix" ${data.path_type === 'Exact' ? '' : 'selected'}>${t('前缀匹配')}</option>
          <option value="Exact" ${data.path_type === 'Exact' ? 'selected' : ''}>${t('精确匹配')}</option>
        </select>
        <select class="ingress-service">${buildServiceOptions(data.service)}</select>
        <select class="ingress-port">${buildPortOptions(data.ports || [], data.port)}</select>
        <button class="button ghost ingress-path-remove" type="button">${t('删除')}</button>
      </div>
    `;
  };

  const renderRuleBlock = (ruleId, data = {}) => {
    const paths = data.paths && data.paths.length > 0 ? data.paths : [{}];
    return `
      <div class="ingress-rule" data-rule="${ruleId}">
        <div class="form-grid">
          <div class="form-row">
            <label>${t('域名')}</label>
            <input class="ingress-host" type="text" placeholder="example.com" value="${data.host || ''}" />
          </div>
          <div class="form-row ingress-rule-actions">
            <button class="button ghost ingress-rule-remove" type="button">${t('删除')}</button>
          </div>
        </div>
        <div class="ingress-paths">
          ${paths.map((p, idx) => renderPathRow(ruleId, idx, p)).join('')}
        </div>
        <button class="button ghost ingress-path-add" type="button" data-rule="${ruleId}">${t('添加路径')}</button>
      </div>
    `;
  };

  await loadIngressData(nsValue);

  openModal(t('创建 Ingress'), `
    <form id="ingress-form">
      <div class="form-grid">
        <div class="form-row">
          <label>${t('名称')}</label>
          <input id="ingress-name" type="text" placeholder="ingress-name" required />
        </div>
        <div class="form-row">
          <label>${t('命名空间')}</label>
          <select id="ingress-ns">${buildNamespaceOptions(namespaces, nsValue, false)}</select>
        </div>
        <div class="form-row">
          <label>${t('Ingress Class')}</label>
          <select id="ingress-class">${buildIngressClassOptions('')}</select>
        </div>
      </div>
      <div class="form-row">
        <label>${t('规则集')}</label>
        <div id="ingress-rules"></div>
        <button class="button ghost" type="button" id="ingress-rule-add">${t('添加规则')}</button>
      </div>
      <div class="form-row">
        <label>${t('TLS 设置')}</label>
        <label class="checkbox">
          <input id="ingress-tls-enable" type="checkbox" />
          <span>${t('启用 TLS')}</span>
        </label>
      </div>
      <div id="ingress-tls-panel" class="form-grid hidden">
        <div class="form-row">
          <label>${t('域名')}</label>
          <select id="ingress-tls-hosts" multiple></select>
        </div>
        <div class="form-row">
          <label>${t('密钥')}</label>
          <select id="ingress-tls-secret">${buildTLSSecretOptions('')}</select>
        </div>
      </div>
      <div id="ingress-error" class="form-error hidden"></div>
      <div class="form-actions">
        <button class="button" type="button" id="ingress-cancel">${t('取消')}</button>
        <button class="button primary" type="submit">${t('创建')}</button>
      </div>
    </form>
  `, true, null, '🌐', t('创建新的 Ingress 路由'));

  const form = document.getElementById('ingress-form');
  const rulesEl = document.getElementById('ingress-rules');
  const nsSelect = document.getElementById('ingress-ns');
  const classSelect = document.getElementById('ingress-class');
  const tlsEnable = document.getElementById('ingress-tls-enable');
  const tlsPanel = document.getElementById('ingress-tls-panel');
  const tlsHosts = document.getElementById('ingress-tls-hosts');
  const tlsSecret = document.getElementById('ingress-tls-secret');
  const errorEl = document.getElementById('ingress-error');
  const submitBtn = form.querySelector('button[type="submit"]');
  let ruleIndex = 0;

  const showError = (msg) => {
    errorEl.textContent = msg;
    errorEl.classList.remove('hidden');
  };
  const clearError = () => {
    errorEl.textContent = '';
    errorEl.classList.add('hidden');
  };

  const updateTLSHosts = () => {
    const hosts = Array.from(document.querySelectorAll('.ingress-host'))
      .map(el => el.value.trim())
      .filter(Boolean);
    const unique = Array.from(new Set(hosts));
    tlsHosts.innerHTML = unique.map(h => `<option value="${h}">${h}</option>`).join('');
  };

  const addRule = (data = {}) => {
    const html = renderRuleBlock(ruleIndex, data);
    rulesEl.insertAdjacentHTML('beforeend', html);
    ruleIndex += 1;
    updateTLSHosts();
  };

  addRule();

  document.getElementById('ingress-rule-add').addEventListener('click', () => addRule());
  document.getElementById('ingress-cancel').addEventListener('click', closeModal);
  tlsEnable.addEventListener('change', () => {
    tlsPanel.classList.toggle('hidden', !tlsEnable.checked);
  });

  rulesEl.addEventListener('input', (e) => {
    if (e.target.classList.contains('ingress-host')) {
      updateTLSHosts();
    }
  });

  rulesEl.addEventListener('click', (e) => {
    const removeRule = e.target.closest('.ingress-rule-remove');
    if (removeRule) {
      const rule = removeRule.closest('.ingress-rule');
      if (rule) rule.remove();
      updateTLSHosts();
      return;
    }
    const addPath = e.target.closest('.ingress-path-add');
    if (addPath) {
      const ruleId = addPath.dataset.rule;
      const container = addPath.closest('.ingress-rule');
      if (!container) return;
      const pathsEl = container.querySelector('.ingress-paths');
      const idx = pathsEl.querySelectorAll('.ingress-path').length;
      pathsEl.insertAdjacentHTML('beforeend', renderPathRow(ruleId, idx));
      return;
    }
    const removePath = e.target.closest('.ingress-path-remove');
    if (removePath) {
      const row = removePath.closest('.ingress-path');
      if (row) row.remove();
    }
  });

  rulesEl.addEventListener('change', async (e) => {
    const serviceSelect = e.target.closest('.ingress-service');
    if (serviceSelect) {
      const row = serviceSelect.closest('.ingress-path');
      const portSelect = row ? row.querySelector('.ingress-port') : null;
      if (!portSelect) return;
      const ports = await ensureServicePorts(nsSelect.value, serviceSelect.value);
      portSelect.innerHTML = buildPortOptions(ports);
      return;
    }
  });

  nsSelect.addEventListener('change', async () => {
    await loadIngressData(nsSelect.value);
    document.querySelectorAll('.ingress-service').forEach(select => {
      const current = select.value;
      select.innerHTML = buildServiceOptions(current);
    });
    document.querySelectorAll('.ingress-port').forEach(select => {
      select.innerHTML = buildPortOptions([]);
    });
    classSelect.innerHTML = buildIngressClassOptions(classSelect.value);
    tlsSecret.innerHTML = buildTLSSecretOptions(tlsSecret.value);
    updateTLSHosts();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError();
    const name = document.getElementById('ingress-name').value.trim();
    const ns = nsSelect.value || 'default';
    const ingressClass = classSelect.value.trim();
    const ruleEls = Array.from(document.querySelectorAll('.ingress-rule'));
    if (!name) {
      showError(t('名称必填'));
      return;
    }
    if (ruleEls.length === 0) {
      showError(t('至少添加一条规则'));
      return;
    }
    const rules = [];
    for (const ruleEl of ruleEls) {
      const host = ruleEl.querySelector('.ingress-host')?.value.trim();
      if (!host) {
        showError(t('域名必填'));
        return;
      }
      const pathEls = Array.from(ruleEl.querySelectorAll('.ingress-path'));
      if (pathEls.length === 0) {
        showError(t('至少添加一个路径'));
        return;
      }
      const paths = [];
      for (const pathEl of pathEls) {
        const path = pathEl.querySelector('.ingress-path-value')?.value.trim();
        const pathType = pathEl.querySelector('.ingress-path-type')?.value || 'Prefix';
        const service = pathEl.querySelector('.ingress-service')?.value.trim();
        const port = parseInt(pathEl.querySelector('.ingress-port')?.value, 10);
        if (!path) {
          showError(t('路径必填'));
          return;
        }
        if (!service) {
          showError(t('请选择服务'));
          return;
        }
        if (!port) {
          showError(t('请选择服务端口'));
          return;
        }
        paths.push({ path, path_type: pathType, service, port });
      }
      rules.push({ host, paths });
    }
    let tls = [];
    if (tlsEnable.checked) {
      const hosts = Array.from(tlsHosts.selectedOptions).map(opt => opt.value);
      const secret = tlsSecret.value.trim();
      if (hosts.length === 0) {
        showError(t('TLS 域名必选'));
        return;
      }
      if (!secret) {
        showError(t('TLS Secret 必选'));
        return;
      }
      tls = [{ hosts, secret_name: secret }];
    }

    submitBtn.disabled = true;
    submitBtn.textContent = t('创建中...');
    try {
      await requestJSON('/ingresses', {
        method: 'POST',
        body: JSON.stringify({
          namespace: ns,
          name,
          ingress_class: ingressClass,
          rules,
          tls
        })
      });
      openModal(t('创建完成'), `${ns}/${name}`);
      renderServices();
    } catch (err) {
      showError(err.message);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = t('创建');
    }
  });
}

async function renderServices() {
  try {
    const query = state.search.services || '';
    const ns = state.namespace || 'default';
    const listNamespace = query ? 'all' : ns;
    const [services, ingresses, allServices, namespaces] = await Promise.all([
      fetchJSON(`/services?namespace=${encodeURIComponent(listNamespace)}&q=${encodeURIComponent(query)}`),
      fetchJSON(`/ingresses?namespace=${encodeURIComponent(ns)}`),
      fetchJSON('/services?namespace=all'),
      getNamespaces()
    ]);
    const suggestions = (allServices.items || []).map(s => s.name);
    const nsOptions = buildNamespaceOptions(namespaces, ns, true);
    const toolbar = `
      <div class="toolbar">
        <select id="svc-ns-select">${nsOptions}</select>
        <input id="svc-query" list="svc-suggestions" placeholder="${t('搜索 Service (全局)')}" value="${query}" />
        <button class="button" id="svc-search">${t('搜索')}</button>
        <button class="button" id="svc-refresh">${t('刷新')}</button>
        <button class="button primary" id="svc-create">${t('创建 Service')}</button>
        <button class="button primary" id="ingress-create">${t('创建 Ingress')}</button>
        ${buildDatalist('svc-suggestions', suggestions)}
      </div>
    `;
    const svcRows = (services.items || []).map(s => [
      iconCell('🔗', 'Service'),
      s.namespace,
      s.name,
      s.type,
      s.cluster_ip,
      s.ports,
      s.age,
      buildActionMenu([
        { label: t('详情'), action: 'svc-detail', attrs: { name: s.name, ns: s.namespace } },
        { label: t('修改'), action: 'svc-edit', attrs: { name: s.name, ns: s.namespace } },
        { label: t('删除'), action: 'svc-delete', attrs: { name: s.name, ns: s.namespace } }
      ])
    ]);
    const ingRows = (ingresses.items || []).map(i => [
      iconCell('🌐', 'Ingress'),
      i.namespace,
      i.name,
      i.hosts || '-',
      i.age
    ]);
    const svcTable = renderTableWithIcons(['', t('命名空间'), t('名称'), t('类型'), 'ClusterIP', t('端口'), t('运行时长'), t('操作')], svcRows);
    const ingTable = renderTableWithIcons(['', t('命名空间'), t('名称'), 'Hosts', t('运行时长')], ingRows);
    renderSection(t('服务 / Ingress'), `${toolbar}<div class="card"><h4>Services</h4>${svcTable}</div><div class="card" style="margin-top:16px;"><h4>Ingresses</h4>${ingTable}</div>`);

    document.getElementById('svc-search').addEventListener('click', () => {
      state.namespace = document.getElementById('svc-ns-select').value || 'default';
      state.search.services = document.getElementById('svc-query').value.trim();
      renderServices();
    });
    document.getElementById('svc-ns-select').addEventListener('change', () => {
      state.namespace = document.getElementById('svc-ns-select').value || 'default';
      renderServices();
    });
    document.getElementById('svc-refresh').addEventListener('click', renderServices);
    document.getElementById('svc-create').addEventListener('click', () => {
      openServiceForm('create');
    });
    document.getElementById('ingress-create').addEventListener('click', () => {
      openIngressCreateForm();
    });

    content.querySelectorAll('button[data-action="svc-detail"]').forEach(btn => {
      btn.addEventListener('click', () => openServiceDetail(btn.dataset.ns, btn.dataset.name));
    });
    content.querySelectorAll('button[data-action="svc-edit"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const ns = btn.dataset.ns;
        const name = btn.dataset.name;
        try {
          const detail = await fetchJSON(`/services/${ns}/${name}`);
          await openServiceForm('edit', {
            namespace: ns,
            name,
            type: detail.type,
            ports_detail: detail.ports_detail || [],
            selector: detail.selector || {}
          });
        } catch (err) {
          openModal(t('获取失败'), err.message);
        }
      });
    });
    content.querySelectorAll('button[data-action="svc-delete"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const ns = btn.dataset.ns;
        const name = btn.dataset.name;
        openConfirmModal({
          title: t('删除 Service'),
          subtitle: t('删除确认'),
          message: `${t('确认删除')} ${ns}/${name} ?`,
          icon: '🗑️',
          confirmText: t('删除'),
          onConfirm: async () => {
            await requestJSON(`/services/${ns}/${name}`, { method: 'DELETE' });
            openModal(t('删除完成'), `${ns}/${name}`);
            renderServices();
          }
        });
      });
    });
  } catch (err) {
    renderSection(t('服务 / Ingress'), `<div class="card">${t('加载失败')}: ${err.message}</div>`);
  }
}

async function openConfigMapDetail(ns, name) {
  try {
    const data = await fetchJSON(`/configmaps/${ns}/${name}`);
    const payload = JSON.stringify(data.data || {}, null, 2);
    openModal(`${t('ConfigMap 详情')} ${ns}/${name}`, `<pre>${payload}</pre>`, true);
  } catch (err) {
    openModal(t('ConfigMap 详情获取失败'), err.message);
  }
}

async function openConfigMapForm(mode, preset = {}) {
  const isEdit = mode === 'edit';
  const title = isEdit ? `${t('编辑 ConfigMap')} ${preset.namespace}/${preset.name}` : t('创建 ConfigMap');
  const nameAttr = isEdit ? `value="${preset.name}" disabled` : `value="${preset.name || ''}"`;
  const nsValue = isEdit ? preset.namespace : normalizeNamespace(preset.namespace || state.namespace);
  const nsAttr = `value="${nsValue}"`;
  const namespaces = await getNamespaces();
  const nsOptions = buildNamespaceOptions(namespaces, nsValue, false);
  const nsField = isEdit
    ? `<input id="cm-ns" type="text" ${nsAttr} disabled />`
    : `<select id="cm-ns">${nsOptions}</select>`;
  const dataRows = Object.entries(preset.data || {}).map(([key, value]) => ({ key, value }));
  openModal(title, `
    <form id="cm-form">
      <div class="form-grid">
        <div class="form-row">
          <label>${t('名称')}</label>
          <input id="cm-name" type="text" ${nameAttr} required />
        </div>
        <div class="form-row">
          <label>${t('命名空间')}</label>
          ${nsField}
        </div>
      </div>
      <div class="form-row">
        <label>${t('数据项')} ${helpIcon(t('可多行内容，支持配置文件内容'))}</label>
        ${renderKeyValueEditor('cm-data', dataRows, { keyPlaceholder: 'key', valuePlaceholder: 'value', valueTag: 'textarea', addLabel: t('添加数据项') })}
      </div>
      <div id="cm-error" class="form-error hidden"></div>
      <div class="form-actions">
        <button class="button primary" type="submit">${isEdit ? t('保存') : t('创建')}</button>
      </div>
    </form>
  `, true, null, '🗂️', isEdit ? t('更新 ConfigMap 数据') : t('创建新的 ConfigMap'));

  const form = document.getElementById('cm-form');
  bindKeyValueEditor('cm-data', { keyPlaceholder: 'key', valuePlaceholder: 'value', valueTag: 'textarea' });
  const errorEl = document.getElementById('cm-error');
  const submitBtn = form.querySelector('button[type="submit"]');
  const showError = (msg) => {
    errorEl.textContent = msg;
    errorEl.classList.remove('hidden');
  };
  const clearError = () => {
    errorEl.textContent = '';
    errorEl.classList.add('hidden');
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError();
    try {
      const ns = document.getElementById('cm-ns').value || state.namespace;
      const name = document.getElementById('cm-name').value.trim();
      const payload = { data: readKeyValueEditor('cm-data') };
      if (!isEdit) {
        payload.namespace = ns;
        payload.name = name;
      }
      if (isEdit) {
        submitBtn.disabled = true;
        submitBtn.textContent = t('保存中...');
        await requestJSON(`/configmaps/${preset.namespace}/${preset.name}`, { method: 'PUT', body: JSON.stringify(payload) });
        openModal(t('更新完成'), `${preset.namespace}/${preset.name}`);
      } else {
        if (!name) {
          showError(t('名称必填'));
          return;
        }
        submitBtn.disabled = true;
        submitBtn.textContent = t('创建中...');
        await requestJSON('/configmaps', { method: 'POST', body: JSON.stringify(payload) });
        openModal(t('创建完成'), `${ns}/${name}`);
      }
      renderConfig();
    } catch (err) {
      showError(err.message);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = isEdit ? t('保存') : t('创建');
    }
  });
}

async function openSecretDetail(ns, name) {
  try {
    const data = await fetchJSON(`/secrets/${ns}/${name}`);
    const body = renderInfoList([
      ['名称', `${data.namespace}/${data.name}`],
      ['类型', data.type || 'Opaque']
    ]);
    openModal(`${t('Secret 详情')} ${ns}/${name}`, body, true);
  } catch (err) {
    openModal(t('Secret 详情获取失败'), err.message);
  }
}

async function openSecretForm(mode, preset = {}) {
  const isEdit = mode === 'edit';
  const title = isEdit ? `${t('编辑 Secret')} ${preset.namespace}/${preset.name}` : t('创建 Secret');
  const nameAttr = isEdit ? `value="${preset.name}" disabled` : `value="${preset.name || ''}"`;
  const nsValue = isEdit ? preset.namespace : normalizeNamespace(preset.namespace || state.namespace);
  const nsAttr = `value="${nsValue}"`;
  const namespaces = await getNamespaces();
  const nsOptions = buildNamespaceOptions(namespaces, nsValue, false);
  const nsField = isEdit
    ? `<input id="secret-ns" type="text" ${nsAttr} disabled />`
    : `<select id="secret-ns">${nsOptions}</select>`;
  const typeValue = preset.type || 'Opaque';
  const dataRows = Object.entries(preset.data || {}).map(([key, value]) => ({ key, value }));
  openModal(title, `
    <form id="secret-form">
      <div class="form-grid">
        <div class="form-row">
          <label>${t('名称')}</label>
          <input id="secret-name" type="text" ${nameAttr} required />
        </div>
        <div class="form-row">
          <label>${t('命名空间')}</label>
          ${nsField}
        </div>
        <div class="form-row">
          <label>${t('类型')}</label>
          <input id="secret-type" type="text" value="${typeValue}" placeholder="Opaque" />
        </div>
      </div>
      <div class="form-row">
        <label>${t('数据项')} ${helpIcon(t('值将以 Base64 写入 Secret'))}</label>
        ${renderKeyValueEditor('secret-data', dataRows, { keyPlaceholder: 'key', valuePlaceholder: 'value', valueType: 'password', addLabel: t('添加数据项') })}
      </div>
      <div id="secret-error" class="form-error hidden"></div>
      <div class="form-actions">
        <button class="button primary" type="submit">${isEdit ? t('保存') : t('创建')}</button>
      </div>
    </form>
  `, true, null, '🔐', isEdit ? t('更新 Secret 数据') : t('创建新的 Secret'));

  const form = document.getElementById('secret-form');
  bindKeyValueEditor('secret-data', { keyPlaceholder: 'key', valuePlaceholder: 'value', valueType: 'password' });
  const errorEl = document.getElementById('secret-error');
  const submitBtn = form.querySelector('button[type="submit"]');
  const showError = (msg) => {
    errorEl.textContent = msg;
    errorEl.classList.remove('hidden');
  };
  const clearError = () => {
    errorEl.textContent = '';
    errorEl.classList.add('hidden');
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError();
    try {
      const ns = document.getElementById('secret-ns').value || state.namespace;
      const name = document.getElementById('secret-name').value.trim();
      const type = document.getElementById('secret-type').value.trim();
      const payload = {};
      if (!isEdit) {
        payload.namespace = ns;
        payload.name = name;
      }
      if (type) payload.type = type;
      payload.data = readKeyValueEditor('secret-data');

      if (isEdit) {
        submitBtn.disabled = true;
        submitBtn.textContent = t('保存中...');
        await requestJSON(`/secrets/${preset.namespace}/${preset.name}`, { method: 'PUT', body: JSON.stringify(payload) });
        openModal(t('更新完成'), `${preset.namespace}/${preset.name}`);
      } else {
        if (!name) {
          showError(t('名称必填'));
          return;
        }
        submitBtn.disabled = true;
        submitBtn.textContent = t('创建中...');
        await requestJSON('/secrets', { method: 'POST', body: JSON.stringify(payload) });
        openModal(t('创建完成'), `${ns}/${name}`);
      }
      renderConfig();
    } catch (err) {
      showError(err.message);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = isEdit ? t('保存') : t('创建');
    }
  });
}

async function renderConfig() {
  try {
    const ns = state.namespace || 'default';
    const cmQuery = state.search.configmaps || '';
    const secQuery = state.search.secrets || '';
    const cmNamespace = cmQuery ? 'all' : ns;
    const secNamespace = secQuery ? 'all' : ns;
    const [cms, secrets, allCms, allSecrets, namespaces] = await Promise.all([
      fetchJSON(`/configmaps?namespace=${encodeURIComponent(cmNamespace)}&q=${encodeURIComponent(cmQuery)}`),
      fetchJSON(`/secrets?namespace=${encodeURIComponent(secNamespace)}&q=${encodeURIComponent(secQuery)}`),
      fetchJSON('/configmaps?namespace=all'),
      fetchJSON('/secrets?namespace=all'),
      getNamespaces()
    ]);
    const cmSuggestions = (allCms.items || []).map(c => c.name);
    const secSuggestions = (allSecrets.items || []).map(s => s.name);
    const nsOptions = buildNamespaceOptions(namespaces, ns, true);
    const toolbar = `
      <div class="toolbar">
        <select id="cfg-ns-select">${nsOptions}</select>
        <button class="button" id="cfg-apply">${t('切换命名空间')}</button>
      </div>
    `;
    const cmToolbar = `
      <div class="toolbar">
        <input id="cm-query" list="cm-suggestions" placeholder="${t('搜索 ConfigMap (全局)')}" value="${cmQuery}" />
        <button class="button" id="cm-search">${t('搜索')}</button>
        <button class="button primary" id="cm-create">${t('创建 ConfigMap')}</button>
        ${buildDatalist('cm-suggestions', cmSuggestions)}
      </div>
    `;
    const secToolbar = `
      <div class="toolbar">
        <input id="sec-query" list="sec-suggestions" placeholder="${t('搜索 Secret (全局)')}" value="${secQuery}" />
        <button class="button" id="sec-search">${t('搜索')}</button>
        <button class="button primary" id="sec-create">${t('创建 Secret')}</button>
        ${buildDatalist('sec-suggestions', secSuggestions)}
      </div>
    `;
    const cmRows = (cms.items || []).map(c => [
      iconCell('🗂️', 'ConfigMap'),
      c.namespace,
      c.name,
      c.age,
      buildActionMenu([
        { label: t('详情'), action: 'cm-detail', attrs: { name: c.name, ns: c.namespace } },
        { label: t('修改'), action: 'cm-edit', attrs: { name: c.name, ns: c.namespace } },
        { label: t('删除'), action: 'cm-delete', attrs: { name: c.name, ns: c.namespace } }
      ])
    ]);
    const secRows = (secrets.items || []).map(s => [
      iconCell('🔐', 'Secret'),
      s.namespace,
      s.name,
      s.type,
      s.age,
      buildActionMenu([
        { label: t('详情'), action: 'sec-detail', attrs: { name: s.name, ns: s.namespace } },
        { label: t('修改'), action: 'sec-edit', attrs: { name: s.name, ns: s.namespace } },
        { label: t('删除'), action: 'sec-delete', attrs: { name: s.name, ns: s.namespace } }
      ])
    ]);
    const cmTable = renderTableWithIcons(['', t('命名空间'), t('名称'), t('运行时长'), t('操作')], cmRows);
    const secTable = renderTableWithIcons(['', t('命名空间'), t('名称'), t('类型'), t('运行时长'), t('操作')], secRows);
    renderSection(t('配置管理'), `${toolbar}
      <div class="card"><h4>ConfigMaps</h4>${cmToolbar}${cmTable}</div>
      <div class="card" style="margin-top:16px;"><h4>Secrets</h4>${secToolbar}${secTable}</div>`);

    document.getElementById('cfg-apply').addEventListener('click', () => {
      state.namespace = document.getElementById('cfg-ns-select').value || 'default';
      renderConfig();
    });
    document.getElementById('cfg-ns-select').addEventListener('change', () => {
      state.namespace = document.getElementById('cfg-ns-select').value || 'default';
      renderConfig();
    });
    document.getElementById('cm-search').addEventListener('click', () => {
      state.search.configmaps = document.getElementById('cm-query').value.trim();
      renderConfig();
    });
    document.getElementById('sec-search').addEventListener('click', () => {
      state.search.secrets = document.getElementById('sec-query').value.trim();
      renderConfig();
    });
    document.getElementById('cm-create').addEventListener('click', () => {
      openConfigMapForm('create');
    });
    document.getElementById('sec-create').addEventListener('click', () => {
      openSecretForm('create');
    });

    content.querySelectorAll('button[data-action="cm-detail"]').forEach(btn => {
      btn.addEventListener('click', () => openConfigMapDetail(btn.dataset.ns, btn.dataset.name));
    });
    content.querySelectorAll('button[data-action="cm-edit"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          const data = await fetchJSON(`/configmaps/${btn.dataset.ns}/${btn.dataset.name}`);
          await openConfigMapForm('edit', { namespace: btn.dataset.ns, name: btn.dataset.name, data: data.data });
        } catch (err) {
          openModal(t('获取失败'), err.message);
        }
      });
    });
    content.querySelectorAll('button[data-action="cm-delete"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const ns = btn.dataset.ns;
        const name = btn.dataset.name;
        openConfirmModal({
          title: t('删除 ConfigMap'),
          subtitle: t('删除确认'),
          message: `${t('确认删除')} ${ns}/${name} ?`,
          icon: '🗑️',
          confirmText: t('删除'),
          onConfirm: async () => {
            await requestJSON(`/configmaps/${ns}/${name}`, { method: 'DELETE' });
            openModal(t('删除完成'), `${ns}/${name}`);
            renderConfig();
          }
        });
      });
    });
    content.querySelectorAll('button[data-action="sec-detail"]').forEach(btn => {
      btn.addEventListener('click', () => openSecretDetail(btn.dataset.ns, btn.dataset.name));
    });
    content.querySelectorAll('button[data-action="sec-edit"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          const detail = await fetchJSON(`/secrets/${btn.dataset.ns}/${btn.dataset.name}`);
          await openSecretForm('edit', {
            namespace: btn.dataset.ns,
            name: btn.dataset.name,
            type: detail.type,
            data: detail.data || {}
          });
        } catch (err) {
          openModal(t('获取失败'), err.message);
        }
      });
    });
    content.querySelectorAll('button[data-action="sec-delete"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const ns = btn.dataset.ns;
        const name = btn.dataset.name;
        openConfirmModal({
          title: t('删除 Secret'),
          subtitle: t('删除确认'),
          message: `${t('确认删除')} ${ns}/${name} ?`,
          icon: '🗑️',
          confirmText: t('删除'),
          onConfirm: async () => {
            await requestJSON(`/secrets/${ns}/${name}`, { method: 'DELETE' });
            openModal(t('删除完成'), `${ns}/${name}`);
            renderConfig();
          }
        });
      });
    });
  } catch (err) {
    renderSection(t('配置管理'), `<div class="card">${t('加载失败')}: ${err.message}</div>`);
  }
}

async function openPVCDetail(ns, name) {
  try {
    const data = await fetchJSON(`/pvcs/${ns}/${name}`);
    const body = renderInfoList([
      ['名称', `${data.namespace}/${data.name}`],
      ['状态', badge(data.status)],
      ['StorageClass', data.storage_class || '-'],
      ['容量', data.storage || '-'],
      ['访问模式', data.access_modes || '-'],
      ['绑定卷', data.volume || '-']
    ]);
    openModal(`${t('PVC 详情')} ${ns}/${name}`, body, true);
  } catch (err) {
    openModal(t('PVC 详情获取失败'), err.message);
  }
}

async function openPVCForm(mode, preset = {}) {
  const isEdit = mode === 'edit';
  const title = isEdit ? `${t('编辑 PVC')} ${preset.namespace}/${preset.name}` : t('创建 PVC');
  const nameAttr = isEdit ? `value="${preset.name}" disabled` : `value="${preset.name || ''}"`;
  const nsValue = isEdit ? preset.namespace : normalizeNamespace(preset.namespace || state.namespace);
  const nsAttr = `value="${nsValue}"`;
  const namespaces = await getNamespaces();
  const nsOptions = buildNamespaceOptions(namespaces, nsValue, false);
  const nsField = isEdit
    ? `<input id="pvc-ns" type="text" ${nsAttr} disabled />`
    : `<select id="pvc-ns">${nsOptions}</select>`;
  const classValue = preset.storage_class || '';
  const sizeValue = preset.size || '';
  const accessValue = preset.access_modes || 'ReadWriteOnce';
  const accessSet = new Set(accessValue.split(',').map(s => s.trim()).filter(Boolean));
  openModal(title, `
    <form id="pvc-form">
      <div class="form-grid">
        <div class="form-row">
          <label>${t('名称')}</label>
          <input id="pvc-name" type="text" ${nameAttr} required />
        </div>
        <div class="form-row">
          <label>${t('命名空间')}</label>
          ${nsField}
        </div>
        <div class="form-row">
          <label>StorageClass</label>
          <input id="pvc-class" type="text" value="${classValue}" placeholder="standard" />
        </div>
        <div class="form-row">
          <label>${t('容量')}</label>
          <input id="pvc-size" type="text" value="${sizeValue}" placeholder="10Gi" />
        </div>
      </div>
      <div class="form-row">
        <label>${t('访问模式')}</label>
        <div class="form-grid">
          <label class="checkbox">
            <input type="checkbox" name="pvc-access" value="ReadWriteOnce" ${accessSet.has('ReadWriteOnce') ? 'checked' : ''} />
            <span>${t('单节点读写 (RWO)')}</span>
          </label>
          <label class="checkbox">
            <input type="checkbox" name="pvc-access" value="ReadOnlyMany" ${accessSet.has('ReadOnlyMany') ? 'checked' : ''} />
            <span>${t('多节点只读 (ROX)')}</span>
          </label>
          <label class="checkbox">
            <input type="checkbox" name="pvc-access" value="ReadWriteMany" ${accessSet.has('ReadWriteMany') ? 'checked' : ''} />
            <span>${t('多节点读写 (RWX)')}</span>
          </label>
          <label class="checkbox">
            <input type="checkbox" name="pvc-access" value="ReadWriteOncePod" ${accessSet.has('ReadWriteOncePod') ? 'checked' : ''} />
            <span>${t('单 Pod 读写 (RWOP)')}</span>
          </label>
        </div>
      </div>
      <div id="pvc-error" class="form-error hidden"></div>
      <div class="form-actions">
        <button class="button primary" type="submit">${isEdit ? t('保存') : t('创建')}</button>
      </div>
    </form>
  `, true, null, '💾', isEdit ? t('更新 PVC 配置') : t('创建新的 PVC'));

  const form = document.getElementById('pvc-form');
  const errorEl = document.getElementById('pvc-error');
  const submitBtn = form.querySelector('button[type="submit"]');
  const showError = (msg) => {
    errorEl.textContent = msg;
    errorEl.classList.remove('hidden');
  };
  const clearError = () => {
    errorEl.textContent = '';
    errorEl.classList.add('hidden');
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError();
    try {
      const ns = document.getElementById('pvc-ns').value || state.namespace;
      const name = document.getElementById('pvc-name').value.trim();
      const accessModes = Array.from(form.querySelectorAll('input[name="pvc-access"]:checked'))
        .map(el => el.value);
      const payload = {
        storage_class: document.getElementById('pvc-class').value.trim(),
        size: document.getElementById('pvc-size').value.trim(),
        access_modes: accessModes
      };
      if (!isEdit) {
        payload.namespace = ns;
        payload.name = name;
      }
      if (isEdit) {
        submitBtn.disabled = true;
        submitBtn.textContent = t('保存中...');
        await requestJSON(`/pvcs/${preset.namespace}/${preset.name}`, { method: 'PUT', body: JSON.stringify(payload) });
        openModal(t('更新完成'), `${preset.namespace}/${preset.name}`);
      } else {
        if (!name || !payload.size) {
          showError(t('名称和容量必填'));
          return;
        }
        if (payload.access_modes.length === 0) {
          showError(t('请至少选择一个访问模式'));
          return;
        }
        submitBtn.disabled = true;
        submitBtn.textContent = t('创建中...');
        await requestJSON('/pvcs', { method: 'POST', body: JSON.stringify(payload) });
        openModal(t('创建完成'), `${ns}/${name}`);
      }
      renderStorage();
    } catch (err) {
      showError(err.message);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = isEdit ? t('保存') : t('创建');
    }
  });
}

async function renderStorage() {
  try {
    const ns = state.namespace || 'default';
    const query = state.search.pvcs || '';
    const listNamespace = query ? 'all' : ns;
    const [pvcs, allPvcs, namespaces] = await Promise.all([
      fetchJSON(`/pvcs?namespace=${encodeURIComponent(listNamespace)}&q=${encodeURIComponent(query)}`),
      fetchJSON('/pvcs?namespace=all'),
      getNamespaces()
    ]);
    const suggestions = (allPvcs.items || []).map(p => p.name);
    const nsOptions = buildNamespaceOptions(namespaces, ns, true);
    const toolbar = `
      <div class="toolbar">
        <select id="pvc-ns-select">${nsOptions}</select>
        <input id="pvc-query" list="pvc-suggestions" placeholder="${t('搜索 PVC (全局)')}" value="${query}" />
        <button class="button" id="pvc-search">${t('搜索')}</button>
        <button class="button" id="pvc-refresh">${t('刷新')}</button>
        <button class="button primary" id="pvc-create">${t('创建 PVC')}</button>
        ${buildDatalist('pvc-suggestions', suggestions)}
      </div>
    `;
    const rows = (pvcs.items || []).map(p => [
      iconCell('💾', 'PVC'),
      p.namespace,
      p.name,
      statusDot(p.status),
      p.storage,
      p.storage_class || '-',
      p.access || '-',
      p.age,
      buildActionMenu([
        { label: t('详情'), action: 'pvc-detail', attrs: { name: p.name, ns: p.namespace } },
        { label: t('修改'), action: 'pvc-edit', attrs: { name: p.name, ns: p.namespace } },
        { label: t('删除'), action: 'pvc-delete', attrs: { name: p.name, ns: p.namespace } }
      ])
    ]);
    const table = renderTableWithIcons(['', t('命名空间'), t('名称'), t('状态'), t('容量'), 'StorageClass', t('访问模式'), t('运行时长'), t('操作')], rows);
    renderSection(t('存储 (PVC)'), `${toolbar}<div class="card">${table}</div>`);

    document.getElementById('pvc-search').addEventListener('click', () => {
      state.namespace = document.getElementById('pvc-ns-select').value || 'default';
      state.search.pvcs = document.getElementById('pvc-query').value.trim();
      renderStorage();
    });
    document.getElementById('pvc-ns-select').addEventListener('change', () => {
      state.namespace = document.getElementById('pvc-ns-select').value || 'default';
      renderStorage();
    });
    document.getElementById('pvc-refresh').addEventListener('click', renderStorage);
    document.getElementById('pvc-create').addEventListener('click', () => {
      openPVCForm('create');
    });

    content.querySelectorAll('button[data-action="pvc-detail"]').forEach(btn => {
      btn.addEventListener('click', () => openPVCDetail(btn.dataset.ns, btn.dataset.name));
    });
    content.querySelectorAll('button[data-action="pvc-edit"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          const detail = await fetchJSON(`/pvcs/${btn.dataset.ns}/${btn.dataset.name}`);
          await openPVCForm('edit', {
            namespace: btn.dataset.ns,
            name: btn.dataset.name,
            storage_class: detail.storage_class,
            size: detail.storage,
            access_modes: detail.access_modes
          });
        } catch (err) {
          openModal(t('获取失败'), err.message);
        }
      });
    });
    content.querySelectorAll('button[data-action="pvc-delete"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const ns = btn.dataset.ns;
        const name = btn.dataset.name;
        openConfirmModal({
          title: t('删除存储卷'),
          subtitle: t('删除确认'),
          message: `${t('确认删除')} ${ns}/${name} ?`,
          icon: '🗑️',
          confirmText: t('删除'),
          onConfirm: async () => {
            await requestJSON(`/pvcs/${ns}/${name}`, { method: 'DELETE' });
            openModal(t('删除完成'), `${ns}/${name}`);
            renderStorage();
          }
        });
      });
    });
  } catch (err) {
    renderSection(t('存储 (PVC)'), `<div class="card">${t('加载失败')}: ${err.message}</div>`);
  }
}

async function renderHelm() {
  try {
    const nsValue = normalizeNamespace(state.namespace);
    if (nsValue !== state.namespace) {
      state.namespace = nsValue;
    }
    const [repos, releases, localCharts, namespaces] = await Promise.all([
      fetchJSON('/helm/repos'),
      fetchJSON(`/helm/releases?namespace=${state.namespace}`),
      fetchJSON('/helm/charts/local'),
      getNamespaces()
    ]);
    const nsOptions = buildNamespaceOptions(namespaces, state.namespace, false);
    const repoRows = repos.items.map(r => [iconCell('📚', 'Repo'), r.name, r.url]);
    const repoTable = renderTableWithIcons(['', t('名称'), 'URL'], repoRows);
    state.helmCurrentVersions = buildCurrentVersionMap(releases.items || []);
    const releaseRows = releases.items.map(r => {
      const status = r.health_status || r.status;
      const statusBadge = statusDot(status, r.health_reason || '');
      const replicas = r.replicas || '-';
      const chartVersion = r.chart_version || '-';
      const localAttr = r.local ? 'true' : 'false';
      return [
        iconCell('⛵', 'Release'),
        r.name,
        r.namespace,
        r.revision,
        replicas,
        statusBadge,
        `${r.chart}@${chartVersion}`,
        r.updated,
        buildActionMenu([
          { label: t('回滚上一个版本'), action: 'helm-rollback-prev', attrs: { release: r.name, ns: r.namespace, rev: r.revision } },
          { label: t('编辑文件'), action: 'helm-edit', attrs: { chart: r.chart, version: chartVersion, local: localAttr } },
          { label: t('删除版本'), action: 'helm-delete-version', attrs: { chart: r.chart, version: chartVersion, local: localAttr } },
          { label: t('卸载'), action: 'helm-uninstall', attrs: { release: r.name, ns: r.namespace } }
        ])
      ];
    });
    const releaseTable = renderTableWithIcons(['', 'Release', t('命名空间'), 'Revision', t('副本'), t('状态'), 'Chart', t('更新时间'), t('操作')], releaseRows);

    const localItems = localCharts.items || [];
    const localRows = localItems.map(c => [
      iconCell('📦', 'Chart'),
      c.name,
      `<div class="version-chips">${renderVersionChips(c.name, c.versions)}</div>`,
      buildActionMenu([
        { label: t('编辑最新版本'), action: 'local-open', attrs: { name: c.name, versions: c.versions.join(',') } }
      ])
    ]);
    const localTable = renderTableWithIcons(['', 'Chart', t('版本列表'), t('操作')], localRows);

    const actions = `
      <div class="toolbar">
        <select id="helm-ns-select">${nsOptions}</select>
        <input id="helm-query" placeholder="${t('搜索 Chart')}" />
        <button class="button" id="helm-search">${t('搜索')}</button>
        <button class="button primary" id="add-repo">${t('新增仓库')}</button>
      </div>
    `;

    renderSection(t('Helm 应用市场'), `${actions}
      <div class="card"><h4>${t('仓库')}</h4>${repoTable}</div>
      <div class="card" style="margin-top:16px;"><h4>Release</h4>${releaseTable}</div>
      <div class="card" style="margin-top:16px;"><h4>${t('本地 Charts')}</h4>
        <div class="toolbar">
          <input type="file" id="chart-upload" accept=".tgz,.tar.gz" />
          <button class="button" id="local-refresh">${t('刷新')}</button>
        </div>
        ${localTable}
        <div id="local-editor" style="margin-top:12px;"></div>
      </div>
      <div class="card" style="margin-top:16px;"><h4>${t('搜索结果')}</h4><div id="helm-charts">${t('请输入关键字并搜索')}</div></div>`);

    document.getElementById('add-repo').addEventListener('click', async () => {
      const name = prompt(t('仓库名称'));
      const url = prompt(t('仓库 URL'));
      if (!name || !url) return;
      try {
        await request('/helm/repos', { method: 'POST', body: JSON.stringify({ name, url }) });
        renderHelm();
      } catch (err) {
        openModal(t('添加失败'), err.message);
      }
    });
    document.getElementById('helm-ns-select').addEventListener('change', () => {
      state.namespace = document.getElementById('helm-ns-select').value || 'default';
      renderHelm();
    });

    document.getElementById('helm-search').addEventListener('click', async () => {
      const query = document.getElementById('helm-query').value || '';
      try {
        const charts = await fetchJSON(`/helm/charts?q=${encodeURIComponent(query)}`);
        const chartRows = charts.items.map(c => [
          iconCell('🧩', 'Chart'),
          `${c.repo}/${c.name}`,
          c.version,
          c.app_version,
          c.description || '-',
          buildActionMenu([
            { label: t('安装'), action: 'helm-install', attrs: { chart: `${c.repo}/${c.name}` } }
          ])
        ]);
        const chartTable = renderTableWithIcons(['', 'Chart', t('版本'), 'App', t('描述'), t('操作')], chartRows);
        document.getElementById('helm-charts').innerHTML = chartTable;
        content.querySelectorAll('button[data-action="helm-install"]').forEach(btn => {
          btn.addEventListener('click', async () => {
            const chart = btn.dataset.chart;
            const release = prompt(t('Release 名称'));
            if (!release) return;
            const ns = prompt(t('命名空间'), state.namespace) || state.namespace;
            const values = prompt(t('values.yaml (可选)'));
            try {
              await request('/helm/install', {
                method: 'POST',
                body: JSON.stringify({ release_name: release, chart, namespace: ns, values_yaml: values || '' })
              });
              openModal(t('安装成功'), `${release} -> ${chart}`);
              renderHelm();
            } catch (err) {
              openModal(t('安装失败'), err.message);
            }
          });
        });
      } catch (err) {
        openModal(t('搜索失败'), err.message);
      }
    });

    content.querySelectorAll('button[data-action="helm-uninstall"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const release = btn.dataset.release;
        const ns = btn.dataset.ns;
        if (!confirm(`${t('确认卸载')} ${release} ?`)) return;
        try {
          await request('/helm/uninstall', { method: 'POST', body: JSON.stringify({ release, namespace: ns }) });
          openModal(t('卸载完成'), release);
          renderHelm();
        } catch (err) {
          openModal(t('卸载失败'), err.message);
        }
      });
    });

    content.querySelectorAll('button[data-action="helm-rollback-prev"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const release = btn.dataset.release;
        const ns = btn.dataset.ns;
        const currentRev = parseInt(btn.dataset.rev || '0', 10);
        const target = currentRev - 1;
        if (target < 1) {
          openModal(t('无法回滚'), t('当前已是最早版本'));
          return;
        }
        try {
          await request('/helm/rollback', { method: 'POST', body: JSON.stringify({ release, namespace: ns, revision: target }) });
          openModal(t('回滚完成'), `${release} -> revision ${target}`);
          renderHelm();
        } catch (err) {
          openModal(t('回滚失败'), err.message);
        }
      });
    });

    content.querySelectorAll('button[data-action="helm-edit"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const isLocal = btn.dataset.local === 'true';
        const name = btn.dataset.chart;
        const version = btn.dataset.version;
        if (!isLocal) {
          openModal(t('提示'), t('该 Release 不是本地 Chart，无法编辑'));
          return;
        }
        openHelmEditorPage(name, version);
      });
    });

    content.querySelectorAll('button[data-action="helm-delete-version"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const isLocal = btn.dataset.local === 'true';
        const name = btn.dataset.chart;
        const version = btn.dataset.version;
        if (!isLocal) {
          openModal(t('提示'), t('该 Chart 不是本地版本，无法删除'));
          return;
        }
        if (!confirm(`${t('确认删除本地版本')} ${name}@${version} ?`)) return;
        try {
          await requestJSON(`/helm/charts/local/${name}/${version}`, { method: 'DELETE' });
          openModal(t('删除完成'), `${name}@${version}`);
          renderHelm();
        } catch (err) {
          openModal(t('删除失败'), err.message);
        }
      });
    });

    document.getElementById('local-refresh').addEventListener('click', renderHelm);

    document.getElementById('chart-upload').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const form = new FormData();
      form.append('file', file);
      try {
        const res = await request('/helm/charts/upload', { method: 'POST', body: form });
        if (!res.ok) {
          const errPayload = await res.json().catch(() => ({}));
          throw new Error(errPayload.error || res.statusText);
        }
        const data = await res.json();
        openModal(t('上传成功'), `${data.name}@${data.version}`);
        renderHelm();
      } catch (err) {
        openModal(t('上传失败'), err.message);
      }
    });

    content.querySelectorAll('button[data-action="local-open"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const name = btn.dataset.name;
        const version = btn.dataset.version;
        if (version) {
          openHelmEditorPage(name, version);
          return;
        }
        const versions = (btn.dataset.versions || '').split(',').filter(Boolean);
        const latest = versions[versions.length - 1] || '';
        const selected = prompt(t('选择版本'), latest) || '';
        if (!selected) return;
        openHelmEditorPage(name, selected);
      });
    });
  } catch (err) {
    renderSection(t('Helm 应用市场'), `<div class="card">${t('加载失败')}: ${err.message}</div>`);
  }
}

function buildFileTree(paths) {
  const root = { name: '', path: '', type: 'dir', children: [] };
  const findChild = (node, name) => node.children.find(c => c.name === name);
  paths.forEach((path) => {
    const segments = path.split('/').filter(Boolean);
    let current = root;
    segments.forEach((seg, idx) => {
      const isFile = idx === segments.length - 1;
      let child = findChild(current, seg);
      if (!child) {
        child = {
          name: seg,
          path: current.path ? `${current.path}/${seg}` : seg,
          type: isFile ? 'file' : 'dir',
          children: []
        };
        current.children.push(child);
      }
      current = child;
    });
  });
  const sortTree = (node) => {
    node.children.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    node.children.forEach(sortTree);
  };
  sortTree(root);
  return root;
}

function renderFileTree(node) {
  if (!node.children || node.children.length === 0) return '';
  return node.children.map(child => {
    if (child.type === 'dir') {
      return `
        <div class="file-node folder" data-type="dir" data-path="${child.path}">
          <span class="caret">▸</span>
          <span class="folder-icon">📁</span>
          <span class="name">${child.name}</span>
        </div>
        <div class="file-children">${renderFileTree(child)}</div>
      `;
    }
    return `
      <div class="file-node file" data-type="file" data-path="${child.path}">
        <span class="file-icon">📄</span>
        <span class="name">${child.name}</span>
      </div>
    `;
  }).join('');
}

function filterFileTree(query, treeEl) {
  const nodes = Array.from(treeEl.querySelectorAll('.file-node'));
  if (!query) {
    nodes.forEach(node => node.classList.remove('hidden'));
    treeEl.querySelectorAll('.file-children').forEach(el => el.classList.remove('hidden'));
    return;
  }
  nodes.forEach(node => {
    const path = node.dataset.path || '';
    const matches = path.toLowerCase().includes(query.toLowerCase());
    node.classList.toggle('hidden', !matches);
  });
  treeEl.querySelectorAll('.file-children').forEach(children => {
    const hasVisible = Array.from(children.querySelectorAll('.file-node'))
      .some(node => !node.classList.contains('hidden'));
    children.classList.toggle('hidden', !hasVisible);
  });
  treeEl.querySelectorAll('.file-node.folder').forEach(folder => {
    const children = folder.nextElementSibling;
    if (!children) return;
    const hasVisible = Array.from(children.querySelectorAll('.file-node'))
      .some(node => !node.classList.contains('hidden'));
    if (hasVisible) {
      folder.classList.add('open');
      children.classList.remove('hidden');
    }
  });
}

function openHelmEditorPage(name, version) {
  const chartName = normalizeChartName(name);
  if (!chartName || !version) {
    openModal(t('提示'), t('参数缺失，无法打开编辑器'));
    return;
  }
  const url = `/helm-editor.html?name=${encodeURIComponent(chartName)}&version=${encodeURIComponent(version)}`;
  window.location.href = url;
}

async function loadLocalEditor(name, version, openPath = '') {
  try {
    const data = await fetchJSON(`/helm/charts/local/${name}/${version}/files`);
    state.helmLocal = { name, version, filePath: '' };
    const tree = buildFileTree(data.items || []);
    const treeHtml = renderFileTree(tree);
    const editor = `
      <div class="card helm-editor">
        <div class="editor-toolbar">
          <button class="button ghost" id="helm-back">${t('返回应用版本列表')}</button>
          <div class="editor-toolbar-actions">
            <span class="editor-version">${t('当前版本：')}${version}</span>
            <button class="button primary" id="helm-save-version">${t('保存新版本')}</button>
          </div>
        </div>
        <div class="editor-layout">
          <div class="file-panel">
            <div class="panel-title">${t('Chart 资源目录')}</div>
            <input id="helm-file-search" type="search" placeholder="${t('输入关键字')}" />
            <div id="helm-file-tree" class="file-tree">${treeHtml}</div>
          </div>
          <div class="editor-panel">
            <div class="editor-header">
              <div class="editor-title"><span class="file-pill" id="helm-file-name">${t('请选择文件')}</span></div>
              <div class="editor-actions">
                <button class="button" id="helm-reset-file">${t('撤销编辑')}</button>
              </div>
            </div>
            <div class="code-editor">
              <pre id="helm-code-highlight" class="code-highlight"></pre>
              <textarea id="local-file-content" rows="18" placeholder="${t('选择文件进行编辑')}"></textarea>
            </div>
            <div class="editor-footer">
              <div class="editor-hint">${t('保存将创建新版本，版本号必填。')}</div>
              <div class="editor-footer-actions">
                <button class="button primary" id="helm-save-version-bottom">${t('保存')}</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    document.getElementById('local-editor').innerHTML = editor;

    document.getElementById('helm-back').addEventListener('click', renderHelm);

    const treeEl = document.getElementById('helm-file-tree');
    const fileNameEl = document.getElementById('helm-file-name');
    const contentEl = document.getElementById('local-file-content');
    const highlightEl = document.getElementById('helm-code-highlight');
    const updateHighlight = () => {
      if (!highlightEl) return;
      highlightEl.innerHTML = `${highlightYAML(contentEl.value)}\n`;
    };
    const openFile = async (filePath) => {
      if (!filePath) return;
      const fileData = await fetchJSON(`/helm/charts/local/${name}/${version}/file?path=${encodeURIComponent(filePath)}`);
      contentEl.value = fileData.content || '';
      updateHighlight();
      state.helmLocal.filePath = filePath;
      fileNameEl.textContent = filePath;
      treeEl.querySelectorAll('.file-node.file').forEach(node => node.classList.toggle('active', node.dataset.path === filePath));
    };

    treeEl.addEventListener('click', async (e) => {
      const node = e.target.closest('.file-node');
      if (!node) return;
      if (node.dataset.type === 'dir') {
        node.classList.toggle('open');
        const children = node.nextElementSibling;
        if (children) children.classList.toggle('hidden');
        return;
      }
      const filePath = node.dataset.path;
      await openFile(filePath);
    });

    const searchInput = document.getElementById('helm-file-search');
    searchInput.addEventListener('input', () => {
      filterFileTree(searchInput.value.trim(), treeEl);
    });

    updateHighlight();

    if (openPath) {
      await openFile(openPath);
    }

    const resetBtn = document.getElementById('helm-reset-file');
    resetBtn.addEventListener('click', async () => {
      if (!state.helmLocal.filePath) return;
      await openFile(state.helmLocal.filePath);
    });

    contentEl.addEventListener('input', updateHighlight);
    contentEl.addEventListener('scroll', () => {
      if (!highlightEl) return;
      highlightEl.scrollTop = contentEl.scrollTop;
      highlightEl.scrollLeft = contentEl.scrollLeft;
    });

    const openSaveModal = () => {
      if (!state.helmLocal.filePath) {
        openModal(t('提示'), t('请选择要保存的文件'));
        return;
      }
      openModal(t('保存为新版本'), `
        <form id="helm-version-form">
          <div class="form-grid">
            <div class="form-row">
              <label>${t('Chart 版本号 *')}</label>
              <input id="helm-new-version" type="text" placeholder="v1.2.3" required />
            </div>
            <div class="form-row">
              <label>${t('备注')}</label>
              <input id="helm-version-remark" type="text" placeholder="${t('可选填写本次修改说明')}" />
            </div>
          </div>
          <div class="form-actions">
            <button class="button" type="button" id="helm-version-cancel">${t('取消')}</button>
            <button class="button primary" type="submit">${t('确定')}</button>
          </div>
        </form>
      `, true, null, '📝', t('请填写新的 Chart 版本号'));

      document.getElementById('helm-version-cancel').addEventListener('click', closeModal);
      const form = document.getElementById('helm-version-form');
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const newVersion = document.getElementById('helm-new-version').value.trim();
        const remark = document.getElementById('helm-version-remark').value.trim();
        if (!newVersion) {
          openModal(t('保存失败'), t('Chart 版本号必填'));
          return;
        }
        try {
          const content = contentEl.value;
          await requestJSON(`/helm/charts/local/${name}/${version}/file?path=${encodeURIComponent(state.helmLocal.filePath)}`, {
            method: 'PUT',
            body: JSON.stringify({ content })
          });
          const payload = await requestJSON(`/helm/charts/local/${name}/${version}/save`, {
            method: 'POST',
            body: JSON.stringify({ new_version: newVersion })
          });
          setHelmRemark(name, payload.version, remark);
          openModal(t('版本已生成'), `${name}@${payload.version}`);
          await loadLocalEditor(name, payload.version, state.helmLocal.filePath);
          renderHelm();
        } catch (err) {
          openModal(t('保存失败'), err.message);
        }
      });
    };

    document.getElementById('helm-save-version').addEventListener('click', openSaveModal);
    document.getElementById('helm-save-version-bottom').addEventListener('click', openSaveModal);
  } catch (err) {
    openModal(t('加载失败'), err.message);
  }
}

function openUserCreateForm() {
  openModal(t('新增用户'), `
    <form id="user-create-form">
      <div class="form-grid">
        <div class="form-row">
          <label>${t('用户名')}</label>
          <input id="user-name" type="text" placeholder="username" required />
        </div>
        <div class="form-row">
          <label>${t('密码')}</label>
          <input id="user-pass" type="password" placeholder="${t('设置初始密码')}" required />
        </div>
        <div class="form-row">
          <label>${t('权限')}</label>
          <select id="user-role">
            <option value="readonly">${t('只读')}</option>
            <option value="admin">${t('管理员')}</option>
          </select>
        </div>
      </div>
      <div class="form-actions">
        <button class="button" type="button" id="user-cancel">${t('取消')}</button>
        <button class="button primary" type="submit">${t('保存')}</button>
      </div>
    </form>
  `, true, null, '👤', t('创建新账号并分配权限'));

  document.getElementById('user-cancel').addEventListener('click', closeModal);
  const form = document.getElementById('user-create-form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('user-name').value.trim();
    const pass = document.getElementById('user-pass').value.trim();
    const role = document.getElementById('user-role').value || 'readonly';
    if (!name || !pass) {
      openModal(t('保存失败'), t('用户名和密码必填'));
      return;
    }
    const data = loadUsers();
    if (data.users[name]) {
      openModal(t('保存失败'), t('用户名已存在'));
      return;
    }
    data.users[name] = { password: pass, role };
    saveUsers(data);
    openModal(t('保存成功'), name);
    renderUsers();
  });
}

function openUserEditForm(name) {
  const data = loadUsers();
  const record = data.users[name];
  if (!record) {
    openModal(t('获取失败'), t('用户不存在'));
    return;
  }
  openModal(`${t('编辑用户')} - ${name}`, `
    <form id="user-edit-form">
      <div class="form-grid">
        <div class="form-row">
          <label>${t('权限')}</label>
          <select id="user-edit-role">
            <option value="readonly" ${record.role === 'readonly' ? 'selected' : ''}>${t('只读')}</option>
            <option value="admin" ${record.role === 'admin' ? 'selected' : ''}>${t('管理员')}</option>
          </select>
        </div>
        <div class="form-row">
          <label>${t('重置密码（可选）')}</label>
          <input id="user-edit-pass" type="password" placeholder="${t('留空不修改')}" />
        </div>
      </div>
      <div class="form-actions">
        <button class="button" type="button" id="user-edit-cancel">${t('取消')}</button>
        <button class="button primary" type="submit">${t('保存')}</button>
      </div>
    </form>
  `, true, null, '✏️', t('更新用户权限与密码'));

  document.getElementById('user-edit-cancel').addEventListener('click', closeModal);
  const form = document.getElementById('user-edit-form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const role = document.getElementById('user-edit-role').value || 'readonly';
    const pass = document.getElementById('user-edit-pass').value.trim();
    record.role = role;
    if (pass) {
      record.password = pass;
    }
    data.users[name] = record;
    saveUsers(data);
    if (authState.user === name) {
      authState.role = role;
      state.role = role;
      persistAuthState();
    }
    openModal(t('保存成功'), name);
    renderUsers();
  });
}

function openChangePasswordModal() {
  const data = loadUsers();
  const record = data.users[authState.user];
  if (!record) {
    openModal(t('修改密码'), t('当前账号不存在，请重新登录'));
    return;
  }
  const requireCurrent = !!record.password;
  const hint = requireCurrent ? '' : `<div class="form-hint">${t('当前账号未设置密码，可直接设置新密码。')}</div>`;
  const body = `
    ${hint}
    <form id="change-pass-form">
      ${requireCurrent ? `
      <div class="form-row">
        <label>${t('当前密码')}</label>
        <input id="change-pass-current" type="password" placeholder="${t('请输入当前密码')}" />
      </div>
      ` : ''}
      <div class="form-row">
        <label>${t('新密码')}</label>
        <input id="change-pass-new" type="password" placeholder="${t('请输入新密码')}" required />
      </div>
      <div class="form-row">
        <label>${t('确认新密码')}</label>
        <input id="change-pass-confirm" type="password" placeholder="${t('请再次输入新密码')}" required />
      </div>
      <div id="change-pass-error" class="form-error hidden"></div>
      <div class="form-actions">
        <button class="button" type="button" id="change-pass-cancel">${t('取消')}</button>
        <button class="button primary" type="submit">${t('确认修改')}</button>
      </div>
    </form>
  `;
  openModal(t('修改密码'), body, true, null, '🔐', t('更新当前账号密码'));
  const form = document.getElementById('change-pass-form');
  const cancel = document.getElementById('change-pass-cancel');
  const errorEl = document.getElementById('change-pass-error');
  const showError = (msg) => {
    errorEl.textContent = msg;
    errorEl.classList.remove('hidden');
  };
  const clearError = () => {
    errorEl.textContent = '';
    errorEl.classList.add('hidden');
  };
  cancel.addEventListener('click', closeModal);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearError();
    const current = requireCurrent ? document.getElementById('change-pass-current').value.trim() : '';
    const nextPass = document.getElementById('change-pass-new').value.trim();
    const confirmPass = document.getElementById('change-pass-confirm').value.trim();
    if (requireCurrent && current !== record.password) {
      showError(t('当前密码不正确'));
      return;
    }
    if (!nextPass) {
      showError(t('新密码不能为空'));
      return;
    }
    if (nextPass !== confirmPass) {
      showError(t('两次输入的密码不一致'));
      return;
    }
    record.password = nextPass;
    data.users[authState.user] = record;
    saveUsers(data);
    closeModal();
    openModal(t('修改成功'), t('密码已更新'));
  });
}

function renderUsers() {
  if (state.role !== 'admin') {
    renderSection(t('用户管理'), `<div class="card">${t('仅管理员可查看与管理用户。')}</div>`);
    return;
  }
  const data = loadUsers();
  const users = Object.entries(data.users || {});
  const rows = users.map(([name, record]) => [
    iconCell('👤', 'User'),
    name,
    badge(record.role === 'admin' ? 'Admin' : 'Readonly'),
    buildActionMenu([
      { label: t('编辑权限'), action: 'user-edit', attrs: { name } },
      { label: t('删除'), action: 'user-delete', attrs: { name } }
    ])
  ]);
  const toolbar = `
    <div class="toolbar">
      <button class="button primary" id="user-add">${t('新增用户')}</button>
    </div>
  `;
  const table = renderTableWithIcons(['', t('用户名'), t('权限'), t('操作')], rows);
  renderSection(t('用户管理'), `${toolbar}<div class="card">${table}</div>`);

  document.getElementById('user-add').addEventListener('click', openUserCreateForm);
  content.querySelectorAll('button[data-action="user-edit"]').forEach(btn => {
    btn.addEventListener('click', () => openUserEditForm(btn.dataset.name));
  });
  content.querySelectorAll('button[data-action="user-delete"]').forEach(btn => {
    btn.addEventListener('click', () => {
      const name = btn.dataset.name;
      if (name === 'admin') {
        openModal(t('无法删除'), t('admin 用户不可删除'));
        return;
      }
      if (!confirm(`${t('确认删除用户')} ${name} ?`)) return;
      const store = loadUsers();
      delete store.users[name];
      saveUsers(store);
      renderUsers();
    });
  });
}

function renderView(view) {
  state.view = view;
  setActiveNav(view);
  if (view === 'dashboard') return renderDashboard();
  if (view === 'clusters') return renderClusters();
  if (view === 'nodes') return renderNodes();
  if (view === 'workloads') return renderWorkloads();
  if (view === 'pods') return renderPods();
  if (view === 'services') return renderServices();
  if (view === 'storage') return renderStorage();
  if (view === 'config') return renderConfig();
  if (view === 'helm') return renderHelm();
  if (view === 'users') return renderUsers();
}

window.addEventListener('DOMContentLoaded', () => {
  initLocale();
  const langSelect = document.getElementById('lang-select');
  if (langSelect) {
    langSelect.value = currentLocale;
    langSelect.addEventListener('change', (e) => setLocale(e.target.value));
  }
  applyStaticI18n();
  loadAuthState();
  if (!ensureAuthenticated()) {
    return;
  }
  state.role = authState.role || state.role;
  const roleSelect = document.getElementById('role-select');
  if (roleSelect) {
    roleSelect.value = state.role;
    roleSelect.disabled = true;
    roleSelect.addEventListener('change', (e) => {
      state.role = e.target.value || 'readonly';
      authState.role = state.role;
      persistAuthState();
    });
  }
  const userLabel = document.getElementById('user-label');
  if (userLabel) {
    const label = authState.user ? `${t('用户:')} ${authState.user}` : t('未登录');
    userLabel.textContent = label;
  }
  const changePassBtn = document.getElementById('change-pass-btn');
  if (changePassBtn) {
    changePassBtn.addEventListener('click', openChangePasswordModal);
  }
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      clearAuthState();
      window.location.href = '/login.html';
    });
  }
  const userNav = document.querySelector('.nav-item[data-view="users"]');
  if (userNav && state.role !== 'admin') {
    userNav.style.display = 'none';
  }
  document.addEventListener('click', (e) => {
    const toggle = e.target.closest('.action-toggle');
    const item = e.target.closest('.action-item');
    const menu = e.target.closest('.action-menu');
    if (toggle) {
      const targetMenu = toggle.closest('.action-menu');
      const isOpen = targetMenu.classList.contains('open');
      closeAllActionMenus();
      if (!isOpen) targetMenu.classList.add('open');
      e.stopPropagation();
      return;
    }
    if (item) {
      closeAllActionMenus();
      return;
    }
    if (!menu) {
      closeAllActionMenus();
    }
  });
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => renderView(btn.dataset.view));
  });
  renderView('dashboard');
});
