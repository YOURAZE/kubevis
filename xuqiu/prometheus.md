# KubeVis Prometheus 集成产品需求文档（PRD）

版本：v1.0  
日期：2026-01-30  
适用范围：`/data/k8s/web` 当前前端（纯 HTML/CSS/JS） + 现有 Go 后端  

---

## 1. 背景与目标
当前平台监控主要依赖 Metrics Server，缺少对 **Prometheus 指标、Grafana 图表、Alertmanager 告警体系** 的深度支持，导致以下问题：
- 指标粒度不够（缺少应用级、服务级、业务级指标）
- 告警规则难配置、告警处理缺闭环
- 图表展示分散，无法与业务资源直接联动

目标：在现有前端体系中新增 **Prometheus 监控与告警模块**，覆盖服务器监控、服务监控、告警阈值配置、告警处理、Grafana 绘图展示、告警媒介配置，并提供可落地的 UI 设计方案。

---

## 2. 范围与非目标
### 2.1 范围
- Prometheus 数据源接入与可用性校验
- 服务器/集群级监控（Node/Cluster）
- 服务/工作负载监控（Namespace/Workload/Pod）
- 告警阈值配置（规则模板 + 自定义）
- 告警处理（告警列表、确认、静默、分派、关闭）
- Grafana 图表展示（内嵌/跳转）
- 告警媒介配置（邮件、Webhook、IM/短信）

### 2.2 非目标
- 不在本次 PRD 中实现 Prometheus/Grafana/Alertmanager 的安装部署（可在运维侧完成）
- 不覆盖复杂的多租户 RBAC 体系（沿用当前 admin/readonly）
- 不做业务级 APM 深度分析（如 Trace 级别）

### 2.3 kube-prometheus 前置条件清单（对接层面）
- 集群中已部署 kube-prometheus（含 Prometheus/Alertmanager/Grafana）
- 暴露访问方式：Service/Ingress/NodePort 任选其一，并提供访问 URL
- Grafana 已启用嵌入：`allow_embedding=true`
- Grafana 已创建 API Key（至少具备读取 Dashboard 权限）
- Prometheus/Alertmanager 访问需认证时，提供认证方式与凭据
- 网络连通：KubeVis 后端可访问上述组件地址

---

## 3. 用户角色
- 运维工程师：配置数据源、告警规则、处理告警
- 开发人员：查看服务性能、定位问题
- 主管/架构师：整体趋势与 SLA 监控

---

## 4. 信息架构（导航与模块）
新增左侧导航项：**“监控与告警”**（`view = monitoring`）

一级导航结构：
- 监控概览
- 服务器监控
- 服务监控
- 告警管理
- 告警媒介
- Grafana
- 数据源配置

建议在顶部工具栏提供：时间范围选择、刷新间隔、数据源切换。

### 4.1 导航文案与页面命名规则（前端实现建议）
为保持与当前单页结构一致，采用 `view = monitoring` + 二级 Tab/子路由方式。
推荐子视图 key 与文案如下：
- `monitoring_overview`：监控概览
- `monitoring_nodes`：服务器监控
- `monitoring_services`：服务监控
- `monitoring_alerts`：告警管理
- `monitoring_channels`：告警媒介
- `monitoring_grafana`：Grafana
- `monitoring_sources`：数据源配置

页面命名规则（用于模块函数/DOM id/样式前缀）：
- 模块函数：`renderMonitoringOverview()` / `renderMonitoringNodes()` / ...
- DOM 区块：`#monitoring-overview` / `#monitoring-nodes` / ...
- 样式前缀：`.kv-monitoring-*`

---

## 5. 功能需求

### 5.1 数据源配置（Prometheus/Grafana/Alertmanager）
**目标**：统一管理三个系统的连接信息并校验。

字段：
- Prometheus：URL、认证方式（无/Basic/Bearer Token）、TLS 校验、请求超时
- Grafana：URL、API Key、组织 ID
- Alertmanager：URL、认证方式、TLS 校验

能力：
- 保存/编辑/删除配置
- 一键“连通性检测”（返回版本、状态码、当前用户）
- 默认配置标识（供全站使用）

**前端表现**：
- 表格 + 编辑弹窗
- 状态 Badge：`可用/不可用/未知`

表单校验与安全：
- URL 必填，支持 `http/https`，保存前做格式校验
- 认证信息输入后仅展示掩码（`****`），保存后不可回显明文
- 连通性检测失败提示原因：`401/403/Timeout/Network/Error`
- 默认配置为全局唯一（切换需二次确认）

---

### 5.2 服务器监控（Node/Cluster）
**目标**：展示服务器/集群资源趋势与健康度。

页面结构：
- 顶部指标卡：
  - 集群 CPU 使用率、内存使用率、存储使用率
  - 节点在线数/总数、压力节点数
