---
title: "RabbitMQ 有哪几种工作模式？不同业务场景怎么选？"
description: "串讲 RabbitMQ 七种工作模式的底层拓扑组合、公平分发、RPC 回调与业务选型。"
breadcrumb: true
article: true
editLink: false
category:
  - "高性能"
tag:
  - "必会"
  - "高频"
  - "体系化"
prev:
  text: "RabbitMQ 的 Exchange 路由和 AMQP 模型是怎么回事？"
  link: "/high-performance/high-performance-rabbitmq-routing-model.html"
next:
  text: "RabbitMQ 怎么保证消息不丢、不重复？"
  link: "/high-performance/high-performance-rabbitmq-reliability.html"
---

# RabbitMQ 有哪几种工作模式？不同业务场景怎么选？

> 面试常问的“RabbitMQ 几种工作模式”并不是 Broker 里内置的七套独立引擎，而是**交换器类型、队列数量、消费者关系与确认机制**拼出来的七种经典用法——先看清底层怎么拼，选型和追问自然就通了。

## 先破一个常见误解：到底是 5 种、6 种还是 7 种？

翻网上的面试资料，你可能会看到三个不同数字：有的只列 5 种（简单、工作队列、发布订阅、路由、主题），有的加上 RPC 算 6 种，而 RabbitMQ 官方文档 Tutorials 一共列了 **7 篇**（第 7 篇是 Publisher Confirms）。

数字对不上，根本原因在于**大家把“路由拓扑形态”和“通信/可靠性机制”混在一起数了**。把这 7 种模式放进同一张表，按底层用到的 AMQP 实体拆开看，结构一下就清晰了：

| 序号 | 模式名称                             | 底层怎么拼（Exchange + Queue + Consumer）                       | 解决的核心问题                     | 典型业务场景                                                |
| ---- | ------------------------------------ | --------------------------------------------------------------- | ---------------------------------- | ----------------------------------------------------------- |
| 1    | **简单模式（Simple / Hello World）** | 默认 Exchange（`""`）+ 1 个 Queue + 1 个 Consumer               | 点对点异步解耦                     | 单消费者轻量异步通知、入门示例                              |
| 2    | **工作队列（Work Queues）**          | 默认 Exchange（`""`）+ 1 个 Queue + 多个竞争 Consumer           | 任务分摊、削峰与水平扩容           | 耗时异步任务（导出报表、图片转码、发短信）                  |
| 3    | **发布/订阅（Publish/Subscribe）**   | `fanout` Exchange + 多个独立 Queue（各绑一个）                  | 一条消息广播给多个互不干扰的下游   | 配置刷新、缓存失效通知、多系统事件广播                      |
| 4    | **路由模式（Routing）**              | `direct` Exchange + 精确 `binding key` + 多个 Queue             | 按枚举值精确分流，只消费关心的类别 | 按日志级别分流（`error` 报警、`info` 落库）、按业务类型分发 |
| 5    | **主题模式（Topics）**               | `topic` Exchange + `*` / `#` 词段通配 + 多个 Queue              | 多维度灵活订阅与组合过滤           | 按 `<业务域>.<事件>.<环境>` 路由、多团队事件总线            |
| 6    | **RPC 模式（请求/响应）**            | 请求 Queue + 回调 Queue（或 Direct Reply-to）+ `correlation_id` | 经由 MQ 完成异步化的同步请求-应答  | 跨语言服务调用、已有 MQ 体系内的轻量远程执行                |
| 7    | **发布确认（Publisher Confirms）**   | Channel 级 `confirmSelect()`（可叠加在上面任意模式上）          | 确认消息已被 Broker 承接或落盘     | 金融、交易、订单等不允许静默丢消息的发送端                  |

这里有两句面试答出来特别加分的话：

