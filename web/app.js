const content = document.getElementById('content');
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');
const modalClose = document.getElementById('modal-close');
let modalCleanup = null;

const AUTH_KEY = 'kubevis-auth';
const CUSTOM_PANEL_KEY = 'kubevis-monitoring-panels';
const ICONS = {
  dashboard: '/picture/仪表盘.jpg',
  clusters: '/picture/cluster.jpg',
  nodes: '/picture/node-master.jpg',
  workloads: '/picture/kubernetes.png',
  pods: '/picture/pod.jpg',
  services: '/picture/servcie-ingress.jpg',
  ingress: '/picture/servcie-ingress.jpg',
  storage: '/picture/storageclass.jpg',
  config: '/picture/configmap-secret.jpg',
  monitoring: '/picture/prometheus.png',
  helm: '/picture/helm.jpg',
  users: '/picture/user.jpg'
};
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
  pagination: {},
  helmLocal: {
    name: '',
    version: '',
    filePath: ''
  },
  monitoring: {
    tab: 'overview',
    range: '1h',
    namespace: '',
    serviceQuery: '',
    serviceView: 'pods',
    serviceCompare: {
      enabled: false,
      service: '',
      metric: 'qps'
    },
    workloadType: '',
    nodeQuery: '',
    nodeStatus: '',
    grafanaUid: '',
    grafanaRange: '1h',
    grafanaRefresh: '30s',
    grafanaProxy: false,
    grafanaPath: '',
    grafanaScroll: false,
    grafanaVars: {
      namespace: '',
      service: '',
      pod: '',
      node: ''
    },
    grafanaFilter: {
      query: '',
      folder: '',
      tag: ''
    },
    ruleFilter: {
      channel: ''
    },
    ruleSelection: {},
    alertFilters: {
      severity: '',
      status: '',
      namespace: '',
      service: '',
      query: ''
    },
    customPanels: []
  },
  version: ''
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
    '监控与告警': 'Monitoring & Alerts',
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
    '监控概览': 'Monitoring Overview',
    '服务器监控': 'Node Monitoring',
    '服务监控': 'Service Monitoring',
    '自定义面板': 'Custom Panels',
    '监控指标': 'Monitoring Metrics',
    '监控指标加载失败': 'Monitoring metrics load failed',
    '新增面板': 'Add Panel',
    '编辑面板': 'Edit Panel',
    '面板名称': 'Panel Name',
    '查询语句': 'Query',
    '暂无面板': 'No panels yet',
    '使用率': 'Usage',
    '时间': 'Time',
    '时间范围': 'Time Range',
    '刷新频率': 'Refresh Interval',
    'Grafana 变量': 'Grafana Variables',
    '代理模式': 'Proxy Mode',
    '使用代理': 'Use Proxy',
    '打开 Grafana': 'Open Grafana',
    '填写集群名称，便于识别与切换': 'Name the cluster for easy identification and switching',
    '填写 kubeconfig 路径或挂载后的文件路径': 'Provide the kubeconfig path or mounted file path',
    '可选指定 Context，留空则使用默认': 'Optional: specify context, leave empty for default',
    '服务': 'Service',
    'Pod': 'Pod',
    '应用': 'Apply',
    '磁盘使用': 'Disk Usage',
    '存储使用': 'Storage Usage',
    '网络接收': 'Network RX',
    '网络发送': 'Network TX',
    '磁盘 I/O': 'Disk I/O',
    '节点在线': 'Nodes Online',
    '压力节点': 'Pressure Nodes',
    '活跃告警': 'Active Alerts',
    '关联资源': 'Resource',
    '命名空间': 'Namespace',
    '触发次数': 'Trigger Count',
    '最近触发': 'Last Triggered',
    '持续时长': 'Duration',
    '节点关键词': 'Node keyword',
    '目标/收件人': 'Target/Recipient',
    '标签': 'Tags',
    '查看': 'View',
    '通知媒介': 'Channels',
    '未绑定': 'Unbound',
    '绑定媒介': 'Bind Channel',
    '清空媒介': 'Clear Channel',
    '批量绑定媒介': 'Bind Channels',
    '批量清空媒介': 'Clear Channels',
    '应用到选中规则': 'Apply to selected rules',
    '确认清空选中规则的媒介绑定？': 'Clear channels for selected rules?',
    '确认清空该规则的媒介绑定？': 'Clear channels for this rule?',
    '清空': 'Clear',
    '测试发送': 'Send Test',
    '测试目标': 'Test Target',
    '测试收件人': 'Test Recipient',
    '测试群/Webhook': 'Test Group/Webhook',
    '可留空使用默认配置': 'Leave empty to use default config',
    '发送测试': 'Send Test',
    'CPU 使用趋势': 'CPU Trend',
    '内存使用趋势': 'Memory Trend',
    '5xx 错误率趋势': '5xx Error Trend',
    'P95 延迟趋势': 'P95 Latency Trend',
    'QPS 趋势': 'QPS Trend',
    '趋势': 'Trend',
    '导出映射 CSV': 'Export Mapping CSV',
    '导出映射 JSON': 'Export Mapping JSON',
    '导出 Alertmanager 配置': 'Export Alertmanager Config',
    '命中媒介': 'Matched Channels',
    '路由规则': 'Routing Rules',
    '媒介名称': 'Channel Names',
    'ID': 'ID',
    '告警数': 'Alert Count',
    '对比视图': 'Compare View',
    '对比指标': 'Compare Metric',
    '导出 CSV': 'Export CSV',
    '导出 PNG': 'Export PNG',
    '请选择服务': 'Select Service',
    '工作负载类型': 'Workload Type',
    '就绪': 'Ready',
    '批量启用': 'Enable Selected',
    '批量禁用': 'Disable Selected',
    '批量删除': 'Delete Selected',
    '清空选择': 'Clear Selection',
    '全选': 'Select All',
    '已选择': 'Selected',
    '筛选': 'Filter',
    '关键词': 'Keyword',
    '全部': 'All',
    '校验': 'Check',
    '语法正确': 'Valid',
    '语法错误': 'Invalid',
    '结果类型': 'Result Type',
    '序列数': 'Series',
    '预览': 'Preview',
    '请选择规则': 'Please select rules',
    '确认删除选中规则？': 'Delete selected rules?',
    '责任人': 'Owner',
    '指派': 'Assign',
    '指派给': 'Assign To',
    '指派时间': 'Assigned At',
    '处理记录': 'Activity',
    '暂无记录': 'No activity',
    '添加记录': 'Add Note',
    '备注内容': 'Comment',
    '责任人必填': 'Assignee is required',
    '备注内容必填': 'Comment is required',
    '记录': 'Note',
    '告警规则': 'Alert Rules',
    '告警管理': 'Alert Center',
    '告警详情': 'Alert Detail',
    '告警详情获取失败': 'Alert detail fetch failed',
    '告警媒介': 'Alert Channels',
    '数据源配置': 'Data Sources',
    '连通性检测': 'Connectivity Check',
    '新增数据源': 'Add Data Source',
    '编辑数据源': 'Edit Data Source',
    '保存': 'Save',
    '取消': 'Cancel',
    '状态': 'Status',
    '触发中': 'Firing',
    '已确认': 'Acked',
    '静默中': 'Silenced',
    '已恢复': 'Resolved',
    '可用': 'Available',
    '不可用': 'Unavailable',
    '未知': 'Unknown',
    '默认': 'Default',
    '最近检测': 'Last Check',
    '最近测试': 'Last Test',
    '检测结果': 'Check Result',
    '检测消息': 'Check Message',
    '状态码': 'Status Code',
    '版本': 'Version',
    '当前用户': 'Current User',
    '检测接口': 'Check Endpoint',
    '检测时间': 'Checked At',
    '更新时间': 'Updated At',
    '操作': 'Actions',
    '类型': 'Type',
    'URL': 'URL',
    '认证方式': 'Auth',
    '超时时间(秒)': 'Timeout (s)',
    '跳过 TLS 校验': 'Skip TLS Verify',
    '检测': 'Check',
    '删除': 'Delete',
    '编辑': 'Edit',
    '确认': 'Acknowledge',
    '静默': 'Silence',
    '关闭': 'Resolve',
    '告警': 'Alerts',
    '严重级别': 'Severity',
    '开始时间': 'Starts At',
    '结束时间': 'Ends At',
    '指纹': 'Fingerprint',
    '确认人': 'Acked By',
    '确认时间': 'Acked At',
    '关闭人': 'Closed By',
    '关闭时间': 'Closed At',
    '运行手册': 'Runbook',
    '无数据源': 'No data source configured',
    '未配置 Grafana 数据源': 'Grafana source not configured',
    '未配置 Alertmanager 数据源': 'Alertmanager source not configured',
    '未配置 Prometheus 数据源': 'Prometheus source not configured',
    '加载中': 'Loading',
    '暂无告警': 'No alerts',
    '暂无数据': 'No data',
    '未匹配到 Pod': 'No matching pods',
    '节点': 'Node',
    '节点列表': 'Nodes',
    '文件夹': 'Folder',
    '请选择一个 Dashboard': 'Select a dashboard',
    '静默时长(分钟)': 'Silence (minutes)',
    '备注': 'Comment',
    '静默告警': 'Silence Alert',
    '待接入': 'Pending',
    '名称和 URL 为必填项': 'Name and URL are required',
    '名称必填': 'Name is required',
    '告警媒介': 'Alert Channels',
    '新增媒介': 'Add Channel',
    '编辑媒介': 'Edit Channel',
    '启用': 'Enabled',
    '禁用': 'Disabled',
    '测试': 'Test',
    '媒介类型': 'Channel Type',
    '收件人': 'Recipients',
    '测试成功': 'Test succeeded',
    '表达式': 'Expression',
    '持续时间': 'For',
    '严重级别': 'Severity',
    '范围': 'Scope',
    '启用规则': 'Enable',
    '禁用规则': 'Disable',
    '新增规则': 'Add Rule',
    '编辑规则': 'Edit Rule',
    '规则名称必填': 'Rule name is required',
    '表达式必填': 'Expression is required',
    '模板': 'Template',
    '自定义': 'Custom',
    '节点 CPU 使用率 > 85%': 'Node CPU > 85%',
    '节点内存使用率 > 90%': 'Node Memory > 90%',
    'Pod 重启次数 > 3/5m': 'Pod Restarts > 3/5m',
    '服务 5xx 错误率 > 5%': 'Service 5xx Rate > 5%',
    'P95 延迟 > 0.8s': 'P95 Latency > 0.8s',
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
    monitoring: '监控与告警',
    helm: 'Helm 应用市场',
    users: '用户管理'
  };
  Object.entries(navLabels).forEach(([view, label]) => {
    const node = document.querySelector(`.nav-item[data-view="${view}"]`);
    const labelNode = node ? node.querySelector('.nav-label') : null;
    if (labelNode) labelNode.textContent = t(label);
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

const ROUTE_MAP = {
  dashboard: '/dashboard',
  clusters: '/clusters',
  nodes: '/nodes',
  workloads: '/workloads',
  pods: '/pods',
  services: '/services',
  storage: '/storage',
  config: '/config',
  monitoring: '/monitoring',
  helm: '/helm',
  users: '/users'
};

const MONITORING_TABS = new Set(['overview', 'nodes', 'services', 'custom', 'rules', 'alerts', 'channels', 'grafana', 'sources']);

function normalizePath(path) {
  if (!path || path === '/') return '/';
  return path.replace(/\/+$/, '') || '/';
}

function routeFromLocation() {
  const path = normalizePath(window.location.pathname || '/');
  if (path === '/') return { view: 'dashboard' };
  if (path.startsWith('/monitoring')) {
    const parts = path.split('/').filter(Boolean);
    const tab = parts[1] && MONITORING_TABS.has(parts[1]) ? parts[1] : 'overview';
    return { view: 'monitoring', tab };
  }
  const entry = Object.entries(ROUTE_MAP).find(([, value]) => value === path);
  if (entry) return { view: entry[0] };
  return { view: 'dashboard' };
}

function buildRoute(view, tab) {
  if (view === 'monitoring') {
    const nextTab = tab && MONITORING_TABS.has(tab) ? tab : (state.monitoring.tab || 'overview');
    return `${ROUTE_MAP.monitoring}/${nextTab}`;
  }
  return ROUTE_MAP[view] || ROUTE_MAP.dashboard;
}

function applyRouteState(route) {
  state.view = route.view;
  if (route.view === 'monitoring') {
    state.monitoring.tab = route.tab || state.monitoring.tab || 'overview';
  }
}

function navigateTo(view, opts = {}) {
  const tab = opts.tab;
  applyRouteState({ view, tab });
  const path = buildRoute(view, tab);
  const method = opts.replace ? 'replaceState' : 'pushState';
  window.history[method]({ view, tab }, '', path);
  renderView(view);
}

function readAuth(storage) {
  try {
    const raw = storage.getItem(AUTH_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    return null;
  }
}

function loadCustomPanels() {
  try {
    const raw = localStorage.getItem(CUSTOM_PANEL_KEY);
    if (!raw) return [];
    const panels = JSON.parse(raw);
    return Array.isArray(panels) ? panels : [];
  } catch (err) {
    return [];
  }
}

function saveCustomPanels(panels) {
  localStorage.setItem(CUSTOM_PANEL_KEY, JSON.stringify(panels || []));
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
    'Content-Type': 'application/json'
  }, options.headers || {});
  if (authState.token && !Object.prototype.hasOwnProperty.call(headers, 'Authorization')) {
    headers.Authorization = `Bearer ${authState.token}`;
  }
  if (options.body instanceof FormData) {
    delete headers['Content-Type'];
  }
  const method = (options.method || 'GET').toUpperCase();
  const fetchOptions = { ...options, headers };
  if (!Object.prototype.hasOwnProperty.call(options, 'cache') && method === 'GET') {
    fetchOptions.cache = 'no-store';
  }
  return fetch(`${API_BASE}${path}`, fetchOptions);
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

async function verifySession() {
  if (!authState.token) {
    return false;
  }
  try {
    const data = await requestJSON('/auth/me');
    authState.user = data.user || authState.user;
    authState.role = data.role || authState.role;
    state.role = authState.role;
    persistAuthState();
    return true;
  } catch (err) {
    clearAuthState();
    window.location.href = '/login.html';
    return false;
  }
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

function getPaginationState(key, pageSize = 20) {
  if (!state.pagination) state.pagination = {};
  if (!state.pagination[key]) {
    state.pagination[key] = { page: 1, pageSize };
  }
  if (pageSize && state.pagination[key].pageSize !== pageSize) {
    state.pagination[key].pageSize = pageSize;
  }
  return state.pagination[key];
}

function paginateRows(rows, key, pageSize = 20) {
  const pager = getPaginationState(key, pageSize);
  const total = rows.length;
  const pages = Math.max(1, Math.ceil(total / pager.pageSize));
  if (pager.page > pages) pager.page = pages;
  if (pager.page < 1) pager.page = 1;
  const start = (pager.page - 1) * pager.pageSize;
  const pageRows = rows.slice(start, start + pager.pageSize);
  return {
    pageRows,
    page: pager.page,
    pages,
    total,
    pageSize: pager.pageSize
  };
}

function renderPagination(key, page, pages, total) {
  if (pages <= 1) return '';
  const buttons = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(pages, page + 2);
  if (start > 1) {
    buttons.push(`<button class="pager-btn" type="button" data-page="1">1</button>`);
    if (start > 2) buttons.push(`<span class="pager-ellipsis">…</span>`);
  }
  for (let i = start; i <= end; i += 1) {
    const cls = i === page ? 'pager-btn active' : 'pager-btn';
    buttons.push(`<button class="${cls}" type="button" data-page="${i}">${i}</button>`);
  }
  if (end < pages) {
    if (end < pages - 1) buttons.push(`<span class="pager-ellipsis">…</span>`);
    buttons.push(`<button class="pager-btn" type="button" data-page="${pages}">${pages}</button>`);
  }
  const prevDisabled = page <= 1 ? 'disabled' : '';
  const nextDisabled = page >= pages ? 'disabled' : '';
  return `
    <div class="pager" data-key="${key}">
      <div class="pager-info">${page}/${pages} · ${total}</div>
      <div class="pager-buttons">
        <button class="pager-btn" type="button" data-page="${page - 1}" ${prevDisabled}>${t('上一页')}</button>
        ${buttons.join('')}
        <button class="pager-btn" type="button" data-page="${page + 1}" ${nextDisabled}>${t('下一页')}</button>
      </div>
    </div>
  `;
}

function bindPagination(key, onChange) {
  const pager = content.querySelector(`.pager[data-key="${key}"]`);
  if (!pager) return;
  pager.querySelectorAll('button[data-page]').forEach(btn => {
    btn.addEventListener('click', () => {
      const page = Number.parseInt(btn.dataset.page, 10);
      if (!Number.isFinite(page)) return;
      const stateItem = getPaginationState(key);
      if (page < 1 || page === stateItem.page) return;
      stateItem.page = page;
      onChange();
    });
  });
}

function iconImg(src, alt = '') {
  const safeAlt = escapeHTML(alt);
  return `<img class="icon-img" src="${src}" alt="${safeAlt}" />`;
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
  const title = label ? ` title="${escapeHTML(label)}"` : '';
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
  const list = (versions || []).map(v => {
    const remark = getHelmRemark(name, v);
    const title = remark ? ` title="${remark}"` : '';
    const current = state.helmCurrentVersions && state.helmCurrentVersions[name] && state.helmCurrentVersions[name].has(v);
    const cls = current ? 'version-chip current' : 'version-chip';
    const currentLabel = current ? ` data-current="true" data-label="${t('当前')}"` : '';
    const actions = buildActionMenu([
      { label: t('部署'), action: 'local-version-deploy', attrs: { name, version: v, versions: (versions || []).join(',') } },
      { label: t('编辑文件'), action: 'local-version-edit', attrs: { name, version: v } },
      { label: t('删除该版本'), action: 'local-version-delete', attrs: { name, version: v } }
    ]);
    return `
      <div class="version-item">
        <button class="${cls}" data-action="local-open" data-name="${name}" data-version="${v}"${currentLabel}${title}>${v}</button>
        ${actions}
      </div>
    `;
  }).join('');
  return `<div class="version-list">${list}</div>`;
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

function normalizeReleaseName(input) {
  const base = String(input || '').trim() || 'release';
  return base
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 53) || 'release';
}

function buildVersionSelect(versions, selected) {
  const unique = Array.from(new Set((versions || []).filter(Boolean)));
  const options = unique.map(v => `<option value="${v}" ${v === selected ? 'selected' : ''}>${v}</option>`).join('');
  return `<select id="helm-deploy-version">${options}</select>`;
}

async function openHelmDeployModal(options = {}) {
  const namespaces = await getNamespaces();
  const nsValue = normalizeNamespace(options.namespace || state.namespace || 'default');
  const nsOptions = buildNamespaceOptions(namespaces, nsValue, false);
  const versions = (options.versions || []).filter(Boolean);
  const defaultVersion = options.version || (versions[versions.length - 1] || '');
  const releaseDefault = options.release || normalizeReleaseName(options.name || normalizeChartName(options.chart) || 'release');
  const versionField = versions.length
    ? buildVersionSelect(versions, defaultVersion)
    : `<input id="helm-deploy-version" type="text" value="${defaultVersion}" placeholder="v1.2.3" />`;
  openModal(t('部署 Chart'), `
    <form id="helm-deploy-form">
      <div class="form-grid">
        <div class="form-row">
          <label>${t('命名空间')}</label>
          <select id="helm-deploy-namespace">${nsOptions}</select>
        </div>
        <div class="form-row">
          <label>${t('服务名称')}</label>
          <input id="helm-deploy-release" type="text" value="${releaseDefault}" required />
        </div>
        <div class="form-row">
          <label>${t('Chart 版本')}</label>
          ${versionField}
        </div>
        <div class="form-row">
          <label>${t('备注')}</label>
          <input id="helm-deploy-remark" type="text" placeholder="${t('可选填写本次部署说明')}" />
        </div>
      </div>
      <div class="form-row">
        <label class="checkbox">
          <input id="helm-deploy-wait" type="checkbox" />
          ${t('等待资源就绪')}
        </label>
      </div>
      <div id="helm-deploy-error" class="form-error hidden"></div>
      <div class="form-actions">
        <button class="button" type="button" id="helm-deploy-cancel">${t('取消')}</button>
        <button class="button primary" type="submit">${t('部署')}</button>
      </div>
    </form>
  `, true, null, '🚀', options.title || '');

  document.getElementById('helm-deploy-cancel').addEventListener('click', closeModal);
  const form = document.getElementById('helm-deploy-form');
  const errorEl = document.getElementById('helm-deploy-error');
  const showError = (msg) => {
    errorEl.textContent = msg;
    errorEl.classList.remove('hidden');
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.classList.add('hidden');
    const namespace = document.getElementById('helm-deploy-namespace').value || 'default';
    const release = document.getElementById('helm-deploy-release').value.trim();
    const version = document.getElementById('helm-deploy-version').value.trim();
    const remark = document.getElementById('helm-deploy-remark').value.trim();
    const wait = document.getElementById('helm-deploy-wait').checked;
    if (!release) {
      showError(t('服务名称必填'));
      return;
    }
    if (!version) {
      showError(t('Chart 版本必填'));
      return;
    }
    try {
      if (options.isLocal) {
        await requestJSON('/helm/install/local', {
          method: 'POST',
          body: JSON.stringify({
            name: options.name,
            version,
            namespace,
            release_name: release,
            values_yaml: '',
            wait
          })
        });
      } else {
        await requestJSON('/helm/install', {
          method: 'POST',
          body: JSON.stringify({
            chart: options.chart,
            version,
            namespace,
            release_name: release,
            values_yaml: '',
            wait
          })
        });
      }
      if (remark) {
        setHelmRemark(options.name || normalizeChartName(options.chart), version, remark);
      }
      let releaseInfo = null;
      try {
        const rels = await fetchJSON(`/helm/releases?namespace=${namespace}`);
        releaseInfo = (rels.items || []).find(item => item.name === release) || null;
      } catch (err) {
        releaseInfo = null;
      }
      if (releaseInfo) {
        openHelmReleaseStatus(releaseInfo);
      } else {
        openModal(t('部署成功'), `${release} -> ${options.chart || options.name}@${version}`);
      }
      renderHelm();
    } catch (err) {
      showError(err.message || t('部署失败'));
    }
  });
}

function openHelmReleaseStatus(release) {
  if (!release) return;
  const info = renderInfoList([
    ['Release', release.name],
    ['命名空间', release.namespace],
    ['状态', release.status || '-'],
    ['运行状态', release.health_status || '-'],
    ['原因', release.health_reason || '-'],
    ['副本', release.replicas || '-'],
    ['Chart', `${release.chart}@${release.chart_version || '-'}`],
    ['更新时间', release.updated || '-']
  ]);
  openModal(t('运行状态'), info, true, null, '🩺');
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

function stringifyKeyValue(map) {
  if (!map) return '';
  return Object.entries(map).map(([k, v]) => `${k}=${v}`).join(', ');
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
  const normalizedCurrent = (!includeAll && current === 'all') ? '' : current;
  if (normalizedCurrent && normalizedCurrent !== 'all' && !unique.has(normalizedCurrent)) {
    unique.add(normalizedCurrent);
  }
  const items = Array.from(unique).sort();
  const options = includeAll ? ['all', ...items] : items;
  return options.map(ns => {
    const label = ns === 'all' ? t('全部') : ns;
    return `<option value="${ns}" ${ns === normalizedCurrent ? 'selected' : ''}>${label}</option>`;
  }).join('');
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
  const next = { ...params };
  if (authState.token && !Object.prototype.hasOwnProperty.call(next, 'token')) {
    next.token = authState.token;
  }
  Object.entries(next).forEach(([key, value]) => {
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
  openModal(`${t('日志')} ${ns}/${name}`, `
    <div class="terminal-bar">
      <button class="button" id="log-copy">${t('复制')}</button>
    </div>
    <div class="log-stream" id="log-stream" tabindex="0"></div>
  `, true, () => {
    if (source) source.close();
  });
  const target = document.getElementById('log-stream');
  const copyBtn = document.getElementById('log-copy');
  copyBtn.addEventListener('click', async () => {
    const selectedText = getSelectionTextWithin(target);
    const text = selectedText || target.textContent || '';
    if (!text) return;
    const ok = await copyTextToClipboard(text);
    if (!ok) openModal(t('复制失败'), t('浏览器不支持剪贴板'));
  });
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

function createTerminalEmulator(output, initialSize = {}) {
  let lines = [[]];
  let row = 0;
  let col = 0;
  let saved = { row: 0, col: 0 };
  let renderPending = false;
  let hasFocus = false;
  let cursorVisible = true;
  let cursorTimer = null;
  const maxLines = 2000;
  let cols = Math.max(20, Number.isFinite(initialSize.cols) ? initialSize.cols : 80);
  let rows = Math.max(5, Number.isFinite(initialSize.rows) ? initialSize.rows : 24);

  const ensureRow = (r) => {
    while (lines.length <= r) lines.push([]);
  };

  const clampCursor = () => {
    if (row < 0) row = 0;
    if (col < 0) col = 0;
    if (col > cols) col = cols;
    ensureRow(row);
  };

  const scrollIfNeeded = () => {
    if (lines.length > maxLines) {
      const excess = lines.length - maxLines;
      lines.splice(0, excess);
      row = Math.max(0, row - excess);
    }
  };

  const setChar = (ch) => {
    if (cols > 0 && col >= cols) {
      row += 1;
      col = 0;
      ensureRow(row);
      scrollIfNeeded();
    }
    ensureRow(row);
    const line = lines[row];
    while (line.length <= col) line.push(' ');
    line[col] = ch;
    col += 1;
  };

  const clearLine = (mode) => {
    ensureRow(row);
    const line = lines[row];
    if (mode === 2) {
      line.length = 0;
      col = 0;
      return;
    }
    if (mode === 0) {
      line.length = Math.min(line.length, col);
      return;
    }
    if (mode === 1) {
      for (let i = 0; i < Math.min(col, line.length); i += 1) {
        line[i] = ' ';
      }
    }
  };

  const clearScreen = (mode) => {
    if (mode === 2 || mode === 3) {
      lines = [[]];
      row = 0;
      col = 0;
      return;
    }
    if (mode === 0) {
      lines = lines.slice(0, row + 1);
      clearLine(0);
      return;
    }
    if (mode === 1) {
      lines = lines.slice(row);
      row = 0;
      clearLine(1);
    }
  };

  const handleCSI = (params, final) => {
    const parts = params.split(';').map(p => Number.parseInt(p.replace(/[^0-9]/g, ''), 10) || 0);
    const count = parts[0] || 0;
    switch (final) {
      case 'A':
        row -= count || 1;
        clampCursor();
        break;
      case 'B':
        row += count || 1;
        clampCursor();
        break;
      case 'C':
        col += count || 1;
        clampCursor();
        break;
      case 'D':
        col -= count || 1;
        clampCursor();
        break;
      case 'G':
        col = Math.max(0, (count || 1) - 1);
        clampCursor();
        break;
      case 'H':
      case 'f': {
        const r = (parts[0] || 1) - 1;
        const c = (parts[1] || 1) - 1;
        row = Math.max(0, r);
        col = Math.max(0, c);
        clampCursor();
        break;
      }
      case 'K':
        clearLine(count);
        break;
      case 'J':
        clearScreen(count);
        break;
      case 's':
        saved = { row, col };
        break;
      case 'u':
        row = saved.row;
        col = saved.col;
        clampCursor();
        break;
      case 'm':
      case 'h':
      case 'l':
      default:
        break;
    }
  };

  const render = () => {
    renderPending = false;
    const showCursor = hasFocus && cursorVisible;
    if (!showCursor) {
      output.textContent = lines.map(line => line.join('')).join('\n');
      output.scrollTop = output.scrollHeight;
      return;
    }
    const maxRow = Math.max(lines.length - 1, row);
    const rendered = [];
    for (let r = 0; r <= maxRow; r += 1) {
      const rawLine = (lines[r] || []).join('');
      if (r !== row) {
        rendered.push(escapeHTML(rawLine));
        continue;
      }
      const pad = col > rawLine.length ? ' '.repeat(col - rawLine.length) : '';
      const line = rawLine + pad;
      const before = escapeHTML(line.slice(0, col));
      const cursorChar = line[col] || ' ';
      const after = escapeHTML(line.slice(col + 1));
      rendered.push(`${before}<span class="terminal-cursor">${escapeHTML(cursorChar)}</span>${after}`);
    }
    output.innerHTML = rendered.join('\n');
    output.scrollTop = output.scrollHeight;
  };

  const scheduleRender = () => {
    if (renderPending) return;
    renderPending = true;
    requestAnimationFrame(render);
  };

  const write = (input) => {
    const data = String(input || '');
    let i = 0;
    while (i < data.length) {
      const ch = data[i];
      if (ch === '\x1b') {
        const next = data[i + 1];
        if (next === '[') {
          i += 2;
          let params = '';
          while (i < data.length) {
            const c = data[i];
            if (c >= '@' && c <= '~') {
              handleCSI(params, c);
              i += 1;
              break;
            }
            params += c;
            i += 1;
          }
          continue;
        }
        if (next === ']') {
          i += 2;
          while (i < data.length) {
            const c = data[i];
            if (c === '\x07') {
              i += 1;
              break;
            }
            if (c === '\x1b' && data[i + 1] === '\\') {
              i += 2;
              break;
            }
            i += 1;
          }
          continue;
        }
        i += 1;
        continue;
      }
      if (ch === '\r') {
        col = 0;
        i += 1;
        continue;
      }
      if (ch === '\n') {
        row += 1;
        col = 0;
        ensureRow(row);
        scrollIfNeeded();
        i += 1;
        continue;
      }
      if (ch === '\b') {
        col = Math.max(0, col - 1);
        i += 1;
        continue;
      }
      if (ch === '\t') {
        const spaces = 8 - (col % 8 || 8);
        for (let s = 0; s < spaces; s += 1) {
          setChar(' ');
        }
        i += 1;
        continue;
      }
      setChar(ch);
      i += 1;
    }
    scheduleRender();
  };

  const clear = () => {
    lines = [[]];
    row = 0;
    col = 0;
    scheduleRender();
  };

  const setSize = (size = {}) => {
    const nextCols = Math.max(20, Number.isFinite(size.cols) ? size.cols : cols);
    const nextRows = Math.max(5, Number.isFinite(size.rows) ? size.rows : rows);
    if (nextCols === cols && nextRows === rows) return;
    cols = nextCols;
    rows = nextRows;
    clampCursor();
    scheduleRender();
  };

  const isEmpty = () => lines.length === 1 && lines[0].length === 0;

  const setFocus = (focus) => {
    hasFocus = !!focus;
    if (hasFocus) {
      if (!cursorTimer) {
        cursorTimer = setInterval(() => {
          cursorVisible = !cursorVisible;
          scheduleRender();
        }, 550);
      }
      cursorVisible = true;
    } else {
      if (cursorTimer) {
        clearInterval(cursorTimer);
        cursorTimer = null;
      }
      cursorVisible = false;
    }
    scheduleRender();
  };

  const destroy = () => {
    if (cursorTimer) {
      clearInterval(cursorTimer);
      cursorTimer = null;
    }
  };

  return { write, clear, isEmpty, setSize, setFocus, destroy };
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
      <button class="button" id="terminal-copy">${t('复制')}</button>
      <button class="button" id="terminal-paste">${t('粘贴')}</button>
      <button class="button" id="terminal-clear">${t('清屏')}</button>
    </div>
    <div class="terminal-bar">
      <input id="terminal-command" type="text" placeholder="${t('快速命令（回车发送）')}" autocomplete="off" />
      <button class="button" id="terminal-send">${t('发送')}</button>
    </div>
  `, true, () => {
    window.removeEventListener('resize', handleResize);
    if (socket) socket.close();
    terminal.destroy();
  });
  const output = document.getElementById('terminal-output');
  const capture = document.getElementById('terminal-capture');
  const commandInput = document.getElementById('terminal-command');
  const sendBtn = document.getElementById('terminal-send');
  const ctrlBtn = document.getElementById('terminal-ctrlc');
  const copyBtn = document.getElementById('terminal-copy');
  const pasteBtn = document.getElementById('terminal-paste');
  const clearBtn = document.getElementById('terminal-clear');
  const initialSize = computeTerminalSize(output);
  const terminal = createTerminalEmulator(output, initialSize);
  const focusCaptureIfIdle = () => {
    const selectedText = getSelectionTextWithin(output);
    if (!selectedText) capture.focus();
  };
  output.addEventListener('mouseup', focusCaptureIfIdle);
  output.addEventListener('click', focusCaptureIfIdle);
  output.addEventListener('focus', () => {
    terminal.setFocus(true);
    focusCaptureIfIdle();
  });
  output.addEventListener('blur', () => terminal.setFocus(false));
  capture.addEventListener('focus', () => terminal.setFocus(true));
  capture.addEventListener('blur', () => terminal.setFocus(false));
  socket = new WebSocket(apiWebsocketURL(`/pods/${ns}/${name}/exec${qs}`));
  const handleResize = () => {
    const size = computeTerminalSize(output);
    terminal.setSize(size);
    if (!socket || socket.readyState !== WebSocket.OPEN) return;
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
        terminal.write(msg.data);
      } else if (msg.type === 'error') {
        terminal.write(`\n[${t('错误')}] ${msg.data}\n`);
      }
    } catch (err) {
      terminal.write(evt.data);
    }
  };
  socket.onerror = () => {
    terminal.write(`\n[${t('终端连接异常')}]\n`);
  };
  socket.onclose = () => {
    if (terminal.isEmpty() && state.role !== 'admin') {
      terminal.write(`[${t('终端需要管理员角色，请在右上角切换角色为管理员')}]`);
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
    const lower = key.toLowerCase();
    if (e.ctrlKey) {
      if (lower === 'c') {
        const selectedText = getSelectionTextWithin(output);
        if (selectedText) return;
      }
      if (lower === 'v') return;
    }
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
  copyBtn.addEventListener('click', async () => {
    const selectedText = getSelectionTextWithin(output);
    const text = selectedText || output.textContent || '';
    if (!text) return;
    const ok = await copyTextToClipboard(text);
    if (!ok) openModal(t('复制失败'), t('浏览器不支持剪贴板'));
  });
  pasteBtn.addEventListener('click', async () => {
    if (!navigator.clipboard || !navigator.clipboard.readText) {
      openModal(t('粘贴失败'), t('浏览器不支持剪贴板读取'));
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      if (text) sendRaw(text);
    } catch (err) {
      openModal(t('粘贴失败'), err.message || t('无法读取剪贴板'));
    }
  });
  clearBtn.addEventListener('click', () => {
    terminal.clear();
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
    <div class="card" style="margin-bottom:12px;">
      <h4>${t('绑定新的集群配置')}</h4>
      <div class="form-hint">1. ${t('填写集群名称，便于识别与切换')}</div>
      <div class="form-hint">2. ${t('填写 kubeconfig 路径或挂载后的文件路径')}</div>
      <div class="form-hint">3. ${t('可选指定 Context，留空则使用默认')}</div>
    </div>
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
      iconCell(iconImg(ICONS.clusters, t('集群')), 'Cluster'),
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
      iconCell(iconImg(ICONS.nodes, t('节点')), 'Node'),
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
    const pager = paginateRows(rows, 'nodes', 20);
    const table = renderTableWithIcons(['', t('名称'), t('状态'), t('角色'), 'IP', 'Kubelet', 'KubeProxy', t('运行时'), 'OS', t('内核'), t('运行时长'), t('调度'), t('操作')], pager.pageRows);
    const toolbar = `
      <div class="toolbar">
        <button class="button primary" id="node-add">${t('添加节点')}</button>
      </div>
    `;
    renderSection(t('节点管理'), `${toolbar}<div class="card">${table}${renderPagination('nodes', pager.page, pager.pages, pager.total)}</div>`);

    document.getElementById('node-add').addEventListener('click', openNodeCreateForm);
    bindPagination('nodes', renderNodes);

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
      <div class="card" style="margin-top:12px;">
        <button class="button" id="grafana-open-node">${t('打开 Grafana')}</button>
      </div>
    `;
    openModal(`${t('节点详情')} ${node}`, detail, true);
    const grafanaBtn = document.getElementById('grafana-open-node');
    if (grafanaBtn) {
      grafanaBtn.addEventListener('click', () => {
        closeModal();
        openGrafanaWithVars({ node });
      });
    }
  } catch (err) {
    openModal(t('节点详情加载失败'), err.message);
  }
}

async function renderWorkloads() {
  try {
    const nsValue = state.namespace || 'default';
    if (!state.namespace) {
      state.namespace = nsValue;
    }
    const [data, namespaces] = await Promise.all([
      fetchJSON(`/workloads/deployments?namespace=${encodeURIComponent(nsValue)}`),
      getNamespaces()
    ]);
    const nsOptions = buildNamespaceOptions(namespaces, nsValue, true);
    const rows = data.items.map(d => [
      iconCell(iconImg(ICONS.workloads, t('工作负载')), 'Deployment'),
      d.namespace,
      d.name,
      statusDot(d.status || 'Unknown', d.reason || ''),
      replicaStatusBadge(d),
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
    const pager = paginateRows(rows, 'workloads', 20);
    const table = renderTableWithIcons(['', t('命名空间'), t('名称'), t('运行状态'), t('副本'), t('镜像'), t('运行时长'), t('操作')], pager.pageRows);
    renderSection(t('工作负载'), `${toolbar}<div class="card">${table}${renderPagination('workloads', pager.page, pager.pages, pager.total)}</div>`);

    document.getElementById('ns-apply').addEventListener('click', () => {
      state.namespace = document.getElementById('ns-select').value || 'default';
      getPaginationState('workloads').page = 1;
      renderWorkloads();
    });
    document.getElementById('ns-select').addEventListener('change', () => {
      state.namespace = document.getElementById('ns-select').value || 'default';
      getPaginationState('workloads').page = 1;
      renderWorkloads();
    });

    document.getElementById('create-deploy').addEventListener('click', async () => {
      openWorkloadCreateModal({ type: 'deployment', refresh: 'workloads' });
    });

    bindPagination('workloads', renderWorkloads);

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
    const footer = `
      <div class="card" style="margin-top:12px;">
        <button class="button" id="grafana-open-pod">${t('打开 Grafana')}</button>
      </div>
    `;
    openModal(`${t('Pod 详情')} ${ns}/${name}`, `${body}${footer}`, true);
    const grafanaBtn = document.getElementById('grafana-open-pod');
    if (grafanaBtn) {
      grafanaBtn.addEventListener('click', () => {
        closeModal();
        openGrafanaWithVars({ namespace: data.namespace, pod: data.name, node: data.node });
      });
    }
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
      iconCell(iconImg(ICONS.pods, 'Pod'), 'Pod'),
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
    const pager = paginateRows(rows, 'pods', 20);
    const table = renderTableWithIcons(['', t('命名空间'), t('名称'), t('状态'), t('副本'), t('节点'), t('重启次数'), t('运行时长'), t('操作')], pager.pageRows);
    renderSection('Pods', `${toolbar}<div class="card">${table}${renderPagination('pods', pager.page, pager.pages, pager.total)}</div>`);

    document.getElementById('pods-search').addEventListener('click', () => {
      state.namespace = document.getElementById('pods-ns-select').value || 'default';
      state.search.pods = document.getElementById('pods-query').value.trim();
      getPaginationState('pods').page = 1;
      renderPods();
    });
    document.getElementById('pods-ns-select').addEventListener('change', () => {
      state.namespace = document.getElementById('pods-ns-select').value || 'default';
      getPaginationState('pods').page = 1;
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

    bindPagination('pods', renderPods);
  } catch (err) {
    renderSection('Pods', `<div class="card">${t('加载失败')}: ${err.message}</div>`);
  }
}

async function openServiceDetail(ns, name) {
  try {
    const data = await fetchJSON(`/services/${ns}/${name}`);
    const info = renderInfoList([
      ['名称', `${data.namespace}/${data.name}`],
      ['类型', data.type],
      ['ClusterIP', data.cluster_ip],
      ['端口', data.ports],
      ['关联 Pods', (data.pods || []).join(', ') || '-']
    ]);
    let metrics = '';
    try {
      const range = state.monitoring?.range || '1h';
      const step = '60s';
      const pods = data.pods || [];
      const podRegex = pods.length ? pods.map(escapeRegex).join('|') : '';
      const queryRange = (query) => fetchJSON(`/monitoring/metrics?query=${encodeURIComponent(query)}&range=${encodeURIComponent(range)}&step=${step}`);
      const queryRangeByPods = async (template) => {
        if (!podRegex) return null;
        const candidates = [
          template.replace('{POD_LABEL}', 'pod'),
          template.replace('{POD_LABEL}', 'pod_name')
        ];
        for (let i = 0; i < candidates.length; i += 1) {
          const resp = await queryRange(candidates[i]).catch(() => null);
          if (promHasResult(resp)) return resp;
        }
        return null;
      };

      let qpsRange = await queryRange(`sum(rate(http_requests_total{namespace="${ns}",service="${name}"}[5m]))`).catch(() => null);
      if (!promHasResult(qpsRange)) {
        qpsRange = await queryRangeByPods(`sum(rate(http_requests_total{namespace="${ns}",{POD_LABEL}=~"${podRegex}"}[5m]))`);
      }
      let errRange = await queryRange(`100 * sum(rate(http_requests_total{namespace="${ns}",service="${name}",status=~"5.."}[5m])) / sum(rate(http_requests_total{namespace="${ns}",service="${name}"}[5m]))`).catch(() => null);
      if (!promHasResult(errRange)) {
        errRange = await queryRangeByPods(`100 * sum(rate(http_requests_total{namespace="${ns}",{POD_LABEL}=~"${podRegex}",status=~"5.."}[5m])) / sum(rate(http_requests_total{namespace="${ns}",{POD_LABEL}=~"${podRegex}"}[5m]))`);
      }
      let p95Range = await queryRange(`histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket{namespace="${ns}",service="${name}"}[5m])) by (le))`).catch(() => null);
      if (!promHasResult(p95Range)) {
        p95Range = await queryRangeByPods(`histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket{namespace="${ns}",{POD_LABEL}=~"${podRegex}"}[5m])) by (le))`);
      }
      const cpuRange = await queryRangeByPods(`sum(rate(container_cpu_usage_seconds_total{namespace="${ns}",{POD_LABEL}=~"${podRegex}"}[5m]))`);
      const memRange = await queryRangeByPods(`sum(container_memory_working_set_bytes{namespace="${ns}",{POD_LABEL}=~"${podRegex}"})`);

      const qpsSeries = qpsRange ? promRangeValues(qpsRange) : [];
      const errSeries = errRange ? promRangeValues(errRange) : [];
      const p95Series = p95Range ? promRangeValues(p95Range) : [];
      const cpuSeries = cpuRange ? promRangeValues(cpuRange) : [];
      const memSeries = memRange ? promRangeValues(memRange) : [];
      const last = (series) => (series && series.length ? series[series.length - 1] : null);

      const p95Text = formatNumber(last(p95Series));
      const cpuText = formatCpuMilli(last(cpuSeries));
      const memText = formatMemMi(last(memSeries));
      const cards = `
        <div class="card-grid">
          <div class="card stat-card">
            <div class="stat-title">QPS</div>
            <div class="stat">${formatNumber(last(qpsSeries))}</div>
            ${renderSparkline(qpsSeries)}
          </div>
          <div class="card stat-card">
            <div class="stat-title">5xx</div>
            <div class="stat">${formatPercent(last(errSeries))}</div>
            ${renderSparkline(errSeries)}
          </div>
          <div class="card stat-card">
            <div class="stat-title">P95</div>
            <div class="stat">${p95Text === '-' ? '-' : `${p95Text}s`}</div>
            ${renderSparkline(p95Series)}
          </div>
          <div class="card stat-card">
            <div class="stat-title">CPU</div>
            <div class="stat">${cpuText}</div>
            ${renderSparkline(cpuSeries)}
          </div>
          <div class="card stat-card">
            <div class="stat-title">Memory</div>
            <div class="stat">${memText}</div>
            ${renderSparkline(memSeries)}
          </div>
        </div>
      `;
      const note = pods.length === 0 ? `<div class="kv-empty" style="margin-top:8px;">${t('未匹配到 Pod')}</div>` : '';
      metrics = `<div class="card" style="margin-top:16px;"><h4>${t('监控指标')}</h4>${cards}${note}</div>`;
    } catch (err) {
      if ((err.message || '').includes('prometheus source not configured')) {
        metrics = `<div class="card" style="margin-top:16px;">${t('未配置 Prometheus 数据源')}</div>`;
      } else {
        metrics = `<div class="card" style="margin-top:16px;">${t('监控指标加载失败')}: ${err.message}</div>`;
      }
    }
    const footer = `
      <div class="card" style="margin-top:12px;">
        <button class="button" id="grafana-open-service">${t('打开 Grafana')}</button>
      </div>
    `;
    openModal(`${t('Service 详情')} ${ns}/${name}`, `${info}${metrics}${footer}`, true);
    const grafanaBtn = document.getElementById('grafana-open-service');
    if (grafanaBtn) {
      grafanaBtn.addEventListener('click', () => {
        closeModal();
        openGrafanaWithVars({ namespace: data.namespace, service: data.name });
      });
    }
  } catch (err) {
    openModal(t('Service 详情获取失败'), err.message);
  }
}

async function openIngressDetail(ns, name) {
  try {
    const detail = await fetchJSON(`/ingresses/${ns}/${name}`);
    const info = renderInfoList([
      ['名称', `${detail.namespace}/${detail.name}`],
      ['IngressClass', detail.class || '-'],
      ['运行时长', detail.age || '-']
    ]);
    const ruleRows = [];
    (detail.rules || []).forEach(rule => {
      const host = rule.host || '-';
      const paths = rule.paths || [];
      if (paths.length === 0) {
        ruleRows.push([host, '-', '-', '-']);
        return;
      }
      paths.forEach(path => {
        const portText = path.port_name || (path.port ? String(path.port) : '-');
        const backend = path.service ? `${path.service}${portText !== '-' ? `:${portText}` : ''}` : '-';
        ruleRows.push([host, path.path || '-', path.path_type || '-', backend]);
      });
    });
    const rulesTable = ruleRows.length
      ? renderTableWithIcons([t('主机'), t('路径'), t('类型'), t('后端')], ruleRows)
      : `<div class="kv-empty">${t('暂无规则')}</div>`;
    const tlsRows = (detail.tls || []).map(item => [
      (item.hosts || []).join(', ') || '-',
      item.secret_name || '-'
    ]);
    const tlsTable = tlsRows.length
      ? renderTableWithIcons([t('主机'), t('Secret')], tlsRows)
      : `<div class="kv-empty">${t('未配置 TLS')}</div>`;
    const body = `
      ${info}
      <div class="card" style="margin-top:12px;">
        <h4>Rules</h4>
        ${rulesTable}
      </div>
      <div class="card" style="margin-top:12px;">
        <h4>TLS</h4>
        ${tlsTable}
      </div>
    `;
    openModal(`${t('Ingress 详情')} ${ns}/${name}`, body, true);
  } catch (err) {
    openModal(t('Ingress 详情获取失败'), err.message);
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
      fetchJSON('/ingressclasses').catch(() => ({ items: [] })),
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
    const ingressNamespace = ns === 'all' ? 'all' : ns;
    const [services, ingresses, allServices, namespaces] = await Promise.all([
      fetchJSON(`/services?namespace=${encodeURIComponent(listNamespace)}&q=${encodeURIComponent(query)}`),
      fetchJSON(`/ingresses?namespace=${encodeURIComponent(ingressNamespace)}`),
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
      iconCell(iconImg(ICONS.services, t('服务')), 'Service'),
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
      iconCell(iconImg(ICONS.ingress, 'Ingress'), 'Ingress'),
      i.namespace,
      i.name,
      i.hosts || '-',
      i.age,
      buildActionMenu([
        { label: t('详情'), action: 'ingress-detail', attrs: { name: i.name, ns: i.namespace } }
      ])
    ]);
    const svcPager = paginateRows(svcRows, 'services', 20);
    const ingPager = paginateRows(ingRows, 'ingresses', 20);
    const svcTable = renderTableWithIcons(['', t('命名空间'), t('名称'), t('类型'), 'ClusterIP', t('端口'), t('运行时长'), t('操作')], svcPager.pageRows);
    const ingTable = renderTableWithIcons(['', t('命名空间'), t('名称'), 'Hosts', t('运行时长'), t('操作')], ingPager.pageRows);
    renderSection(t('服务 / Ingress'), `${toolbar}<div class="card"><h4>Services</h4>${svcTable}${renderPagination('services', svcPager.page, svcPager.pages, svcPager.total)}</div><div class="card" style="margin-top:16px;"><h4>Ingresses</h4>${ingTable}${renderPagination('ingresses', ingPager.page, ingPager.pages, ingPager.total)}</div>`);

    document.getElementById('svc-search').addEventListener('click', () => {
      state.namespace = document.getElementById('svc-ns-select').value || 'default';
      state.search.services = document.getElementById('svc-query').value.trim();
      getPaginationState('services').page = 1;
      getPaginationState('ingresses').page = 1;
      renderServices();
    });
    document.getElementById('svc-ns-select').addEventListener('change', () => {
      state.namespace = document.getElementById('svc-ns-select').value || 'default';
      getPaginationState('services').page = 1;
      getPaginationState('ingresses').page = 1;
      renderServices();
    });
    document.getElementById('svc-refresh').addEventListener('click', renderServices);
    document.getElementById('svc-create').addEventListener('click', () => {
      openServiceForm('create');
    });
    document.getElementById('ingress-create').addEventListener('click', () => {
      openIngressCreateForm();
    });

    bindPagination('services', renderServices);
    bindPagination('ingresses', renderServices);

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
    content.querySelectorAll('button[data-action="ingress-detail"]').forEach(btn => {
      btn.addEventListener('click', () => openIngressDetail(btn.dataset.ns, btn.dataset.name));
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
      iconCell(iconImg(ICONS.config, 'ConfigMap'), 'ConfigMap'),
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
      iconCell(iconImg(ICONS.config, 'Secret'), 'Secret'),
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
    const cmPager = paginateRows(cmRows, 'configmaps', 20);
    const secPager = paginateRows(secRows, 'secrets', 20);
    const cmTable = renderTableWithIcons(['', t('命名空间'), t('名称'), t('运行时长'), t('操作')], cmPager.pageRows);
    const secTable = renderTableWithIcons(['', t('命名空间'), t('名称'), t('类型'), t('运行时长'), t('操作')], secPager.pageRows);
    renderSection(t('配置管理'), `${toolbar}
      <div class="card"><h4>ConfigMaps</h4>${cmToolbar}${cmTable}${renderPagination('configmaps', cmPager.page, cmPager.pages, cmPager.total)}</div>
      <div class="card" style="margin-top:16px;"><h4>Secrets</h4>${secToolbar}${secTable}${renderPagination('secrets', secPager.page, secPager.pages, secPager.total)}</div>`);

    document.getElementById('cfg-apply').addEventListener('click', () => {
      state.namespace = document.getElementById('cfg-ns-select').value || 'default';
      getPaginationState('configmaps').page = 1;
      getPaginationState('secrets').page = 1;
      renderConfig();
    });
    document.getElementById('cfg-ns-select').addEventListener('change', () => {
      state.namespace = document.getElementById('cfg-ns-select').value || 'default';
      getPaginationState('configmaps').page = 1;
      getPaginationState('secrets').page = 1;
      renderConfig();
    });
    document.getElementById('cm-search').addEventListener('click', () => {
      state.search.configmaps = document.getElementById('cm-query').value.trim();
      getPaginationState('configmaps').page = 1;
      renderConfig();
    });
    document.getElementById('sec-search').addEventListener('click', () => {
      state.search.secrets = document.getElementById('sec-query').value.trim();
      getPaginationState('secrets').page = 1;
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

    bindPagination('configmaps', renderConfig);
    bindPagination('secrets', renderConfig);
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

async function openPVDetail(name) {
  try {
    const data = await fetchJSON(`/pvs/${name}`);
    const body = renderInfoList([
      ['名称', data.name],
      ['状态', badge(data.status)],
      ['StorageClass', data.storage_class || '-'],
      ['容量', data.storage || '-'],
      ['访问模式', data.access_modes || '-'],
      ['回收策略', data.reclaim_policy || '-'],
      ['绑定 Claim', data.claim || '-'],
      ['挂载路径', data.path || '-'],
      ['卷模式', data.volume_mode || '-']
    ]);
    openModal(`${t('PV 详情')} ${data.name}`, body, true);
  } catch (err) {
    openModal(t('PV 详情获取失败'), err.message);
  }
}

function openPVForm() {
  openModal(t('创建 PV'), `
    <form id="pv-form">
      <div class="form-grid">
        <div class="form-row">
          <label>${t('名称')}</label>
          <input id="pv-name" type="text" placeholder="pv-name" required />
        </div>
        <div class="form-row">
          <label>${t('容量')}</label>
          <input id="pv-size" type="text" placeholder="10Gi" required />
        </div>
        <div class="form-row">
          <label>StorageClass</label>
          <input id="pv-class" type="text" placeholder="standard" />
        </div>
        <div class="form-row">
          <label>${t('回收策略')}</label>
          <select id="pv-reclaim">
            <option value="Retain">Retain</option>
            <option value="Delete">Delete</option>
            <option value="Recycle">Recycle</option>
          </select>
        </div>
        <div class="form-row">
          <label>${t('挂载路径')}</label>
          <input id="pv-path" type="text" placeholder="/data/kubevis/pv/pv-name" />
        </div>
      </div>
      <div class="form-row">
        <label>${t('访问模式')}</label>
        <div class="form-grid">
          <label class="checkbox">
            <input type="checkbox" name="pv-access" value="ReadWriteOnce" checked />
            <span>${t('单节点读写 (RWO)')}</span>
          </label>
          <label class="checkbox">
            <input type="checkbox" name="pv-access" value="ReadOnlyMany" />
            <span>${t('多节点只读 (ROX)')}</span>
          </label>
          <label class="checkbox">
            <input type="checkbox" name="pv-access" value="ReadWriteMany" />
            <span>${t('多节点读写 (RWX)')}</span>
          </label>
          <label class="checkbox">
            <input type="checkbox" name="pv-access" value="ReadWriteOncePod" />
            <span>${t('单 Pod 读写 (RWOP)')}</span>
          </label>
        </div>
      </div>
      <div id="pv-error" class="form-error hidden"></div>
      <div class="form-actions">
        <button class="button" type="button" id="pv-cancel">${t('取消')}</button>
        <button class="button primary" type="submit">${t('创建')}</button>
      </div>
    </form>
  `, true, null, '🧱', t('创建新的 PV'));

  document.getElementById('pv-cancel').addEventListener('click', closeModal);
  const form = document.getElementById('pv-form');
  const errorEl = document.getElementById('pv-error');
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
      const name = document.getElementById('pv-name').value.trim();
      const size = document.getElementById('pv-size').value.trim();
      const storageClass = document.getElementById('pv-class').value.trim();
      const reclaim = document.getElementById('pv-reclaim').value || 'Retain';
      const path = document.getElementById('pv-path').value.trim();
      const accessModes = Array.from(form.querySelectorAll('input[name="pv-access"]:checked'))
        .map(el => el.value);
      if (!name || !size) {
        showError(t('名称和容量必填'));
        return;
      }
      if (accessModes.length === 0) {
        showError(t('请至少选择一个访问模式'));
        return;
      }
      submitBtn.disabled = true;
      submitBtn.textContent = t('创建中...');
      await requestJSON('/pvs', {
        method: 'POST',
        body: JSON.stringify({
          name,
          size,
          storage_class: storageClass,
          access_modes: accessModes,
          reclaim_policy: reclaim,
          path
        })
      });
      openModal(t('创建完成'), name);
      renderStorage();
    } catch (err) {
      showError(err.message);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = t('创建');
    }
  });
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
    const [pvcs, allPvcs, namespaces, pvsResp] = await Promise.all([
      fetchJSON(`/pvcs?namespace=${encodeURIComponent(listNamespace)}&q=${encodeURIComponent(query)}`),
      fetchJSON('/pvcs?namespace=all').catch(() => ({ items: [] })),
      getNamespaces(),
      fetchJSON('/pvs').catch((err) => ({ items: [], error: err.message }))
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
      iconCell(iconImg(ICONS.storage, 'PVC'), 'PVC'),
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
    const pvRows = (pvsResp.items || []).map(p => [
      iconCell(iconImg(ICONS.storage, 'PV'), 'PV'),
      p.name,
      statusDot(p.status),
      p.storage,
      p.storage_class || '-',
      p.access_modes || '-',
      p.reclaim_policy || '-',
      p.claim || '-',
      p.age,
      buildActionMenu([
        { label: t('详情'), action: 'pv-detail', attrs: { name: p.name } },
        { label: t('删除'), action: 'pv-delete', attrs: { name: p.name } }
      ])
    ]);
    const pager = paginateRows(rows, 'pvcs', 20);
    const pvPager = paginateRows(pvRows, 'pvs', 20);
    const table = renderTableWithIcons(['', t('命名空间'), t('名称'), t('状态'), t('容量'), 'StorageClass', t('访问模式'), t('运行时长'), t('操作')], pager.pageRows);
    const pvTable = pvRows.length
      ? renderTableWithIcons(['', t('名称'), t('状态'), t('容量'), 'StorageClass', t('访问模式'), t('回收策略'), t('绑定 Claim'), t('运行时长'), t('操作')], pvPager.pageRows)
      : `<div class="kv-empty">${t('暂无 PV')}</div>`;
    const pvError = pvsResp.error ? `<div class="form-error">${t('加载失败')}: ${pvsResp.error}</div>` : '';
    renderSection(t('存储 (PVC)'), `${toolbar}<div class="card">${table}${renderPagination('pvcs', pager.page, pager.pages, pager.total)}</div>
      <div class="card" style="margin-top:16px;">
        <h4>PersistentVolumes</h4>
        <div class="toolbar">
          <button class="button primary" id="pv-create">${t('创建 PV')}</button>
        </div>
        ${pvError}
        ${pvTable}
        ${renderPagination('pvs', pvPager.page, pvPager.pages, pvPager.total)}
      </div>`);

    document.getElementById('pvc-search').addEventListener('click', () => {
      state.namespace = document.getElementById('pvc-ns-select').value || 'default';
      state.search.pvcs = document.getElementById('pvc-query').value.trim();
      getPaginationState('pvcs').page = 1;
      renderStorage();
    });
    document.getElementById('pvc-ns-select').addEventListener('change', () => {
      state.namespace = document.getElementById('pvc-ns-select').value || 'default';
      getPaginationState('pvcs').page = 1;
      renderStorage();
    });
    document.getElementById('pvc-refresh').addEventListener('click', renderStorage);
    document.getElementById('pvc-create').addEventListener('click', () => {
      openPVCForm('create');
    });

    bindPagination('pvcs', renderStorage);

    const pvCreateBtn = document.getElementById('pv-create');
    if (pvCreateBtn) {
      pvCreateBtn.addEventListener('click', openPVForm);
    }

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

    content.querySelectorAll('button[data-action="pv-detail"]').forEach(btn => {
      btn.addEventListener('click', () => openPVDetail(btn.dataset.name));
    });

    content.querySelectorAll('button[data-action="pv-delete"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const name = btn.dataset.name;
        openConfirmModal({
          title: t('删除 PV'),
          subtitle: t('删除确认'),
          message: `${t('确认删除')} ${name} ?`,
          icon: '🗑️',
          confirmText: t('删除'),
          onConfirm: async () => {
            await requestJSON(`/pvs/${name}`, { method: 'DELETE' });
            openModal(t('删除完成'), name);
            renderStorage();
          }
        });
      });
    });

    bindPagination('pvs', renderStorage);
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
    const repoRows = repos.items.map(r => [iconCell(iconImg(ICONS.helm, 'Repo'), 'Repo'), r.name, r.url]);
    const repoTable = renderTableWithIcons(['', t('名称'), 'URL'], repoRows);
    state.helmCurrentVersions = buildCurrentVersionMap(releases.items || []);
    const releaseMap = new Map();
    const releaseRows = releases.items.map(r => {
      const status = r.health_status || r.status;
      const statusBadge = statusDot(status, r.health_reason || '');
      const replicas = r.replicas || '-';
      const chartVersion = r.chart_version || '-';
      const localAttr = r.local ? 'true' : 'false';
      const releaseKey = encodeURIComponent(`${r.namespace}/${r.name}`);
      releaseMap.set(releaseKey, r);
      return [
        iconCell(iconImg(ICONS.helm, 'Release'), 'Release'),
        r.name,
        r.namespace,
        r.revision,
        replicas,
        statusBadge,
        `${r.chart}@${chartVersion}`,
        r.updated,
        buildActionMenu([
          { label: t('运行状态'), action: 'helm-status', attrs: { key: releaseKey } },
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
      iconCell(iconImg(ICONS.helm, 'Chart'), 'Chart'),
      c.name,
      `<div class="version-chips">${renderVersionChips(c.name, c.versions)}</div>`,
      buildActionMenu([
        { label: t('部署'), action: 'local-deploy', attrs: { name: c.name, versions: c.versions.join(',') } },
        { label: t('编辑最新版本'), action: 'local-open', attrs: { name: c.name, versions: c.versions.join(',') } },
        { label: t('删除 Chart'), action: 'local-delete-chart', attrs: { name: c.name } }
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
        const chartVersions = new Map();
        (charts.items || []).forEach(c => {
          const key = `${c.repo}/${c.name}`;
          if (!chartVersions.has(key)) chartVersions.set(key, []);
          chartVersions.get(key).push(c.version);
        });
        const chartRows = charts.items.map(c => [
          iconCell(iconImg(ICONS.helm, 'Chart'), 'Chart'),
          `${c.repo}/${c.name}`,
          c.version,
          c.app_version,
          c.description || '-',
          buildActionMenu([
            { label: t('部署'), action: 'helm-deploy', attrs: { chart: `${c.repo}/${c.name}`, version: c.version, versions: (chartVersions.get(`${c.repo}/${c.name}`) || []).join(',') } }
          ])
        ]);
        const chartTable = renderTableWithIcons(['', 'Chart', t('版本'), 'App', t('描述'), t('操作')], chartRows);
        document.getElementById('helm-charts').innerHTML = chartTable;
        content.querySelectorAll('button[data-action="helm-deploy"]').forEach(btn => {
          btn.addEventListener('click', async () => {
            const chart = btn.dataset.chart;
            const versions = (btn.dataset.versions || '').split(',').filter(Boolean);
            await openHelmDeployModal({
              chart,
              versions,
              version: btn.dataset.version || '',
              namespace: state.namespace
            });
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

    content.querySelectorAll('button[data-action="helm-status"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.key;
        const release = releaseMap.get(key);
        if (release) openHelmReleaseStatus(release);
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
        openConfirmModal({
          title: t('删除版本'),
          subtitle: t('删除确认'),
          message: `${t('确认删除本地版本')} ${name}@${version} ?`,
          icon: '🗑️',
          confirmText: t('删除'),
          onConfirm: async () => {
            try {
              await requestJSON(`/helm/charts/local/${name}/${version}`, { method: 'DELETE' });
              openModal(t('删除完成'), `${name}@${version}`);
              renderHelm();
            } catch (err) {
              openModal(t('删除失败'), err.message);
            }
          }
        });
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
        if (!latest) return;
        openHelmEditorPage(name, latest);
      });
    });

    content.querySelectorAll('button[data-action="local-version-edit"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const name = btn.dataset.name;
        const version = btn.dataset.version;
        if (!name || !version) return;
        openHelmEditorPage(name, version);
      });
    });

    content.querySelectorAll('button[data-action="local-version-deploy"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const name = btn.dataset.name;
        const version = btn.dataset.version;
        const versions = (btn.dataset.versions || '').split(',').filter(Boolean);
        await openHelmDeployModal({
          isLocal: true,
          name,
          versions: versions.length ? versions : [version],
          version,
          namespace: state.namespace,
          title: `${name}`
        });
      });
    });

    content.querySelectorAll('button[data-action="local-version-delete"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const name = btn.dataset.name;
        const version = btn.dataset.version;
        if (!name || !version) return;
        openConfirmModal({
          title: t('删除版本'),
          subtitle: t('删除确认'),
          message: `${t('确认删除本地版本')} ${name}@${version} ?`,
          icon: '🗑️',
          confirmText: t('删除'),
          onConfirm: async () => {
            try {
              await requestJSON(`/helm/charts/local/${name}/${version}`, { method: 'DELETE' });
              openModal(t('删除完成'), `${name}@${version}`);
              renderHelm();
            } catch (err) {
              openModal(t('删除失败'), err.message);
            }
          }
        });
      });
    });

    content.querySelectorAll('button[data-action="local-deploy"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const name = btn.dataset.name;
        const versions = (btn.dataset.versions || '').split(',').filter(Boolean);
        await openHelmDeployModal({
          isLocal: true,
          name,
          versions,
          version: versions[versions.length - 1] || '',
          namespace: state.namespace,
          title: `${name}`
        });
      });
    });

    content.querySelectorAll('button[data-action="local-delete-chart"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const name = btn.dataset.name;
        openConfirmModal({
          title: t('删除 Chart'),
          subtitle: t('删除确认'),
          message: `${t('确认删除 Chart')} ${name} ?`,
          icon: '🗑️',
          confirmText: t('删除'),
          onConfirm: async () => {
            try {
              await requestJSON(`/helm/charts/local/${name}`, { method: 'DELETE' });
              openModal(t('删除完成'), name);
              renderHelm();
            } catch (err) {
              openModal(t('删除失败'), err.message);
            }
          }
        });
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
  loadLocalEditor(chartName, version).catch((err) => openModal(t('加载失败'), err.message));
  const editor = document.getElementById('local-editor');
  if (editor) {
    editor.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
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
    const highlightConfig = { maxChars: 40000, maxLines: 1200, delay: 120 };
    let highlightTimer = null;
    const updateHighlight = () => {
      if (!highlightEl) return;
      const text = contentEl.value || '';
      const lineCount = text.split('\n').length;
      if (text.length > highlightConfig.maxChars || lineCount > highlightConfig.maxLines) {
        highlightEl.textContent = text;
        return;
      }
      highlightEl.innerHTML = `${highlightYAML(text)}\n`;
    };
    const scheduleHighlight = () => {
      if (highlightTimer) clearTimeout(highlightTimer);
      highlightTimer = setTimeout(updateHighlight, highlightConfig.delay);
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

    contentEl.addEventListener('input', scheduleHighlight);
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
      const safePath = escapeHTML(state.helmLocal.filePath || '');
      openModal(t('保存为新版本'), `
        <div class="card" style="margin-bottom:12px;">
          <h4>${t('生成新版本')}</h4>
          <div class="form-hint">1. ${t('保存将创建新版本，不会覆盖旧版本')}</div>
          <div class="form-hint">2. ${t('请填写新的版本号，建议语义化版本')}</div>
          <div class="form-hint">${t('当前文件')}: ${safePath}</div>
        </div>
        <form id="helm-version-form">
          <div class="form-grid">
            <div class="form-row">
              <label>${t('Chart 版本号')}</label>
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
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('user-name').value.trim();
    const pass = document.getElementById('user-pass').value.trim();
    const role = document.getElementById('user-role').value || 'readonly';
    if (!name || !pass) {
      openModal(t('保存失败'), t('用户名和密码必填'));
      return;
    }
    try {
      await requestJSON('/users', { method: 'POST', body: JSON.stringify({ name, password: pass, role }) });
      closeModal();
      openModal(t('保存成功'), name);
      renderUsers();
    } catch (err) {
      openModal(t('保存失败'), err.message || t('保存失败'));
    }
  });
}

function openUserEditForm(name, record) {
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
            <option value="readonly" ${record?.role === 'readonly' ? 'selected' : ''}>${t('只读')}</option>
            <option value="admin" ${record?.role === 'admin' ? 'selected' : ''}>${t('管理员')}</option>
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
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const role = document.getElementById('user-edit-role').value || 'readonly';
    const pass = document.getElementById('user-edit-pass').value.trim();
    try {
      const payload = { role };
      if (pass) payload.password = pass;
      await requestJSON(`/users/${name}`, { method: 'PUT', body: JSON.stringify(payload) });
      if (authState.user === name) {
        authState.role = role;
        state.role = role;
        persistAuthState();
      }
      closeModal();
      openModal(t('保存成功'), name);
      renderUsers();
    } catch (err) {
      openModal(t('保存失败'), err.message || t('保存失败'));
    }
  });
}

function openChangePasswordModal() {
  if (!authState.user) {
    openModal(t('修改密码'), t('未登录'));
    return;
  }
  const requireCurrent = state.role !== 'admin';
  const hint = requireCurrent ? '' : `<div class="form-hint">${t('管理员可直接重置密码。')}</div>`;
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
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError();
    const current = requireCurrent ? document.getElementById('change-pass-current').value.trim() : '';
    const nextPass = document.getElementById('change-pass-new').value.trim();
    const confirmPass = document.getElementById('change-pass-confirm').value.trim();
    if (!nextPass) {
      showError(t('新密码不能为空'));
      return;
    }
    if (nextPass !== confirmPass) {
      showError(t('两次输入的密码不一致'));
      return;
    }
    try {
      await requestJSON(`/users/${authState.user}/password`, {
        method: 'PUT',
        body: JSON.stringify({ current_password: current, new_password: nextPass })
      });
      closeModal();
      openModal(t('修改成功'), t('密码已更新'));
    } catch (err) {
      showError(err.message || t('修改失败'));
    }
  });
}

function formatDateTime(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString();
}

function formatChartTime(tsMs, rangeMs) {
  const date = new Date(tsMs);
  if (Number.isNaN(date.getTime())) return '';
  if (rangeMs > 36 * 60 * 60 * 1000) {
    return `${date.getMonth() + 1}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatPercent(value) {
  if (value === null || value === undefined || Number.isNaN(value)) return '-';
  return `${value.toFixed(1)}%`;
}

function formatCpuMilli(value) {
  if (value === null || value === undefined || Number.isNaN(value)) return '-';
  return `${Math.round(value * 1000)}m`;
}

function formatMemMi(value) {
  if (value === null || value === undefined || Number.isNaN(value)) return '-';
  return `${Math.round(value / (1024 * 1024))}Mi`;
}

function formatNumber(value) {
  if (value === null || value === undefined || Number.isNaN(value)) return '-';
  return value.toFixed(2);
}

function formatLatency(value) {
  if (value === null || value === undefined || Number.isNaN(value)) return '-';
  if (value < 1) return `${Math.round(value * 1000)}ms`;
  return `${value.toFixed(2)}s`;
}

function formatDurationMs(ms) {
  if (!Number.isFinite(ms) || ms < 0) return '-';
  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const parts = [];
  if (days) parts.push(`${days}d`);
  if (hours || parts.length) parts.push(`${hours}h`);
  if (minutes || parts.length) parts.push(`${minutes}m`);
  parts.push(`${seconds}s`);
  return parts.join(' ');
}

function formatBytes(value) {
  if (value === null || value === undefined || Number.isNaN(value)) return '-';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let size = Math.abs(value);
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }
  const sign = value < 0 ? '-' : '';
  return `${sign}${size.toFixed(1)}${units[unitIndex]}`;
}

function formatBytesPerSec(value) {
  const formatted = formatBytes(value);
  if (formatted === '-') return '-';
  return `${formatted}/s`;
}

function escapeHTML(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function downloadText(filename, text) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function getSelectionTextWithin(container) {
  if (!container || !window.getSelection) return '';
  const selection = window.getSelection();
  if (!selection || selection.toString().length === 0) return '';
  const anchor = selection.anchorNode;
  const focus = selection.focusNode;
  if (!anchor || !focus) return '';
  if (!container.contains(anchor) || !container.contains(focus)) return '';
  return selection.toString();
}

async function copyTextToClipboard(text) {
  if (!text) return false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (err) {
    // fallback
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '-9999px';
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch (err) {
    ok = false;
  }
  document.body.removeChild(textarea);
  return ok;
}

function csvEscape(value) {
  const raw = value === null || value === undefined ? '' : String(value);
  const escaped = raw.replace(/\"/g, '\"\"');
  if (/[\",\\n]/.test(escaped)) {
    return `"${escaped}"`;
  }
  return escaped;
}

function downloadCSV(filename, headers, rows) {
  const lines = [];
  if (headers && headers.length) {
    lines.push(headers.map(csvEscape).join(','));
  }
  rows.forEach(row => {
    lines.push(row.map(csvEscape).join(','));
  });
  downloadText(filename, `\uFEFF${lines.join('\n')}`);
}

function downloadCSVWithMeta(filename, headers, rows, meta) {
  const lines = [];
  if (meta) {
    const metaLine = `# exported_at=${meta.exported_at || ''} version=${meta.version || ''}`;
    lines.push(metaLine);
  }
  if (headers && headers.length) {
    lines.push(headers.map(csvEscape).join(','));
  }
  rows.forEach(row => {
    lines.push(row.map(csvEscape).join(','));
  });
  downloadText(filename, `\uFEFF${lines.join('\n')}`);
}

function getExportMeta() {
  return {
    exported_at: new Date().toISOString(),
    version: state.version || 'unknown'
  };
}

function buildRuleChannelMapping(items, channelMap) {
  const list = (items || []).map(rule => {
    const channelIds = rule.channel_ids || [];
    const channelNames = channelIds.map(id => channelMap[id] || id);
    return {
      id: rule.id,
      name: rule.name,
      scope: rule.scope,
      namespace: rule.namespace,
      severity: rule.severity,
      enabled: !!rule.enabled,
      channel_ids: channelIds,
      channel_names: channelNames
    };
  });
  const headers = [t('ID'), t('名称'), t('范围'), t('命名空间'), t('严重级别'), t('状态'), t('通知媒介'), t('媒介名称')];
  const rows = list.map(item => ([
    item.id,
    item.name,
    item.scope,
    item.namespace,
    item.severity,
    item.enabled ? t('启用') : t('禁用'),
    item.channel_ids.join(';'),
    item.channel_names.join(';')
  ]));
  return { list, headers, rows };
}

function receiverNameForChannel(id) {
  const safe = String(id || '').replace(/[^a-zA-Z0-9_]/g, '_') || 'channel';
  return `kubevis_${safe}`;
}

function promRangeSeriesMap(resp, labelKeys = []) {
  const result = resp?.data?.result;
  if (!Array.isArray(result)) return {};
  const map = {};
  result.forEach(item => {
    let key = '';
    for (let i = 0; i < labelKeys.length; i += 1) {
      const candidate = item?.metric?.[labelKeys[i]];
      if (candidate) {
        key = candidate;
        break;
      }
    }
    if (!key) {
      key = item?.metric?.instance || item?.metric?.node || '';
    }
    if (!key) return;
    const values = (item?.values || []).map(entry => Number.parseFloat(entry[1]));
    map[key] = values;
  });
  return map;
}

function renderMultiSparkline(seriesMap, options = {}) {
  const entries = Object.entries(seriesMap || {}).filter(([, values]) => Array.isArray(values) && values.length > 0);
  if (entries.length === 0) return `<div class="kv-empty">${t('暂无数据')}</div>`;
  const width = options.width || 420;
  const height = options.height || 140;
  const padding = 6;
  const colors = options.colors || ['#4f8cff', '#ff7f50', '#2ecc71', '#f1c40f', '#9b59b6', '#e67e22'];
  const allValues = entries.flatMap(([, values]) => values);
  const max = Math.max(...allValues);
  const min = Math.min(...allValues);
  const range = max - min || 1;
  const step = entries[0][1].length > 1 ? (width - padding * 2) / (entries[0][1].length - 1) : width - padding * 2;
  const polylines = entries.map(([label, values], idx) => {
    const points = values.map((val, i) => {
      const x = padding + i * step;
      const y = height - padding - ((val - min) / range) * (height - padding * 2);
      return `${x},${y}`;
    }).join(' ');
    const color = colors[idx % colors.length];
    return `<polyline fill="none" stroke="${color}" stroke-width="1.5" points="${points}" data-label="${escapeHTML(label)}"></polyline>`;
  }).join('');
  const legend = entries.map(([label], idx) => {
    const color = colors[idx % colors.length];
    return `<span class="legend-item"><span class="legend-dot" style="background:${color};"></span>${escapeHTML(label)}</span>`;
  }).join('');
  const svgId = options.id || 'multi-sparkline';
  return `
    <div class="multi-sparkline">
      <svg id="${svgId}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
        ${polylines}
      </svg>
      <div class="legend">${legend}</div>
    </div>
  `;
}

function exportSvgToPng(svgId, filename) {
  const svg = document.getElementById(svgId);
  if (!svg) return;
  const serializer = new XMLSerializer();
  const source = serializer.serializeToString(svg);
  const svgBlob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  const img = new Image();
  img.onload = () => {
    const width = svg.viewBox?.baseVal?.width || svg.width.baseVal.value || 420;
    const height = svg.viewBox?.baseVal?.height || svg.height.baseVal.value || 140;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }, 'image/png');
    URL.revokeObjectURL(url);
  };
  img.src = url;
}

function promScalarValue(resp) {
  const result = resp?.data?.result;
  if (!Array.isArray(result) || result.length === 0) return null;
  const value = result[0]?.value?.[1];
  return value === undefined ? null : Number.parseFloat(value);
}

function promVectorMap(resp, labelKey = 'instance') {
  const result = resp?.data?.result;
  if (!Array.isArray(result)) return {};
  const map = {};
  result.forEach(item => {
    const key = item?.metric?.[labelKey] || item?.metric?.instance || item?.metric?.node || '';
    const value = item?.value?.[1];
    if (!key) return;
    map[key] = Number.parseFloat(value);
  });
  return map;
}

function promVectorMapByLabel(resp, labelKey) {
  const result = resp?.data?.result;
  if (!Array.isArray(result)) return {};
  const map = {};
  result.forEach(item => {
    const key = item?.metric?.[labelKey];
    const value = item?.value?.[1];
    if (!key) return;
    map[key] = Number.parseFloat(value);
  });
  return map;
}

function promVectorMapAny(resp, labelKeys = []) {
  const result = resp?.data?.result;
  if (!Array.isArray(result)) return {};
  const map = {};
  result.forEach(item => {
    let key = '';
    for (let i = 0; i < labelKeys.length; i += 1) {
      const candidate = item?.metric?.[labelKeys[i]];
      if (candidate) {
        key = candidate;
        break;
      }
    }
    if (!key) {
      key = item?.metric?.instance || item?.metric?.node || '';
    }
    const value = item?.value?.[1];
    if (!key) return;
    map[key] = Number.parseFloat(value);
  });
  return map;
}

function promHasResult(resp) {
  const result = resp?.data?.result;
  return Array.isArray(result) && result.length > 0;
}

function escapeRegex(input) {
  return String(input || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function promRangeValues(resp) {
  const result = resp?.data?.result;
  if (!Array.isArray(result) || result.length === 0) return [];
  const values = result[0]?.values || [];
  return values.map(entry => Number.parseFloat(entry[1]));
}

function promRangePoints(resp) {
  const result = resp?.data?.result;
  if (!Array.isArray(result) || result.length === 0) return { values: [], times: [] };
  const entries = result[0]?.values || [];
  const times = entries.map(entry => Number(entry[0]) * 1000);
  const values = entries.map(entry => Number.parseFloat(entry[1]));
  return { values, times };
}

function severityBadge(level) {
  const normalized = (level || '').toLowerCase();
  if (normalized === 'critical' || normalized === 'p1') return badge('Error', level);
  if (normalized === 'warning' || normalized === 'p2') return badge('Warning', level);
  if (normalized === 'info' || normalized === 'p3') return badge('Info', level);
  return badge(level || 'Info');
}

function normalizeSeverity(level) {
  const normalized = (level || '').toLowerCase();
  if (normalized === 'critical' || normalized === 'p1') return 'P1';
  if (normalized === 'warning' || normalized === 'p2') return 'P2';
  if (normalized === 'info' || normalized === 'p3') return 'P3';
  return '';
}

function alertStatusBadge(status) {
  const normalized = (status || '').toLowerCase();
  if (normalized === 'pending') return badge('Warning', t('等待中'));
  if (normalized === 'active') return badge('Error', t('触发中'));
  if (normalized === 'suppressed') return badge('Warning', t('静默中'));
  if (normalized === 'firing') return badge('Error', t('触发中'));
  if (normalized === 'acked') return badge('Info', t('已确认'));
  if (normalized === 'resolved') return badge('Ready', t('已恢复'));
  if (normalized === 'silenced') return badge('Warning', t('静默中'));
  return badge('Unknown', t('未知'));
}

function alertLabelValue(alert, keys) {
  const labels = alert?.labels || {};
  for (let i = 0; i < keys.length; i += 1) {
    const val = labels[keys[i]];
    if (val) return val;
  }
  return '';
}

function renderSparkline(values) {
  if (!values || values.length === 0) return '<span>-</span>';
  const width = 120;
  const height = 32;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  const step = width / Math.max(values.length - 1, 1);
  const sanitized = values.map(v => (Number.isFinite(v) ? v : min));
  const points = sanitized.map((v, i) => {
    const x = i * step;
    const y = height - ((v - min) / range) * height;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  return `<svg class="sparkline" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none"><polyline points="${points}"></polyline></svg>`;
}

function renderLineChart(values, options = {}) {
  if (!values || values.length === 0) return `<div class="kv-empty">${t('暂无数据')}</div>`;
  const width = options.width || 520;
  const height = options.height || 160;
  const padding = options.padding || 24;
  const numeric = values.filter(v => Number.isFinite(v));
  if (numeric.length === 0) return `<div class="kv-empty">${t('暂无数据')}</div>`;
  const max = Math.max(...numeric);
  const min = Math.min(...numeric);
  const range = max - min || 1;
  const innerWidth = Math.max(10, width - padding * 2);
  const innerHeight = Math.max(10, height - padding * 2);
  const step = innerWidth / Math.max(values.length - 1, 1);
  const sanitized = values.map(v => (Number.isFinite(v) ? v : min));
  const points = sanitized.map((v, i) => {
    const x = padding + i * step;
    const y = padding + (innerHeight - ((v - min) / range) * innerHeight);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  const xLabel = options.xLabel || '';
  const yLabel = options.yLabel || '';
  const yFormatter = options.formatY || formatNumber;
  const yTicks = `
    <div class="chart-ticks-y">
      <span>${yFormatter(max)}</span>
      <span>${yFormatter(min)}</span>
    </div>
  `;
  let xTicks = '';
  const times = options.timestamps || [];
  if (Array.isArray(times) && times.length > 1) {
    const start = times[0];
    const end = times[times.length - 1];
    const mid = times[Math.floor(times.length / 2)];
    const rangeMs = end - start;
    xTicks = `
      <div class="chart-ticks-x">
        <span>${formatChartTime(start, rangeMs)}</span>
        <span>${formatChartTime(mid, rangeMs)}</span>
        <span>${formatChartTime(end, rangeMs)}</span>
      </div>
    `;
  }
  return `
    <div class="chart-with-axes">
      <div class="chart-axis-y">${yLabel}</div>
      <div class="chart-area">
        <svg class="sparkline sparkline-large" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none">
          <line class="chart-axis-line" x1="${padding}" y1="${padding}" x2="${padding}" y2="${padding + innerHeight}"></line>
          <line class="chart-axis-line" x1="${padding}" y1="${padding + innerHeight}" x2="${padding + innerWidth}" y2="${padding + innerHeight}"></line>
          <polyline points="${points}"></polyline>
        </svg>
        ${yTicks}
      </div>
      <div class="chart-axis-x">${xLabel}${xTicks}</div>
    </div>
  `;
}

async function fetchMonitoringSources() {
  const data = await fetchJSON('/monitoring/sources');
  return data.items || [];
}

function monitoringTabButton(tab, label) {
  const active = (state.monitoring.tab === tab) ? 'active' : '';
  return `<button class="kv-tab ${active}" type="button" data-tab="${tab}">${t(label)}</button>`;
}

function renderMonitoring() {
  const tabs = [
    ['overview', '监控概览'],
    ['nodes', '服务器监控'],
    ['services', '服务监控'],
    ['custom', '自定义面板'],
    ['rules', '告警规则'],
    ['alerts', '告警管理'],
    ['channels', '告警媒介'],
    ['grafana', 'Grafana'],
    ['sources', '数据源配置']
  ];
  if (state.monitoring.alertTimer && state.monitoring.tab !== 'alerts') {
    clearTimeout(state.monitoring.alertTimer);
    state.monitoring.alertTimer = null;
  }
  const tabHtml = tabs.map(([key, label]) => monitoringTabButton(key, label)).join('');
  renderSection(t('监控与告警'), `<div class="kv-tabs">${tabHtml}</div><div id="monitoring-panel" class="kv-panel"></div>`);
  document.querySelectorAll('.kv-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      navigateTo('monitoring', { tab: btn.dataset.tab });
    });
  });
  renderMonitoringPanel(state.monitoring.tab);
}

async function renderMonitoringPanel(tab) {
  if (tab === 'sources') return renderMonitoringSources();
  if (tab === 'nodes') return renderMonitoringNodes();
  if (tab === 'grafana') return renderMonitoringGrafana();
  if (tab === 'rules') return renderMonitoringRules();
  if (tab === 'alerts') return renderMonitoringAlerts();
  if (tab === 'services') return renderMonitoringServices();
  if (tab === 'channels') return renderMonitoringChannels();
  if (tab === 'custom') return renderMonitoringCustom();
  return renderMonitoringOverview();
}

async function renderMonitoringOverview() {
  const panel = document.getElementById('monitoring-panel');
  panel.innerHTML = `<div class="card">${t('加载中')}...</div>`;
  try {
    const range = state.monitoring.range || '1h';
    const [cpuRes, memRes, storageRes, cpuRange, memRange, storageRange, errRes, errRange, qpsRange, p95Res, p95Range, alertsRes, upVec, pressureVec, nodesRes] = await Promise.all([
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('100 - (avg(rate(node_cpu_seconds_total{mode=\"idle\"}[5m])) * 100)')}`),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('avg(100 * (1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)))')}`),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('avg(100 * (1 - (node_filesystem_avail_bytes{mountpoint=\"/\",fstype!~\"tmpfs|overlay|aufs|squashfs|nsfs|rpc_pipefs\"} / node_filesystem_size_bytes{mountpoint=\"/\",fstype!~\"tmpfs|overlay|aufs|squashfs|nsfs|rpc_pipefs\"})))')}`).catch(() => null),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('100 - (avg(rate(node_cpu_seconds_total{mode=\"idle\"}[5m])) * 100)')}&range=${encodeURIComponent(range)}&step=60s`).catch(() => null),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('avg(100 * (1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)))')}&range=${encodeURIComponent(range)}&step=60s`).catch(() => null),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('avg(100 * (1 - (node_filesystem_avail_bytes{mountpoint=\"/\",fstype!~\"tmpfs|overlay|aufs|squashfs|nsfs|rpc_pipefs\"} / node_filesystem_size_bytes{mountpoint=\"/\",fstype!~\"tmpfs|overlay|aufs|squashfs|nsfs|rpc_pipefs\"})))')}&range=${encodeURIComponent(range)}&step=60s`).catch(() => null),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('100 * sum(rate(http_requests_total{status=~\"5..\"}[5m])) / sum(rate(http_requests_total[5m]))')}`).catch(() => null),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('100 * sum(rate(http_requests_total{status=~\"5..\"}[5m])) / sum(rate(http_requests_total[5m]))')}&range=${encodeURIComponent(range)}&step=60s`).catch(() => null),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('sum(rate(http_requests_total[5m]))')}&range=${encodeURIComponent(range)}&step=60s`).catch(() => null),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket[5m])) by (le))')}`).catch(() => null),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket[5m])) by (le))')}&range=${encodeURIComponent(range)}&step=60s`).catch(() => null),
      fetchJSON('/monitoring/alerts/active').catch(() => ({ items: [], configured: false })),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('up{job=~\"node-exporter|node\"}')}`).catch(() => ({ data: { result: [] } })),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('count(count by (node) (kube_node_status_condition{condition=~\"DiskPressure|MemoryPressure|PIDPressure\",status=\"true\"}) > 0)')}`).catch(() => null),
      fetchJSON('/nodes').catch(() => ({ items: [] }))
    ]);

    const cpu = promScalarValue(cpuRes);
    const mem = promScalarValue(memRes);
    const storage = storageRes ? promScalarValue(storageRes) : null;
    const errRate = errRes ? promScalarValue(errRes) : null;
    const p95 = p95Res ? promScalarValue(p95Res) : null;
    const cpuPoints = cpuRange ? promRangePoints(cpuRange) : { values: [], times: [] };
    const memPoints = memRange ? promRangePoints(memRange) : { values: [], times: [] };
    const storagePoints = storageRange ? promRangePoints(storageRange) : { values: [], times: [] };
    const errPoints = errRange ? promRangePoints(errRange) : { values: [], times: [] };
    const qpsPoints = qpsRange ? promRangePoints(qpsRange) : { values: [], times: [] };
    const p95Points = p95Range ? promRangePoints(p95Range) : { values: [], times: [] };
    const cpuSeries = cpuPoints.values;
    const memSeries = memPoints.values;
    const storageSeries = storagePoints.values;
    const errSeries = errPoints.values;
    const qpsSeries = qpsPoints.values;
    const p95Series = p95Points.values;
    const alertItems = alertsRes.items || [];
    const alertCount = alertItems.length;
    const upMap = promVectorMap(upVec, 'instance');
    const totalNodes = (nodesRes.items || []).length || Object.keys(upMap).length;
    const onlineNodes = Object.keys(upMap).length
      ? Object.values(upMap).filter(v => v === 1).length
      : (nodesRes.items || []).filter(node => node.status === 'Ready').length;
    const pressureCount = promScalarValue(pressureVec);

    const cards = `
      <div class="card-grid">
        <div class="card stat-card">
          <div class="stat-title">${t('CPU 使用')}</div>
          <div class="stat">${formatPercent(cpu)}</div>
          ${renderSparkline(cpuSeries)}
        </div>
        <div class="card stat-card">
          <div class="stat-title">${t('内存使用')}</div>
          <div class="stat">${formatPercent(mem)}</div>
          ${renderSparkline(memSeries)}
        </div>
        <div class="card stat-card">
          <div class="stat-title">${t('存储使用')}</div>
          <div class="stat">${formatPercent(storage)}</div>
          ${renderSparkline(storageSeries)}
        </div>
        <div class="card stat-card">
          <div class="stat-title">${t('节点在线')}</div>
          <div class="stat">${totalNodes ? `${onlineNodes}/${totalNodes}` : '-'}</div>
        </div>
        <div class="card stat-card">
          <div class="stat-title">${t('压力节点')}</div>
          <div class="stat">${pressureCount === null ? '-' : pressureCount}</div>
        </div>
        <div class="card stat-card">
          <div class="stat-title">5xx</div>
          <div class="stat">${formatPercent(errRate)}</div>
          ${renderSparkline(errSeries)}
        </div>
        <div class="card stat-card">
          <div class="stat-title">P95</div>
          <div class="stat">${formatLatency(p95)}</div>
          ${renderSparkline(p95Series)}
        </div>
        <div class="card stat-card">
          <div class="stat-title">${t('活跃告警')}</div>
          <div class="stat">${alertCount}</div>
        </div>
      </div>
    `;

    const trends = `
      <div class="card-grid" style="margin-top:16px;">
        <div class="card">
          <h4>${t('CPU 使用趋势')}</h4>
          ${renderLineChart(cpuSeries, { xLabel: t('时间'), yLabel: t('使用率'), timestamps: cpuPoints.times, formatY: formatPercent })}
        </div>
        <div class="card">
          <h4>${t('内存使用趋势')}</h4>
          ${renderLineChart(memSeries, { xLabel: t('时间'), yLabel: t('使用率'), timestamps: memPoints.times, formatY: formatPercent })}
        </div>
        <div class="card">
          <h4>${t('5xx 错误率趋势')}</h4>
          ${renderLineChart(errSeries, { xLabel: t('时间'), yLabel: t('使用率'), timestamps: errPoints.times, formatY: formatPercent })}
        </div>
        <div class="card">
          <h4>${t('P95 延迟趋势')}</h4>
          ${renderLineChart(p95Series, { xLabel: t('时间'), yLabel: t('使用率'), timestamps: p95Points.times, formatY: formatNumber })}
        </div>
        <div class="card">
          <h4>${t('QPS 趋势')}</h4>
          ${renderLineChart(qpsSeries, { xLabel: t('时间'), yLabel: t('使用率'), timestamps: qpsPoints.times, formatY: formatNumber })}
        </div>
      </div>
    `;

    const alerts = alertItems.slice(0, 8);
    const now = Date.now();
    const rows = alerts.map(item => {
      const resource = alertLabelValue(item, ['service', 'pod', 'node', 'instance', 'job', 'app']);
      const ns = alertLabelValue(item, ['namespace', 'kubernetes_namespace', 'kube_namespace']);
      const start = item.starts_at ? new Date(item.starts_at).getTime() : null;
      const end = item.ends_at ? new Date(item.ends_at).getTime() : null;
      const durationMs = start ? ((item.status || '').toLowerCase() === 'resolved' && end ? (end - start) : (now - start)) : null;
      return [
        severityBadge(item.severity || 'info'),
        item.name || '-',
        alertStatusBadge(item.status),
        resource || '-',
        ns || '-',
        formatDateTime(item.starts_at),
        formatDateTime(item.ends_at || item.starts_at),
        formatDurationMs(durationMs),
        item.assigned_to || '-',
        `<button class="button" data-action="overview-alert-detail" data-id="${item.fingerprint}">${t('详情')}</button>`
      ];
    });
    const alertTable = alerts.length
      ? renderTableWithIcons(['', t('告警'), t('状态'), t('关联资源'), t('命名空间'), t('首次触发'), t('最近触发'), t('持续时长'), t('责任人'), t('操作')], rows)
      : `<div class="kv-empty">${t('暂无告警')}</div>`;
    const rangeOptions = ['15m', '1h', '6h', '24h', '7d'];
    const rangeSelect = rangeOptions.map(opt => `<option value="${opt}" ${range === opt ? 'selected' : ''}>${opt}</option>`).join('');
    const toolbar = `
      <div class="toolbar">
        <span>${t('时间范围')}</span>
        <select id="monitoring-overview-range">${rangeSelect}</select>
        <button class="button" id="monitoring-overview-refresh">${t('刷新')}</button>
      </div>
    `;
    panel.innerHTML = `${toolbar}${cards}${trends}<div class="card" style="margin-top:16px;"><h4>${t('告警')}</h4>${alertTable}</div>`;
    const rangeEl = document.getElementById('monitoring-overview-range');
    if (rangeEl) {
      rangeEl.addEventListener('change', (e) => {
        state.monitoring.range = e.target.value;
        renderMonitoringOverview();
      });
    }
    const refreshEl = document.getElementById('monitoring-overview-refresh');
    if (refreshEl) {
      refreshEl.addEventListener('click', () => {
        renderMonitoringOverview();
      });
    }
    panel.querySelectorAll('button[data-action="overview-alert-detail"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = alertItems.find(alert => alert.fingerprint === btn.dataset.id);
        if (item) openMonitoringAlertDetail(item);
      });
    });
  } catch (err) {
    if ((err.message || '').includes('prometheus source not configured')) {
      panel.innerHTML = `<div class="card">${t('未配置 Prometheus 数据源')}</div>`;
      return;
    }
    panel.innerHTML = `<div class="card">${t('加载失败')}: ${err.message}</div>`;
  }
}

