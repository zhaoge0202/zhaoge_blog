---
title: "除了 Poteto Mode，还有哪些主流 Agent 编排模式？"
description: "对比 advisor、ralph-loop、orchestrate 与 continual-learning 四种工程化编排与记忆演进模式。"
breadcrumb: true
article: true
editLink: false
category:
  - "Skills 与工作流"
tag:
  - "体系化"
  - "进阶"
  - "原理深入"
prev:
  {
    text: "怎样让工作流越用越懂你？automate-me、reflect、correct 与双盲 eval",
    link: "/ai-skills/pstack/pstack-self-evolution-and-eval.html",
  }
next:
  {
    text: "怎样设计对 Coding Agent 友好的 CLI 与代码仓库？",
    link: "/ai-skills/ai-skills-agent-friendly-cli-and-repo.html",
  }
---

# 除了 Poteto Mode，还有哪些主流 Agent 编排模式？

> 一句话点题：`pstack` 是一套重工程纪律的全流程研发体系，而在同类插件生态里还并存着 `advisor`、`ralph-loop`、`orchestrate` 与 `continual-learning` 四种正交编排模式——它们分别用 Hook、只读子代理与磁盘/Git 对账，精准解决推理成本、长跑收敛、大规模并发容错与跨会话记忆四个单点痛点。

## 为什么同一个插件体系里会并存四种截然不同的编排模式？

如果只用一套“大而全”的工程工作流去硬套所有场景，很快就会遇到四类尴尬：简单改个模块却全程烧旗舰模型、修测试脚本只需机械重试却套了沉重的多阶段审批、几十个并行云端任务因为根代理上下文压缩直接丢失状态树、或者每次对话结束都要人手动整理规则。

正因如此，Cursor 插件生态把这四个痛点拆成了四套彼此正交、职责极窄的微架构。先把它们与 `pstack` 的定位摆在同一张白板上看清边界：

| 编排模式                 | 核心痛点                          | 触发与驱动机制                                                    | 状态落盘位置                                             | 与 `pstack` 的互补关系                                      |
| ------------------------ | --------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------- | ----------------------------------------------------------- |
| **`advisor`**            | 推理成本与质量失衡                | 主模型干活 + 检查点唤醒只读强模型 + `stop` Hook 兜底防漏          | `.cursor/advisor/`（`state.json`、`pending`、`log.md`）  | 用“运行时动态问诊”替代“12 角色静态分派模型”                 |
| **`ralph-loop`**         | 确定性任务长跑不收敛              | `afterAgentResponse` 扫 `<promise>` + `stop` Hook 原样重塞 Prompt | `.cursor/ralph/`（`scratchpad.md`、`done`）+ 工作树      | 比 `autonomous-run` 更极简，缺自动回滚与 `decisions.tsv`    |
| **`orchestrate`**        | 大规模并行时根代理状态漂移        | `cli.ts` 跑幂等对账循环 + Planner/Worker/Verifier 结构化 Handoff  | 磁盘 `plan.json`、`state.json`、`handoffs/*.md` + Git    | 补齐本地 worktree 之外的云端分布式 DAG 与熔断调度           |
| **`continual-learning`** | 跨会话偏好遗忘与 `AGENTS.md` 膨胀 | 节流 `stop` Hook 定时唤醒 + 增量索引 + 只读子代理合并             | `.cursor/hooks/state/` 索引 + `AGENTS.md`（限 12 条/节） | 自动低摩擦采集，与 `/reflect`、`/correct`、`/no-prose` 互补 |

## `advisor`：平价模型快速推进，关键节点强制请“外援”

### 为什么不直接全程用最强模型？

很多团队用“全程旗舰模型”跑日常开发，响应慢且额度消耗极快；但全换成轻量模型，一旦遇到跨模块重构或隐蔽 Bug，又容易钻进死胡同。`advisor` 给出的解法是**主从按需咨询**：主模型留在驾驶位负责查代码、改文件和跑命令，只读子代理 `advisor-subagent`（默认配置为最高推理强度的 `grok-4.6[effort=xhigh]`，也可用 `/advisor <model>` 指定异构家族模型）只在四个检查点出场：