- 趋势图：
  - CPU 使用率（折线）
  - 内存使用率（折线）
  - 网络流量（接收/发送）
  - 磁盘 I/O
- 节点列表：
  - 节点名称、Ready 状态、CPU/内存利用率、磁盘利用率、最近告警数

交互：
- 时间范围：15m/1h/6h/24h/7d
- 图表 hover 提示当前点位值
- 点击节点进入“节点详情页”（复用现有节点详情弹窗/页面）

---

### 5.3 服务监控（Namespace/Workload/Pod）
**目标**：提供应用层指标与调用层指标。

页面结构：
- 过滤区：命名空间 / 工作负载类型 / 服务名称
- 指标卡：
  - QPS / Error Rate / P95 延迟 / CPU / 内存
- 图表：
  - 请求量曲线、错误率曲线、延迟分位数曲线
  - 资源使用曲线（CPU/内存）
- Pod 级视图：
  - Pod 列表：CPU/内存/重启次数/最近告警
  - 点击进入 Pod 详情图表（关联现有 Pod 详情）

交互：
- 支持“对比视图”（同一服务的多 Pod 曲线叠加）
- 允许导出图表为 PNG/CSV

---

### 5.4 告警阈值配置（规则管理）
**目标**：可视化管理 Prometheus Alert Rules。

功能：
- 规则列表：名称、表达式、严重级别、持续时间、状态
- 规则模板：CPU/内存/磁盘/重启/延迟/错误率
- 自定义规则：PromQL 编辑 + 语法提示
- 规则分类：集群级 / 节点级 / 服务级 / Pod 级

关键字段（建议 UI 表单）：
- 规则名称
- 规则范围（Cluster/Namespace/Workload/Pod）
- 阈值与单位
- 持续时间（for）
- 严重级别（P1/P2/P3）
- 标签（team、service、env）
- 描述模板（支持变量）

交互：
- 规则校验：语法检测与预览结果
- 批量启用/禁用

规则模板（建议内置）：
- 节点 CPU 使用率 > 85% 持续 5m（P2）
- 节点内存使用率 > 90% 持续 5m（P2）
- Pod 重启次数 > 3/5m（P1）
- 服务 5xx 错误率 > 5% 持续 3m（P1）
- P95 延迟 > 800ms 持续 5m（P2）

---

### 5.5 告警处理（Alert Center）
**目标**：提供告警闭环处理。

功能：
- 告警列表：实时刷新（默认 30s）
- 过滤与搜索：级别/状态/服务/命名空间
- 告警详情：
  - 当前状态、首次/最近触发时间
  - 告警标签与注释
  - 关联资源（节点/Pod/服务）跳转
- 操作：
  - 确认（ACK）
  - 静默（Mute/ Silence）
  - 分派（指派责任人）
  - 关闭（Resolve）

建议支持 Runbook 链接：
- 规则配置中设置 `runbook_url`，详情页显示“处理手册”。

告警状态流转（前端显示）：
- `Firing`（触发中）→ `Acked`（已确认）→ `Resolved`（已恢复）
- `Firing` → `Silenced`（静默中，指定时长后自动解除）
- `Resolved` 可手动关闭归档（保持可追溯）

---

### 5.6 Grafana 绘图展示
**目标**：统一展示 Grafana Dashboard 并与资源联动。

能力：
- Dashboard 列表（按文件夹/标签筛选）
- Dashboard 预览（**嵌入 iframe**，默认不跳转新窗口）
- 与 KubeVis 资源联动：
  - 从节点/服务详情直接跳转到相应 Grafana 面板
  - URL 参数携带 `namespace`、`pod`、`node` 等变量

前端设计：
- Grafana 页顶栏：Dashboard 选择器 + 时间范围 + 刷新频率
- 主区域嵌入图表

嵌入要求（前后端配合）：
- Grafana 需开启 `allow_embedding` 或等效配置
- 建议通过后端代理统一鉴权与跨域处理（避免浏览器被 CORS/CSRF 阻挡）
- iframe 安全策略：限制允许域名、禁止第三方脚本注入

变量映射（示例）：
- `var-namespace`、`var-pod`、`var-node` 与 KubeVis 过滤条件保持一致
- 时间范围通过 URL 参数同步（`from`/`to`）

---

### 5.7 告警媒介配置（Alert Channels）
**目标**：配置告警发送媒介，映射 Alertmanager Receivers。

支持媒介：
- 邮件（SMTP/企业邮箱）
- Webhook（通用）
- IM：钉钉/企业微信/飞书
- 短信（第三方平台）

功能：
- 媒介列表：名称、类型、启用状态
- 媒介详情：配置字段、模板、签名
- 测试发送：输入测试收件人/群组
- 关联规则：规则与媒介绑定