async function renderMonitoringSources() {
  const panel = document.getElementById('monitoring-panel');
  panel.innerHTML = `<div class="card">${t('加载中')}...</div>`;
  try {
    const items = await fetchMonitoringSources();
    const rows = items.map(item => {
      const status = item.status || 'unknown';
      const statusBadge = badge(status === 'available' ? 'Ready' : status === 'unavailable' ? 'Error' : 'Unknown');
      const defaultFlag = item.is_default ? badge('Default') : '-';
      const actionItems = [
        ...(state.role === 'admin' ? [
          { label: t('检测'), action: 'monitoring-check', attrs: { id: item.id } },
          { label: t('编辑'), action: 'monitoring-edit', attrs: { id: item.id } },
          { label: t('删除'), action: 'monitoring-delete', attrs: { id: item.id } }
        ] : [])
      ];
      const actions = actionItems.length ? buildActionMenu(actionItems) : '-';
      return [
        iconCell('🔗', item.type),
        item.name,
        item.type,
        item.url,
        statusBadge,
        defaultFlag,
        item.last_checked_at ? formatDateTime(item.last_checked_at) : '-',
        actions
      ];
    });
    const toolbar = `
      <div class="toolbar">
        ${state.role === 'admin' ? `<button class="button primary" id="monitoring-source-add">${t('新增数据源')}</button>` : ''}
      </div>
    `;
    const table = rows.length
      ? renderTableWithIcons(['', t('名称'), t('类型'), t('URL'), t('状态'), t('默认'), t('最近检测'), t('操作')], rows)
      : `<div class="kv-empty">${t('无数据源')}</div>`;
    panel.innerHTML = `${toolbar}<div class="card">${table}</div>`;
    if (state.role === 'admin') {
      const addBtn = document.getElementById('monitoring-source-add');
      if (addBtn) addBtn.addEventListener('click', () => openMonitoringSourceModal());
    }
    content.querySelectorAll('button[data-action="monitoring-check"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          const resp = await requestJSON(`/monitoring/sources/${btn.dataset.id}/check`, { method: 'POST' });
          renderMonitoringSources();
          const check = resp.check || {};
          const statusBadge = check.status === 'available'
            ? badge('Ready', t('可用'))
            : (check.status === 'unavailable' ? badge('Error', t('不可用')) : badge('Unknown', t('未知')));
          const detail = renderInfoList([
            ['状态', statusBadge],
            ['检测消息', check.message || '-'],
            ['状态码', check.http_status ? String(check.http_status) : '-'],
            ['版本', check.version || '-'],
            ['当前用户', check.user || '-'],
            ['检测接口', check.endpoint || '-'],
            ['检测时间', resp.checked ? formatDateTime(resp.checked) : '-']
          ]);
          openModal(t('检测结果'), `<div class="card">${detail}</div>`, true, null, check.status === 'available' ? '✅' : '⚠️');
        } catch (err) {
          openModal(t('检测失败'), err.message);
        }
      });
    });
    content.querySelectorAll('button[data-action="monitoring-edit"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = items.find(s => s.id === btn.dataset.id);
        if (item) openMonitoringSourceModal(item);
      });
    });
    content.querySelectorAll('button[data-action="monitoring-delete"]').forEach(btn => {
      btn.addEventListener('click', () => {
        openConfirmModal({
          title: t('删除'),
          message: t('确认删除该数据源？'),
          confirmText: t('删除'),
          onConfirm: async () => {
            try {
              await requestJSON(`/monitoring/sources/${btn.dataset.id}`, { method: 'DELETE' });
              renderMonitoringSources();
            } catch (err) {
              openModal(t('删除失败'), err.message);
            }
          }
        });
      });
    });
  } catch (err) {
    if ((err.message || '').includes('prometheus source not configured')) {
      panel.innerHTML = `<div class="card">${t('未配置 Prometheus 数据源')}</div>`;
      return;
    }
    panel.innerHTML = `<div class="card">${t('加载失败')}: ${err.message}</div>`;
  }
}