1. **重大决策前**：架构选型、数据/Schema 迁移、删除或重写模块、改公共 API 与鉴权支付代码；
2. **卡壳兜底时**：同一个报错连续两轮真正修复后仍未解决，或主模型正准备加重试循环、`sleep`、宽泛 `try/except`、跳过测试等“掩盖症状的补丁”；
3. **宣称完成前**：凡是改动了业务逻辑或涉及多个文件，必须在总结前做一次交付审查（仅改错别字或单行配置可跳过并一句话说明）；
4. **人工点名问诊**：用户直接输入 `/advisor ask <问题>`。

举个实际场景：主模型排查一个接口 401 报错，两次尝试未果后准备包一层自动重试。此时触发“卡壳”检查点，它把原始需求、已尝试步骤、报错堆栈、`git diff --stat` 和当前会话的 `transcript_path` 打包成 Briefing 发给 `advisor-subagent`。顾问在只读权限下直接读源码，指出重试只会掩盖过期的 Token 缓存键，返回不超过 400 词的结构化裁决（`Verdict: proceed with changes` + 具体文件行号与验证风险）。主模型删掉重试、修好缓存键后，在宣称完成前通过 `state.json` 记录的 `advisor_agent_id` 执行 `resume` 续聊——此时顾问还保留着前一次上下文，主模型只需补传增量改动（delta）即可完成终审，全任务通常只消耗 1～4 次强模型调用。

### 源码里怎样防止主模型“偷懒跳过最终审查”？

光靠提示词叮嘱主模型“交活前记得问一下顾问”，模型经常改完代码一兴奋就直接宣布完成。`advisor` 在 `hooks/hooks.json` 里挂了四条 Shell Hook 形成闭环，用确定性脚本把关：

```mermaid
flowchart LR
  E["主模型修改业务文件"] -->|"afterFileEdit: mark-pending.sh<br/>(忽略 .cursor/advisor/*)"| P["写入 pending 标记文件"]
  P --> S{"回合结束触发 stop-hook.sh"}
  S -->|"pending 存在且末尾非问号"| F["清除 pending 并注入 followup_message<br/>强制唤醒 pre-completion 问诊"]
  S -->|"last-response.txt 以 ? 结尾"| Q["保持静默并保留 pending<br/>等人类回复后再提醒"]
  F --> A["主模型调用 advisor-subagent"]
  A -->|"subagentStop: record-consult.sh"| R["consults + 1, 删 pending<br/>摘要追加写入 log.md"]
```

读 `hooks/` 源码能挖出四处非常克制的工程细节：

- **会话隔离防串线**：`lib.sh` 里的 `advisor_bind_conversation` 会把 `state.json` 绑定到首个触碰它的 `conversation_id`，并清掉旧的 `pending` 和 `last-response.txt`；如果项目里另开了一个未启用 `/advisor` 的新对话，Hook 直接静默放行，不把别人对话的 `transcript_path` 和 `advisor_agent_id` 混进来。
- **单批改动只提醒一次**：`stop-hook.sh` 在输出 `followup_message` 前就执行 `rm -f "$PENDING_FILE"`，配合 `hooks.json` 的 `loop_limit: 3`，防止反复追问陷入死循环。
- **不打断对人的提问**：`capture-response.sh` 截取最近回复末尾存进 `last-response.txt`，若末尾是 `?`，说明 Agent 正在等用户拍板，`stop-hook.sh` 会保留 `pending` 且保持静默，等用户回答完、工程继续推进后再提醒终审。
- **与 `pstack` 静态分层的取舍**：下表对比了 `advisor` 与 `pstack` 在算力分配上的根本差异：