1. **前 5 种解决“消息怎么路由、谁来消费”**，核心差异全在上一篇讲的[AMQP 路由模型与四种 Exchange](./high-performance-rabbitmq-routing-model.html)。
2. **第 6 种 RPC 是基于属性约定的双工通信协议**，**第 7 种 Publisher Confirms 是发送端可靠性契约**——它和前 6 种不是互斥的“多选一”，而是可以正交叠加在任意一种模式之上。

```mermaid
flowchart LR
  subgraph Topology["路由与消费拓扑（前 5 种）"]
    M1["1. Simple<br/>默认 Exchange + 单消费者"]
    M2["2. Work Queues<br/>单队列 + 多消费者竞争"]
    M3["3. Pub/Sub<br/>fanout + 多队列广播"]
    M4["4. Routing<br/>direct + 全等 key 分流"]
    M5["5. Topics<br/>topic + */# 词段通配"]
  end

  subgraph Pattern["双向交互与可靠性扩展（后 2 种）"]
    M6["6. RPC<br/>reply_to + correlation_id"]
    M7["7. Publisher Confirms<br/>Channel 级发送确认（可叠加）"]
  end

  Topology --- M6
  M7 -. "正交叠加到任意发送链路" .-> Topology
```

## 模式 1 & 2：简单模式与工作队列，重点是“轮询 vs 公平分发”

### 简单模式（Simple）背后并没有跳过 Exchange

很多入门图画成 `Producer → Queue → Consumer`，让人误以为简单模式不需要 Exchange。实际上 RabbitMQ 里**所有消息都必须经过 Exchange**——简单模式只是用了预声明的**默认 Exchange（名字为空字符串 `""`，类型是 `direct`）**，每个队列会自动用自己的队列名作为 `binding key` 绑在上面。所以 `basicPublish("", "task_queue", ...)` 本质是一次精确匹配。

简单模式因为只有一个消费者，吞吐和容错都有限，生产里几乎都会演进成模式 2——**工作队列（Work Queues）**。

### 工作队列（Work Queues）：为什么挂了两个实例，一台忙死一台闲死？

给同一个队列挂上多个消费者实例，消息不会每人发一份，而是被分摊消费——每条消息只会被其中一个消费者拿到。但面试高频追问马上就来了：**消息怎么分摊？默认是“能者多劳”吗？**

**不是。默认策略是盲目轮询（Round-robin）**。假设奇数消息都是耗时 10 秒的报表生成任务，偶数消息都是 10 毫秒的轻量通知，在默认 `prefetch = 0`（无上限）或 `autoAck = true` 下，Broker 在消息到达瞬间就按“第 1 条给 A、第 2 条给 B、第 3 条给 A……”直接把消息推给客户端。结果就是：A 的本地缓冲区堆满重活、内存飙升，B 早就干完活在旁边空转，队列界面上看还以为“积压为 0”。

把轮询切换成**公平分发（Fair dispatch，能者多劳）**，必须同时配齐两个条件：

1. **关闭自动确认（`autoAck = false`）**：处理完一条业务再发 `basicAck`，让 Broker 知道消费者何时真正空闲；
2. **设置消费端预取上限（`basicQos(prefetchCount)`）**：限制每个消费者手上同时允许存在的未确认（`unacked`）消息数。

```java
// 经典教材写法：prefetch = 1，手上有 1 条未确认时 Broker 不再推送新消息
channel.basicQos(1);
channel.basicConsume("task_queue", false, deliverCallback, cancelCallback);
```

这里顺手纠一个八股常见盲区：**教材为了讲清原理常用 `prefetch = 1`，但生产上别无脑锁死 `1`**。`prefetch = 1` 最公平，但每消费一条都要等一次网络 RTT 才能拉下一条，吞吐会被打得很低。对于耗时稳定的常规业务，一般把 `prefetch` 调到 **10–50**，在公平性和吞吐之间折中（关于 `prefetch` 与 `unacked` 堆积的关系，见[RabbitMQ 怎么保证消息不丢、不重复？](./high-performance-rabbitmq-reliability.html)和[生产避坑清单](./high-performance-rabbitmq-ops-pitfalls.html)）。