function openMonitoringSourceModal(source = null) {
  const isEdit = !!source;
  const authType = source?.auth?.type || 'none';
  const hasSecret = source?.auth?.secret_set;
  const body = `
    <form id="monitoring-source-form">
      <div class="form-grid">
        <div class="form-row">
          <label>${t('名称')}</label>
          <input id="monitoring-source-name" type="text" value="${source?.name || ''}" required />
        </div>
        <div class="form-row">
          <label>${t('类型')}</label>
          <select id="monitoring-source-type">
            <option value="prometheus" ${source?.type === 'prometheus' ? 'selected' : ''}>Prometheus</option>
            <option value="grafana" ${source?.type === 'grafana' ? 'selected' : ''}>Grafana</option>
            <option value="alertmanager" ${source?.type === 'alertmanager' ? 'selected' : ''}>Alertmanager</option>
          </select>
        </div>
        <div class="form-row">
          <label>${t('URL')}</label>
          <input id="monitoring-source-url" type="text" value="${source?.url || ''}" placeholder="https://..." required />
        </div>
        <div class="form-row">
          <label>${t('认证方式')}</label>
          <select id="monitoring-source-auth">
            <option value="none" ${authType === 'none' ? 'selected' : ''}>None</option>
            <option value="basic" ${authType === 'basic' ? 'selected' : ''}>Basic</option>
            <option value="bearer" ${authType === 'bearer' ? 'selected' : ''}>Bearer</option>
            <option value="api_key" ${authType === 'api_key' ? 'selected' : ''}>API Key</option>
          </select>
        </div>
        <div class="form-row" id="monitoring-auth-user-row">
          <label>Username</label>
          <input id="monitoring-auth-user" type="text" value="${source?.auth?.username || ''}" />
        </div>
        <div class="form-row" id="monitoring-auth-pass-row">
          <label>Password</label>
          <input id="monitoring-auth-pass" type="password" placeholder="${hasSecret ? t('已设置') : ''}" />
        </div>
        <div class="form-row" id="monitoring-auth-token-row">
          <label>Token</label>
          <input id="monitoring-auth-token" type="password" placeholder="${hasSecret ? t('已设置') : ''}" />
        </div>
        <div class="form-row" id="monitoring-auth-key-row">
          <label>API Key</label>
          <input id="monitoring-auth-key" type="password" placeholder="${hasSecret ? t('已设置') : ''}" />
        </div>
        <div class="form-row">
          <label>${t('超时时间(秒)')}</label>
          <input id="monitoring-source-timeout" type="number" min="1" value="${source?.timeout_seconds || 10}" />
        </div>
        <div class="form-row checkbox-row">
          <label><input id="monitoring-source-tls" type="checkbox" ${source?.tls_insecure ? 'checked' : ''} /> ${t('跳过 TLS 校验')}</label>
        </div>
        <div class="form-row checkbox-row">
          <label><input id="monitoring-source-default" type="checkbox" ${source?.is_default ? 'checked' : ''} /> ${t('默认')}</label>
        </div>
      </div>
      <div id="monitoring-source-error" class="form-error hidden"></div>
      <div class="form-actions">
        <button class="button" type="button" id="monitoring-source-cancel">${t('取消')}</button>
        <button class="button primary" type="submit">${t('保存')}</button>
      </div>
    </form>
  `;
  openModal(isEdit ? t('编辑数据源') : t('新增数据源'), body, true, null, '🔧');
  const authSelect = document.getElementById('monitoring-source-auth');
  const userRow = document.getElementById('monitoring-auth-user-row');
  const passRow = document.getElementById('monitoring-auth-pass-row');
  const tokenRow = document.getElementById('monitoring-auth-token-row');
  const keyRow = document.getElementById('monitoring-auth-key-row');
  const updateAuthRows = () => {
    const type = authSelect.value;
    userRow.classList.toggle('hidden', type !== 'basic');
    passRow.classList.toggle('hidden', type !== 'basic');
    tokenRow.classList.toggle('hidden', type !== 'bearer');
    keyRow.classList.toggle('hidden', type !== 'api_key');
  };
  authSelect.addEventListener('change', updateAuthRows);
  updateAuthRows();
  document.getElementById('monitoring-source-cancel').addEventListener('click', closeModal);
  const form = document.getElementById('monitoring-source-form');
  const errorEl = document.getElementById('monitoring-source-error');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.classList.add('hidden');
    const name = document.getElementById('monitoring-source-name').value.trim();
    const type = document.getElementById('monitoring-source-type').value;
    const url = document.getElementById('monitoring-source-url').value.trim();
    const authType = authSelect.value;
    const payload = {
      name,
      type,
      url,
      auth: {
        type: authType,
        username: document.getElementById('monitoring-auth-user').value.trim(),
        password: document.getElementById('monitoring-auth-pass').value,
        token: document.getElementById('monitoring-auth-token').value,
        api_key: document.getElementById('monitoring-auth-key').value
      },
      tls_insecure: document.getElementById('monitoring-source-tls').checked,
      timeout_seconds: Number.parseInt(document.getElementById('monitoring-source-timeout').value, 10) || 10,
      is_default: document.getElementById('monitoring-source-default').checked
    };
    if (!name || !url) {
      errorEl.textContent = t('名称和 URL 为必填项');
      errorEl.classList.remove('hidden');
      return;
    }
    try {
      if (isEdit) {
        await requestJSON(`/monitoring/sources/${source.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await requestJSON('/monitoring/sources', { method: 'POST', body: JSON.stringify(payload) });
      }
      closeModal();
      renderMonitoringSources();
    } catch (err) {
      errorEl.textContent = err.message || t('保存失败');
      errorEl.classList.remove('hidden');
    }
  });
}

async function renderMonitoringNodes() {
  const panel = document.getElementById('monitoring-panel');
  panel.innerHTML = `<div class="card">${t('加载中')}...</div>`;
  try {
    if (!state.monitoring.nodeQuery) state.monitoring.nodeQuery = '';
    if (state.monitoring.nodeStatus === undefined) state.monitoring.nodeStatus = '';
    const range = state.monitoring.range || '1h';
    const [cpuRange, memRange, diskRange, netRxRange, netTxRange, ioRange, pressureVec, cpuVec, memVec, diskVec, netRxVec, netTxVec, upVec, alertsRes, nodesRes] = await Promise.all([
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('100 - (avg(rate(node_cpu_seconds_total{mode=\"idle\"}[5m])) * 100)')}&range=${encodeURIComponent(range)}&step=60s`),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('avg(100 * (1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)))')}&range=${encodeURIComponent(range)}&step=60s`),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('avg(100 * (1 - (node_filesystem_avail_bytes{mountpoint=\"/\",fstype!~\"tmpfs|overlay|aufs|squashfs|nsfs|rpc_pipefs\"} / node_filesystem_size_bytes{mountpoint=\"/\",fstype!~\"tmpfs|overlay|aufs|squashfs|nsfs|rpc_pipefs\"})))')}&range=${encodeURIComponent(range)}&step=60s`).catch(() => null),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('sum(rate(node_network_receive_bytes_total{device!~\"lo|veth|cni|docker.*\"}[5m]))')}&range=${encodeURIComponent(range)}&step=60s`).catch(() => null),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('sum(rate(node_network_transmit_bytes_total{device!~\"lo|veth|cni|docker.*\"}[5m]))')}&range=${encodeURIComponent(range)}&step=60s`).catch(() => null),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('sum(rate(node_disk_read_bytes_total[5m]) + rate(node_disk_written_bytes_total[5m]))')}&range=${encodeURIComponent(range)}&step=60s`).catch(() => null),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('count(count by (node) (kube_node_status_condition{condition=~\"DiskPressure|MemoryPressure|PIDPressure\",status=\"true\"}) > 0)')}`).catch(() => null),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('100 - (avg by (instance)(rate(node_cpu_seconds_total{mode=\"idle\"}[5m])) * 100)')}`),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('100 * (1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes))')}`),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('avg by (instance) (100 * (1 - (node_filesystem_avail_bytes{mountpoint=\"/\",fstype!~\"tmpfs|overlay|aufs|squashfs|nsfs|rpc_pipefs\"} / node_filesystem_size_bytes{mountpoint=\"/\",fstype!~\"tmpfs|overlay|aufs|squashfs|nsfs|rpc_pipefs\"})))')}`).catch(() => null),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('sum by (instance) (rate(node_network_receive_bytes_total{device!~\"lo|veth|cni|docker.*\"}[5m]))')}`).catch(() => null),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('sum by (instance) (rate(node_network_transmit_bytes_total{device!~\"lo|veth|cni|docker.*\"}[5m]))')}`).catch(() => null),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('up{job=~\"node-exporter|node\"}')}`).catch(() => ({ data: { result: [] } })),
      fetchJSON('/monitoring/alerts/active').catch(() => ({ items: [], configured: false })),
      fetchJSON('/nodes').catch(() => ({ items: [] }))
    ]);
    const cpuSeries = promRangeValues(cpuRange);
    const memSeries = promRangeValues(memRange);
    const diskSeries = diskRange ? promRangeValues(diskRange) : [];
    const netRxSeries = netRxRange ? promRangeValues(netRxRange) : [];
    const netTxSeries = netTxRange ? promRangeValues(netTxRange) : [];
    const ioSeries = ioRange ? promRangeValues(ioRange) : [];
    const cpuMap = promVectorMap(cpuVec, 'instance');
    const memMap = promVectorMap(memVec, 'instance');
    const diskMap = diskVec ? promVectorMap(diskVec, 'instance') : {};
    const netRxMap = netRxVec ? promVectorMap(netRxVec, 'instance') : {};
    const netTxMap = netTxVec ? promVectorMap(netTxVec, 'instance') : {};
    const upMap = promVectorMap(upVec, 'instance');
    const pressureCount = promScalarValue(pressureVec);
    const alertItems = alertsRes?.items || [];
    const nodes = nodesRes.items || [];
    const nodeByName = {};
    const nodeByIP = {};
    nodes.forEach(node => {
      nodeByName[node.name] = node;
      if (node.ip) nodeByIP[node.ip] = node;
    });
    const resolveNodeName = (raw) => {
      if (!raw) return '';
      if (nodeByName[raw]) return nodeByName[raw].name;
      const host = raw.split(':')[0];
      if (nodeByName[host]) return nodeByName[host].name;
      if (nodeByIP[host]) return nodeByIP[host].name;
      return '';
    };
    const mapByNode = (metricMap) => {
      const out = {};
      Object.entries(metricMap || {}).forEach(([instance, value]) => {
        const name = resolveNodeName(instance) || instance;
        out[name] = value;
      });
      return out;
    };
    const cpuByNode = mapByNode(cpuMap);
    const memByNode = mapByNode(memMap);
    const diskByNode = mapByNode(diskMap);
    const netRxByNode = mapByNode(netRxMap);
    const netTxByNode = mapByNode(netTxMap);
    const statusByNode = {};
    Object.entries(upMap).forEach(([instance, value]) => {
      const name = resolveNodeName(instance) || instance;
      statusByNode[name] = value === 1 ? 'Ready' : 'Offline';
    });
    const alertCountMap = {};
    alertItems.forEach(item => {
      const labels = item.labels || {};
      const raw = labels.node || labels.instance || labels.nodename || labels.kubernetes_node || labels.host || '';
      if (!raw) return;
      const name = resolveNodeName(raw) || raw;
      alertCountMap[name] = (alertCountMap[name] || 0) + 1;
    });
    const keys = new Set();
    nodes.forEach(node => keys.add(node.name));
    Object.keys(cpuByNode).forEach(k => keys.add(k));
    Object.keys(memByNode).forEach(k => keys.add(k));
    Object.keys(statusByNode).forEach(k => keys.add(k));
    const entries = Array.from(keys).map(key => {
      const node = nodeByName[key] || null;
      const status = statusByNode[key] || node?.status || 'Unknown';
      return {
        key,
        name: node?.name || key,
        roles: node?.roles || '-',
        ip: node?.ip || '',
        status,
        cpu: cpuByNode[key],
        mem: memByNode[key],
        disk: diskByNode[key],
        netRx: netRxByNode[key],
        netTx: netTxByNode[key],
        alerts: alertCountMap[key] || 0
      };
    });
    const query = (state.monitoring.nodeQuery || '').trim().toLowerCase();
    const statusFilter = (state.monitoring.nodeStatus || '').toLowerCase();
    const filtered = entries.filter(item => {
      if (query) {
        const target = `${item.name} ${item.ip}`.toLowerCase();
        if (!target.includes(query)) return false;
      }
      if (statusFilter) {
        if ((item.status || '').toLowerCase() !== statusFilter) return false;
      }
      return true;
    });
    const rows = filtered.map(item => {
      const hasNode = !!nodeByName[item.name];
      const action = hasNode
        ? `<button class="button" data-action="monitoring-node-detail" data-node="${item.name}">${t('详情')}</button>`
        : '-';
      return [
        iconCell('🖥️', item.name),
        item.name,
        badge(item.status),
        item.roles,
        formatPercent(item.cpu),
        formatPercent(item.mem),
        formatPercent(item.disk),
        formatBytesPerSec(item.netRx),
        formatBytesPerSec(item.netTx),
        item.alerts,
        action
      ];
    });
    const totalNodes = nodes.length || entries.length;
    const onlineNodes = Object.keys(statusByNode).length
      ? Object.values(statusByNode).filter(val => val === 'Ready').length
      : nodes.filter(node => node.status === 'Ready').length;
    const cards = `
      <div class="card-grid">
        <div class="card stat-card">
          <div class="stat-title">${t('CPU 使用')}</div>
          <div class="stat">${formatPercent(cpuSeries[cpuSeries.length - 1])}</div>
          ${renderSparkline(cpuSeries)}
        </div>
        <div class="card stat-card">
          <div class="stat-title">${t('内存使用')}</div>
          <div class="stat">${formatPercent(memSeries[memSeries.length - 1])}</div>
          ${renderSparkline(memSeries)}
        </div>
        <div class="card stat-card">
          <div class="stat-title">${t('磁盘使用')}</div>
          <div class="stat">${formatPercent(diskSeries[diskSeries.length - 1])}</div>
          ${renderSparkline(diskSeries)}
        </div>
        <div class="card stat-card">
          <div class="stat-title">${t('网络接收')}</div>
          <div class="stat">${formatBytesPerSec(netRxSeries[netRxSeries.length - 1])}</div>
          ${renderSparkline(netRxSeries)}
        </div>
        <div class="card stat-card">
          <div class="stat-title">${t('网络发送')}</div>
          <div class="stat">${formatBytesPerSec(netTxSeries[netTxSeries.length - 1])}</div>
          ${renderSparkline(netTxSeries)}
        </div>
        <div class="card stat-card">
          <div class="stat-title">${t('磁盘 I/O')}</div>
          <div class="stat">${formatBytesPerSec(ioSeries[ioSeries.length - 1])}</div>
          ${renderSparkline(ioSeries)}
        </div>
        <div class="card stat-card">
          <div class="stat-title">${t('节点在线')}</div>
          <div class="stat">${totalNodes ? `${onlineNodes}/${totalNodes}` : '-'}</div>
        </div>
        <div class="card stat-card">
          <div class="stat-title">${t('压力节点')}</div>
          <div class="stat">${pressureCount === null ? '-' : pressureCount}</div>
        </div>
      </div>
    `;
    const statusOptions = ['', 'Ready', 'Offline'];
    const rangeOptions = ['15m', '1h', '6h', '24h', '7d'];
    const statusSelect = statusOptions.map(opt => `<option value="${opt}" ${opt.toLowerCase() === statusFilter ? 'selected' : ''}>${opt || t('全部')}</option>`).join('');
    const rangeSelect = rangeOptions.map(opt => `<option value="${opt}" ${range === opt ? 'selected' : ''}>${opt}</option>`).join('');
    const toolbar = `
      <div class="toolbar">
        <input id="monitoring-node-query" type="search" placeholder="${t('节点关键词')}" value="${state.monitoring.nodeQuery || ''}" />
        <select id="monitoring-node-status">${statusSelect}</select>
        <select id="monitoring-node-range">${rangeSelect}</select>
        <button class="button" id="monitoring-node-refresh">${t('刷新')}</button>
      </div>
    `;
    const table = rows.length
      ? renderTableWithIcons(['', t('节点'), t('状态'), t('角色'), t('CPU 使用'), t('内存使用'), t('磁盘使用'), t('网络接收'), t('网络发送'), t('告警数'), t('操作')], rows)
      : `<div class="kv-empty">${t('暂无数据')}</div>`;
    panel.innerHTML = `${toolbar}${cards}<div class="card" style="margin-top:16px;"><h4>${t('节点列表')}</h4>${table}</div>`;
    document.getElementById('monitoring-node-range').addEventListener('change', (e) => {
      state.monitoring.range = e.target.value;
      renderMonitoringNodes();
    });
    document.getElementById('monitoring-node-status').addEventListener('change', (e) => {
      state.monitoring.nodeStatus = e.target.value;
      renderMonitoringNodes();
    });
    document.getElementById('monitoring-node-query').addEventListener('input', (e) => {
      state.monitoring.nodeQuery = e.target.value;
    });
    document.getElementById('monitoring-node-query').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        renderMonitoringNodes();
      }
    });
    document.getElementById('monitoring-node-refresh').addEventListener('click', () => {
      renderMonitoringNodes();
    });
    panel.querySelectorAll('button[data-action="monitoring-node-detail"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        await showNodeDetail(btn.dataset.node);
      });
    });
  } catch (err) {
    if ((err.message || '').includes('prometheus source not configured')) {
      panel.innerHTML = `<div class="card">${t('未配置 Prometheus 数据源')}</div>`;
      return;
    }
    panel.innerHTML = `<div class="card">${t('加载失败')}: ${err.message}</div>`;
  }
}