| 对比维度       | `advisor`（运行时动态问诊）                                 | `pstack`（12 角色静态模型预算表）                                                                 |
| -------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| 模型分配方式   | 单一主模型贯穿全程，仅在检查点动态请高阶顾问                | 在 `pstack-models.mdc` / `models.json` 按角色静态绑定 `worker`、`default`、`strongest` 与评审面板 |
| 升级与熔断触发 | 主模型遇重大决策、卡壳（2 次失败/想写绕过代码）或交付前触发 | 特定角色按预设强弱出场；`xhigh` 默认模型连续 2 轮验证失败再升级 `strongest`                       |
| 监督执行机制   | `afterFileEdit` + `subagentStop` + `stop` Hook 强制拦截漏审 | 靠技能规范、验证证据规则与跨厂商评审面板约束                                                      |
| 适用场景       | 日常单主线开发、临时需要不同模型家族“第二意见”              | 结构化多子代理流水线（探索/实现/验证/异构互审严格分工）                                           |

## `ralph-loop`：Prompt 一字不改，为什么还能一步步收敛？

### 自指迭代循环是怎样靠两个 Hook 咬合运转的？

`ralph-loop` 把自动化循环简化到了只有两个状态文件和两个 Hook。当用户发起循环时，`ralph-loop` 技能会在 `.cursor/ralph/scratchpad.md` 写入 YAML 头与一字不改的初始任务 Prompt：

```markdown
---
iteration: 1
max_iterations: 20
completion_promise: "COMPLETE"
---

实现 Todo REST API 的 CRUD、参数校验与单测，全部达标后输出 <promise>COMPLETE</promise>。
```

随后整个生命周期由 `hooks/hooks.json` 接管：

```mermaid
flowchart LR
  T["Agent 完成一轮编码并输出回复"] --> AR["afterAgentResponse: capture-response.sh"]
  AR -->|"匹配到 &lt;promise&gt;COMPLETE&lt;/promise&gt;"| DF["创建 .cursor/ralph/done"]
  AR -->|"未匹配完成标记"| ST["回合结束触发 stop-hook.sh"]
  DF --> ST
  ST -->|"done 存在 或 达到 max_iterations"| END["清理 .cursor/ralph/ 并放行退出"]
  ST -->|"未结束"| NEXT["iteration + 1<br/>原样重注初始 Prompt 为 followup_message"]
  NEXT --> T
```

### 为什么 Prompt 不变也能往前推进？

很多人刚看原理会疑惑：每次都把完全相同的 Prompt 塞回去，难道不会在原地复读？秘密在于**状态根本不靠聊天上下文传递，而是固化在磁盘工作树、测试输出与 Git 提交历史里**。第 1 轮 Agent 搭出路由和雏形、跑单测留下失败堆栈；第 2 轮被重新喂入同一份目标 Prompt 时，它看到的已经是改过一半的文件和新的报错现场，自然会沿着真实差量继续修补，直到全部验收条件成立后输出 `<promise>COMPLETE</promise>`。

为了防止模型“作弊逃逸”或无限空转，`ralph-loop` 靠三条约束兜底：技能明确禁止在未真实达标前输出 `<promise>`；强烈建议传入 `--max-iterations` 作为硬上限；人工随时可用 `/cancel-ralph` 删除 `.cursor/ralph` 目录立即停机。对比 `pstack` 的 `autonomous-run` + `decisions.tsv`：

| 对比维度 | `ralph-loop`                                                       | `pstack` `autonomous-run` + `decisions.tsv`                           |
| -------- | ------------------------------------------------------------------ | --------------------------------------------------------------------- |
| 驱动引擎 | 宿主 `stop` Hook 物理注入 `followup_message`，模型忘掉循环也能续跑 | 依赖模型遵循过夜契约与 `/loop` 定时/事件唤醒                          |
| 失败处理 | 靠下一轮 Agent 自行在当前工作树上接着修，无自动回滚约束            | 强制单步验证；谓词未推进则整组改动回滚（Discard），禁止攒大包         |
| 可审计性 | 仅留 Git 提交与会话记录，缺结构化决策流水                          | 维护只增不改的 6 列 `decisions.tsv` + 早晨跨模型盲审 `Attention` 清单 |
| 适用任务 | 成功标准机器可判的收敛型任务（单测全绿、机械迁移）                 | 跨模块高风险过夜重构，需要严格防脏树与事后审计                        |

