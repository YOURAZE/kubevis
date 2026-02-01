# KubeVis CI/CD 流水线产品需求（Tekton + ArgoCD）

## 1. 背景与目标
当前代码仓库包含：
- 后端：Go 服务（`/cmd`, `/internal`）
- 前端：静态页面（`/web`）
- 构建脚本：`build.sh`
- 镜像：`Dockerfile` 多阶段构建
- 部署清单：`kubevis-nodeport.yaml`

目标：基于已部署的 Tekton + ArgoCD，设计一套 CI/CD 流水线，实现**自动构建、镜像推送、GitOps 更新、自动发布**，并支持多环境可控发布。

## 2. 范围与非目标
### 范围
- Git 触发 CI（构建、镜像、推送、产物记录）
- GitOps 触发 CD（ArgoCD 同步）
- 标准化镜像命名与版本规则
- 质量门禁（基本校验）

### 非目标
- 复杂 E2E 测试（当前仓库无测试体系）
- 多仓库依赖编排
- 多集群复杂拓扑（先支持单集群，多环境）

## 3. 角色与权限
- **开发者**：提交代码触发流水线
- **运维/发布管理员**：管理 ArgoCD 应用、发布策略
- **系统管理员**：维护 Tekton 资源、镜像仓库凭证

## 4. 环境与约束
- CI：Tekton Pipeline + Triggers
- CD：ArgoCD（GitOps）
- 镜像仓库：阿里云 ACR（示例：`registry.cn-hangzhou.aliyuncs.com/jason-base-image/kubevis`）
- 构建方式：优先 Tekton 内部 `buildah/kaniko`；允许调用现有 `build.sh`（需要 Docker-in-Docker 权限）

## 5. 流水线目标流程
```
Git 提交/合并
  -> Tekton Trigger
    -> 拉取源码
    -> 静态检查/校验（可选）
    -> 构建镜像
    -> 推送镜像
    -> 更新部署清单（GitOps）
    -> ArgoCD 自动同步/手动审批同步
```

## 6. 版本策略
- 镜像 Tag：`YYYYMMDDHHmm`（例如 `202601302215`）
- 每次构建必须产生一个唯一 Tag
- 在部署清单中写入完整镜像地址与 Tag

## 7. CI（Tekton）需求
### 7.1 触发条件
- `main` 分支 push/merge
- 可扩展支持 tag 发布（如 `release/*`）

### 7.2 Pipeline 任务清单
1. **Checkout**
   - 拉取仓库代码
2. **Validate（可选）**
   - `go mod tidy` / `go vet` / 基础 lint（无测试可跳过）
3. **Build Image**
   - 使用 Dockerfile 构建
   - 产物镜像名：`registry.cn-hangzhou.aliyuncs.com/jason-base-image/kubevis:${TAG}`
4. **Push Image**
   - 推送镜像到 ACR
5. **Update GitOps Manifest**
   - 更新 `kubevis-nodeport.yaml` 中镜像 tag
   - 提交并推送到 GitOps 分支（如 `deploy` 或 `main`）

### 7.3 关键输入参数
- `GIT_REVISION`
- `IMAGE_REPO`
- `IMAGE_TAG`
- `GITOPS_BRANCH`
- `DEPLOY_FILE`（默认 `kubevis-nodeport.yaml`）

### 7.4 输出产物
- 镜像 digest
- 构建日志
- GitOps 提交记录

### 7.5 失败策略
- 构建失败：终止流程
- 推送失败：终止流程
- GitOps 更新失败：终止流程并提示回滚策略

## 8. CD（ArgoCD）需求
### 8.1 同步策略
- **默认自动同步**：GitOps 变更立即触发同步
- **可选手动审批**：生产环境需人工批准

### 8.2 多环境
- dev / staging / prod
- 使用不同 ArgoCD Application 或不同命名空间
- 镜像 tag 可以分支区分（例：`dev-*`, `stg-*`）

### 8.3 回滚策略
- 回滚到上一版本 Git 提交
- 或在 ArgoCD UI 中选择历史 revision

## 9. 安全与凭证
- Tekton 中使用 `Secret` 保存 ACR 登录信息
- GitOps 提交需要 `Git Token`（建议使用机器人账号）
- ArgoCD 保持只读与审批分离

## 10. 监控与可观测性
- Tekton PipelineRun 状态可视化
- 构建失败告警（Webhook/钉钉/企业微信）
- ArgoCD 应用健康状态可视化

## 11. Tekton 资源设计（示例）
- `Pipeline`：`kubevis-build-release`
- `Task`：
  - `git-clone`
  - `go-validate`（可选）
  - `build-image`（kaniko/buildah）
  - `gitops-update`
- `TriggerTemplate` + `TriggerBinding` + `EventListener`

## 12. 验收标准
- 推送代码后 1 次触发，成功生成镜像并推送
- `kubevis-nodeport.yaml` 中镜像 tag 自动更新
- ArgoCD 成功同步并发布到目标命名空间
- 失败时有明确错误日志

## 13. 后续可扩展
- 添加单元测试、E2E 测试阶段
- 引入 SCA/漏洞扫描
- 产物签名与 SBOM