async function renderMonitoringGrafana() {
  const panel = document.getElementById('monitoring-panel');
  panel.innerHTML = `<div class="card">${t('加载中')}...</div>`;
  try {
    const [sources, dashboards] = await Promise.all([
      fetchMonitoringSources(),
      fetchJSON('/monitoring/grafana/dashboards')
    ]);
    const grafana = sources.find(s => s.type === 'grafana');
    if (!grafana) {
      panel.innerHTML = `<div class="card">${t('未配置 Grafana 数据源')}</div>`;
      return;
    }
    if (dashboards && dashboards.configured === false) {
      panel.innerHTML = `<div class="card">${t('未配置 Grafana 数据源')}</div>`;
      return;
    }
    if (!state.monitoring.grafanaRange) {
      state.monitoring.grafanaRange = '1h';
    }
    if (!state.monitoring.grafanaRefresh) {
      state.monitoring.grafanaRefresh = '30s';
    }
    if (state.monitoring.grafanaProxy === undefined) {
      state.monitoring.grafanaProxy = false;
    }
    if (!state.monitoring.grafanaVars) {
      state.monitoring.grafanaVars = { namespace: '', service: '', pod: '', node: '' };
    }
    if (!state.monitoring.grafanaVars.namespace) {
      state.monitoring.grafanaVars.namespace = state.monitoring.namespace || state.namespace || '';
    }
    const items = Array.isArray(dashboards) ? dashboards : (dashboards.items || []);
    const grafanaFilter = state.monitoring.grafanaFilter || { query: '', folder: '', tag: '' };
    const folders = Array.from(new Set(items.map(item => item.folderTitle).filter(Boolean))).sort();
    const filteredItems = items.filter(item => {
      if (grafanaFilter.folder && item.folderTitle !== grafanaFilter.folder) return false;
      if (grafanaFilter.query) {
        const title = (item.title || '').toLowerCase();
        if (!title.includes(grafanaFilter.query.toLowerCase())) return false;
      }
      if (grafanaFilter.tag) {
        const tags = (item.tags || []).map(tag => tag.toLowerCase());
        if (!tags.some(tag => tag.includes(grafanaFilter.tag.toLowerCase()))) return false;
      }
      return true;
    });
    const rows = filteredItems.map(item => ([
      iconCell('📊', item.title || item.uid),
      item.title || '-',
      item.folderTitle || '-',
      (item.tags || []).join(', ') || '-',
      `<button class="button" data-action="grafana-open" data-uid="${item.uid}" data-url="${item.url || ''}">${t('查看')}</button>`
    ]));
    const table = rows.length
      ? renderTableWithIcons(['', t('名称'), t('文件夹'), 'Tags', t('操作')], rows)
      : `<div class="kv-empty">${t('暂无数据')}</div>`;
    const rangeOptions = ['15m', '1h', '6h', '24h', '7d'];
    const refreshOptions = ['off', '5s', '10s', '30s', '1m', '5m'];
    const rangeSelect = rangeOptions.map(opt => `<option value="${opt}" ${state.monitoring.grafanaRange === opt ? 'selected' : ''}>${opt}</option>`).join('');
    const refreshSelect = refreshOptions.map(opt => `<option value="${opt}" ${state.monitoring.grafanaRefresh === opt ? 'selected' : ''}>${opt}</option>`).join('');
    const folderSelect = [''].concat(folders).map(opt => `<option value="${opt}" ${grafanaFilter.folder === opt ? 'selected' : ''}>${opt || t('全部')}</option>`).join('');
    const vars = state.monitoring.grafanaVars || { namespace: '', service: '', pod: '', node: '' };
    const toolbar = `
      <div class="toolbar">
        <input id="grafana-filter-query" type="search" placeholder="${t('关键词')}" value="${grafanaFilter.query || ''}" />
        <select id="grafana-filter-folder">${folderSelect}</select>
        <input id="grafana-filter-tag" type="search" placeholder="${t('标签')}" value="${grafanaFilter.tag || ''}" />
        <button class="button" id="grafana-filter-apply">${t('筛选')}</button>
        <span>${t('时间范围')}</span>
        <select id="grafana-range">${rangeSelect}</select>
        <span>${t('刷新频率')}</span>
        <select id="grafana-refresh">${refreshSelect}</select>
        <label class="checkbox"><input id="grafana-proxy" type="checkbox" ${state.monitoring.grafanaProxy ? 'checked' : ''} /> ${t('使用代理')}</label>
        <span>${t('Grafana 变量')}</span>
        <input id="grafana-var-namespace" type="text" placeholder="${t('命名空间')}" value="${vars.namespace || ''}" />
        <input id="grafana-var-service" type="text" placeholder="${t('服务')}" value="${vars.service || ''}" />
        <input id="grafana-var-pod" type="text" placeholder="Pod" value="${vars.pod || ''}" />
        <input id="grafana-var-node" type="text" placeholder="${t('节点')}" value="${vars.node || ''}" />
        <button class="button" id="grafana-apply">${t('应用')}</button>
      </div>
    `;
    let iframeUrl = '';
    if (state.monitoring.grafanaUid) {
      const base = grafana.url.replace(/\/$/, '');
      const params = new URLSearchParams();
      params.set('kiosk', 'tv');
      params.set('from', `now-${state.monitoring.grafanaRange}`);
      params.set('to', 'now');
      if (state.monitoring.grafanaRefresh && state.monitoring.grafanaRefresh !== 'off') {
        params.set('refresh', state.monitoring.grafanaRefresh);
      }
      const varEntries = [
        ['namespace', vars.namespace],
        ['service', vars.service],
        ['pod', vars.pod],
        ['node', vars.node]
      ];
      varEntries.forEach(([key, value]) => {
        if (value) params.set(`var-${key}`, value);
      });
      const selected = items.find(item => item.uid === state.monitoring.grafanaUid);
      let dashboardPath = state.monitoring.grafanaPath || selected?.url || `/d/${state.monitoring.grafanaUid}`;
      if (!dashboardPath.startsWith('/')) {
        dashboardPath = `/${dashboardPath}`;
      }
      if (state.monitoring.grafanaProxy) {
        iframeUrl = `${API_BASE}/monitoring/grafana/proxy${dashboardPath}?${params.toString()}`;
      } else {
        iframeUrl = `${base}${dashboardPath}?${params.toString()}`;
      }
    }
    const embed = `
      <div class="card" id="grafana-embed" style="margin-top:16px;">
        <h4>Grafana</h4>
        ${iframeUrl ? `<iframe class="grafana-frame" src="${iframeUrl}" loading="lazy"></iframe>` : `<div class="kv-empty">${t('请选择一个 Dashboard')}</div>`}
      </div>
    `;
    panel.innerHTML = `${toolbar}<div class="card">${table}</div>${embed}`;
    content.querySelectorAll('button[data-action="grafana-open"]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.monitoring.grafanaUid = btn.dataset.uid;
        state.monitoring.grafanaPath = btn.dataset.url || '';
        state.monitoring.grafanaScroll = true;
        renderMonitoringGrafana();
      });
    });
    const filterQueryEl = document.getElementById('grafana-filter-query');
    const filterFolderEl = document.getElementById('grafana-filter-folder');
    const filterTagEl = document.getElementById('grafana-filter-tag');
    const filterApplyEl = document.getElementById('grafana-filter-apply');
    if (filterQueryEl) {
      filterQueryEl.addEventListener('input', (e) => {
        state.monitoring.grafanaFilter.query = e.target.value;
      });
    }
    if (filterFolderEl) {
      filterFolderEl.addEventListener('change', (e) => {
        state.monitoring.grafanaFilter.folder = e.target.value;
      });
    }
    if (filterTagEl) {
      filterTagEl.addEventListener('input', (e) => {
        state.monitoring.grafanaFilter.tag = e.target.value;
      });
    }
    if (filterApplyEl) {
      filterApplyEl.addEventListener('click', () => {
        renderMonitoringGrafana();
      });
    }
    const rangeEl = document.getElementById('grafana-range');
    const refreshEl = document.getElementById('grafana-refresh');
    const proxyEl = document.getElementById('grafana-proxy');
    const applyEl = document.getElementById('grafana-apply');
    if (rangeEl) {
      rangeEl.addEventListener('change', (e) => {
        state.monitoring.grafanaRange = e.target.value;
        renderMonitoringGrafana();
      });
    }
    if (refreshEl) {
      refreshEl.addEventListener('change', (e) => {
        state.monitoring.grafanaRefresh = e.target.value;
        renderMonitoringGrafana();
      });
    }
    if (proxyEl) {
      proxyEl.addEventListener('change', (e) => {
        state.monitoring.grafanaProxy = e.target.checked;
        renderMonitoringGrafana();
      });
    }
    if (applyEl) {
      applyEl.addEventListener('click', () => {
        state.monitoring.grafanaVars = {
          namespace: (document.getElementById('grafana-var-namespace').value || '').trim(),
          service: (document.getElementById('grafana-var-service').value || '').trim(),
          pod: (document.getElementById('grafana-var-pod').value || '').trim(),
          node: (document.getElementById('grafana-var-node').value || '').trim()
        };
        renderMonitoringGrafana();
      });
    }
    if (state.monitoring.grafanaScroll) {
      state.monitoring.grafanaScroll = false;
      document.getElementById('grafana-embed')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  } catch (err) {
    panel.innerHTML = `<div class="card">${t('加载失败')}: ${err.message}</div>`;
  }
}