## `orchestrate`：不靠内存任务树，靠磁盘与 Git 对账的大规模云端编排

### 根代理重启或上下文压缩后，任务树为什么不丢？

当一个需求被拆成几十个并行云端代理跑上数小时，系统最大的脆弱点是**会话内存易失**：一旦根代理触发上下文压缩、达到单次运行时长上限或进程崩溃重启，原本只在对话上下文里维护的任务依赖树就会瞬间失联。

`orchestrate` 的解法可以浓缩为一句话：**Planner 只做语义决策，脚本 `cli.ts` 负责机械生命周期，磁盘文件与 Git 树才是唯一真相源**。它把整个协同网络拆成四类职责死锁的角色：

- **Dispatcher**：本地 IDE 里的一次性发车员，拉起云端 Root Planner 并返回链接后即退场；
- **Planner / Subplanner**：只负责划分作用域并改写 `plan.json`，**绝不亲自写业务代码**——连分支合并都必须下发成一条独立 Worker 任务；
- **Worker**：领取单个任务规格，在隔离克隆的独立分支上执行，**兄弟 Worker 之间零横向通信**；
- **Verifier**：针对目标任务的 `acceptance` 清单独立实跑验证，产出带执行证据的分级结论（`live-ui-verified`、`unit-test-verified`、`type-check-only`、`verifier-blocked` 或 `verifier-failed`）。

### 结构化 Handoff、自动对账与 Andon 熔断是怎样落地的？

节点之间不靠聊天框传话，所有状态收敛都经由磁盘结构化文件与 `cli.ts` 驱动：

```mermaid
flowchart TD
  P["Planner 编写/更新 plan.json<br/>(tasks, dependsOn, verify, measurements)"] --> L["bun cli.ts run 幂等对账循环"]
  L -->|"恢复运行态 &amp; 对齐计划"| AM["recoverRunning + reconcileStateWithPlan<br/>更新 state.json"]
  AM -->|"按 dependsOn 注入上游 handoff 正文"| W["拉起隔离云端 Worker / Subplanner"]
  W -->|"正常结束写报告 / 异常崩溃写 postmortem"| H["handoffs/&lt;task&gt;.md 或 &lt;task&gt;-failure.md"]
  H -->|"reconcileVerifierStartingRefs<br/>读取 ## Branch 同步给验证者"| V["拉起 Verifier 独立验真并写入 verification"]
  V -->|"syncStateToGit + 超时退出码 100 可重入"| P
```

这套对账体系在 `references/handoffs.md`、`references/planner.md` 与 `scripts/core/` 里打磨得极为扎实：

1. **隔离分支与 `dependsOn` 接力**：因为兄弟 Worker 彼此看不到对方分支，凡是需要上游结论的任务必须在 `plan.json` 声明 `dependsOn`。脚本在拼装下游提示词时会自动把上游 `handoffs/<task>.md` 原文塞进去，同时把 Worker 真实交付的 `## Branch` 同步给对应的 Verifier（`reconcileVerifierStartingRefs`）。若任务配置了 `measurements[]`，脚本还会在 Worker 交接后重跑度量命令，偏差超过 10% 直接记入 `attention.log`。
2. **绝不让静默崩溃变成“黑洞”**：云端代理如果中途 OOM 或断网没来得及写交接单，`core/failure-handoff.ts` 会自动合成 `handoffs/<task>-failure.md`，按耗时和 SDK 错误文本启发式归类为 `cap-hit`（70～80 分钟撞上限）、`oom`（如退出码 137）、`network-drop` 或 `tool-error`，立刻返回退出码 `1` 让 Planner 按模式决定缩容、换模型还是放弃。而 `core/loop.ts` 在运行满 `DEFAULT_MAX_RUNTIME_SEC = 3600` 秒但仍有待推进任务时，会把状态提交到 Git 后以约定退出码 `100` 退出，外部只需重新执行 `cli.ts run` 即可断点无缝续接。
3. **异常阻断与人机分工（`andon-block` / `slack-block`）**：`prompts/andon-block.md` 严格区分“单任务卡住”与“全树停线”——单个任务受阻只需在 Handoff 写 `Status: blocked` 由上层重试或重拆；唯有上游产物中毒、验收标准错误或基础设施不可恢复时，才调用 `cli.ts andon raise --reason "..."` 暂停全树派发（根循环轮询 Slack 的 `:rotating_light:` 反应，子任务通过 Git 缓存同步停线原因）。而 `prompts/slack-block.md` 则把 Slack 定位死锁为**纯人类监控面板**：严禁写套话空话，用简短数据汇报状态，就算完全不配 `SLACK_BOT_TOKEN`，也不影响磁盘与 Git 上的编排正确性（标记 `--criticality required` 的通知则通过 `comment-retry-queue.json` 退避补发）。

