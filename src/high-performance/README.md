---
title: "高性能"
description: "高性能专题，讲系统变慢、流量变大时如何定位瓶颈、如何排定优化优先级。"
article: false
breadcrumb: true
editLink: false
prev:
  text: "超时、重试、熔断应该放在哪一层？"
  link: "/distributed-system/distributed-service-mesh-placement.html"
next:
  text: "系统性能瓶颈应该怎么定位？"
  link: "/high-performance/high-performance-bottleneck-analysis.html"
---

# 高性能

## 为什么重要

高性能不是“会背缓存、分库分表、消息队列”这几个词，而是当系统变慢、流量变大、数据库扛不住时，知道瓶颈到底在哪一层，先做什么、后做什么。

这类题在面试里特别容易从场景切进来：

- 为什么接口 P99 突然变高
- 为什么慢 SQL 优化完了系统还是扛不住
- 为什么读写分离后反而查到旧数据
- 为什么上了 MQ 之后系统没有更稳，反而更复杂

所以高性能专题真正要补的是“定位路径”和“取舍能力”，不是单个组件百科。

## 知识主线

瓶颈定位 -> SQL 与访问路径优化 -> 读写分离 -> 分库分表 -> MQ 异步 / 削峰 / 解耦 -> 可靠性 / 幂等 / 积压治理

## 怎么读这个专题

建议按“先找瓶颈，再决定方案”的顺序读：

1. 先看系统瓶颈怎么定位，避免一上来就拍脑袋说“上缓存、上分库分表”。
2. 再看 SQL、深分页、索引优化，补齐数据库性能排查主线。
3. 然后看读写分离和分库分表，理解为什么容量扩展会把一致性和查询复杂度一起带上来。
4. 最后看消息队列，重点不是会不会用，而是知道它解决什么问题，又引入什么问题。

## 面试焦点

不是单点知识，而是能把下面几条线串起来：

- 系统慢，到底慢在入口、应用、缓存、数据库，还是消息链路
- 为什么慢 SQL、深分页、索引失效要放在同一条排查链里
- 为什么读写分离和分库分表不只是“扩容动作”，还会引入一致性和事务复杂度
- 为什么 MQ 可以削峰，但也会带来丢消息、重复消费、消息积压和顺序问题

## 前置知识

MySQL 索引与事务基础、Redis 缓存基础、RPC / 分布式基础。

## 目标人群

希望掌握性能瓶颈分析、容量规划与系统优化方法的后端开发者。

## 子模块

### 1. 性能定位与 SQL 排查

- 系统性能瓶颈怎么分层定位
- 慢 SQL、索引、深分页怎么串成同一条排查链

### 2. 数据库扩展与一致性

- 读写分离适合什么场景，会带来哪些一致性问题
- 分库分表之后，查询、事务、扩容和迁移会复杂在哪里

### 3. 消息队列与异步链路

- MQ 解决了什么问题
- 可靠性、幂等、积压和选型该怎么答

### 4. RabbitMQ 路由与可靠性

- AMQP 模型、Exchange 路由、7 种工作模式选型与声明边界
- 可靠性三段、延迟消息与死信治理、集群与高可用演进、线上常见坑

### 5. RocketMQ 存储与语义

- 存储三件套与刷盘复制、事务/顺序消息边界、积压与切换排障

### 6. 请求分发与 Kafka 深挖

- 负载均衡、Kafka 分区与副本、顺序消息

## 题目列表

### 性能定位与 SQL 排查

- [系统性能瓶颈应该怎么定位？](./high-performance-bottleneck-analysis.html) - 从入口到数据库、MQ、下游，先把证据链走对。
- [慢 SQL、深分页、索引优化如何串成排查链路？](./high-performance-sql-optimization-chain.html) - 不把这三个点串起来，高性能题很容易答散。

### 数据库扩展与一致性

- [读写分离会带来哪些一致性问题？](./high-performance-read-write-splitting-consistency.html) - 重点不是“怎么路由”，而是写后读一致性和主从延迟边界。
- [分库分表之后查询、事务、扩容会变复杂在哪里？](./high-performance-sharding-tradeoffs.html) - 这题答得好不好，能直接看出你是不是只会喊口号。

### 消息队列与异步链路