async function renderMonitoringAlerts() {
  const panel = document.getElementById('monitoring-panel');
  panel.innerHTML = `<div class="card">${t('加载中')}...</div>`;
  try {
    if (!state.monitoring.alertFilters) {
      state.monitoring.alertFilters = { severity: '', status: '', namespace: '', service: '', query: '' };
    }
    const [data, nsResp] = await Promise.all([
      fetchJSON('/monitoring/alerts/active'),
      fetchJSON('/namespaces').catch(() => ({ items: [] }))
    ]);
    if (!data.configured) {
      panel.innerHTML = `<div class="card">${t('未配置 Alertmanager 数据源')}</div>`;
      return;
    }
    const namespaces = nsResp.items || [];
    const filters = state.monitoring.alertFilters;
    const items = data.items || [];
    const filtered = items.filter(alert => {
      if (filters.severity) {
        const sev = normalizeSeverity(alert.severity);
        if (sev !== filters.severity) return false;
      }
      if (filters.status) {
        const status = (alert.status || '').toLowerCase();
        if (status !== filters.status) return false;
      }
      if (filters.namespace) {
        const ns = alertLabelValue(alert, ['namespace', 'kubernetes_namespace', 'kube_namespace']);
        if (ns !== filters.namespace) return false;
      }
      if (filters.service) {
        const svc = alertLabelValue(alert, ['service', 'app', 'app_kubernetes_io_name', 'kube_service', 'job']);
        if (!svc || !svc.toLowerCase().includes(filters.service.toLowerCase())) return false;
      }
      if (filters.query) {
        const q = filters.query.toLowerCase();
        const text = [
          alert.name || '',
          JSON.stringify(alert.labels || {}),
          JSON.stringify(alert.annotations || {})
        ].join(' ').toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
    const now = Date.now();
    const rows = filtered.map(alert => {
      const status = alert.status || 'firing';
      const severity = alert.severity || 'info';
      const resource = alertLabelValue(alert, ['service', 'pod', 'node', 'instance', 'job', 'app']);
      const ns = alertLabelValue(alert, ['namespace', 'kubernetes_namespace', 'kube_namespace']);
      const start = alert.starts_at ? new Date(alert.starts_at).getTime() : null;
      const end = alert.ends_at ? new Date(alert.ends_at).getTime() : null;
      const resolved = (status || '').toLowerCase() === 'resolved';
      const durationMs = start ? (resolved && end ? (end - start) : (now - start)) : null;
      const lastAt = alert.ends_at || alert.starts_at;
      const triggerCount = alert.trigger_count ? String(alert.trigger_count) : '-';
      const actions = buildActionMenu([
        { label: t('详情'), action: 'monitoring-alert-detail', attrs: { id: alert.fingerprint } },
        ...(state.role === 'admin' ? [
          { label: t('指派'), action: 'monitoring-alert-assign', attrs: { id: alert.fingerprint, assignee: alert.assigned_to || '' } },
          { label: t('添加记录'), action: 'monitoring-alert-note', attrs: { id: alert.fingerprint } },
          { label: t('确认'), action: 'monitoring-alert-ack', attrs: { id: alert.fingerprint } },
          { label: t('静默'), action: 'monitoring-alert-silence', attrs: { id: alert.fingerprint, labels: encodeURIComponent(JSON.stringify(alert.labels || {})) } },
          { label: t('关闭'), action: 'monitoring-alert-resolve', attrs: { id: alert.fingerprint } }
        ] : [])
      ]);
      return [
        severityBadge(severity),
        alert.name || '-',
        alertStatusBadge(status),
        triggerCount,
        resource || '-',
        ns || '-',
        formatDateTime(alert.starts_at),
        formatDateTime(lastAt),
        formatDurationMs(durationMs),
        alert.assigned_to || '-',
        actions || '-'
      ];
    });
    const table = rows.length
      ? renderTableWithIcons(['', t('告警'), t('状态'), t('触发次数'), t('关联资源'), t('命名空间'), t('首次触发'), t('最近触发'), t('持续时长'), t('责任人'), t('操作')], rows)
      : `<div class="kv-empty">${t('暂无告警')}</div>`;
    const severityOptions = ['', 'P1', 'P2', 'P3'];
    const statusOptions = [
      { value: '', label: t('全部') },
      { value: 'firing', label: t('触发中') },
      { value: 'acked', label: t('已确认') },
      { value: 'silenced', label: t('静默中') },
      { value: 'resolved', label: t('已恢复') }
    ];
    const nsOptions = [''].concat(namespaces);
    const toolbar = `
      <div class="toolbar">
        <select id="monitoring-alert-severity">
          ${severityOptions.map(opt => `<option value="${opt}" ${filters.severity === opt ? 'selected' : ''}>${opt || t('全部')}</option>`).join('')}
        </select>
        <select id="monitoring-alert-status">
          ${statusOptions.map(opt => `<option value="${opt.value}" ${filters.status === opt.value ? 'selected' : ''}>${opt.label}</option>`).join('')}
        </select>
        <select id="monitoring-alert-namespace">
          ${nsOptions.map(opt => `<option value="${opt}" ${filters.namespace === opt ? 'selected' : ''}>${opt || t('全部')}</option>`).join('')}
        </select>
        <input id="monitoring-alert-service" type="search" placeholder="${t('服务')}" value="${filters.service || ''}" />
        <input id="monitoring-alert-query" type="search" placeholder="${t('关键词')}" value="${filters.query || ''}" />
        <button class="button" id="monitoring-alert-filter">${t('筛选')}</button>
        <button class="button" id="monitoring-alert-refresh">${t('刷新')}</button>
      </div>
    `;
    panel.innerHTML = `${toolbar}<div class="card">${table}</div>`;
    document.getElementById('monitoring-alert-filter').addEventListener('click', () => {
      renderMonitoringAlerts();
    });
    document.getElementById('monitoring-alert-refresh').addEventListener('click', () => {
      renderMonitoringAlerts();
    });
    document.getElementById('monitoring-alert-severity').addEventListener('change', (e) => {
      state.monitoring.alertFilters.severity = e.target.value;
    });
    document.getElementById('monitoring-alert-status').addEventListener('change', (e) => {
      state.monitoring.alertFilters.status = e.target.value;
    });
    document.getElementById('monitoring-alert-namespace').addEventListener('change', (e) => {
      state.monitoring.alertFilters.namespace = e.target.value;
    });
    document.getElementById('monitoring-alert-service').addEventListener('input', (e) => {
      state.monitoring.alertFilters.service = e.target.value;
    });
    document.getElementById('monitoring-alert-query').addEventListener('input', (e) => {
      state.monitoring.alertFilters.query = e.target.value;
    });
    document.getElementById('monitoring-alert-service').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        renderMonitoringAlerts();
      }
    });
    document.getElementById('monitoring-alert-query').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        renderMonitoringAlerts();
      }
    });
    content.querySelectorAll('button[data-action="monitoring-alert-ack"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          await requestJSON(`/monitoring/alerts/${btn.dataset.id}/ack`, { method: 'POST' });
          renderMonitoringAlerts();
        } catch (err) {
          openModal(t('操作失败'), err.message);
        }
      });
    });
    content.querySelectorAll('button[data-action="monitoring-alert-resolve"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          await requestJSON(`/monitoring/alerts/${btn.dataset.id}/resolve`, { method: 'POST' });
          renderMonitoringAlerts();
        } catch (err) {
          openModal(t('操作失败'), err.message);
        }
      });
    });
    content.querySelectorAll('button[data-action="monitoring-alert-silence"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const labels = JSON.parse(decodeURIComponent(btn.dataset.labels || '%7B%7D'));
        openMonitoringSilenceModal(btn.dataset.id, labels);
      });
    });
    content.querySelectorAll('button[data-action="monitoring-alert-assign"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = items.find(alert => alert.fingerprint === btn.dataset.id);
        if (item) openMonitoringAssignModal(item);
      });
    });
    content.querySelectorAll('button[data-action="monitoring-alert-note"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = items.find(alert => alert.fingerprint === btn.dataset.id);
        if (item) openMonitoringNoteModal(item);
      });
    });
    content.querySelectorAll('button[data-action="monitoring-alert-detail"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = items.find(alert => alert.fingerprint === btn.dataset.id);
        if (item) openMonitoringAlertDetail(item);
      });
    });
    scheduleMonitoringAlertRefresh();
  } catch (err) {
    panel.innerHTML = `<div class="card">${t('加载失败')}: ${err.message}</div>`;
  }
}