## 模式 3、4、5：发布订阅、路由、主题，如何按演化阶梯选型？

这三种模式本质上对应了**多下游分发粒度的三级演进**。假设我们有一个订单中心，每创建一笔订单要通知库存、积分、风控、大促监控等多个下游，看需求变化怎么把你一步步推向不同模式：

| 演进阶段   | 业务需求                                                                | 选用模式                             | 拓扑做法                                                                         | 局限与何时升级                                               |
| ---------- | ----------------------------------------------------------------------- | ------------------------------------ | -------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| **阶段一** | 下游都想要全量订单事件，未来还会随时接入新下游                          | **3. Publish/Subscribe**（`fanout`） | 建一个 `order.fanout`，库存、积分、风控**各建独立队列**绑上去                    | 不能按条件过滤，所有下游都被迫收全量消息、自己做丢弃         |
| **阶段二** | 只需要按有限几个固定事件类型分流（如 `created` / `paid` / `cancelled`） | **4. Routing**（`direct`）           | 建 `order.direct`，风控绑 `created`，对账绑 `paid`，客服绑 `cancelled`           | 一旦维度变多（比如还要区分地区、渠道、环境），枚举组合会爆炸 |
| **阶段三** | 下游要按多维度自由组合订阅（如“只看北京的支付事件”或“看所有华东事件”）  | **5. Topics**（`topic`）             | 建 `order.topic`，routing key 设为 `<域>.<地区>.<事件>`，下游用 `*`/`#` 按需绑定 | 规则略复杂，需要团队事先约定好 routing key 的词段规范        |

用白板讲清这三个模式时，有两个细节最容易在面试里暴露“只背概念没踩过坑”：

1. **广播靠的是多队列，不是多消费者**：Pub/Sub 模式下，如果库存服务和积分服务不小心订阅了**同一个队列**，就会退化成 Work Queues，两条消息一人分一半，两边数据全乱套。正确做法是**每个下游业务（服务集群）拥有自己独立的队列**，同一服务的多实例共享这个队列做负载均衡——也就是说，真实生产里 **Pub/Sub（跨业务广播）和 Work Queues（同业务多实例分摊）几乎总是组合在一起用的**。
2. **临时队列 vs 持久化队列**：官方 Pub/Sub 教程里为了演示“只收实时日志”，用了 `queueDeclare()` 生成匿名排他队列（断线即删）。但业务事件（如订单创建后扣库存、发积分）绝不能用临时队列——服务发版重启期间消息会彻底丢光，必须用**具名持久化队列（推荐 Quorum Queue）**。

> 四种 Exchange（含极少使用的 `headers`）的精确匹配规则、`*` 与 `#` 词段边界、以及写错 key 导致静默丢弃的兜底方案（`mandatory + return` / Alternate Exchange），已经在[Exchange 路由和 AMQP 模型](./high-performance-rabbitmq-routing-model.html)展开，这里不重复搬运。

## 模式 6：RPC 模式怎么用 MQ 做出“同步调用”的效果？

很多资料在背“RabbitMQ 工作模式”时直接把 RPC 略掉了，但面试一旦被问到“MQ 本身是异步的，怎么用 RabbitMQ 实现请求/响应（RPC）？”，答不上两个关键属性和一个优化机制就会卡壳。

### 标准 RPC 流程：`reply_to` + `correlation_id`

假设调用方（Client）想通过 RabbitMQ 调用远端计算服务（Server）并拿到返回值，整条链路分四步：

```mermaid
sequenceDiagram
  participant C as Client（调用方）
  participant RQ as rpc_queue（请求队列）
  participant S as Server（执行方）
  participant CB as callback_queue（回调队列）

  C->>CB: 启动时声明专属回调队列并监听
  C->>RQ: 发送请求（reply_to=CB, correlation_id=uuid-1）
  RQ->>S: 投递请求消息
  S->>S: 执行业务逻辑得到结果
  S->>CB: 通过默认 Exchange 发回结果（routing_key=reply_to, correlation_id=uuid-1）
  CB->>C: 收到响应，按 correlation_id=uuid-1 唤醒对应等待线程
```