## `continual-learning`：怎样用节流 Stop Hook 安全地增量维护 `AGENTS.md`？

很多开发者试过“每次对话完让 AI 总结教训写进 `AGENTS.md`”，不出几天就会把根指令文件撑爆成自相矛盾的废话堆。`continual-learning` 通过 `hooks/continual-learning-stop.ts` 与子代理 `agents-memory-updater` 设下了四道节流与净化闸门：

```mermaid
flowchart TD
  ST["会话触发 stop 事件"] --> G1{"generation_id 重复<br/>或非 completed / loop_count != 0?"}
  G1 -->|"是"| SKIP["直接输出 {} 跳过，不计入有效轮次"]
  G1 -->|"否"| G2["turnsSinceLastRun + 1<br/>判定 Trial 模式(3轮/15分, 24h) 或默认(10轮/120分)"]
  G2 --> G3{"轮次与冷却时间同时达标<br/>且 transcript mtime 已推进?"}
  G3 -->|"否"| SAVE["保存计数到 continual-learning.json 后退出"]
  G3 -->|"是"| RUN["重置计数器并注入 followup_message<br/>经父技能委派 agents-memory-updater"]
  RUN --> UPD["对照 continual-learning-index.json 只扫增量会话<br/>更新 AGENTS.md 两节（每节 <= 12 条纯列表）"]
```

从 `continual-learning-stop.ts` 源码可以看到，它通过 `lastProcessedGenerationId` 对重复回调幂等去重，只统计顶层正常完成的回合（`status === "completed" && loop_count === 0`），并要求“累计轮次达标 + 距上次运行时间达标 + 会话文件 `mtimeMs` 确有推进”三条件同时成立才触发（新启用插件有 24 小时试用期：3 轮且 15 分钟，期满自动切回 10 轮且 120 分钟，均可通过环境变量覆盖）。

真正更新记忆时，父技能 `continual-learning`（标了 `disable-model-invocation: true` 防止平时被误唤起）完全不做分析，直接交给 `agents-memory-updater`：它借助 `.cursor/hooks/state/continual-learning-index.json` 增量扫描新增或变更的会话记录并清理已删文件索引；先读现有 `AGENTS.md` 原地合并去重；只允许保留 `## Learned User Preferences` 与 `## Learned Workspace Facts` 两节，每节封顶 **12 条纯文本列表**，严禁写入置信度标签、过程解释、临时细节或任何密钥。

把 `continual-learning` 和 `pstack` 的演进链放在一起看，边界立刻清晰：