function scheduleMonitoringAlertRefresh() {
  if (state.monitoring.alertTimer) {
    clearTimeout(state.monitoring.alertTimer);
  }
  state.monitoring.alertTimer = setTimeout(() => {
    if (state.view === 'monitoring' && state.monitoring.tab === 'alerts') {
      renderMonitoringAlerts();
    }
  }, 30000);
}

async function renderMonitoringRules() {
  const panel = document.getElementById('monitoring-panel');
  panel.innerHTML = `<div class="card">${t('加载中')}...</div>`;
  try {
    const [data, channelData] = await Promise.all([
      fetchJSON('/monitoring/alerts/rules'),
      fetchJSON('/monitoring/alerts/channels').catch(() => ({ items: [] }))
    ]);
    const items = data.items || [];
    const channels = channelData.items || [];
    const channelMap = {};
    channels.forEach(ch => { channelMap[ch.id] = ch.name || ch.id; });
    const ruleMap = Object.fromEntries(items.map(rule => [rule.id, rule]));
    if (!state.monitoring.ruleFilter) {
      state.monitoring.ruleFilter = { channel: '' };
    }
    const ruleFilter = state.monitoring.ruleFilter;
    const channelOptions = [
      { id: '', name: t('全部') },
      { id: '__none__', name: t('未绑定') },
      ...channels.map(ch => ({ id: ch.id, name: ch.name || ch.id }))
    ];
    const visibleItems = items.filter(rule => {
      if (!ruleFilter.channel) return true;
      if (ruleFilter.channel === '__none__') return !(rule.channel_ids && rule.channel_ids.length);
      return (rule.channel_ids || []).includes(ruleFilter.channel);
    });
    const selection = state.monitoring.ruleSelection || {};
    const selectedIds = items.filter(rule => selection[rule.id]).map(rule => rule.id);
    const allSelected = visibleItems.length > 0 && visibleItems.every(rule => selection[rule.id]);
    const rows = visibleItems.map(rule => {
      const channelNames = (rule.channel_ids || []).map(id => channelMap[id] || id);
      let channelText = '-';
      if (channelNames.length > 0) {
        channelText = channelNames.length > 2
          ? `${channelNames.slice(0, 2).join(', ')} +${channelNames.length - 2}`
          : channelNames.join(', ');
      }
      const actionItems = [
        ...(state.role === 'admin' ? [
          { label: rule.enabled ? t('禁用规则') : t('启用规则'), action: 'monitoring-rule-toggle', attrs: { id: rule.id, enabled: String(!rule.enabled) } },
          { label: t('绑定媒介'), action: 'monitoring-rule-bind-one', attrs: { id: rule.id } },
          { label: t('清空媒介'), action: 'monitoring-rule-clear-channels-one', attrs: { id: rule.id } },
          { label: t('编辑'), action: 'monitoring-rule-edit', attrs: { id: rule.id } },
          { label: t('删除'), action: 'monitoring-rule-delete', attrs: { id: rule.id } }
        ] : [])
      ];
      const actions = actionItems.length ? buildActionMenu(actionItems) : '-';
      return [
        `<input type="checkbox" class="rule-select" data-id="${rule.id}" ${selection[rule.id] ? 'checked' : ''} />`,
        iconCell('📌', rule.scope || 'cluster'),
        rule.name,
        severityBadge(rule.severity || 'P2'),
        rule.scope || '-',
        rule.namespace || '-',
        channelText,
        `<span class="mono">${rule.expr || '-'}</span>`,
        rule.for || '-',
        rule.enabled ? badge('Ready', t('启用')) : badge('Unknown', t('禁用')),
        actions
      ];
    });
    const toolbar = `
      <div class="toolbar">
        ${state.role === 'admin' ? `<button class="button primary" id="monitoring-rule-add">${t('新增规则')}</button>` : ''}
        ${state.role === 'admin' ? `<button class="button" id="monitoring-rule-enable">${t('批量启用')}</button>` : ''}
        ${state.role === 'admin' ? `<button class="button" id="monitoring-rule-disable">${t('批量禁用')}</button>` : ''}
        ${state.role === 'admin' ? `<button class="button" id="monitoring-rule-delete">${t('批量删除')}</button>` : ''}
        ${state.role === 'admin' ? `<button class="button" id="monitoring-rule-bind">${t('批量绑定媒介')}</button>` : ''}
        ${state.role === 'admin' ? `<button class="button" id="monitoring-rule-clear-channels">${t('批量清空媒介')}</button>` : ''}
        ${state.role === 'admin' ? `<button class="button" id="monitoring-rule-clear">${t('清空选择')}</button>` : ''}
        <button class="button" id="monitoring-rule-export-csv">${t('导出映射 CSV')}</button>
        <button class="button" id="monitoring-rule-export-json">${t('导出映射 JSON')}</button>
        <select id="monitoring-rule-channel-filter">
          ${channelOptions.map(opt => `<option value="${opt.id}" ${opt.id === ruleFilter.channel ? 'selected' : ''}>${opt.name}</option>`).join('')}
        </select>
        <span>${t('已选择')}: ${selectedIds.length}</span>
      </div>
    `;
    const table = rows.length
      ? renderTableWithIcons([`<input type="checkbox" id="monitoring-rule-select-all" ${allSelected ? 'checked' : ''} />`, '', t('名称'), t('严重级别'), t('范围'), t('命名空间'), t('通知媒介'), t('表达式'), t('持续时间'), t('状态'), t('操作')], rows)
      : `<div class="kv-empty">${t('暂无数据')}</div>`;
    panel.innerHTML = `${toolbar}<div class="card">${table}</div>`;
    const mapping = buildRuleChannelMapping(items, channelMap);
    const meta = getExportMeta();
    const exportCsvBtn = document.getElementById('monitoring-rule-export-csv');
    if (exportCsvBtn) {
      exportCsvBtn.addEventListener('click', () => {
        downloadCSVWithMeta('rule-channel-mapping.csv', mapping.headers, mapping.rows, meta);
      });
    }
    const exportJsonBtn = document.getElementById('monitoring-rule-export-json');
    if (exportJsonBtn) {
      exportJsonBtn.addEventListener('click', () => {
        downloadText('rule-channel-mapping.json', JSON.stringify({ meta, items: mapping.list }, null, 2));
      });
    }
    if (state.role === 'admin') {
      const addBtn = document.getElementById('monitoring-rule-add');
      if (addBtn) addBtn.addEventListener('click', () => openMonitoringRuleModal());
      const enableBtn = document.getElementById('monitoring-rule-enable');
      if (enableBtn) enableBtn.addEventListener('click', async () => {
        if (selectedIds.length === 0) {
          openModal(t('提示'), t('请选择规则'));
          return;
        }
        await Promise.all(selectedIds.map(id => {
          const rule = ruleMap[id];
          if (!rule) return Promise.resolve();
          return requestJSON(`/monitoring/alerts/rules/${id}`, {
            method: 'PUT',
            body: JSON.stringify(buildRulePayload(rule, { enabled: true }))
          });
        }));
        state.monitoring.ruleSelection = {};
        renderMonitoringRules();
      });
      const disableBtn = document.getElementById('monitoring-rule-disable');
      if (disableBtn) disableBtn.addEventListener('click', async () => {
        if (selectedIds.length === 0) {
          openModal(t('提示'), t('请选择规则'));
          return;
        }
        await Promise.all(selectedIds.map(id => {
          const rule = ruleMap[id];
          if (!rule) return Promise.resolve();
          return requestJSON(`/monitoring/alerts/rules/${id}`, {
            method: 'PUT',
            body: JSON.stringify(buildRulePayload(rule, { enabled: false }))
          });
        }));
        state.monitoring.ruleSelection = {};
        renderMonitoringRules();
      });
      const deleteBtn = document.getElementById('monitoring-rule-delete');
      if (deleteBtn) deleteBtn.addEventListener('click', () => {
        if (selectedIds.length === 0) {
          openModal(t('提示'), t('请选择规则'));
          return;
        }
        openConfirmModal({
          title: t('删除'),
          message: t('确认删除选中规则？'),
          confirmText: t('删除'),
          onConfirm: async () => {
            await Promise.all(selectedIds.map(id => requestJSON(`/monitoring/alerts/rules/${id}`, { method: 'DELETE' })));
            state.monitoring.ruleSelection = {};
            renderMonitoringRules();
          }
        });
      });
      const bindBtn = document.getElementById('monitoring-rule-bind');
      if (bindBtn) bindBtn.addEventListener('click', () => {
        if (selectedIds.length === 0) {
          openModal(t('提示'), t('请选择规则'));
          return;
        }
        const selectedRules = selectedIds.map(id => ruleMap[id]).filter(Boolean);
        openMonitoringRuleBindModal(selectedRules, channels);
      });
      const clearChannelsBtn = document.getElementById('monitoring-rule-clear-channels');
      if (clearChannelsBtn) clearChannelsBtn.addEventListener('click', () => {
        if (selectedIds.length === 0) {
          openModal(t('提示'), t('请选择规则'));
          return;
        }
        openConfirmModal({
          title: t('清空'),
          message: t('确认清空选中规则的媒介绑定？'),
          confirmText: t('清空'),
          onConfirm: async () => {
            await Promise.all(selectedIds.map(id => {
              const rule = ruleMap[id];
              if (!rule) return Promise.resolve();
              return requestJSON(`/monitoring/alerts/rules/${id}`, {
                method: 'PUT',
                body: JSON.stringify(buildRulePayload(rule, { channel_ids: [] }))
              });
            }));
            state.monitoring.ruleSelection = {};
            renderMonitoringRules();
          }
        });
      });
      const clearBtn = document.getElementById('monitoring-rule-clear');
      if (clearBtn) clearBtn.addEventListener('click', () => {
        state.monitoring.ruleSelection = {};
        renderMonitoringRules();
      });
    }
    const selectAll = document.getElementById('monitoring-rule-select-all');
    if (selectAll) {
      selectAll.addEventListener('change', (e) => {
        const next = { ...(state.monitoring.ruleSelection || {}) };
        if (e.target.checked) {
          visibleItems.forEach(rule => { next[rule.id] = true; });
        } else {
          visibleItems.forEach(rule => { delete next[rule.id]; });
        }
        state.monitoring.ruleSelection = next;
        renderMonitoringRules();
      });
    }
    panel.querySelectorAll('input.rule-select').forEach(input => {
      input.addEventListener('change', (e) => {
        const id = e.target.dataset.id;
        if (!state.monitoring.ruleSelection) {
          state.monitoring.ruleSelection = {};
        }
        if (e.target.checked) {
          state.monitoring.ruleSelection[id] = true;
        } else {
          delete state.monitoring.ruleSelection[id];
        }
      });
    });
    const channelFilterEl = document.getElementById('monitoring-rule-channel-filter');
    if (channelFilterEl) {
      channelFilterEl.addEventListener('change', (e) => {
        state.monitoring.ruleFilter.channel = e.target.value;
        renderMonitoringRules();
      });
    }
    content.querySelectorAll('button[data-action="monitoring-rule-toggle"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          const rule = ruleMap[btn.dataset.id];
          const enabled = btn.dataset.enabled === 'true';
          if (rule) {
            await requestJSON(`/monitoring/alerts/rules/${btn.dataset.id}`, {
              method: 'PUT',
              body: JSON.stringify(buildRulePayload(rule, { enabled }))
            });
          } else {
            await requestJSON(`/monitoring/alerts/rules/${btn.dataset.id}`, {
              method: 'PUT',
              body: JSON.stringify({ enabled })
            });
          }
          renderMonitoringRules();
        } catch (err) {
          openModal(t('操作失败'), err.message);
        }
      });
    });
    content.querySelectorAll('button[data-action="monitoring-rule-edit"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = items.find(rule => rule.id === btn.dataset.id);
        if (item) openMonitoringRuleModal(item);
      });
    });
    content.querySelectorAll('button[data-action="monitoring-rule-delete"]').forEach(btn => {
      btn.addEventListener('click', () => {
        openConfirmModal({
          title: t('删除'),
          message: t('确认删除该规则？'),
          confirmText: t('删除'),
          onConfirm: async () => {
            try {
              await requestJSON(`/monitoring/alerts/rules/${btn.dataset.id}`, { method: 'DELETE' });
              renderMonitoringRules();
            } catch (err) {
              openModal(t('删除失败'), err.message);
            }
          }
        });
      });
    });
    content.querySelectorAll('button[data-action="monitoring-rule-bind-one"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const rule = ruleMap[btn.dataset.id];
        if (rule) {
          openMonitoringRuleBindModal([rule], channels);
        }
      });
    });
    content.querySelectorAll('button[data-action="monitoring-rule-clear-channels-one"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const rule = ruleMap[btn.dataset.id];
        if (!rule) return;
        openConfirmModal({
          title: t('清空'),
          message: t('确认清空该规则的媒介绑定？'),
          confirmText: t('清空'),
          onConfirm: async () => {
            try {
              await requestJSON(`/monitoring/alerts/rules/${btn.dataset.id}`, {
                method: 'PUT',
                body: JSON.stringify(buildRulePayload(rule, { channel_ids: [] }))
              });
              renderMonitoringRules();
            } catch (err) {
              openModal(t('操作失败'), err.message);
            }
          }
        });
      });
    });
  } catch (err) {
    panel.innerHTML = `<div class="card">${t('加载失败')}: ${err.message}</div>`;
  }
}