核心靠 AMQP 消息头里的两个标准属性配合：

- **`reply_to`**：告诉服务端“算完把结果发到哪个回调队列”（服务端直接往默认 Exchange `""` 发，`routing_key` 填 `reply_to` 的值即可）。
- **`correlation_id`**：请求的唯一关联 ID。为什么要这个字段？因为如果**每次 RPC 请求都新建一个临时回调队列**，Broker 元数据压力和创建销毁开销会非常大；正确做法是**每个客户端实例只建一个独占回调队列复用**，所有并发请求的响应都回到这一个队列里，客户端靠 `correlation_id` 把响应精准配回当初挂起的那个调用线程（遇到不认识的 `correlation_id` 直接安全忽略，防止服务端重启重复投递引起错乱）。

### 进阶优化：Direct Reply-to（`amq.rabbitmq.reply-to`）

即便做到“每客户端一个回调队列”，客户端实例上千时集群里仍会多出上千个临时队列的元数据开销。RabbitMQ 为此提供了专有特性 **Direct Reply-to**：

1. 客户端**不需要声明任何队列**，直接以 **`no-ack`（`autoAck = true`）** 模式消费一个伪队列名 `amq.rabbitmq.reply-to`；
2. 发请求时，在**同一条 Connection 的同一个 Channel** 上，把消息属性 `reply_to` 设为 `"amq.rabbitmq.reply-to"`；
3. Broker 收到服务端发往默认 Exchange 的回复后，直接经由内存会话通道路由回该客户端，全程不创建真实队列、不写元数据、也不出现在管理后台队列列表里。

但 Direct Reply-to 有三条硬边界，踩了直接报错或丢响应：

- **必须 `no-ack` 消费**：因为底层没有真实队列暂存消息，无法支持手动 ack 和 requeue；如果客户端尝试手动 ack 消费它，Broker 会直接拒绝。
- **消费与发请求必须在同一 Connection 的同一 Channel 上**：RabbitMQ 靠该 Channel 的状态追踪快速回复消费者，跨 Channel 发送会直接触发异常（`fast reply consumer does not exist`）。
- **无持久容错**：回复是瞬时的，如果请求发出后客户端断线，返回结果会被立即丢弃。

### 现实工程取舍：什么时候该用 / 不该用 RabbitMQ RPC？

实话实说，**绝大多数微服务之间的同步调用，直接用 HTTP/gRPC/Dubbo 比 RabbitMQ RPC 更简单、延迟更低、链路追踪更自然**。用 MQ 模拟同步 RPC 会引入双倍网络跳数、超时孤儿请求、服务端雪崩时无法像网关一样快速熔断等复杂度。

RabbitMQ RPC 真正有价值的场景很收敛：系统已经重度依赖 RabbitMQ、调用方和执行方跨多种语言（比如 Java 调 Python/C++ 算法 Worker）且不想额外部署注册中心与 RPC 框架，或者希望利用队列天然做任务排队与 Worker 弹性伸缩。

## 模式 7：Publisher Confirms，发送确认的三种工程策略

官方教程把 **Publisher Confirms** 单独列为第 7 篇，因为它是把前面所有模式拉上生产可用的“发送端安全网”。开启方式是在 Channel 上调用一次 `channel.confirmSelect()`，之后该 Channel 发出的每条消息都会获得一个从 1 递增的 `deliveryTag`（序号）。

具体到发送端代码实现，官方对比了三种确认策略，面试常问它们的吞吐与复杂度取舍：

