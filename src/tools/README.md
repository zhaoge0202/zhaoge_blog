---
title: "工具实践"
description: "工具实践栏目，收录 Docker、Kubernetes、Nginx、Tomcat、Linux、Git、Maven、Gradle 等工程工具高频问题。"
article: false
pageInfo: false
breadcrumb: true
editLink: false
prev:
  text: "线上缺陷怎么复盘？RCA 写到什么程度才有用？"
  link: "/engineering/engineering-defect-rca.html"
next:
  text: "Docker"
  link: "/tools/docker/"
---

# 工具实践

<script setup>
const subdomains = [
  { title: "Docker", link: "/tools/docker/", desc: "镜像分层、容器网络、存储卷与生产瘦身实践。" },
  { title: "Kubernetes", link: "/tools/kubernetes/", desc: "Pod 生命周期、探针、滚动发布、Service 与排障。" },
  { title: "Nginx", link: "/tools/nginx/", desc: "反向代理、负载均衡、限流缓存与超时调优。" },
  { title: "Tomcat", link: "/tools/tomcat/", desc: "架构组件、线程池参数、连接器模型与调优。" },
  { title: "Linux", link: "/tools/linux/", desc: "CPU、内存、磁盘 IO 与网络问题的线上诊断命令。" },
  { title: "Git", link: "/tools/git/", desc: "分支协作、rebase/merge 取舍、冲突与误操作回滚。" },
  { title: "Maven", link: "/tools/maven/", desc: "依赖仲裁、生命周期、版本冲突排查与多模块管理。" },
  { title: "Gradle", link: "/tools/gradle/", desc: "构建缓存、增量编译与多环境配置实践。" },
];
</script>

<DomainHub
  badge="DEVTOOLS & DELIVERY"
  stat="8 类核心研发与运维工具 · 24 篇实践笔记"
  lead="覆盖容器编排、流量网关、Servlet 容器、Linux 线上诊断与构建协作工具链，聚焦日常研发与故障排查的高频关键问题。"
  subdomain-title="工具子域"
  :subdomains="subdomains"
/>