async function openMonitoringRuleModal(rule = null) {
  const isEdit = !!rule;
  const channelResp = await fetchJSON('/monitoring/alerts/channels').catch(() => ({ items: [] }));
  const channels = channelResp.items || [];
  const selectedChannels = new Set(rule?.channel_ids || []);
  const channelOptions = channels.length
    ? channels.map(ch => `
        <label class="checkbox">
          <input type="checkbox" class="rule-channel" value="${ch.id}" ${selectedChannels.has(ch.id) ? 'checked' : ''} />
          ${escapeHTML(ch.name || ch.id)} (${escapeHTML(ch.type || '-')})
        </label>
      `).join('')
    : `<div class="kv-empty">${t('暂无数据')}</div>`;
  const templates = [
    { key: 'custom', name: t('自定义') },
    {
      key: 'node_cpu',
      name: t('节点 CPU 使用率 > 85%'),
      scope: 'node',
      severity: 'P2',
      for: '5m',
      expr: '100 - (avg(rate(node_cpu_seconds_total{mode="idle"}[5m])) * 100) > 85',
      labels: { team: 'platform', scope: 'node' },
      annotations: {
        summary: t('节点 CPU 使用率过高'),
        description: t('节点 {{ $labels.instance }} CPU 使用率持续 5m 超过 85%'),
        runbook_url: 'https://runbook.example.com/node-cpu'
      }
    },
    {
      key: 'node_mem',
      name: t('节点内存使用率 > 90%'),
      scope: 'node',
      severity: 'P2',
      for: '5m',
      expr: '100 * (1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) > 90',
      labels: { team: 'platform', scope: 'node' },
      annotations: {
        summary: t('节点内存使用率过高'),
        description: t('节点 {{ $labels.instance }} 内存使用率持续 5m 超过 90%'),
        runbook_url: 'https://runbook.example.com/node-memory'
      }
    },
    {
      key: 'pod_restarts',
      name: t('Pod 重启次数 > 3/5m'),
      scope: 'pod',
      severity: 'P1',
      for: '5m',
      expr: 'increase(kube_pod_container_status_restarts_total[5m]) > 3',
      labels: { team: 'platform', scope: 'pod' },
      annotations: {
        summary: t('Pod 重启次数过多'),
        description: t('Pod {{ $labels.pod }} 5 分钟内重启次数超过 3'),
        runbook_url: 'https://runbook.example.com/pod-restarts'
      }
    },
    {
      key: 'svc_5xx',
      name: t('服务 5xx 错误率 > 5%'),
      scope: 'service',
      severity: 'P1',
      for: '3m',
      expr: '100 * sum(rate(http_requests_total{status=~"5.."}[5m])) / sum(rate(http_requests_total[5m])) > 5',
      labels: { team: 'platform', scope: 'service' },
      annotations: {
        summary: t('服务 5xx 错误率过高'),
        description: t('服务 {{ $labels.service }} 5xx 错误率持续 3m 超过 5%'),
        runbook_url: 'https://runbook.example.com/service-5xx'
      }
    },
    {
      key: 'p95_latency',
      name: t('P95 延迟 > 0.8s'),
      scope: 'service',
      severity: 'P2',
      for: '5m',
      expr: 'histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket[5m])) by (le)) > 0.8',
      labels: { team: 'platform', scope: 'service' },
      annotations: {
        summary: t('P95 延迟过高'),
        description: t('服务 {{ $labels.service }} P95 延迟持续 5m 超过 0.8s'),
        runbook_url: 'https://runbook.example.com/service-latency'
      }
    }
  ];
  const body = `
    <form id="monitoring-rule-form">
      <div class="form-grid">
        <div class="form-row">
          <label>${t('模板')}</label>
          <select id="monitoring-rule-template">
            ${templates.map(item => `<option value="${item.key}">${item.name}</option>`).join('')}
          </select>
        </div>
        <div class="form-row">
          <label>${t('名称')}</label>
          <input id="monitoring-rule-name" type="text" value="${rule?.name || ''}" required />
        </div>
        <div class="form-row">
          <label>${t('范围')}</label>
          <select id="monitoring-rule-scope">
            <option value="cluster" ${rule?.scope === 'cluster' ? 'selected' : ''}>Cluster</option>
            <option value="node" ${rule?.scope === 'node' ? 'selected' : ''}>Node</option>
            <option value="service" ${rule?.scope === 'service' ? 'selected' : ''}>Service</option>
            <option value="pod" ${rule?.scope === 'pod' ? 'selected' : ''}>Pod</option>
            <option value="namespace" ${rule?.scope === 'namespace' ? 'selected' : ''}>Namespace</option>
            <option value="workload" ${rule?.scope === 'workload' ? 'selected' : ''}>Workload</option>
          </select>
        </div>
        <div class="form-row">
          <label>${t('命名空间')}</label>
          <input id="monitoring-rule-namespace" type="text" value="${rule?.namespace || ''}" placeholder="monitoring" />
        </div>
        <div class="form-row">
          <label>${t('严重级别')}</label>
          <select id="monitoring-rule-severity">
            <option value="P1" ${rule?.severity === 'P1' ? 'selected' : ''}>P1</option>
            <option value="P2" ${rule?.severity === 'P2' || !rule?.severity ? 'selected' : ''}>P2</option>
            <option value="P3" ${rule?.severity === 'P3' ? 'selected' : ''}>P3</option>
          </select>
        </div>
        <div class="form-row">
          <label>${t('持续时间')}</label>
          <input id="monitoring-rule-for" type="text" value="${rule?.for || '5m'}" placeholder="5m" />
        </div>
        <div class="form-row">
          <label>${t('表达式')}</label>
          <textarea id="monitoring-rule-expr" placeholder="PromQL">${rule?.expr || ''}</textarea>
        </div>
        <div class="form-row">
          <button class="button" type="button" id="monitoring-rule-check">${t('校验')}</button>
          <div id="monitoring-rule-preview" class="form-hint"></div>
        </div>
        <div class="form-row">
          <label>${t('标签')}</label>
          <input id="monitoring-rule-labels" type="text" value="${stringifyKeyValue(rule?.labels)}" placeholder="team=platform,service=api" />
        </div>
        <div class="form-row">
          <label>${t('注解')}</label>
          <input id="monitoring-rule-annotations" type="text" value="${stringifyKeyValue(rule?.annotations)}" placeholder="summary=...,runbook_url=..." />
        </div>
        <div class="form-row span-full">
          <label>${t('通知媒介')}</label>
          <div class="checkbox-list" id="monitoring-rule-channels">
            ${channelOptions}
          </div>
        </div>
        <div class="form-row checkbox-row">
          <label><input id="monitoring-rule-enabled" type="checkbox" ${rule?.enabled ? 'checked' : ''} /> ${t('启用')}</label>
        </div>
      </div>
      <div id="monitoring-rule-error" class="form-error hidden"></div>
      <div class="form-actions">
        <button class="button" type="button" id="monitoring-rule-cancel">${t('取消')}</button>
        <button class="button primary" type="submit">${t('保存')}</button>
      </div>
    </form>
  `;
  openModal(isEdit ? t('编辑规则') : t('新增规则'), body, true, null, '📌');
  const templateSelect = document.getElementById('monitoring-rule-template');
  if (templateSelect) {
    templateSelect.value = 'custom';
    templateSelect.addEventListener('change', () => {
      const selected = templates.find(item => item.key === templateSelect.value);
      if (!selected || selected.key === 'custom') return;
      document.getElementById('monitoring-rule-name').value = selected.name.replace(/（.*?）/g, '') || selected.name;
      document.getElementById('monitoring-rule-scope').value = selected.scope || 'cluster';
      document.getElementById('monitoring-rule-severity').value = selected.severity || 'P2';
      document.getElementById('monitoring-rule-for').value = selected.for || '5m';
      document.getElementById('monitoring-rule-expr').value = selected.expr || '';
      document.getElementById('monitoring-rule-labels').value = stringifyKeyValue(selected.labels);
      document.getElementById('monitoring-rule-annotations').value = stringifyKeyValue(selected.annotations);
    });
  }
  const checkBtn = document.getElementById('monitoring-rule-check');
  const previewEl = document.getElementById('monitoring-rule-preview');
  if (checkBtn && previewEl) {
    checkBtn.addEventListener('click', async () => {
      const expr = document.getElementById('monitoring-rule-expr').value.trim();
      if (!expr) {
        previewEl.textContent = t('表达式必填');
        return;
      }
      previewEl.textContent = `${t('加载中')}...`;
      try {
        const resp = await fetchJSON(`/monitoring/metrics?query=${encodeURIComponent(expr)}`);
        const resultType = resp?.data?.resultType || '-';
        const result = resp?.data?.result || [];
        const count = Array.isArray(result) ? result.length : 0;
        let sample = '';
        if (Array.isArray(result) && result.length > 0) {
          const first = result[0];
          if (first?.value?.length > 1) {
            sample = `${t('预览')}: ${first.value[1]}`;
          }
          if (first?.metric && Object.keys(first.metric).length > 0) {
            const labelText = Object.entries(first.metric).map(([k, v]) => `${k}=${v}`).join(', ');
            sample = sample ? `${sample} · ${labelText}` : labelText;
          }
        }
        previewEl.textContent = `${t('语法正确')} · ${t('结果类型')}: ${resultType} · ${t('序列数')}: ${count}${sample ? ` · ${sample}` : ''}`;
      } catch (err) {
        previewEl.textContent = `${t('语法错误')}: ${err.message}`;
      }
    });
  }
  document.getElementById('monitoring-rule-cancel').addEventListener('click', closeModal);
  const form = document.getElementById('monitoring-rule-form');
  const errorEl = document.getElementById('monitoring-rule-error');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.classList.add('hidden');
    const name = document.getElementById('monitoring-rule-name').value.trim();
    const expr = document.getElementById('monitoring-rule-expr').value.trim();
    if (!name) {
      errorEl.textContent = t('规则名称必填');
      errorEl.classList.remove('hidden');
      return;
    }
    if (!expr) {
      errorEl.textContent = t('表达式必填');
      errorEl.classList.remove('hidden');
      return;
    }
    const payload = {
      name,
      scope: document.getElementById('monitoring-rule-scope').value,
      namespace: document.getElementById('monitoring-rule-namespace').value.trim(),
      severity: document.getElementById('monitoring-rule-severity').value,
      for: document.getElementById('monitoring-rule-for').value.trim() || '5m',
      expr,
      labels: parseKeyValue(document.getElementById('monitoring-rule-labels').value),
      annotations: parseKeyValue(document.getElementById('monitoring-rule-annotations').value),
      channel_ids: Array.from(document.querySelectorAll('.rule-channel:checked')).map(input => input.value),
      enabled: document.getElementById('monitoring-rule-enabled').checked
    };
    try {
      if (isEdit) {
        await requestJSON(`/monitoring/alerts/rules/${rule.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await requestJSON('/monitoring/alerts/rules', { method: 'POST', body: JSON.stringify(payload) });
      }
      closeModal();
      renderMonitoringRules();
    } catch (err) {
      errorEl.textContent = err.message || t('保存失败');
      errorEl.classList.remove('hidden');
    }
  });
}

function buildRulePayload(rule, overrides = {}) {
  const labels = (rule && rule.labels !== undefined) ? rule.labels : null;
  const annotations = (rule && rule.annotations !== undefined) ? rule.annotations : null;
  const channelIds = (rule && rule.channel_ids !== undefined) ? rule.channel_ids : null;
  return {
    name: rule?.name || '',
    scope: rule?.scope || '',
    namespace: rule?.namespace || '',
    expr: rule?.expr || '',
    for: rule?.for || '',
    severity: rule?.severity || '',
    labels,
    annotations,
    channel_ids: channelIds,
    enabled: !!rule?.enabled,
    ...overrides
  };
}

function intersectChannelIds(rules) {
  if (!rules || rules.length === 0) return new Set();
  const first = new Set(rules[0].channel_ids || []);
  rules.slice(1).forEach(rule => {
    const next = new Set(rule.channel_ids || []);
    first.forEach(id => {
      if (!next.has(id)) first.delete(id);
    });
  });
  return first;
}

function openMonitoringRuleBindModal(rules, channels) {
  const common = intersectChannelIds(rules);
  const options = channels.length
    ? channels.map(ch => `
        <label class="checkbox">
          <input type="checkbox" class="rule-bind-channel" value="${ch.id}" ${common.has(ch.id) ? 'checked' : ''} />
          ${escapeHTML(ch.name || ch.id)} (${escapeHTML(ch.type || '-')})
        </label>
      `).join('')
    : `<div class="kv-empty">${t('暂无数据')}</div>`;
  const body = `
    <form id="monitoring-rule-bind-form">
      <div class="form-row span-full">
        <label>${t('通知媒介')}</label>
        <div class="checkbox-list">
          ${options}
        </div>
        <div class="form-hint">${t('应用到选中规则')}</div>
      </div>
      <div id="monitoring-rule-bind-error" class="form-error hidden"></div>
      <div class="form-actions">
        <button class="button" type="button" id="monitoring-rule-bind-cancel">${t('取消')}</button>
        <button class="button primary" type="submit">${t('保存')}</button>
      </div>
    </form>
  `;
  openModal(t('批量绑定媒介'), body, true, null, '🔗');
  document.getElementById('monitoring-rule-bind-cancel').addEventListener('click', closeModal);
  const form = document.getElementById('monitoring-rule-bind-form');
  const errorEl = document.getElementById('monitoring-rule-bind-error');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.classList.add('hidden');
    const channelIds = Array.from(document.querySelectorAll('.rule-bind-channel:checked')).map(input => input.value);
    try {
      await Promise.all(rules.map(rule => requestJSON(`/monitoring/alerts/rules/${rule.id}`, {
        method: 'PUT',
        body: JSON.stringify(buildRulePayload(rule, { channel_ids: channelIds }))
      })));
      closeModal();
      renderMonitoringRules();
    } catch (err) {
      errorEl.textContent = err.message || t('保存失败');
      errorEl.classList.remove('hidden');
    }
  });
}

function openMonitoringSilenceModal(fingerprint, labels) {
  const body = `
    <form id="monitoring-silence-form">
      <div class="form-row">
        <label>${t('静默时长(分钟)')}</label>
        <input id="monitoring-silence-duration" type="number" min="1" value="120" />
      </div>
      <div class="form-row">
        <label>${t('备注')}</label>
        <input id="monitoring-silence-comment" type="text" placeholder="Silenced by KubeVis" />
      </div>
      <div id="monitoring-silence-error" class="form-error hidden"></div>
      <div class="form-actions">
        <button class="button" type="button" id="monitoring-silence-cancel">${t('取消')}</button>
        <button class="button primary" type="submit">${t('确认')}</button>
      </div>
    </form>
  `;
  openModal(t('静默告警'), body, true, null, '🔕');
  document.getElementById('monitoring-silence-cancel').addEventListener('click', closeModal);
  const form = document.getElementById('monitoring-silence-form');
  const errorEl = document.getElementById('monitoring-silence-error');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.classList.add('hidden');
    const duration = Number.parseInt(document.getElementById('monitoring-silence-duration').value, 10) || 120;
    const comment = document.getElementById('monitoring-silence-comment').value.trim() || 'Silenced by KubeVis';
    try {
      await requestJSON(`/monitoring/alerts/${fingerprint}/silence`, {
        method: 'POST',
        body: JSON.stringify({ labels, duration_minutes: duration, comment })
      });
      closeModal();
      renderMonitoringAlerts();
    } catch (err) {
      errorEl.textContent = err.message || t('操作失败');
      errorEl.classList.remove('hidden');
    }
  });
}

function openMonitoringAssignModal(alert) {
  const body = `
    <form id="monitoring-assign-form">
      <div class="form-row">
        <label>${t('指派给')}</label>
        <input id="monitoring-assign-user" type="text" value="${alert.assigned_to || ''}" placeholder="user" />
      </div>
      <div class="form-row">
        <label>${t('备注')}</label>
        <input id="monitoring-assign-comment" type="text" placeholder="${t('备注内容')}" />
      </div>
      <div id="monitoring-assign-error" class="form-error hidden"></div>
      <div class="form-actions">
        <button class="button" type="button" id="monitoring-assign-cancel">${t('取消')}</button>
        <button class="button primary" type="submit">${t('保存')}</button>
      </div>
    </form>
  `;
  openModal(t('指派'), body, true, null, '🧭');
  document.getElementById('monitoring-assign-cancel').addEventListener('click', closeModal);
  const form = document.getElementById('monitoring-assign-form');
  const errorEl = document.getElementById('monitoring-assign-error');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.classList.add('hidden');
    const assignee = document.getElementById('monitoring-assign-user').value.trim();
    const comment = document.getElementById('monitoring-assign-comment').value.trim();
    if (!assignee) {
      errorEl.textContent = t('责任人必填');
      errorEl.classList.remove('hidden');
      return;
    }
    try {
      await requestJSON(`/monitoring/alerts/${alert.fingerprint}/assign`, {
        method: 'POST',
        body: JSON.stringify({ assignee, comment })
      });
      closeModal();
      renderMonitoringAlerts();
    } catch (err) {
      errorEl.textContent = err.message || t('操作失败');
      errorEl.classList.remove('hidden');
    }
  });
}

function openMonitoringNoteModal(alert) {
  const body = `
    <form id="monitoring-note-form">
      <div class="form-row">
        <label>${t('备注内容')}</label>
        <textarea id="monitoring-note-comment" placeholder="${t('备注内容')}"></textarea>
      </div>
      <div id="monitoring-note-error" class="form-error hidden"></div>
      <div class="form-actions">
        <button class="button" type="button" id="monitoring-note-cancel">${t('取消')}</button>
        <button class="button primary" type="submit">${t('保存')}</button>
      </div>
    </form>
  `;
  openModal(t('添加记录'), body, true, null, '📝');
  document.getElementById('monitoring-note-cancel').addEventListener('click', closeModal);
  const form = document.getElementById('monitoring-note-form');
  const errorEl = document.getElementById('monitoring-note-error');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.classList.add('hidden');
    const comment = document.getElementById('monitoring-note-comment').value.trim();
    if (!comment) {
      errorEl.textContent = t('备注内容必填');
      errorEl.classList.remove('hidden');
      return;
    }
    try {
      await requestJSON(`/monitoring/alerts/${alert.fingerprint}/note`, {
        method: 'POST',
        body: JSON.stringify({ comment })
      });
      closeModal();
      renderMonitoringAlerts();
    } catch (err) {
      errorEl.textContent = err.message || t('操作失败');
      errorEl.classList.remove('hidden');
    }
  });
}

async function openMonitoringAlertDetail(alert) {
  const labelsText = Object.entries(alert.labels || {}).map(([k, v]) => `${k}=${v}`).join(', ') || '-';
  const annotationsText = Object.entries(alert.annotations || {}).map(([k, v]) => `${k}=${v}`).join(', ') || '-';
  const runbook = alert.annotations?.runbook_url || alert.annotations?.runbook || '';
  const runbookSafe = runbook && (runbook.startsWith('http://') || runbook.startsWith('https://')) ? runbook : '';
  const runbookLink = runbookSafe ? `<a href="${runbookSafe}" target="_blank" rel="noopener noreferrer">${runbookSafe}</a>` : '-';
  const actions = (alert.actions || []).slice().sort((a, b) => new Date(b.at) - new Date(a.at));
  const actionLabel = (value) => {
    switch (value) {
      case 'ack':
        return t('确认');
      case 'resolve':
        return t('关闭');
      case 'silence':
        return t('静默');
      case 'assign':
        return t('指派');
      case 'note':
        return t('记录');
      default:
        return value || '-';
    }
  };
  const actionsHtml = actions.length
    ? actions.map(item => {
      const comment = item.comment ? ` · ${escapeHTML(item.comment)}` : '';
      return `<div>${formatDateTime(item.at)} · ${actionLabel(item.action)} · ${item.by || '-'}${comment}</div>`;
    }).join('')
    : `<div class="kv-empty">${t('暂无记录')}</div>`;

  const channelResp = await fetchJSON('/monitoring/alerts/channels').catch(() => ({ items: [] }));
  const channels = channelResp.items || [];
  const channelMap = {};
  channels.forEach(ch => { channelMap[ch.id] = ch.name || ch.id; });
  const channelLabel = (alert.labels || {}).kubevis_channels || '';
  const channelIds = channelLabel.split(',').map(item => item.trim()).filter(Boolean);
  const channelNames = channelIds.length
    ? channelIds.map(id => escapeHTML(channelMap[id] || id)).join(', ')
    : '-';
  const routeLines = channelIds.length
    ? channelIds.map(id => {
      const receiver = receiverNameForChannel(id);
      return `${escapeHTML(`kubevis_channels=~".*${id}.*"`)} → ${escapeHTML(receiver)}`;
    }).join('<br>')
    : '-';

  const body = `
    <div class="card">
      ${renderInfoList([
        ['告警', alert.name || '-'],
        ['严重级别', severityBadge(alert.severity || 'info')],
        ['状态', alertStatusBadge(alert.status || 'firing')],
        ['命中媒介', channelNames],
        ['路由规则', routeLines],
        ['开始时间', formatDateTime(alert.starts_at)],
        ['结束时间', formatDateTime(alert.ends_at)],
        ['责任人', alert.assigned_to || '-'],
        ['指派时间', alert.assigned_at ? formatDateTime(alert.assigned_at) : '-'],
        ['确认人', alert.acked_by || '-'],
        ['确认时间', alert.acked_at ? formatDateTime(alert.acked_at) : '-'],
        ['静默人', alert.silenced_by || '-'],
        ['静默时间', alert.silenced_at ? formatDateTime(alert.silenced_at) : '-'],
        ['静默到期', alert.silenced_until ? formatDateTime(alert.silenced_until) : '-'],
        ['关闭人', alert.closed_by || '-'],
        ['关闭时间', alert.closed_at ? formatDateTime(alert.closed_at) : '-'],
        ['指纹', alert.fingerprint || '-'],
        ['运行手册', runbookLink]
      ])}
    </div>
    <div class="card" style="margin-top:12px;">
      <h4>${t('标签')}</h4>
      <div>${labelsText}</div>
    </div>
    <div class="card" style="margin-top:12px;">
      <h4>${t('注解')}</h4>
      <div>${annotationsText}</div>
    </div>
    <div class="card" style="margin-top:12px;">
      <h4>${t('处理记录')}</h4>
      ${actionsHtml}
    </div>
  `;
  openModal(t('告警详情'), body, true);
}

function openGrafanaWithVars(vars = {}) {
  state.monitoring.grafanaVars = Object.assign({}, state.monitoring.grafanaVars || {}, vars);
  if (vars.namespace) {
    state.monitoring.namespace = vars.namespace;
  }
  navigateTo('monitoring', { tab: 'grafana' });
}

async function renderMonitoringServices() {
  const panel = document.getElementById('monitoring-panel');
  panel.innerHTML = `<div class="card">${t('加载中')}...</div>`;
  try {
    const namespacesResp = await fetchJSON('/namespaces');
    const namespaces = namespacesResp.items || [];
    if (!state.monitoring.namespace) {
      state.monitoring.namespace = namespaces[0] || 'default';
    }
    const ns = state.monitoring.namespace || 'default';
    const query = state.monitoring.serviceQuery || '';
    const view = state.monitoring.serviceView || 'pods';
    if (!state.monitoring.serviceCompare) {
      state.monitoring.serviceCompare = { enabled: false, service: '', metric: 'qps' };
    }
    const matchSelector = (selector, labels) => {
      if (!selector || Object.keys(selector).length === 0) return false;
      const podLabels = labels || {};
      return Object.entries(selector).every(([key, value]) => podLabels[key] === value);
    };
    const formatSelector = (selector) => {
      if (!selector || Object.keys(selector).length === 0) return '-';
      return Object.entries(selector).map(([key, value]) => `${key}=${value}`).join(', ');
    };

    const [podsResp, cpuVec, memVec, qpsRange, errRange, p95Range] = await Promise.all([
      fetchJSON(`/pods?namespace=${encodeURIComponent(ns)}&q=${encodeURIComponent(query)}`),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('sum(rate(container_cpu_usage_seconds_total{namespace=\"' + ns + '\",pod!=\"\"}[5m])) by (pod)')}`),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('sum(container_memory_working_set_bytes{namespace=\"' + ns + '\",pod!=\"\"}) by (pod)')}`),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('sum(rate(http_requests_total{namespace=\"' + ns + '\"}[5m]))')}&range=${encodeURIComponent(state.monitoring.range)}&step=60s`).catch(() => null),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('100 * sum(rate(http_requests_total{namespace=\"' + ns + '\",status=~\"5..\"}[5m])) / sum(rate(http_requests_total{namespace=\"' + ns + '\"}[5m]))')}&range=${encodeURIComponent(state.monitoring.range)}&step=60s`).catch(() => null),
      fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket{namespace=\"' + ns + '\"}[5m])) by (le))')}&range=${encodeURIComponent(state.monitoring.range)}&step=60s`).catch(() => null)
    ]);

    const pods = podsResp.items || [];
    const cpuMap = promVectorMap(cpuVec, 'pod');
    const memMap = promVectorMap(memVec, 'pod');
    const qpsPoints = qpsRange ? promRangePoints(qpsRange) : { values: [], times: [] };
    const errPoints = errRange ? promRangePoints(errRange) : { values: [], times: [] };
    const p95Points = p95Range ? promRangePoints(p95Range) : { values: [], times: [] };
    const qpsSeries = qpsPoints.values;
    const errSeries = errPoints.values;
    const p95Series = p95Points.values;

    let workloads = [];
    let workloadTypes = [];
    if (view === 'workloads') {
      const groups = {};
      pods.forEach(pod => {
        const kind = pod.owner_kind || 'Pod';
        const name = pod.owner_name || pod.name;
        const key = `${kind}/${name}`;
        if (!groups[key]) {
          groups[key] = {
            kind,
            name,
            pods: 0,
            ready: 0,
            total: 0,
            restarts: 0,
            cpu: 0,
            mem: 0,
            age: pod.age || '-'
          };
        }
        groups[key].pods += 1;
        groups[key].ready += pod.ready || 0;
        groups[key].total += pod.total || 0;
        groups[key].restarts += pod.restarts || 0;
        groups[key].cpu += cpuMap[pod.name] || 0;
        groups[key].mem += memMap[pod.name] || 0;
      });
      workloads = Object.values(groups);
      workloadTypes = Array.from(new Set(workloads.map(item => item.kind))).sort();
      if (state.monitoring.workloadType) {
        workloads = workloads.filter(item => item.kind === state.monitoring.workloadType);
      }
      if (query) {
        workloads = workloads.filter(item => item.name.includes(query));
      }
    }

    let services = [];
    let serviceQpsMap = {};
    let serviceErrMap = {};
    let serviceP95Map = {};
    let podQpsMap = {};
    let pod5xxMap = {};
    let podP95Map = {};
    let compareSeriesMap = {};
    let compareService = '';
    let compareMetric = state.monitoring.serviceCompare.metric || 'qps';
    if (view === 'services') {
      const [servicesResp, svcQpsVec, svcErrVec, svcP95Vec, podQpsVec, pod5xxVec, podP95Vec] = await Promise.all([
        fetchJSON(`/services?namespace=${encodeURIComponent(ns)}&q=${encodeURIComponent(query)}`),
        fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('sum(rate(http_requests_total{namespace=\"' + ns + '\"}[5m])) by (service)')}`).catch(() => null),
        fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('100 * sum(rate(http_requests_total{namespace=\"' + ns + '\",status=~\"5..\"}[5m])) by (service) / sum(rate(http_requests_total{namespace=\"' + ns + '\"}[5m])) by (service)')}`).catch(() => null),
        fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket{namespace=\"' + ns + '\"}[5m])) by (le, service))')}`).catch(() => null),
        fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('sum(rate(http_requests_total{namespace=\"' + ns + '\"}[5m])) by (pod, pod_name)')}`).catch(() => null),
        fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('sum(rate(http_requests_total{namespace=\"' + ns + '\",status=~\"5..\"}[5m])) by (pod, pod_name)')}`).catch(() => null),
        fetchJSON(`/monitoring/metrics?query=${encodeURIComponent('histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket{namespace=\"' + ns + '\"}[5m])) by (le, pod, pod_name))')}`).catch(() => null)
      ]);
      services = servicesResp.items || [];
      serviceQpsMap = promVectorMapByLabel(svcQpsVec, 'service');
      serviceErrMap = promVectorMapByLabel(svcErrVec, 'service');
      serviceP95Map = promVectorMapByLabel(svcP95Vec, 'service');
      podQpsMap = promVectorMapAny(podQpsVec, ['pod', 'pod_name']);
      pod5xxMap = promVectorMapAny(pod5xxVec, ['pod', 'pod_name']);
      podP95Map = promVectorMapAny(podP95Vec, ['pod', 'pod_name']);
      compareService = state.monitoring.serviceCompare.service || (services[0]?.name || '');
      if (!state.monitoring.serviceCompare.service && compareService) {
        state.monitoring.serviceCompare.service = compareService;
      }

      if (state.monitoring.serviceCompare.enabled) {
        if (compareService) {
          const target = services.find(svc => svc.name === compareService) || services[0];
          if (target) {
            const selector = target.selector || {};
            const matchedPods = pods.filter(pod => matchSelector(selector, pod.labels));
            const limitedPods = matchedPods.slice(0, 6);
            if (limitedPods.length > 0) {
              const podRegex = limitedPods.map(p => escapeRegex(p.name)).join('|');
              const range = state.monitoring.range || '1h';
              const step = '60s';
              let queryExpr = '';
              if (compareMetric === 'qps') {
                queryExpr = `sum(rate(http_requests_total{namespace="${ns}",pod=~"${podRegex}"}[5m])) by (pod, pod_name)`;
              } else if (compareMetric === '5xx') {
                queryExpr = `sum(rate(http_requests_total{namespace="${ns}",pod=~"${podRegex}",status=~"5.."}[5m])) by (pod, pod_name)`;
              } else if (compareMetric === 'p95') {
                queryExpr = `histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket{namespace="${ns}",pod=~"${podRegex}"}[5m])) by (le, pod, pod_name))`;
              } else if (compareMetric === 'cpu') {
                queryExpr = `sum(rate(container_cpu_usage_seconds_total{namespace="${ns}",pod=~"${podRegex}",pod!=""}[5m])) by (pod)`;
              } else if (compareMetric === 'memory') {
                queryExpr = `sum(container_memory_working_set_bytes{namespace="${ns}",pod=~"${podRegex}",pod!=""}) by (pod)`;
              }
              if (queryExpr) {
                const compareResp = await fetchJSON(`/monitoring/metrics?query=${encodeURIComponent(queryExpr)}&range=${encodeURIComponent(range)}&step=${step}`).catch(() => null);
                const seriesMap = promRangeSeriesMap(compareResp, ['pod', 'pod_name']);
                compareSeriesMap = {};
                limitedPods.forEach(pod => {
                  if (seriesMap[pod.name]) {
                    compareSeriesMap[pod.name] = seriesMap[pod.name];
                  }
                });
              }
            }
          }
        }
      }
    }

    const cards = `
      <div class="card-grid">
        <div class="card stat-card">
          <div class="stat-title">QPS</div>
          <div class="stat">${formatNumber(qpsSeries[qpsSeries.length - 1])}</div>
          ${renderSparkline(qpsSeries)}
        </div>
        <div class="card stat-card">
          <div class="stat-title">5xx</div>
          <div class="stat">${formatPercent(errSeries[errSeries.length - 1])}</div>
          ${renderSparkline(errSeries)}
        </div>
        <div class="card stat-card">
          <div class="stat-title">P95</div>
          <div class="stat">${formatNumber(p95Series[p95Series.length - 1])}s</div>
          ${renderSparkline(p95Series)}
        </div>
      </div>
    `;

    const trends = `
      <div class="card-grid" style="margin-top:16px;">
        <div class="card">
          <h4>QPS ${t('趋势')}</h4>
          ${renderLineChart(qpsSeries, { xLabel: t('时间'), yLabel: t('使用率'), timestamps: qpsPoints.times, formatY: formatNumber })}
        </div>
        <div class="card">
          <h4>5xx ${t('趋势')}</h4>
          ${renderLineChart(errSeries, { xLabel: t('时间'), yLabel: t('使用率'), timestamps: errPoints.times, formatY: formatPercent })}
        </div>
        <div class="card">
          <h4>P95 ${t('趋势')}</h4>
          ${renderLineChart(p95Series, { xLabel: t('时间'), yLabel: t('使用率'), timestamps: p95Points.times, formatY: formatNumber })}
        </div>
      </div>
    `;

    let table = '';
    let exportHeaders = [];
    let exportRows = [];
    if (view === 'services') {
      const rows = services.map(svc => {
        const selector = svc.selector || {};
        const matchedPods = pods.filter(pod => matchSelector(selector, pod.labels));
        const cpuSum = matchedPods.reduce((sum, pod) => sum + (cpuMap[pod.name] || 0), 0);
        const memSum = matchedPods.reduce((sum, pod) => sum + (memMap[pod.name] || 0), 0);
        const totalQps = matchedPods.reduce((sum, pod) => sum + (podQpsMap[pod.name] || 0), 0);
        const total5xx = matchedPods.reduce((sum, pod) => sum + (pod5xxMap[pod.name] || 0), 0);
        const podErr = totalQps > 0 ? (total5xx / totalQps) * 100 : null;
        const podP95 = matchedPods.reduce((max, pod) => Math.max(max, podP95Map[pod.name] || 0), 0);
        const qpsValue = Number.isFinite(serviceQpsMap[svc.name]) ? serviceQpsMap[svc.name] : (matchedPods.length ? totalQps : null);
        const errValue = Number.isFinite(serviceErrMap[svc.name]) ? serviceErrMap[svc.name] : podErr;
        const p95Value = Number.isFinite(serviceP95Map[svc.name]) ? serviceP95Map[svc.name] : (matchedPods.length ? podP95 : null);
        const p95Text = formatNumber(p95Value);
        const action = `<button class="button ghost" data-action="monitoring-service-detail" data-ns="${svc.namespace}" data-name="${svc.name}">${t('详情')}</button>`;
        return [
          iconCell('🔧', svc.name),
          svc.name,
          svc.type || '-',
          formatSelector(selector),
          matchedPods.length,
          formatCpuMilli(cpuSum),
          formatMemMi(memSum),
          formatNumber(qpsValue),
          formatPercent(errValue),
          p95Text === '-' ? '-' : `${p95Text}s`,
          svc.age || '-',
          action
        ];
      });
      exportHeaders = [t('名称'), t('类型'), t('选择器'), 'Pods', 'CPU', 'Memory', 'QPS', '5xx', 'P95', t('运行时长')];
      exportRows = services.map(svc => {
        const selector = svc.selector || {};
        const matchedPods = pods.filter(pod => matchSelector(selector, pod.labels));
        const cpuSum = matchedPods.reduce((sum, pod) => sum + (cpuMap[pod.name] || 0), 0);
        const memSum = matchedPods.reduce((sum, pod) => sum + (memMap[pod.name] || 0), 0);
        const totalQps = matchedPods.reduce((sum, pod) => sum + (podQpsMap[pod.name] || 0), 0);
        const total5xx = matchedPods.reduce((sum, pod) => sum + (pod5xxMap[pod.name] || 0), 0);
        const podErr = totalQps > 0 ? (total5xx / totalQps) * 100 : null;
        const podP95 = matchedPods.reduce((max, pod) => Math.max(max, podP95Map[pod.name] || 0), 0);
        const qpsValue = Number.isFinite(serviceQpsMap[svc.name]) ? serviceQpsMap[svc.name] : (matchedPods.length ? totalQps : null);
        const errValue = Number.isFinite(serviceErrMap[svc.name]) ? serviceErrMap[svc.name] : podErr;
        const p95Value = Number.isFinite(serviceP95Map[svc.name]) ? serviceP95Map[svc.name] : (matchedPods.length ? podP95 : null);
        const p95Text = formatNumber(p95Value);
        return [
          svc.name,
          svc.type || '-',
          formatSelector(selector),
          matchedPods.length,
          formatCpuMilli(cpuSum),
          formatMemMi(memSum),
          formatNumber(qpsValue),
          formatPercent(errValue),
          p95Text === '-' ? '-' : `${p95Text}s`,
          svc.age || '-'
        ];
      });
      table = rows.length
        ? renderTableWithIcons(['', t('名称'), t('类型'), t('选择器'), t('Pods'), 'CPU', 'Memory', 'QPS', '5xx', 'P95', t('运行时长'), t('操作')], rows)
        : `<div class="kv-empty">${t('暂无数据')}</div>`;
    } else if (view === 'workloads') {
      const rows = workloads.map(item => ([
        iconCell('🧩', item.name),
        item.kind,
        item.name,
        item.pods,
        `${item.ready}/${item.total}`,
        formatCpuMilli(item.cpu),
        formatMemMi(item.mem),
        item.restarts,
        item.age || '-'
      ]));
      table = rows.length
        ? renderTableWithIcons(['', t('类型'), t('名称'), 'Pods', t('就绪'), 'CPU', 'Memory', t('重启次数'), t('运行时长')], rows)
        : `<div class="kv-empty">${t('暂无数据')}</div>`;
      exportHeaders = [t('类型'), t('名称'), 'Pods', t('就绪'), 'CPU', 'Memory', t('重启次数'), t('运行时长')];
      exportRows = workloads.map(item => ([
        item.kind,
        item.name,
        item.pods,
        `${item.ready}/${item.total}`,
        formatCpuMilli(item.cpu),
        formatMemMi(item.mem),
        item.restarts,
        item.age || '-'
      ]));
    } else {
      const rows = pods.map(pod => [
        iconCell('📦', pod.name),
        pod.name,
        badge(pod.phase || 'Unknown'),
        formatCpuMilli(cpuMap[pod.name]),
        formatMemMi(memMap[pod.name]),
        pod.restarts || 0,
        pod.node || '-',
        pod.age || '-'
      ]);
      table = rows.length
        ? renderTableWithIcons(['', t('Pods'), t('状态'), 'CPU', 'Memory', t('重启次数'), t('节点'), t('运行时长')], rows)
        : `<div class="kv-empty">${t('暂无数据')}</div>`;
      exportHeaders = ['Pods', t('状态'), 'CPU', 'Memory', t('重启次数'), t('节点'), t('运行时长')];
      exportRows = pods.map(pod => ([
        pod.name,
        pod.phase || 'Unknown',
        formatCpuMilli(cpuMap[pod.name]),
        formatMemMi(memMap[pod.name]),
        pod.restarts || 0,
        pod.node || '-',
        pod.age || '-'
      ]));
    }

    const rangeOptions = ['15m', '1h', '6h', '24h'];
    const rangeSelect = rangeOptions.map(opt => `<option value="${opt}" ${state.monitoring.range === opt ? 'selected' : ''}>${opt}</option>`).join('');
    const nsOptions = namespaces.map(item => `<option value="${item}" ${item === ns ? 'selected' : ''}>${item}</option>`).join('');
    const viewOptions = [
      { value: 'services', label: t('服务') },
      { value: 'workloads', label: t('工作负载') },
      { value: 'pods', label: 'Pods' }
    ];
    const viewSelect = viewOptions.map(opt => `<option value="${opt.value}" ${opt.value === view ? 'selected' : ''}>${opt.label}</option>`).join('');
    const compareEnabled = state.monitoring.serviceCompare.enabled;
    const compareServiceSelect = view === 'services'
      ? `<label class="checkbox"><input id="monitoring-service-compare" type="checkbox" ${compareEnabled ? 'checked' : ''} /> ${t('对比视图')}</label>`
      : '';
    const compareServiceOptions = view === 'services'
      ? (services.map(svc => `<option value="${svc.name}" ${svc.name === compareService ? 'selected' : ''}>${svc.name}</option>`).join('') || `<option value="">${t('请选择服务')}</option>`)
      : '';
    const compareMetricOptions = view === 'services'
      ? [
        { value: 'qps', label: 'QPS' },
        { value: '5xx', label: '5xx' },
        { value: 'p95', label: 'P95' },
        { value: 'cpu', label: 'CPU' },
        { value: 'memory', label: 'Memory' }
      ].map(opt => `<option value="${opt.value}" ${opt.value === compareMetric ? 'selected' : ''}>${opt.label}</option>`).join('')
      : '';
    const workloadTypeOptions = view === 'workloads'
      ? [''].concat(workloadTypes).map(opt => `<option value="${opt}" ${state.monitoring.workloadType === opt ? 'selected' : ''}>${opt || t('全部')}</option>`).join('')
      : '';
    const toolbar = `
      <div class="toolbar">
        <select id="monitoring-service-namespace">${nsOptions}</select>
        <input id="monitoring-service-query" type="search" placeholder="${t('请输入名称关键词')}" value="${query}" />
        <select id="monitoring-service-view">${viewSelect}</select>
        <select id="monitoring-service-range">${rangeSelect}</select>
        ${view === 'workloads' ? `<select id="monitoring-workload-type">${workloadTypeOptions}</select>` : ''}
        ${compareServiceSelect}
        ${view === 'services' ? `<select id="monitoring-compare-service">${compareServiceOptions}</select>` : ''}
        ${view === 'services' ? `<select id="monitoring-compare-metric">${compareMetricOptions}</select>` : ''}
        <button class="button" id="monitoring-service-refresh">${t('刷新')}</button>
        <button class="button" id="monitoring-service-export-csv">${t('导出 CSV')}</button>
        ${compareEnabled && view === 'services' ? `<button class="button" id="monitoring-service-export-png">${t('导出 PNG')}</button>` : ''}
      </div>
    `;
    const tableTitle = view === 'services' ? t('服务') : (view === 'workloads' ? t('工作负载') : t('Pods'));
    const compareCard = (view === 'services' && compareEnabled)
      ? `<div class="card" style="margin-top:16px;"><h4>${t('对比视图')} · ${compareMetric.toUpperCase()} · ${compareService || '-'}</h4>${renderMultiSparkline(compareSeriesMap, { id: 'service-compare-chart' })}</div>`
      : '';
    panel.innerHTML = `${toolbar}${cards}${trends}${compareCard}<div class="card" style="margin-top:16px;"><h4>${tableTitle}</h4>${table}</div>`;

    document.getElementById('monitoring-service-namespace').addEventListener('change', (e) => {
      state.monitoring.namespace = e.target.value;
      renderMonitoringServices();
    });
    document.getElementById('monitoring-service-query').addEventListener('input', (e) => {
      state.monitoring.serviceQuery = e.target.value;
    });
    document.getElementById('monitoring-service-view').addEventListener('change', (e) => {
      state.monitoring.serviceView = e.target.value;
      renderMonitoringServices();
    });
    const workloadTypeEl = document.getElementById('monitoring-workload-type');
    if (workloadTypeEl) {
      workloadTypeEl.addEventListener('change', (e) => {
        state.monitoring.workloadType = e.target.value;
        renderMonitoringServices();
      });
    }
    const compareToggle = document.getElementById('monitoring-service-compare');
    if (compareToggle) {
      compareToggle.addEventListener('change', (e) => {
        state.monitoring.serviceCompare.enabled = e.target.checked;
        renderMonitoringServices();
      });
    }
    const compareServiceEl = document.getElementById('monitoring-compare-service');
    if (compareServiceEl) {
      compareServiceEl.addEventListener('change', (e) => {
        state.monitoring.serviceCompare.service = e.target.value;
        renderMonitoringServices();
      });
    }
    const compareMetricEl = document.getElementById('monitoring-compare-metric');
    if (compareMetricEl) {
      compareMetricEl.addEventListener('change', (e) => {
        state.monitoring.serviceCompare.metric = e.target.value;
        renderMonitoringServices();
      });
    }
    document.getElementById('monitoring-service-range').addEventListener('change', (e) => {
      state.monitoring.range = e.target.value;
      renderMonitoringServices();
    });
    document.getElementById('monitoring-service-refresh').addEventListener('click', () => {
      renderMonitoringServices();
    });
    document.getElementById('monitoring-service-export-csv').addEventListener('click', () => {
      const filename = `monitoring-${view}-${ns}.csv`;
      downloadCSV(filename, exportHeaders, exportRows);
    });
    const exportPngBtn = document.getElementById('monitoring-service-export-png');
    if (exportPngBtn) {
      exportPngBtn.addEventListener('click', () => {
        const name = compareService ? `${compareService}-${compareMetric}.png` : `compare-${compareMetric}.png`;
        exportSvgToPng('service-compare-chart', name);
      });
    }
    panel.querySelectorAll('button[data-action="monitoring-service-detail"]').forEach(btn => {
      btn.addEventListener('click', () => {
        openServiceDetail(btn.dataset.ns, btn.dataset.name);
      });
    });
  } catch (err) {
    if ((err.message || '').includes('prometheus source not configured')) {
      panel.innerHTML = `<div class="card">${t('未配置 Prometheus 数据源')}</div>`;
      return;
    }
    panel.innerHTML = `<div class="card">${t('加载失败')}: ${err.message}</div>`;
  }
}

