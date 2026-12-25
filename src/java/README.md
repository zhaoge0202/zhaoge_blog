---
title: "Java"
description: "Java 知识域入口，覆盖基础、集合、并发、JVM、IO 与新特性。"
article: false
pageInfo: false
breadcrumb: true
editLink: false
prev:
  text: "面试紧张到发挥失常怎么办？"
  link: "/interview-preparation/interview-prep-nerves.html"
---

# Java

<script setup>
const subdomains = [
  {
    title: "基础",
    tag: "语言设计",
    link: "/java/basis/",
    desc: "从值传递、字符串、泛型、反射、代理到 SPI，补齐 Java 语言本身的高频追问。",
  },
  {
    title: "集合",
    tag: "源码结构",
    link: "/java/collection/",
    desc: "List、Map、Set、并发集合与队列，从源码路径讲到高并发工程选型。",
  },
  {
    title: "并发",
    tag: "核心高频",
    link: "/java/concurrent/",
    desc: "线程模型、JMM、锁演进、AQS、线程池、并发工具与虚拟线程。",
  },
  {
    title: "JVM",
    tag: "内存排障",
    link: "/java/jvm/",
    desc: "内存区域、GC 收集器演进、类加载机制与线上 OOM / Full GC 排障。",
  },
  {
    title: "IO 与 Netty",
    tag: "网络底座",
    link: "/java/io/",
    desc: "流体系、BIO/NIO/AIO、NIO 三大核心组件与 Netty 高性能线程模型。",
  },
  {
    title: "新特性",
    tag: "版本演进",
    link: "/java/new-features/",
    desc: "Java 8 之后的关键演进、虚拟线程与现代工程语法取舍。",
  },
];

const featured = [
  { meta: "并发 · 必会", title: "线程池 7 个参数怎么理解？执行流程是怎样的？", link: "/java/concurrent/java-concurrency-thread-pool.html" },
  { meta: "并发 · 原理", title: "JMM 是什么？happens-before 原则怎么理解？", link: "/java/concurrent/java-concurrency-jmm.html" },
  { meta: "并发 · 源码", title: "ReentrantLock 和 AQS 是怎么配合的？", link: "/java/concurrent/java-concurrency-reentrantlock.html" },
  { meta: "并发 · JDK21", title: "虚拟线程解决了什么问题？和平台线程什么关系？", link: "/java/concurrent/java-concurrency-virtual-thread.html" },
  { meta: "集合 · 源码", title: "HashMap 的底层结构和扩容流程是什么？", link: "/java/collection/java-collection-hashmap-structure.html" },
  { meta: "集合 · 并发", title: "ConcurrentHashMap 是怎么从分段锁演进到 CAS + synchronized 的？", link: "/java/collection/java-collection-concurrenthashmap.html" },
  { meta: "JVM · 基础", title: "JVM 内存区域怎么划分？", link: "/java/jvm/jvm-memory-areas.html" },
  { meta: "JVM · 排障", title: "线上 OOM 怎么定位？", link: "/java/jvm/jvm-oom-troubleshooting.html" },
  { meta: "JVM · GC", title: "G1 相比 CMS 改进了什么？", link: "/java/jvm/jvm-g1-vs-cms.html" },
  { meta: "IO · 网络", title: "BIO、NIO、AIO 有什么区别？分别适合什么场景？", link: "/java/io/java-io-models.html" },
  { meta: "IO · Netty", title: "Netty 的线程模型是怎样的？为什么高性能？", link: "/java/io/java-io-netty.html" },
  { meta: "基础 · 核心", title: "String 为什么不可变？和 StringBuilder、常量池是什么关系？", link: "/java/basis/java-basis-string.html" },
  { meta: "基础 · 机制", title: "Java 是编译型语言还是解释型语言？", link: "/java/basis/java-basis-compile-and-run.html" },
  { meta: "集合 · 选型", title: "ArrayList 和 LinkedList 到底怎么选？", link: "/java/collection/java-collection-arraylist-linkedlist.html" },
  { meta: "新特性 · 实战", title: "Java 21 虚拟线程对传统线程池有什么影响？", link: "/java/new-features/java-new-features-java21-virtual-threads.html" },
];
</script>

<DomainHub
  badge="JAVA CORE DOMAIN"
  stat="6 大子域 · 72 篇系统笔记"
  lead="Java 部分按知识域而非零散题库组织，覆盖基础、集合、并发、JVM、IO 与新特性六条主线：基础看语言设计，集合看源码边界，并发看线程与同步，JVM 看内存与排障，IO 看网络编程底座，新特性看版本升级取舍。"
  subdomain-title="当前子域"
  :subdomains="subdomains"
  featured-title="当前重点文章"
  :featured="featured"
/>
