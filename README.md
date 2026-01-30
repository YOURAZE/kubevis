# KubeVis (MVP)

基于 `/data/k8s/k8s.md` 的需求实现的 Kubernetes 可视化管理平台 MVP。

## 目录结构
- `cmd/kubevis/main.go`：服务入口
- `internal/server`：API 路由与处理器
- `internal/k8s`：K8s 客户端初始化
- `internal/audit`：操作审计日志
- `web/`：前端静态页面（HTML/CSS/JS）
- `logs/`：运行期日志目录（默认写入审计日志）

## 功能覆盖（MVP）
- 仪表盘：资源数量、CPU/内存使用、24h 警告事件、异常 Pod
- 节点管理：列表、详情、Cordon/Uncordon/Drain、标签/污点修改
- 工作负载：Deployment 列表、创建、扩缩容、镜像更新
- Pod：列表、详情、日志（支持 tail / follow）
- Service/Ingress：列表
- ConfigMap/Secret：基础查看
- Helm：仓库管理、Chart 搜索、Release 安装/升级/回滚/卸载（已接入 Helm SDK）
- Helm 本地库：支持上传 Chart、在线编辑文件、保存新版本并部署
- 监控：Metrics Server/Prometheus 指标（已集成 metrics.k8s.io）

## 运行方式
1) 准备 kubeconfig（本地开发）或在集群内运行

```bash
# 本地开发（默认使用 ~/.kube/config）
export KUBEVIS_ADDR=:8080
export KUBEVIS_STATIC_DIR=./web
export KUBEVIS_AUDIT_LOG=./logs/audit.jsonl

# 如果想强制指定 kubeconfig
export KUBEVIS_KUBECONFIG=/path/to/kubeconfig

# 启动

go run ./cmd/kubevis
```

2) 浏览器打开：`http://localhost:8080`

## Docker 运行
```bash
# 构建镜像
docker build -t kubevis:latest .

# 本地运行（使用宿主机 kubeconfig）
docker run --rm -p 8080:8080 \
  -e KUBEVIS_KUBECONFIG=/kube/config \
  -v $HOME/.kube/config:/kube/config:ro \
  kubevis:latest
```

## Kubernetes 部署
```bash
kubectl apply -f deploy/kubevis.yaml
kubectl -n kubevis port-forward svc/kubevis 8080:80
```

## 权限与审计
- 通过请求头进行最小化的角色区分：
  - `X-Role: admin` 可执行管理操作（如 cordon、drain、创建/更新等）
  - 默认 `readonly`
- 审计日志写入 `logs/audit.jsonl`，包含操作人、时间、IP、动作、资源等。

## Pod Exec WebSocket 协议（简化）
- 连接：`/api/pods/{ns}/{name}/exec?container=...&command=sh&command=-c&command=...`
- 发送：`{"type":"stdin","data":"ls\\n"}` 或 `{"type":"resize","rows":30,"cols":120}`
- 接收：`{"type":"stdout","data":"..."}` / `{"type":"stderr","data":"..."}`

## 配置说明
- `KUBEVIS_ADDR`：监听地址（默认 `:8080`）
- `KUBEVIS_STATIC_DIR`：静态文件目录（默认 `./web`）
- `KUBEVIS_KUBECONFIG`：外部 kubeconfig 路径（可选）
- `KUBEVIS_IN_CLUSTER`：集群内模式（`true`/`false`）
- `KUBEVIS_AUDIT_LOG`：审计日志路径（默认 `./logs/audit.jsonl`）
- `KUBEVIS_HELM_REPO_FILE`：Helm 仓库配置文件（默认 `./helm/repositories.yaml`）
- `KUBEVIS_HELM_CACHE`：Helm 缓存目录（默认 `./helm/cache`）
- `KUBEVIS_HELM_CHARTS_DIR`：本地 Chart 存储目录（默认 `./helm/charts`）

## 已知限制
- Helm SDK 已接入，但依赖集群权限与网络可访问仓库；失败时请检查仓库可达性与 RBAC。
- Pod Exec Web 终端接口已提供 WebSocket 代理，但前端未集成终端组件（可用自定义客户端接入）。
- RBAC 仅做 admin/readonly 简化判断。
- 监控依赖 Metrics Server，未集成 Prometheus 高级指标。
# kubevis
