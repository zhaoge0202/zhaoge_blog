---
title: "数据库"
description: "数据库知识域入口，覆盖 MySQL、Redis、SQL、Elasticsearch 与 MongoDB 的原理与工程取舍。"
article: false
pageInfo: false
breadcrumb: true
editLink: false
---

# 数据库

<script setup>
const subdomains = [
  {
    title: "MySQL",
    tag: "内核核心",
    link: "/database/mysql/",
    desc: "索引结构、事务隔离、MVCC、行锁与间隙锁、Redo/Undo/Binlog 日志与主从复制。",
  },
  {
    title: "Redis",
    tag: "缓存治理",
    link: "/database/redis/",
    desc: "底层数据结构、持久化、大 key 与热 key 排障、缓存一致性、哨兵与集群扩展。",
  },
  {
    title: "SQL",
    tag: "查询优化",
    link: "/database/sql/",
    desc: "执行计划解析、连接与子查询改写、窗口函数和复杂业务 SQL 写法优化。",
  },
  {
    title: "Elasticsearch",
    tag: "全文检索",
    link: "/database/elasticsearch/",
    desc: "倒排索引、分词映射、BM25 打分、聚合分析与集群读写扩容链路。",
  },
  {
    title: "MongoDB",
    tag: "文档存储",
    link: "/database/mongodb/",
    desc: "文档建模取舍、索引设计、聚合管道、副本集高可用与分片架构。",
  },
  {
    title: "数据仓库",
    tag: "数仓治理",
    link: "/database/datawarehouse/",
    desc: "ODS/DWD/DWS/ADS 分层建模、指标口径、离线与实时管道、数据倾斜与小文件治理。",
  },
];

const featured = [
  { meta: "MySQL · 必会", title: "MySQL 索引是怎么设计和使用的？", link: "/database/mysql/mysql-index-design.html" },
  { meta: "MySQL · 事务", title: "MySQL 事务隔离级别怎么理解？", link: "/database/mysql/mysql-transaction-isolation.html" },
  { meta: "MySQL · 原理", title: "MVCC 和 ReadView 是怎么工作的？", link: "/database/mysql/mysql-mvcc-read-view.html" },
  { meta: "Redis · 选型", title: "Redis 常见数据类型怎么选？", link: "/database/redis/redis-data-structures.html" },
  { meta: "Redis · 持久", title: "RDB、AOF 和混合持久化怎么选？", link: "/database/redis/redis-persistence.html" },
  { meta: "Redis · 排障", title: "Redis 的大 key 和热 key 怎么发现和处理？", link: "/database/redis/redis-bigkey-hotkey.html" },
  { meta: "Redis · 排障", title: "Redis 卡顿了该从哪里开始排查？", link: "/database/redis/redis-blocking-troubleshooting.html" },
  { meta: "Redis · 高可用", title: "缓存雪崩、击穿、穿透怎么治理？", link: "/database/redis/redis-cache-problems.html" },
  { meta: "Redis · 一致性", title: "如何保证缓存和数据库一致性？", link: "/database/redis/redis-cache-consistency.html" },
  { meta: "MongoDB · 建模", title: "MongoDB 文档模型怎么设计？和 MySQL 怎么选？", link: "/database/mongodb/mongodb-data-model.html" },
  { meta: "MongoDB · 索引", title: "MongoDB 索引怎么设计？查询为什么没走索引？", link: "/database/mongodb/mongodb-index-query.html" },
  { meta: "数仓 · 分层", title: "数据仓库为什么要分层？ODS、DWD、DWS、ADS 各管什么？", link: "/database/datawarehouse/dw-overview.html" },
  { meta: "数仓 · 管道", title: "离线数据管道怎么设计和运维？调度、幂等和重跑怎么做？", link: "/database/datawarehouse/dw-offline-pipeline.html" },
  { meta: "数仓 · 调优", title: "数仓任务又慢又贵怎么优化？数据倾斜和小文件怎么治？", link: "/database/datawarehouse/dw-skew-and-tuning.html" },
];
</script>

<DomainHub
  badge="DATABASE & STORAGE"
  stat="6 大存储引擎 · 106 篇系统笔记"
  lead="数据库与存储板块聚焦生产高频追问的 MySQL、Redis、SQL、Elasticsearch、MongoDB 与数据仓库——不堆概念背诵，而是把事务、一致性、缓存异常、检索引擎与分层建模讲成可落地的工程判断。"
  subdomain-title="当前子域"
  :subdomains="subdomains"
  featured-title="当前重点文章"
  :featured="featured"
/>
