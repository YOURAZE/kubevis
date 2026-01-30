# KubeVis 部署说明

## 目录内容
- `kubevis.yaml`：包含 Namespace、ServiceAccount、PVC、RBAC、Deployment、Service、Ingress。

## 快速部署（集群内模式）
```bash
kubectl apply -f deploy/kubevis.yaml
kubectl -n kubevis port-forward svc/kubevis 8080:80
```
浏览器访问：`http://localhost:8080`

## 使用自定义镜像
编辑 `deploy/kubevis.yaml`：
- 找到 `image: kubevis:latest` 替换为你的镜像仓库地址。
- 如私有仓库需配置 `imagePullSecrets`。

## Ingress 配置
`deploy/kubevis.yaml` 已包含 Ingress 示例：
- 修改 `host: kubevis.example.com` 为你的域名。
- 如需 HTTPS，取消 `tls` 注释并配置证书 Secret。
- 如使用其他 Ingress Controller，请替换 `ingressClassName`。

## PVC 持久化
`deploy/kubevis.yaml` 已包含两个 PVC：
- `kubevis-logs`：审计日志
- `kubevis-helm`：Helm 仓库与缓存
如集群没有默认 StorageClass，请手动指定 `storageClassName`。

## 可选：使用 kubeconfig Secret
通常集群内访问不需要 kubeconfig。若必须使用 kubeconfig：
```bash
kubectl -n kubevis create secret generic kubevis-kubeconfig --from-file=config=/path/to/kubeconfig
```
然后在 `deploy/kubevis.yaml` 中：
- 取消 `KUBEVIS_KUBECONFIG` 的注释并设置路径
- 取消 `kubevis-kubeconfig` 的 volume/volumeMount 注释
- 将 `KUBEVIS_IN_CLUSTER` 改为 `"false"`

## 常用检查
```bash
kubectl -n kubevis get pods
kubectl -n kubevis logs deploy/kubevis
kubectl -n kubevis get ingress
```

## 生产环境建议
- **最小权限**：按需收敛 `ClusterRole`，只开放需要的资源与动词。
- **资源限制**：给容器加 `resources.requests/limits`，避免资源争用。
- **镜像安全**：使用私有镜像仓库与签名验证，配置 `imagePullSecrets`。
- **审计日志持久化**：PVC 建议绑定高可用存储（如 Ceph/Rook/云盘）。
- **高可用**：`replicas` ≥ 2，并配置 `PodDisruptionBudget`。
- **网络安全**：在 Ingress 上启用 HTTPS 与 WAF/RateLimit。
- **监控告警**：接入 Prometheus + Grafana，对错误率和延迟告警。