---

## 6. 前端 UI 设计（基于当前代码结构）

### 6.1 视觉风格
遵循 `xuqiu/qianduan.md` 中的设计系统：
- 卡片化布局、浅色背景、统一表格风格
- 图表区域使用 `Card + 标题 + 操作区` 形式
- 告警级别使用 Badge 颜色（P1 红 / P2 橙 / P3 蓝）

### 6.2 页面布局示意
**监控概览**（Monitoring Overview）：
- 顶部 4~6 指标卡（CPU/内存/错误率/延迟）
- 中间 2~3 张核心趋势图
- 底部告警列表（最近 24h）

**服务器监控**：
- 左侧筛选（集群/节点）
- 右侧图表（CPU/内存/网络/磁盘）
- 下方节点表格

**服务监控**：
- 顶部筛选条（命名空间/服务/Pod）
- 指标卡 + 图表区
- Pod 列表 + 详情弹窗

**告警管理**：
- 表格 + 侧边详情面板（抽屉式）
- 操作区：确认/静默/关闭

**告警媒介**：
- 卡片列表 + 编辑弹窗

**Grafana**：
- Dashboard 选择器 + iframe 展示区

### 6.3 交互规范
- 所有图表支持：时间范围、刷新间隔、悬浮 tooltip
- 告警状态：`Firing/Resolved/Silenced/Acked`
- 表格操作在右侧，常用按钮不超过 3 个

### 6.4 原型页签/组件拆分清单（与字段清单同步）
**监控概览**：
- 页签：概览 / 近 24h 告警
- 组件：指标卡组、趋势图卡片、告警列表表格、时间范围选择器
- 字段同步：指标卡字段、告警列表表格列（见 7.1）

**服务器监控**：
- 页签：节点总览 / 节点详情
- 组件：筛选条、节点表格、节点详情弹窗（基础信息卡 + 图表卡）
- 字段同步：节点表格列、节点详情字段（见 7.2）

**服务监控**：
- 页签：服务总览 / Pod 视图 / 对比视图
- 组件：筛选条、指标卡组、服务列表表格、Pod 表格、对比折线图
- 字段同步：服务/工作负载列表列、Pod 列表列（见 7.3）

**告警管理**：
- 页签：告警列表 / 告警详情
- 组件：告警表格、筛选条、详情抽屉（状态/标签/处理记录）
- 字段同步：告警列表表格列、告警详情字段（见 7.4）

**告警媒介**：
- 页签：媒介列表 / 媒介编辑
- 组件：媒介卡片或表格、编辑弹窗、测试发送区
- 字段同步：媒介列表列、媒介表单字段（见 7.5）

**Grafana**：
- 页签：Dashboard 列表 / Dashboard 预览
- 组件：列表表格、筛选器、iframe 图表容器
- 字段同步：Dashboard 列表列、展示页字段（见 7.6）

**数据源配置**：
- 页签：数据源列表 / 数据源编辑
- 组件：表格、编辑弹窗、连通性检测按钮
- 字段同步：数据源列表列、编辑表单字段（见 7.7）

---

## 7. 页面级字段清单/表格列定义

### 7.1 监控概览
指标卡字段：
- 集群 CPU 使用率、内存使用率、存储使用率
- 节点在线数/总数、压力节点数、24h 告警数
- 5xx 错误率、P95 延迟（若服务侧已采集）

告警列表表格列：
- 告警名称、级别、状态、关联资源、命名空间
- 首次触发时间、最近触发时间、持续时长、处理人、操作

### 7.2 服务器监控
筛选字段：
- 集群、节点、状态、时间范围

节点表格列：
- 节点名称、状态、角色、CPU 使用率、内存使用率、磁盘使用率
- 网络接收/发送、近 24h 告警数、操作

节点详情（弹窗/详情页）字段：
- 基础信息：IP、OS、内核、运行时、Kubelet 版本
- 图表：CPU/内存/网络/磁盘 I/O

### 7.3 服务监控
筛选字段：
- 命名空间、工作负载类型、工作负载/服务名、Pod、时间范围

服务/工作负载列表列：
- 名称、类型、命名空间、副本数、CPU/内存使用率
- QPS、错误率、P95 延迟、状态、操作

Pod 列表列：
- Pod 名称、状态、CPU/内存、重启次数、节点
- 运行时长、最近告警、操作

### 7.4 告警管理
告警列表表格列：
- 告警名称、级别、状态、触发次数
- 关联资源、命名空间、首次触发、最近触发、持续时长、责任人、操作

告警详情字段：
- 规则名称、当前状态、labels、annotations、runbook_url
- 触发/恢复时间、静默信息、最近处理记录