| 确认策略                     | 实现方式                                                                                   | 吞吐表现                                        | 异常处理复杂度                                                                       | 适用场景                           |
| ---------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------- |
| **单条同步确认**             | 每发 1 条调一次 `waitForConfirmsOrDie()`                                                   | 最低（受单次网络 RTT 限制，通常每秒几百条量级） | 极低，立刻知道哪条失败                                                               | 极低频核心指令、对吞吐无诉求       |
| **批量同步确认**             | 攒够 N 条（如 100 条）统一 `waitForConfirmsOrDie()`                                        | 较高                                            | 较高：整批报错时**无法定位具体哪几条失败**，往往要整批重发并依赖下游幂等             | 允许批量重放、逻辑简单的批处理任务 |
| **异步回调确认（生产首选）** | 维护 `ConcurrentNavigableMap<Long, Message>` 记录已发未确认消息，注册 `addConfirmListener` | 最高（发送与确认完全流水线化）                  | 中等：ack 时按 `multiple` 清理单条或 `headMap` 批量移除，nack 时精准捞出对应消息补偿 | 绝大多数高并发生产业务             |

> 关于 Confirm 到底确认到哪一层（内存、落盘还是 Quorum 多数派）、为什么 Confirm 全绿仍可能因为路由失败出现“消息黑洞”，以及完整的生产者-Broker-消费者三段可靠性组合，请直接接着读下一篇[RabbitMQ 怎么保证消息不丢、不重复？](./high-performance-rabbitmq-reliability.html)。

## 补充视角：RabbitMQ 3.9+ 的 Streams 打破了什么边界？

前面 7 种模式围绕的都是 RabbitMQ 传统队列语义——**消息被消费并 ack 后就会从队列删除（破坏性消费）**。这就带来一个天然限制：如果你想让 A、B、C 三个下游都收到同一批订单消息，还要允许新上线的 D 服务从三天前的历史位点重新回放一遍，传统 `fanout` + 多队列做不到“时光倒流”。

从 RabbitMQ 3.9 起引入的 **Streams**（在 4.x 中已成为与 Classic Queue、Quorum Queue 并列的三大核心队列类型之一）补齐了这块拼图：它采用类似 Kafka 的追加写日志模型，支持**非破坏性消费、多消费者独立按 Offset 读取与历史回放、以及百万级以上的海量堆积**。

面试做架构选型时，能把传统 7 种模式和 4.x 的 Streams 放在一起收口，格局会高出一截：

- **常规任务分发、复杂多维路由、消费即删** → 选传统模式组合（`direct`/`fanout`/`topic` + Work Queues + Quorum Queue + Publisher Confirms）。
- **事件溯源、大扇出广播、海量堆积、需要按位点重放** → 直接评估 **RabbitMQ Streams**（或按整体技术栈评估 Kafka/RocketMQ，见[Kafka、RocketMQ、RabbitMQ 怎么选？](./high-performance-mq-selection.html)）。

## 面试一张决策图：不同业务场景怎么选？

面对“给你一个业务场景，RabbitMQ 怎么设计拓扑？”这类题目，按下面这棵决策树走一遍，基本不会选偏：

```mermaid
flowchart TD
  Start["确定业务消息诉求"] --> Q1{"是否需要同步等结果返回？"}
  Q1 -- "是" --> RPC1{"已有 HTTP/gRPC 体系？"}
  RPC1 -- "是" --> HTTP["优先走 HTTP/gRPC/Dubbo<br/>别硬套 MQ RPC"]
  RPC1 -- "否（跨语言/需排队削峰）" --> RPC2["模式 6：RPC 模式<br/>复用回调队列或 Direct Reply-to"]

  Q1 -- "否（异步通信）" --> Q2{"需要按 Offset 反复回放<br/>或千万级海量堆积？"}
  Q2 -- "是" --> Stream["使用 RabbitMQ Streams（3.9+）<br/>或评估 Kafka"]
  Q2 -- "否（消费即删）" --> Q3{"需要把同一条消息发给<br/>多个独立下游业务吗？"}

  Q3 -- "否（单一业务处理）" --> Work["模式 2：Work Queues<br/>手动 ack + prefetch 10~50 公平分发"]
  Q3 -- "是（多下游分发）" --> Q4{"下游怎么过滤消息？"}

  Q4 -- "全量广播，无需过滤" --> Fanout["模式 3：Pub/Sub（fanout）<br/>每个下游业务独立建队列"]
  Q4 -- "按固定枚举值精确分流" --> Direct["模式 4：Routing（direct）<br/>按精确 binding key 绑定"]
  Q4 -- "按多维度组合通配过滤" --> Topic["模式 5：Topics（topic）<br/>约定词段规范 + */# 匹配"]

  Work & Fanout & Direct & Topic --> Rel["叠加模式 7：Publisher Confirms（异步）<br/>+ mandatory/AE + Quorum Queue"]
```

