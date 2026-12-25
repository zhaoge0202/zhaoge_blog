---
title: "系统设计"
description: "从设计基础、框架、安全到场景题，覆盖会写代码到会做方案的主线。"
article: false
pageInfo: false
breadcrumb: true
editLink: false
next:
  text: "设计基础"
  link: "/system-design/basis/"
---

# 系统设计

<script setup>
const subdomains = [
  {
    title: "设计基础",
    tag: "抽象建模",
    link: "/system-design/basis/",
    desc: "SOLID 原则、经典设计模式、接口边界、分层架构与领域模型取舍。",
  },
  {
    title: "系统设计场景",
    tag: "大厂高频",
    link: "/system-design/case/",
    desc: "秒杀、短链、订单、Feed 流、任务调度与热 key 保护等典型架构方案。",
  },
  {
    title: "框架原理",
    tag: "Spring / MyBatis",
    link: "/system-design/framework/",
    desc: "Spring IoC/AOP、事务传播与循环依赖，以及 MyBatis 执行链路与插件机制。",
  },
  {
    title: "Spring Cloud 微服务",
    tag: "微服务",
    link: "/system-design/spring-cloud/",
    desc: "注册中心、网关路由、流控降级、配置中心、分布式事务与全链路追踪。",
  },
  {
    title: "系统安全",
    tag: "认证授权",
    link: "/system-design/security/",
    desc: "OAuth2 / JWT 认证授权、接口防刷防重放、敏感数据加密与越权治理。",
  },
  {
    title: "分布式系统",
    tag: "关联域",
    link: "/distributed-system/",
    desc: "CAP / BASE、分布式锁、一致性协议、分布式 ID 与最终一致性实践。",
  },
  {
    title: "高性能架构",
    tag: "关联域",
    link: "/high-performance/",
    desc: "消息队列选型与可靠性、读写分离、分库分表、异步化与多级缓存。",
  },
  {
    title: "高可用架构",
    tag: "关联域",
    link: "/high-availability/",
    desc: "限流算法、熔断降级、超时重试、异地多活与混沌容错设计。",
  },
];
</script>

<DomainHub
  badge="SYSTEM DESIGN"
  stat="核心设计域 + 分布式 / 高性能 / 高可用"
  lead="从单一模块的设计原则、主流框架源码、系统安全到高并发高可用架构方案，走通从「把代码写对」到「把复杂系统方案讲透」的进阶主线。"
  subdomain-title="架构子域与关联板块"
  :subdomains="subdomains"
/>