- [消息队列解决了什么问题？又引入了什么问题？](./high-performance-message-queue-role.html) - 先讲收益，再讲代价，才像真实工程判断。
- [MQ 如何保证消息不丢？](./high-performance-message-reliability.html) - 可靠性要按生产者、Broker、消费者三段拆开讲。
- [MQ 如何处理重复消费和幂等？](./high-performance-message-idempotency.html) - 和高可用里的幂等设计是同一条线，但这里更偏消息语义。
- [MQ 消息积压怎么排查？](./high-performance-message-backlog.html) - 真到线上，最忌讳只会说“加消费者”。
- [Kafka、RocketMQ、RabbitMQ 怎么选？](./high-performance-mq-selection.html) - 技术选型题常见收口点。

### RabbitMQ 路由与可靠性

- [RabbitMQ 的 Exchange 路由和 AMQP 模型是怎么回事？](./high-performance-rabbitmq-routing-model.html) - 从连接、信道、虚拟主机讲到四种 Exchange 的匹配规则。
- [RabbitMQ 有哪几种工作模式？不同业务场景怎么选？](./high-performance-rabbitmq-work-modes.html) - 从 Simple、Work Queues 到 RPC 与 Publisher Confirms，串讲七种工作模式的底层组合与业务选型。
- [RabbitMQ 怎么保证消息不丢、不重复？](./high-performance-rabbitmq-reliability.html) - confirm 与 return、队列类型、ack 与 prefetch 的组合契约。
- [RabbitMQ 延迟消息和死信队列怎么落地？](./high-performance-rabbitmq-delay-and-dlq.html) - TTL 队头判定的坑、五种延迟方案与重试退避。
- [RabbitMQ 集群怎么工作？磁盘节点、内存节点与高可用如何演进？](./high-performance-rabbitmq-cluster.html) - 普通集群转发、磁盘/内存节点纠偏、Mnesia 到 Khepri 与 Quorum Queue 演进。
- [RabbitMQ 生产环境最容易踩哪些坑？](./high-performance-rabbitmq-ops-pitfalls.html) - 内存水位、单队列热点、网络分区和 Spring 默认值。

### RocketMQ 存储与语义

- [RocketMQ 的 CommitLog 和 ConsumeQueue 怎么配合？](./high-performance-rocketmq-architecture-storage.html) - 单一日志 + 索引回读、刷盘与复制、主从与自动选主。
- [RocketMQ 事务消息和顺序消息怎么保证不丢不重？](./high-performance-rocketmq-reliability-transaction.html) - 半消息与回查、MessageGroup 三段对齐、重试死信与幂等边界。
- [RocketMQ 积压、重复消费怎么排查？](./high-performance-rocketmq-ops-troubleshooting.html) - 位点、页缓存、磁盘与切换，按证据链排障。

### 请求分发与 Kafka 深挖

- [负载均衡怎么做？四层、七层和客户端 LB 有什么区别？](./high-performance-load-balancing.html) - 分散请求的边界，不自动治慢 SQL。
- [Kafka 分区和消费组如何决定吞吐与顺序？](./high-performance-kafka-partition-consumer-group.html) - 并行度、Rebalance 和 key 路由。
- [Kafka 副本、ISR 和 ACK 如何影响消息可靠性？](./high-performance-kafka-replica-isr.html) - 不丢是配置组合，不是默认白送。
- [Kafka 为什么吞吐高？顺序写、零拷贝和批量做了什么？](./high-performance-kafka-throughput.html) - 高吞吐是工程组合拳。
- [顺序消息怎么保证？分区顺序和全局顺序差在哪？](./high-performance-message-ordering.html) - 局部顺序才是主流，全局顺序代价极高。

### 缓存、加速与容量

- [多级缓存怎么做？本地缓存和 Redis 怎么配合？](./high-performance-multi-level-cache.html)
- [CDN 和静态加速解决什么问题？](./high-performance-cdn.html)
- [冷热数据分离和归档怎么做？](./high-performance-cold-hot-data.html)
- [容量治理怎么和限流、扩容、压测联动？](./high-performance-capacity-governance.html)

### 高性能组件与数据扫描

- [Disruptor 为什么比 BlockingQueue 快？无锁环形队列怎么做到的？](./high-performance-disruptor.html) - 无锁环形缓冲、缓存行填充与单机高频事件流。
- [百万级数据导出和全表扫描怎么不撑爆内存？](./high-performance-deep-pagination.html) - 游标分页、流式查询和分批提交的全量拉取方案。

## 后续计划

- 持续结合大促复盘更新水位样例。
