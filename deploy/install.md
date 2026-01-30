• 下面给你 Docker 和 K8s 的具体命令（直接可用），按你的需求列清楚了。

  Docker 部署（本地使用宿主机 kubeconfig）

  # 构建镜像
  docker build -t kubevis:latest .

  # 运行（挂载宿主机 kubeconfig）
  docker run --rm -p 8080:8080 \
    -e KUBEVIS_KUBECONFIG=/kube/config \
    -v $HOME/.kube/config:/kube/config:ro \
    kubevis:latest

  访问：

  http://localhost:8080

  ———

  K8s 部署（集群内模式）

  kubectl apply -f deploy/kubevis.yaml
  kubectl -n kubevis port-forward svc/kubevis 8080:80

  访问：

  http://localhost:8080

  ———

  如果你要用自定义镜像（私有仓库）

  # 构建并打 tag
  docker build -t registry.example.com/kubevis:latest .

  # 推送
  docker push registry.example.com/kubevis:latest

  然后把 deploy/kubevis.yaml 里的 image: kubevis:latest 改成你的镜像地址：

  image: registry.example.com/kubevis:latest

  ———

  可选：用 kubeconfig Secret（集群内不建议，除非必须）

  kubectl -n kubevis create secret generic kubevis-kubeconfig \
    --from-file=config=/path/to/kubeconfig

  再在 deploy/kubevis.yaml 里：

  - 取消 KUBEVIS_KUBECONFIG 注释，并设置路径
  - 取消 kubeconfig 的 volume/volumeMount 注释
  - 把 KUBEVIS_IN_CLUSTER 改为 "false"

  需要我帮你把 deploy/kubevis.yaml 直接改成你实际的镜像地址/域名吗？


