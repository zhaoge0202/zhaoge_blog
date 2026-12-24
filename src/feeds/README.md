---
title: "订阅动态"
description: "多源技术 RSS 聚合雷达，自动追踪 AI 工程、Java 生态、数据库中间件与架构前沿动态。"
article: false
pageInfo: false
breadcrumb: true
editLink: false
---

# 订阅动态

> 面向后端与 AI 工程的一手信息雷达：自动汇总 `poteto.fyi`、Lil'Log、Simon Willison、Inside.java、Spring、RabbitMQ、Redis、美团技术团队、GitHub Engineering 等公开 RSS/Atom 源的最新动态，采用增量累计归档保留历史时间线，重点源更新时通过 GitHub Actions 自动生成选题雷达 Issue。

<script setup>
import RssFeedAggregator from "../.vuepress/components/RssFeedAggregator.vue";
</script>

<RssFeedAggregator />
