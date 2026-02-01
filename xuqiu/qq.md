• 下面按两类回答你：功能还没实现的 + 需要你在环境里配置的。你告诉我是问哪一类，我就继续做。

  A. 目前还没实现/未覆盖的功能（PRD 里但代码里还没有）

  - 服务器监控：磁盘/网络/I/O 相关图表、节点告警数、存储使用率等更完整指标。
  - 服务监控：工作负载类型筛选、对比视图（多 Pod 曲线叠加）、图表导出 PNG/CSV。
  - 告警规则：PromQL 语法校验/预览、批量启停、规则分类视图。
  - 告警处理：按严重级别/状态/服务/命名空间过滤搜索（当前只有列表）。
  - Grafana：从节点/服务详情页一键跳转到指定 Dashboard/面板；iframe 走后端代理（避免跨域/鉴权问题）。
  - 告警媒介：与 Alertmanager 路由/Receiver 配置联动（当前是本地配置 + 测试发送）。

  B. 需要你“配置好”的模块（环境侧）

  - 监控数据源：Prometheus / Grafana / Alertmanager 必须在“数据源配置”里填好并检测通过，否则对应页面会显示“未配置”。
  - Grafana：需要开启 allow_embedding=true，并配置 API Key（至少读权限）。
  - PrometheusRule：如果你的规则要落在非 monitoring 命名空间，需设置环境变量 KUBEVIS_MONITORING_RULES_NAMESPACE。
  - kube‑prometheus 必须可被 KubeVis 后端访问（网络连通/鉴权）。

  你想让我继续做 A 哪一项？直接给编号即可，比如：

  1. 服务监控：对比视图 + 导出
  2. 告警规则：语法校验 + 预览 + 批量
  3. Grafana：详情页跳转 + 代理
  4. 告警管理：搜索过滤功能

 请问希望优先实现哪个功能？我可以协助开始具体模块的开发。

• A：目前未实现/未覆盖的功能清单

  1. 服务器监控

  - 磁盘/网络/I/O 图表
  - 存储使用率、压力节点、节点告警数

  2. 服务监控

  - 工作负载类型筛选
  - 对比视图（同服务多 Pod 曲线叠加）
  - 图表导出 PNG/CSV

  3. 告警规则

  - PromQL 语法校验/预览
  - 批量启用/禁用
  - 规则分类视图

  4. 告警管理

  - 过滤/搜索（严重级别、状态、服务、命名空间）

  5. Grafana

  - 从节点/服务详情页一键跳转到指定 Dashboard/面板
  - iframe 走后端代理（统一鉴权/跨域）

  6. 告警媒介

  - 与 Alertmanager Receiver/Route 联动配置（当前仅本地配置+测试发送）

  你要我先做哪一项？直接回编号即可（比如：2 或 4）。


› Run /review on my current changes

  53% context left · ? for shortcut