function openMonitoringCustomPanelModal(panel = null) {
  const isEdit = !!panel;
  const ranges = ['15m', '1h', '6h', '24h', '7d'];
  const defaultRange = panel?.range || state.monitoring.range || '1h';
  openModal(isEdit ? t('编辑面板') : t('新增面板'), `
    <form id="monitoring-custom-form">
      <div class="form-grid">
        <div class="form-row">
          <label>${t('面板名称')}</label>
          <input id="custom-panel-name" type="text" value="${panel?.name || ''}" placeholder="CPU 使用率" required />
        </div>
        <div class="form-row span-full">
          <label>${t('查询语句')}</label>
          <input id="custom-panel-query" type="text" value="${panel?.query || ''}" placeholder="sum(rate(container_cpu_usage_seconds_total[5m]))" required />
        </div>
        <div class="form-row">
          <label>${t('时间范围')}</label>
          <select id="custom-panel-range">
            ${ranges.map(opt => `<option value="${opt}" ${opt === defaultRange ? 'selected' : ''}>${opt}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-actions">
        <button class="button" type="button" id="custom-panel-cancel">${t('取消')}</button>
        <button class="button primary" type="submit">${t('保存')}</button>
      </div>
    </form>
  `, true, null, '📈', t('自定义面板'));

  document.getElementById('custom-panel-cancel').addEventListener('click', closeModal);
  const form = document.getElementById('monitoring-custom-form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = (document.getElementById('custom-panel-name').value || '').trim();
    const query = (document.getElementById('custom-panel-query').value || '').trim();
    const range = document.getElementById('custom-panel-range').value || '1h';
    if (!name || !query) {
      openModal(t('保存失败'), t('名称必填'));
      return;
    }
    const panels = state.monitoring.customPanels && state.monitoring.customPanels.length
      ? state.monitoring.customPanels
      : loadCustomPanels();
    if (isEdit) {
      const idx = panels.findIndex(p => p.id === panel.id);
      if (idx >= 0) {
        panels[idx] = { ...panels[idx], name, query, range };
      }
    } else {
      panels.push({
        id: `panel-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
        name,
        query,
        range
      });
    }
    state.monitoring.customPanels = panels;
    saveCustomPanels(panels);
    closeModal();
    renderMonitoringCustom();
  });
}

async function renderMonitoringCustom() {
  const panel = document.getElementById('monitoring-panel');
  panel.innerHTML = `<div class="card">${t('加载中')}...</div>`;
  const panels = (state.monitoring.customPanels && state.monitoring.customPanels.length)
    ? state.monitoring.customPanels
    : loadCustomPanels();
  state.monitoring.customPanels = panels;
  const toolbar = `
    <div class="toolbar">
      <button class="button primary" id="monitoring-custom-add">${t('新增面板')}</button>
    </div>
  `;
  if (!panels.length) {
    panel.innerHTML = `${toolbar}<div class="card">${t('暂无面板')}</div>`;
    const addBtn = document.getElementById('monitoring-custom-add');
    if (addBtn) addBtn.addEventListener('click', () => openMonitoringCustomPanelModal());
    return;
  }

  const queries = panels.map(p => {
    const range = p.range || state.monitoring.range || '1h';
    return fetchJSON(`/monitoring/metrics?query=${encodeURIComponent(p.query)}&range=${encodeURIComponent(range)}&step=60s`).catch(() => null);
  });
  const results = await Promise.all(queries);
  const cards = panels.map((p, idx) => {
    const series = results[idx] ? promRangeValues(results[idx]) : [];
    const latest = series.length ? series[series.length - 1] : null;
    const header = `
      <div class="stat-header">
        <div>
          <div class="stat-title">${escapeHTML(p.name)}</div>
          <div class="mono">${escapeHTML(p.query)}</div>
        </div>
        ${buildActionMenu([
          { label: t('编辑'), action: 'custom-edit', attrs: { id: p.id } },
          { label: t('删除'), action: 'custom-delete', attrs: { id: p.id } }
        ])}
      </div>
    `;
    const value = latest === null ? '-' : formatNumber(latest);
    return `
      <div class="card">
        ${header}
        <div class="stat" style="margin-top:6px;">${value}</div>
        ${renderLineChart(series, { xLabel: t('时间'), yLabel: t('使用率') })}
      </div>
    `;
  }).join('');

  panel.innerHTML = `${toolbar}<div class="card-grid" style="margin-top:12px;">${cards}</div>`;
  const addBtn = document.getElementById('monitoring-custom-add');
  if (addBtn) addBtn.addEventListener('click', () => openMonitoringCustomPanelModal());
  panel.querySelectorAll('button[data-action="custom-edit"]').forEach(btn => {
    btn.addEventListener('click', () => {
      const panelItem = panels.find(p => p.id === btn.dataset.id);
      if (panelItem) openMonitoringCustomPanelModal(panelItem);
    });
  });
  panel.querySelectorAll('button[data-action="custom-delete"]').forEach(btn => {
    btn.addEventListener('click', () => {
      const panelItem = panels.find(p => p.id === btn.dataset.id);
      if (panelItem && !confirm(`${t('确认删除')} ${panelItem.name} ?`)) return;
      const next = panels.filter(p => p.id !== btn.dataset.id);
      state.monitoring.customPanels = next;
      saveCustomPanels(next);
      renderMonitoringCustom();
    });
  });
}

async function renderMonitoringChannels() {
  const panel = document.getElementById('monitoring-panel');
  panel.innerHTML = `<div class="card">${t('加载中')}...</div>`;
  try {
    const data = await fetchJSON('/monitoring/alerts/channels');
    const items = data.items || [];
    const rows = items.map(item => {
      const actionItems = [
        ...(state.role === 'admin' ? [
          { label: t('测试'), action: 'monitoring-channel-test', attrs: { id: item.id } },
          { label: t('编辑'), action: 'monitoring-channel-edit', attrs: { id: item.id } },
          { label: t('删除'), action: 'monitoring-channel-delete', attrs: { id: item.id } }
        ] : [])
      ];
      const actions = actionItems.length ? buildActionMenu(actionItems) : '-';
      const target = channelTargetLabel(item);
      return [
        iconCell('📨', item.type),
        item.name,
        item.type,
        target,
        item.enabled ? badge('Ready', t('启用')) : badge('Unknown', t('禁用')),
        item.last_test_at ? formatDateTime(item.last_test_at) : '-',
        item.updated_at ? formatDateTime(item.updated_at) : '-',
        actions
      ];
    });
    const toolbar = `
      <div class="toolbar">
        ${state.role === 'admin' ? `<button class="button primary" id="monitoring-channel-add">${t('新增媒介')}</button>` : ''}
        ${state.role === 'admin' ? `<button class="button" id="monitoring-channel-export">${t('导出 Alertmanager 配置')}</button>` : ''}
      </div>
    `;
    const table = rows.length
      ? renderTableWithIcons(['', t('名称'), t('类型'), t('目标/收件人'), t('状态'), t('最近测试'), t('更新时间'), t('操作')], rows)
      : `<div class="kv-empty">${t('暂无数据')}</div>`;
    panel.innerHTML = `${toolbar}<div class="card">${table}</div>`;
    if (state.role === 'admin') {
      const addBtn = document.getElementById('monitoring-channel-add');
      if (addBtn) addBtn.addEventListener('click', () => openMonitoringChannelModal());
      const exportBtn = document.getElementById('monitoring-channel-export');
      if (exportBtn) exportBtn.addEventListener('click', async () => {
        try {
          const resp = await request('/monitoring/alerts/channels/export');
          if (!resp.ok) throw new Error(await resp.text());
          const text = await resp.text();
          downloadText('alertmanager-kubevis.yaml', text);
        } catch (err) {
          openModal(t('操作失败'), err.message || t('请求失败'));
        }
      });
    }
    content.querySelectorAll('button[data-action="monitoring-channel-test"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const item = items.find(ch => ch.id === btn.dataset.id);
        if (item) openMonitoringChannelTestModal(item);
      });
    });
    content.querySelectorAll('button[data-action="monitoring-channel-edit"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = items.find(ch => ch.id === btn.dataset.id);
        if (item) openMonitoringChannelModal(item);
      });
    });
    content.querySelectorAll('button[data-action="monitoring-channel-delete"]').forEach(btn => {
      btn.addEventListener('click', () => {
        openConfirmModal({
          title: t('删除'),
          message: t('确认删除该媒介？'),
          confirmText: t('删除'),
          onConfirm: async () => {
            try {
              await requestJSON(`/monitoring/alerts/channels/${btn.dataset.id}`, { method: 'DELETE' });
              renderMonitoringChannels();
            } catch (err) {
              openModal(t('删除失败'), err.message);
            }
          }
        });
      });
    });
  } catch (err) {
    panel.innerHTML = `<div class="card">${t('加载失败')}: ${err.message}</div>`;
  }
}

function channelFieldTemplate(type) {
  if (type === 'email') {
    return [
      { key: 'smtp_host', label: 'SMTP Host' },
      { key: 'smtp_port', label: 'SMTP Port' },
      { key: 'username', label: 'Username' },
      { key: 'password', label: 'Password', secret: true },
      { key: 'from', label: 'From' },
      { key: 'to', label: t('收件人') },
      { key: 'tls', label: 'TLS', checkbox: true }
    ];
  }
  if (type === 'webhook') {
    return [
      { key: 'url', label: 'URL' },
      { key: 'method', label: 'Method' },
      { key: 'header', label: 'Header' },
      { key: 'template', label: 'Template' }
    ];
  }
  if (type === 'im') {
    return [
      { key: 'webhook_url', label: 'Webhook URL' },
      { key: 'secret', label: 'Secret', secret: true },
      { key: 'mentions', label: '@' },
      { key: 'template', label: 'Template' }
    ];
  }
  if (type === 'sms') {
    return [
      { key: 'provider', label: 'Provider' },
      { key: 'api_url', label: 'API URL' },
      { key: 'api_key', label: 'API Key', secret: true },
      { key: 'api_secret', label: 'API Secret', secret: true },
      { key: 'sign', label: 'Sign' },
      { key: 'template_id', label: 'Template ID' },
      { key: 'receivers', label: t('收件人') }
    ];
  }
  return [];
}

function maskValue(value) {
  if (!value) return '-';
  const raw = String(value);
  if (raw.length <= 12) return raw;
  return `${raw.slice(0, 6)}...${raw.slice(-4)}`;
}

function channelTargetLabel(channel) {
  const config = channel?.config || {};
  let value = '';
  if (channel?.type === 'email') {
    value = config.to || config.from || '';
  } else if (channel?.type === 'webhook') {
    value = config.url || '';
  } else if (channel?.type === 'im') {
    value = config.webhook_url || config.url || '';
  } else if (channel?.type === 'sms') {
    value = config.receivers || config.to || '';
  }
  return escapeHTML(maskValue(value));
}

function openMonitoringChannelTestModal(channel) {
  const type = channel?.type || '';
  let label = t('测试目标');
  let placeholder = '';
  if (type === 'email') {
    label = t('测试收件人');
    placeholder = 'user@example.com';
  } else if (type === 'webhook') {
    label = t('测试目标');
    placeholder = 'https://hooks.example.com/...';
  } else if (type === 'im') {
    label = t('测试群/Webhook');
    placeholder = 'https://hooks.example.com/...';
  } else if (type === 'sms') {
    label = t('测试收件人');
    placeholder = '13800000000';
  }
  const body = `
    <form id="monitoring-channel-test-form">
      <div class="form-grid">
        <div class="form-row">
          <label>${label}</label>
          <input id="monitoring-channel-test-target" type="text" placeholder="${placeholder}" />
          <div class="form-hint">${t('可留空使用默认配置')}</div>
        </div>
      </div>
      <div id="monitoring-channel-test-error" class="form-error hidden"></div>
      <div class="form-actions">
        <button class="button" type="button" id="monitoring-channel-test-cancel">${t('取消')}</button>
        <button class="button primary" type="submit">${t('发送测试')}</button>
      </div>
    </form>
  `;
  openModal(t('测试发送'), body, true, null, '🧪');
  document.getElementById('monitoring-channel-test-cancel').addEventListener('click', closeModal);
  const form = document.getElementById('monitoring-channel-test-form');
  const errorEl = document.getElementById('monitoring-channel-test-error');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.classList.add('hidden');
    const target = (document.getElementById('monitoring-channel-test-target').value || '').trim();
    try {
      const payload = target ? { target } : {};
      await requestJSON(`/monitoring/alerts/channels/${channel.id}/test`, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      closeModal();
      renderMonitoringChannels();
    } catch (err) {
      errorEl.textContent = err.message || t('操作失败');
      errorEl.classList.remove('hidden');
    }
  });
}

function openMonitoringChannelModal(channel = null) {
  const isEdit = !!channel;
  const type = channel?.type || 'email';
  const secretKeys = channel?.secret_keys || [];
  const buildFields = (selectedType) => {
    const fields = channelFieldTemplate(selectedType);
    return fields.map(field => {
      const value = channel?.config?.[field.key] || '';
      const hasSecret = secretKeys.includes(field.key);
      if (field.checkbox) {
        const checked = value === 'true' ? 'checked' : '';
        return `
          <div class="form-row checkbox-row">
            <label><input type="checkbox" data-key="${field.key}" ${checked} /> ${field.label}</label>
          </div>
        `;
      }
      const inputType = field.secret ? 'password' : 'text';
      const placeholder = field.secret && hasSecret ? t('已设置') : '';
      return `
        <div class="form-row">
          <label>${field.label}</label>
          <input type="${inputType}" data-key="${field.key}" value="${field.secret ? '' : value}" placeholder="${placeholder}" />
        </div>
      `;
    }).join('');
  };

  const body = `
    <form id="monitoring-channel-form">
      <div class="form-grid">
        <div class="form-row">
          <label>${t('名称')}</label>
          <input id="monitoring-channel-name" type="text" value="${channel?.name || ''}" required />
        </div>
        <div class="form-row">
          <label>${t('媒介类型')}</label>
          <select id="monitoring-channel-type">
            <option value="email" ${type === 'email' ? 'selected' : ''}>Email</option>
            <option value="webhook" ${type === 'webhook' ? 'selected' : ''}>Webhook</option>
            <option value="im" ${type === 'im' ? 'selected' : ''}>IM</option>
            <option value="sms" ${type === 'sms' ? 'selected' : ''}>SMS</option>
          </select>
        </div>
        <div class="form-row checkbox-row">
          <label><input id="monitoring-channel-enabled" type="checkbox" ${channel?.enabled ? 'checked' : ''} /> ${t('启用')}</label>
        </div>
      </div>
      <div id="monitoring-channel-fields">${buildFields(type)}</div>
      <div id="monitoring-channel-error" class="form-error hidden"></div>
      <div class="form-actions">
        <button class="button" type="button" id="monitoring-channel-cancel">${t('取消')}</button>
        <button class="button primary" type="submit">${t('保存')}</button>
      </div>
    </form>
  `;
  openModal(isEdit ? t('编辑媒介') : t('新增媒介'), body, true, null, '📨');

  const typeSelect = document.getElementById('monitoring-channel-type');
  const fieldsContainer = document.getElementById('monitoring-channel-fields');
  typeSelect.addEventListener('change', () => {
    fieldsContainer.innerHTML = buildFields(typeSelect.value);
  });
  document.getElementById('monitoring-channel-cancel').addEventListener('click', closeModal);
  const form = document.getElementById('monitoring-channel-form');
  const errorEl = document.getElementById('monitoring-channel-error');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.classList.add('hidden');
    const name = document.getElementById('monitoring-channel-name').value.trim();
    const channelType = typeSelect.value;
    if (!name) {
      errorEl.textContent = t('名称必填');
      errorEl.classList.remove('hidden');
      return;
    }
    const config = {};
    fieldsContainer.querySelectorAll('[data-key]').forEach(input => {
      const key = input.dataset.key;
      if (input.type === 'checkbox') {
        config[key] = input.checked ? 'true' : 'false';
      } else {
        config[key] = input.value.trim();
      }
    });
    const payload = {
      name,
      type: channelType,
      enabled: document.getElementById('monitoring-channel-enabled').checked,
      config
    };
    try {
      if (isEdit) {
        await requestJSON(`/monitoring/alerts/channels/${channel.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await requestJSON('/monitoring/alerts/channels', { method: 'POST', body: JSON.stringify(payload) });
      }
      closeModal();
      renderMonitoringChannels();
    } catch (err) {
      errorEl.textContent = err.message || t('保存失败');
      errorEl.classList.remove('hidden');
    }
  });
}

async function renderUsers() {
  if (state.role !== 'admin') {
    renderSection(t('用户管理'), `<div class="card">${t('仅管理员可查看与管理用户。')}</div>`);
    return;
  }
  renderSection(t('用户管理'), `<div class="card">${t('加载中...')}</div>`);
  let users = [];
  try {
    const data = await requestJSON('/users');
    users = data.items || [];
  } catch (err) {
    renderSection(t('用户管理'), `<div class="card">${t('加载失败')}: ${err.message}</div>`);
    return;
  }
  const rows = users.map(record => [
    iconCell('👤', 'User'),
    record.name,
    badge(record.role === 'admin' ? 'Admin' : 'Readonly'),
    buildActionMenu([
      { label: t('编辑权限'), action: 'user-edit', attrs: { name: record.name } },
      { label: t('删除'), action: 'user-delete', attrs: { name: record.name } }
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
    btn.addEventListener('click', () => {
      const name = btn.dataset.name;
      const record = users.find(item => item.name === name);
      openUserEditForm(name, record);
    });
  });
  content.querySelectorAll('button[data-action="user-delete"]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const name = btn.dataset.name;
      if (name === 'admin') {
        openModal(t('无法删除'), t('admin 用户不可删除'));
        return;
      }
      if (!confirm(`${t('确认删除用户')} ${name} ?`)) return;
      try {
        await requestJSON(`/users/${name}`, { method: 'DELETE' });
        renderUsers();
      } catch (err) {
        openModal(t('删除失败'), err.message || t('删除失败'));
      }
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
  if (view === 'monitoring') return renderMonitoring();
  if (view === 'helm') return renderHelm();
  if (view === 'users') return renderUsers();
}

async function loadAppVersion() {
  try {
    const resp = await fetch('/version.json');
    if (!resp.ok) return;
    const text = await resp.text();
    try {
      const data = JSON.parse(text);
      state.version = data.version || data.app_version || data.build || data.tag || '';
      if (!state.version && typeof data === 'string') {
        state.version = data;
      }
    } catch {
      state.version = text.trim();
    }
  } catch {
    // ignore version fetch failures
  }
}

window.addEventListener('DOMContentLoaded', async () => {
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
  await verifySession();
  if (!authState.token) {
    return;
  }
  loadAppVersion();
  state.role = authState.role || state.role;
  const roleSelect = document.getElementById('role-select');
  if (roleSelect) {
    roleSelect.value = state.role;
    roleSelect.disabled = true;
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
    logoutBtn.addEventListener('click', async () => {
      try {
        await requestJSON('/auth/logout', { method: 'POST' });
      } catch (err) {
        // ignore logout failures
      }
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
    btn.addEventListener('click', () => navigateTo(btn.dataset.view));
  });
  const initialRoute = routeFromLocation();
  applyRouteState(initialRoute);
  window.history.replaceState(initialRoute, '', buildRoute(initialRoute.view, initialRoute.tab));
  window.addEventListener('popstate', () => {
    const nextRoute = routeFromLocation();
    applyRouteState(nextRoute);
    renderView(nextRoute.view);
  });
  renderView(state.view);
});