### 7.5 告警媒介
媒介列表表格列：
- 名称、类型、目标/收件人、启用状态、最近测试时间、更新时间、操作

表单字段（按类型）：
- 邮件：SMTP 地址、端口、用户名、密码、发件人、收件人、TLS
- Webhook：URL、方法、Header、自定义模板
- IM：Webhook 地址、密钥/签名、@人/群设置
- 短信：平台、账号、签名、模板 ID、接收人

### 7.6 Grafana
Dashboard 列表表格列：
- 名称、文件夹、标签、更新时间、操作

展示页字段：
- Dashboard 选择器、时间范围、刷新频率、变量过滤（namespace/pod/node）

### 7.7 数据源配置
数据源列表表格列：
- 名称、类型、URL、状态、默认、最近检测时间、操作

编辑表单字段：
- URL、认证方式、认证信息、TLS 校验、请求超时
- 默认配置开关、备注

---

## 8. 数据与接口需求（建议）

> 后端可根据现有 Go 项目结构扩展 `/api/monitoring/*`。

### 8.1 数据源管理
- `GET /api/monitoring/sources`
- `POST /api/monitoring/sources`
- `PUT /api/monitoring/sources/{id}`
- `DELETE /api/monitoring/sources/{id}`
- `POST /api/monitoring/sources/{id}/check`

返回字段建议：
- `id`、`type`、`name`、`url`、`status`、`last_checked_at`、`is_default`

### 8.2 监控数据
- `GET /api/monitoring/metrics?query=...&range=...`
- `GET /api/monitoring/nodes/summary`
- `GET /api/monitoring/services/summary`

### 8.3 告警规则与处理
- `GET /api/monitoring/alerts/rules`
- `POST /api/monitoring/alerts/rules`
- `PUT /api/monitoring/alerts/rules/{id}`
- `DELETE /api/monitoring/alerts/rules/{id}`

- `GET /api/monitoring/alerts/active`
- `POST /api/monitoring/alerts/{id}/ack`
- `POST /api/monitoring/alerts/{id}/silence`
- `POST /api/monitoring/alerts/{id}/resolve`

规则字段建议：
- `id`、`name`、`expr`、`severity`、`for`、`labels`、`annotations`、`enabled`

告警字段建议：
- `id`、`status`、`starts_at`、`ends_at`、`labels`、`annotations`、`fingerprint`

### 8.4 告警媒介
- `GET /api/monitoring/alerts/channels`
- `POST /api/monitoring/alerts/channels`
- `PUT /api/monitoring/alerts/channels/{id}`

媒介字段建议：
- `id`、`name`、`type`、`config`、`enabled`、`last_test_at`

### 8.5 Grafana
- `GET /api/monitoring/grafana/dashboards`
- `GET /api/monitoring/grafana/dashboards/{uid}`

---

## 9. 指标与告警模板（示例）

### 9.1 节点 CPU 使用率
```
1 - avg(rate(node_cpu_seconds_total{mode="idle"}[5m])) by (instance)
```

### 9.2 内存使用率
```
1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)
```

### 9.3 Pod 重启次数
```
increase(kube_pod_container_status_restarts_total[5m])
```

### 9.4 服务错误率
```
(sum(rate(http_requests_total{status=~"5.."}[5m])) / sum(rate(http_requests_total[5m])))
```

---

## 10. 前端空状态与错误处理
- 无数据源：引导卡片 + “新增数据源”按钮
- 数据源不可用：红色提示条 + 重试入口
- 图表加载失败：占位错误提示 + “重试”按钮
- 告警列表为空：展示“暂无告警”状态

---

## 11. 权限与审计
- `admin`：可配置数据源、告警规则、告警媒介、执行告警处理动作
- `readonly`：只读监控与告警列表
- 所有告警操作写入审计日志（人、时间、动作、对象）

---

## 12. 非功能性要求
- 图表加载时间 < 2s（单图）
- 默认刷新间隔 30s，可自定义
- 查询失败需返回明确错误提示和重试入口

---

## 13. 交付物与验收标准
**交付物**：
- 监控与告警模块前端页面（HTML/CSS/JS）
- 数据源、告警规则、告警媒介配置页
- Grafana Dashboard 展示页
- UI 设计落地说明

**验收标准**：
- 可接入 Prometheus/Grafana/Alertmanager 并显示状态
- 服务器与服务监控指标可在前端呈现
- 告警规则可创建、启用/禁用、触发后展示在告警中心
- 告警媒介可配置并测试发送
- Grafana 图表可在前端嵌入/跳转并与资源联动

---

## 14. 迭代计划（建议）
1. 接入数据源管理 + 服务器监控
2. 服务监控 + Grafana 展示
3. 告警规则配置 + 告警中心
4. 告警媒介配置 + 处理闭环