| 对比维度       | `continual-learning`                         | `pstack` 演进体系（`/reflect` + `/correct` + `/no-prose`）                    |
| -------------- | -------------------------------------------- | ----------------------------------------------------------------------------- |
| 触发与人工门槛 | 节流 `stop` Hook 全自动触发，无需人工介入    | `/reflect` 输出三栏分拣表后必须等人类批准才改文件                             |
| 写入载体       | 固定收口到 `AGENTS.md` 的两个 12 条列表节    | 技能细节回写局部 Skill，高频错误下沉到类型/Lint/测试，文档靠 `/no-prose` 删减 |
| 核心理念       | 用低摩擦增量索引持续保鲜通用偏好与仓库冷知识 | 能用代码和静态检查拦住的错绝不留在散文里，幸存文本还要过三臂盲测              |

## 容易踩的坑

- **把 `.cursor/advisor/` 或 `.orchestrate/` 目录误提交进业务 PR**：两套模式都会在项目根落盘运行态文件，合入前务必确认忽略规则，避免把本地顾问日志或任务调度账本带进版本库。
- **开着 `ralph-loop` 却没设 `--max-iterations` 或把验收条件写糊**：例如目标只写“把代码优化干净”，模型永远判断不出何时能输出 `<promise>`，最终要么虚报承诺逃逸循环，要么无上限连跑烧光额度。
- **在 `orchestrate` 里漏标 `dependsOn` 或乱拉全局 `andon raise`**：兄弟分支彼此不可见，漏标 `dependsOn` 会让下游拿不到上游 handoff 正文只能盲猜；而单个任务失败本该回报 `Status: blocked`，错按 Andon 会把整棵健康子树一起冻住。
- **误把 `continual-learning` 当成防错护栏**：即使每节被限制在 12 条以内，纯文字提示依然可能被模型忽略；同一类错误只要反复出现两次以上，就该切回 `/correct` 思路写进 Lint、类型或测试里。

## 小结

1. **按单点痛点选编排器，不迷信单一巨型流程**：控推理成本用 `advisor`，确定性修错长跑用 `ralph-loop`，分布式云端并发用 `orchestrate`，低摩擦跨会话记偏好用 `continual-learning`。
2. **用外部确定性机制锁死模型惯性**：`advisor` 靠 `pending` + `stop` Hook 堵住跳过终审，`ralph-loop` 靠工作树与 Git 状态推进而非聊天上下文，`continual-learning` 靠时间、轮次与文件时间戳三重门控防膨胀。
3. **大规模并行必须脱离会话内存**：`orchestrate` 用 `plan.json`、`state.json`、`handoffs/*.md` 与 Git 对账实现进程重启可恢复，并用 `Status: blocked` 与全树 Andon 区分局部阻塞与系统级停线。
4. **与 `pstack` 互补而非互斥**：`pstack` 擅长静态角色分权、原子回滚审计与硬约束固化，而这四种插件提供了轻量可直接挂载的 Hook 守卫与云端树状调度原语。

## 参考

- Cursor Plugins 官方插件库源码与文档（`docs/cursor-plugins/`）：
  - `advisor`：`README.md`、`skills/advisor/SKILL.md`、`agents/advisor-subagent.md` 及 `hooks/`（`hooks.json`、`lib.sh`、`mark-pending.sh`、`record-consult.sh`、`stop-hook.sh`）
  - `ralph-loop`：`README.md`、`skills/ralph-loop/SKILL.md`、`skills/cancel-ralph/SKILL.md` 及 `hooks/`（`hooks.json`、`capture-response.sh`、`stop-hook.sh`）
  - `orchestrate`：`README.md`、`skills/orchestrate/SKILL.md`、`references/planner.md`、`references/handoffs.md`、`schemas/`（`plan.schema.json`、`state.schema.json`）、`prompts/`（`andon-block.md`、`slack-block.md`）及 `scripts/`（`cli.ts`、`core/loop.ts`、`core/andon.ts`、`core/agent-manager.ts`、`core/failure-handoff.ts`）
  - `continual-learning`：`README.md`、`skills/continual-learning/SKILL.md`、`agents/agents-memory-updater.md` 及 `hooks/continual-learning-stop.ts`
- 本知识库 `pstack` 专题交叉对照：`pstack-setup-and-models.md`、`pstack-overnight-and-audit.md`、`pstack-self-evolution-and-eval.md`
