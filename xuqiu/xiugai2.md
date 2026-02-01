需要整改的问题：
1.图标
在/data/k8s/picture目录下我放了一些图标，请将这些图标插入到web界面的左侧功能栏对应的功能
图标在左侧右边为文字；
范例：
图标 集群
图标 节点
图标 工作负载

2.集群管理模块
（1）集群管理模块需要进行优化，可以参考kuboard产品添加集群

3.节点模块

左边电脑图标替换，用我提供的图标

4.工作负载模块

左边工作负载图标替换，用我提供的图标；
命名空间下拉框新增选择all所有的工作负载
副本这个地方要显示几个pod是运行的，有几个负责类似这样 2/2方式表示

5.pods模块

左边pods图标替换，用我提供的图标

6.服务/ingress

左边服务/ingress图标替换，用我提供的图标
ingress无法发现呢？我在registory命名空间创建了一个ingress还有规则集怎么没有看到呢



7.存储
左边存储图标替换，用我提供的图标
web界面报错了提示“加载失败: persistentvolumeclaims is forbidden: User "system:serviceaccount:kubevis:kubevis" cannot list resource "persistentvolumeclaims" in API group "" at the cluster scope”


8.configmap/secret
左边configmap/secret标替换，用我提供的图标


9.监控与告警
左边监控与告警标替换，用我提供的图标
监控概览：折线图纵坐标还有横坐标添加时间、使用率
新增用户自定义监控面板

服务监控：
折线图纵坐标还有横坐标添加时间、使用率


告警规则：
导出的csv文件字段都是乱码


告警管理：
状态都显示Unknown


告警媒介

导出Altermanager提示：{"error":"admin role required"}

Grafana：
点击查看某一个grafana的时候进行页面跳转
grafnan提示404 page not found无法加载



helm应用市场：
左边helm应用市场替换，用我提供的图标
web界面提示：加载失败: couldn't load repositories file (./helm/repositories.yaml): open ./helm/repositories.yaml: no such file or directory

