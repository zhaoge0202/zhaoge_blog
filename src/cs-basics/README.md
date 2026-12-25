---
title: "计算机基础"
description: "网络、操作系统、数据结构与算法，服务 Java 后端面试与排障。"
article: false
pageInfo: false
breadcrumb: true
editLink: false
next:
  text: "网络"
  link: "/cs-basics/network/"
---

# 计算机基础

<script setup>
const subdomains = [
  {
    title: "计算机网络",
    tag: "协议与抓包",
    link: "/cs-basics/network/",
    desc: "TCP 三次握手四次挥手、拥塞控制、粘包拆包、HTTP/HTTPS 与 TLS 握手排障。",
  },
  {
    title: "操作系统",
    tag: "内核底座",
    link: "/cs-basics/operating-system/",
    desc: "进程与线程调度、虚拟内存、零拷贝、epoll 多路复用与死锁定位。",
  },
  {
    title: "数据结构",
    tag: "底层结构",
    link: "/cs-basics/data-structure/",
    desc: "树、堆、跳表、布隆过滤器、哈希冲突与图结构在工程组件中的实际落位。",
  },
  {
    title: "经典算法",
    tag: "高频题型",
    link: "/cs-basics/algorithms/",
    desc: "链表、二分、滑窗、回溯、动态规划与大厂手撕高频题思路拆解。",
  },
];
</script>

<DomainHub
  badge="CS FUNDAMENTALS"
  stat="4 大底座板块 · 49 篇精讲笔记"
  lead="聚焦 Java 后端线上排障与技术面试真正高频触及的底层底座——网络协议栈、操作系统内核机制、核心数据结构与高频手撕算法。"
  subdomain-title="基础子域"
  :subdomains="subdomains"
/>