## 容易踩的坑

- **只背 5 种模式却答不上 RPC 和 Publisher Confirms**：不少老旧八股文把 RabbitMQ 工作模式停留在前 5 种；按官方 7 篇教程的视角答，同时点明“前 5 种是路由消费拓扑、第 6 种是双向协议约定、第 7 种是可正交叠加的发送确认”，结构明显更完整。
- **把“多消费者订阅同一队列”错当成发布/订阅**：同一队列多消费者永远是竞争分摊（Work Queues）；真正线上常用的标准姿势是**“跨业务用 `fanout`/`direct`/`topic` 建多个队列（实现广播/分流），每个队列后面挂多个服务实例（实现 Work Queues 扩容）”**。
- **在 Work Queues 里忘记设 `prefetch` 或迷信 `prefetch = 1`**：不设（默认 `0`）会导致盲目轮询、慢消费者积压大量 `unacked` 消息；死设 `1` 又会在高并发低耗时场景下把吞吐打折，应结合耗时调到合理区间（通常 10–50）。
- **在 Direct Reply-to 里开手动 ack 或跨 Channel 发请求**：`amq.rabbitmq.reply-to` 不是真实队列，必须 `no-ack` 消费且收发同 Channel，违背任一条都会直接报错。
- **把同步核心接口强行改成 RabbitMQ RPC**：MQ 擅长削峰解耦而非低延迟同步调用；强上 MQ RPC 不仅增加排障和超时治理成本，在队列积压时还会直接把上游线程池拖死。

## 小结

- RabbitMQ 官方 7 种工作模式并非 7 套独立内核，而是 AMQP 实体的组合：**前 5 种（Simple / Work Queues / Pub-Sub / Routing / Topics）决定路由与消费拓扑，第 6 种（RPC）是双向请求响应约定，第 7 种（Publisher Confirms）是可叠加在任意模式上的发送确认机制**。
- **Work Queues** 默认按轮询分发，只有配合**手动 ack + `basicQos(prefetch)`** 才能实现公平分发（能者多劳）；生产里通常把 `prefetch` 调在 10–50 之间平衡公平与吞吐。
- 真实线上多下游架构通常是 **Pub/Sub（或 Routing/Topics）+ Work Queues 嵌套**：跨业务各建独立持久化队列实现广播或按维过滤，单业务集群多实例共享同一队列分摊压力。
- **RPC 模式** 靠 `reply_to` + `correlation_id` 复用回调队列，或用 **Direct Reply-to（`amq.rabbitmq.reply-to`）** 省去临时队列开销（注意必须 `no-ack` 且同 Channel 收发）；但同步调用优先选 HTTP/gRPC。
- **Publisher Confirms** 生产首选**异步回调 + 有序 Map 追踪序号**；需要非破坏性广播与历史回放时，记得结合 RabbitMQ 3.9+ 的 **Streams** 一起评估。

## 参考

综合自仓库内高性能消息队列参考材料，并对照 RabbitMQ 官方文档（Tutorials 1–7：Hello World、Work Queues、Publish/Subscribe、Routing、Topics、RPC、Publisher Confirms，以及 Direct Reply-To、Consumer Acknowledgements、Streams 章节）交叉验证；其中针对旧资料常遗漏 RPC 与 Publisher Confirms、混淆轮询与公平分发条件、未说明 Direct Reply-to `no-ack` 与同 Channel 限制等问题做了补全与边界纠偏。
