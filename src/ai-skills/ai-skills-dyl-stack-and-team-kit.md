---
title: "另一个团队怎么用 pstack？拆解 dyl-stack 与 cursor-team-kit 工具链"
description: "解析 dyl-stack 的 The Algorithm 与个人门禁扩展，及 cursor-team-kit 其余实战技能。"
breadcrumb: true
article: true
editLink: false
category:
  - "Skills 与工作流"
tag:
  - "项目实战"
  - "进阶"
  - "体系化"
prev:
  {
    text: "怎样设计对 Coding Agent 友好的 CLI 与代码仓库？",
    link: "/ai-skills/ai-skills-agent-friendly-cli-and-repo.html",
  }
next:
  {
    text: "从文件目录树到重要度排序：PR Review Canvas 怎样重构 AI 代码审阅？",
    link: "/ai-skills/ai-skills-pr-review-canvas.html",
  }
---

# 另一个团队怎么用 pstack？拆解 dyl-stack 与 cursor-team-kit 工具链

> 一句话点题：`pstack` 提供原则、剧本与路由骨架，但真正落地时，高效团队不会直接魔改上游或生搬别人的 `-mode`，而是像 `dyl-stack` 这样把个人门禁叠成薄覆盖层，再由 `cursor-team-kit` 补齐 UI/CLI 操控、实证验证、CI 盯盘与规则沉淀的底层拼图。

## 为什么不该照搬别人的 `-mode`，而要把 pstack 当底座再叠一层？

把其他开发者的 Agent 模式原封不动搬进自己的团队，往往一周就会水土不服。原因很简单：**工程原则（如修根因、先减后加）是通用的，但评审口味、合并权限、UI 验收门槛和分支工具却强绑定具体的人与仓库**。如果直接 fork 整套 `pstack` 改里面几十个文件，上游一更新就会陷入无休止的合并冲突。

官方插件库里的 `dyl-stack` 给出了一种更克制的解法——**薄覆盖层（thin overlay）架构**：它不复制上游任何原则正文或完整剧本，只声明依赖 `pstack`、`cursor-team-kit`、`thermos`（以及前端设计还原时的 `figma`），把个人硬约束做成一个薄路由 `dyl-mode` 和几个高频工作流。

```mermaid
flowchart TB
    DYL["dyl-stack（个人门禁与专用工作流）<br/>dyl-mode / dyl-review / dyl-ready-pr / build-figma / The Algorithm"]
    PSTACK["pstack（工程底座）<br/>poteto-mode 路由 · 24 条原则 · 共享 Playbooks · /bro · /unslop"]
    KIT["cursor-team-kit（执行与验证工具箱）<br/>control-ui · control-cli · verify-this · loop-on-ci · deslop · 常驻规则"]
    EXT["专项插件<br/>thermos（深度审查子代理）· figma（设计稿 MCP）"]

    DYL --> PSTACK
    DYL --> KIT
    DYL --> EXT
```

这套分层在落地时有三个关键机制保证“不走样、不重复”：

1. **缺失依赖立即熔断**：`dyl-mode`、`dyl-review` 等技能入口先按 `references/requirements.md` 核对前置插件（例如检查 `setup-pstack` 是否存在、从而定位同级的 `poteto-mode` 与 `principle-*` 目录）。一旦缺件，立刻停下来提示用户执行 `/add-plugin <name>`，严禁自己“脑补”缺失的规则。
2. **专属子代理隔离路由**：`/dyl-mode` 必须拉起 `dyl-agent`（`is_background: true`），明确禁止退化成通用的 `generalPurpose` 代理，因为通用代理会跳过“先全量读取 `dyl-mode/SKILL.md` 再读取 `poteto-mode/SKILL.md`”的启动动作，执行几轮就会飘回默认习惯。
3. **Playbook 叠加覆盖（Conflict Winner）**：`dyl-mode/playbooks/` 下只放有增量约束的同名剧本（目前包含 `bug-fix.md`、`feature.md`、`opening-a-pr.md`）。执行时先读 `pstack` 的共享剧本，再读本地覆盖文件——一旦规则冲突，个人门禁直接覆盖上游。例如 `opening-a-pr.md` 强制区分托管平台（`origin pr` 与 `gh pr` 二选一绝不双开），且规定开出 PR 后只贴链接并停止，不自动进入 `babysit`。

## dyl-stack 的核心方法论：The Algorithm 为什么死卡五个顺序？

`dyl-stack` 新增了唯一一条独立原则 `principle-the-algorithm`（改编自工程五步法），要求任何“一眼看不完”的非平凡改动，在画设计方案之前必须先过这五步，而且**先后顺序就是原则本身**——把后几步提前到前两步之前，等于用高超的工程技巧去加速一个本不该存在的东西。

| 顺序 | 步骤                                      | 核心动作                                                     | 联动底座原则与常见反模式                                             |
| ---- | ----------------------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------- |
| 1    | 质疑需求（Make requirements less dumb）   | 默认假设需求有缺陷；追到具体提出者与推理理由，不认同就说“不” | 拿“工单写了 / Linter 要求 / 老代码这样写”当理由一律打回              |
| 2    | 删除部件或步骤（Delete the part or step） | 先砍掉多余开关、中间层、重试或流程；没加回过说明删得不够     | 联动 `principle-subtract-before-you-add`；最忌讳先保留再想办法优化   |
| 3    | 优化幸存者（Optimize）                    | 仅针对删完剩下的部分，让单模块服务多处调用，削掉套娃封装     | 联动 `principle-laziness-protocol`、`principle-minimize-reader-load` |
| 4    | 加速循环（Accelerate）                    | 亲自走一遍“改代码→构建→检查→评审”，砍掉等待和来回返工        | 联动 `principle-sequence-verifiable-units`                           |
| 5    | 最后再自动化（Automate）                  | 只把经过前四步验证稳定存活、且追求精度与可审阅性的动作自动化 | 联动 `principle-build-the-lever`；严禁仅因“次数多”就提前自动化       |

假设产品需求要求“给所有外部接口加一套通用三层重试开关和兜底降级策略”，普通 Agent 上来就会设计配置表和装饰器；按 `The Algorithm` 走一遍，第一步就要追问“哪个接口真的允许非幂等重试、谁拍板的”，第二步直接把不会触发或会放大写冲突的重试开关删掉，第三步只对真正需要补偿的幂等读路径做统一请求封装，第四步缩短本地联调验证周期，第五步才把回归验证脚本接进流程。

为了防止 Agent 把这条原则当口号应付，它设计了两个硬检查：一是**交付前必须重跑第二遍**，因为第一遍简化完往往能暴露出第二批可删部件；二是**自证校验（The tell）**——引用该原则时，回复里必须点名“质疑了谁的什么需求、实际删掉了什么”，只挂原则名却写不出删减对象的，一律视作偷懒跳过。

## 根因门禁、极简 PR 评审与把 PR 推绿：dyl-mode、dyl-review 与 dyl-ready-pr

在日常开发与 PR 协作中，`dyl-stack` 把最容易让人类反复返工的毛病收口成了三道刚性机制。

### dyl-mode 的“根因门禁”与沟通约束

`dyl-mode` 在 `poteto-mode` 上叠加了一组不可妥协的门禁，其中最核心的是 **Root cause, not symptom（只修根因，禁止治标）**：只要遭遇任何失败（测试红灯、类型或 Lint 报错、崩溃、卡死、UI 渲染失常），动代码前必须先在任务清单立下一条 `Root cause: <X> because <Y>`。这里的 `Y` 必须是日志、堆栈或编译器报错等一手证据里的**物理机制**，绝不能是“因为变量为 undefined”或“因为这条流水线不稳定”之类的症状复述。

在 `Y` 被证实之前，以下七类改动一律被标记为“治标补丁”而禁止直接提交：在崩溃点加空值守卫或 `?.`、用 `try/catch` 静默吞异常、塞 `as any`/`!`/`ts-ignore`/`eslint-disable`、加重试/`sleep`/拉长超时、用 `.skip`/弱化断言/盲目更新快照、针对报错输入写特判、以及用硬编码掩盖计算错误。如果真正的根因确实超出当前任务范围，必须明说并将补丁标注为临时止血方案（stopgap）。

此外，`dyl-mode` 还锁死了沟通与权限边界：默认回复沿用 `/bro` 风格（短句、少术语、直说原因与结果，除非人主动要求展开链路）；本轮对话未明确授权绝不合并或开启 auto-merge；后续修补永远更新现有 PR 而不重开；一旦人类否决风格或要求回滚，立刻执行不辩解。

### dyl-review 与 dyl-ready-pr 的协同闭环

很多人让 AI 审 PR，结果收到两千字表扬信外加几十条无关痛痒的格式挑刺。`dyl-review` 把评审收敛成**“最多 7 条可直接复制粘贴的提问 + 单行 `🟢 / 🟡 / 🔴` 结论”**的极简草稿，而且绝对不代人在 PR 上发评论。

```mermaid
flowchart LR
    PR["目标 PR 与基线差异<br/>(deep 需本地/临时 worktree 检出)"] --> FAN["并行审查<br/>(模型均为 inherit)"]
    FAN --> DW["Dylan-lens Worker<br/>(generalPurpose)"]
    FAN --> TH["Thermos 双子代理<br/>(仅 deep 深度)"]
    FAN --> BB["Bugbot 子代理<br/>(仅 deep 深度)"]
    DW --> SYN["主线程去重与怀疑性过滤<br/>保留 ≤7 条 file:line 实质问题"]
    TH --> SYN
    BB --> SYN
    SYN --> OUT["压缩为 Dylan 语态草稿<br/>🟢 仅小修 / 🟡 改完可合 / 🔴 阻塞"]
    OUT -->|"🟡 或 🔴 (≤4 轮)"| FIX["最小化修复 + deslop<br/>commit & push 后复审"]
    FIX --> PR
    OUT -->|"🟢"| P2["Phase 2: dyl-ready-pr 推进<br/>标 Ready · 解冲突 · 等全量 Check 与 Bugbot"]
```

这里的工程细节非常讲究：

- **防递归路由与防模型降级**：`dyl-review` 故意用 `generalPurpose` 而不是 `dyl-agent` 跑 Dylan 视角（因为 `dyl-agent` 看到“Review PR”会再次路由回 `/dyl-review`），并且规定所有评审 Worker 保持 `inherit` 智力，不准降级成便宜的快速模型来做设计判断。
- **固定视角优先级与极简语态**：Worker 同时套用 `dyl-mode` 门禁、仓库 `AGENTS.md`/`.cursor/rules/` 以及 Grug 复杂度直觉（第二个真实调用方出现前不抽抽象），问题按**正确性 > 简洁性 > 类型 > 并发与性能 > 边界 > 上下文与可观测性 > 命名 > 测试**排序。主线程过滤掉虚空重构和纯夸奖后，把每条压成 1-2 句提问或 `"Let's/Can we"` 建议，禁用破折号（em dash），避免 AI 腔。
- **`dyl-ready-pr` 把“推绿”定义成五个硬条件**：最新 `/dyl-review` 为 `🟢`、PR 已标 Ready（非 Draft）、与目标分支无冲突、所有 Check（含非必选和 Bugbot）全部通过、所有评审线程已解决。只有本会话已跑过 deep `dyl-review` 绿灯且后续只改了错别字/注释/import 排序等极低风险项时才跳过 Phase 1；否则先跑 `deep` 审修循环（最多 **4 轮**，遇安全/隐私/权限歧义则停下交给人）。进入 Phase 2 后，依托 `pstack` 的 `babysit.md`（`drive` 模式）做三项收尾：若 `🟢` 且仍是 Draft 则主动标为 Ready（因为 Bugbot 和部分 CI 只在 Ready 后运行）；遇到文本冲突直接合并基线分支解决并重跑测试（但语义意图冲突交给人，严禁 `force-push`）；反复重挂监控等待晚注册的 Bugbot，若 push 或标 Ready 后超过 **30 分钟** 仍未注册则报错停机。

## build-figma：为什么前端重构不能“先写功能再调样式”？

`dyl-stack` 的 `build-figma` 专门用来对付 AI 做前端还原时的头号顽疾——“先把功能跑通，回头再慢慢调样式”。`references/failure-lessons.md` 记录了真实翻车史：跳过前期盘点直接写页面，AI 必定会粘贴 Figma MCP 返回的 Tailwind 废代码、把带分割线的凹槽卡片强行套进普通列表组件、自己手绘本该导出的品牌 Logo、或者在暗色主题截图下对比亮色页面。

因此 `build-figma` 设了四道阻塞门禁，其中 **Gate 1 直接阻塞写业务代码**：

1. **解析定位（Gate 0）**：从 `figma.com/design/:fileKey/...?node-id=1-2` 提取 `fileKey` 和 `nodeId`（`1-2` 转为 `1:2`），没有 `node-id` 的整文件链接直接拒绝。
2. **阻塞式 Intake（Gate 1）**：先按 `figma-design-to-code` 调 `get_design_context` 与 `get_screenshot`（节点过大就拆子节点），直接下载品牌资产而不是手绘；再按 `design-system-discovery.md` 顺着 7 步摸底仓库（仓库 UI 规范 → 目标 Surface → 共享组件库 → Token 定义 → 样式系统 → 图标集与品牌图 → 本地运行命令），把节点树、Figma 像素到 Token 的对照表、以及节点到现有组件的映射表写进 `/tmp/build-figma/<slug>/intake.md`——**这份文件没落盘，一行产品 UI 代码都不许动**。
3. **受控实现（Gate 2-3）**：只在目标 Surface 自带的样式系统里编码。如果组件库默认尺寸和 Figma 像素打架，只在当前调用处钉死局部像素，绝不全局改弯基础组件库。
4. **视觉裁判闭环（Gate 4）**：调用 `cursor-team-kit` 的 `verify-this` 框架，把 Figma 截图作为 `baseline`，用 `control-ui` 驱动本地实时界面截图作为 `treatment`，按 `visual-judge.md` 的 **7 行硬性量表**逐行比对：第 0 行先对齐明暗主题极性，随后依次检查结构区域（Structure）、原语与图标（Primitives）、字号行高误差 ~1px 内（Type）、内边距与控件高度（Spacing）、品牌资源尺寸策略（Assets）以及交互控件形态（Controls）。任何一行不通过就是 `NOT VERIFIED`，必须改完重截重判；跑不通本地截图则停在 `INCONCLUSIVE`，不准自称完成。

## 补齐工具底座：cursor-team-kit 的剩余核心拼图

前面无论是 `dyl-mode` 要求“在真实界面复现 Bug”，还是 `build-figma` 要抓实时截图，或者 `dyl-ready-pr` 需要修完代码跑清理，底层调用的大多来自 `cursor-team-kit`。这套插件主打**不依赖外部第三方服务、即插即用**，把工程收尾所需的工具拆成了四块拼图。

### 应用操控双雄：control-ui 与 control-cli

AI 改完代码最怕“只在脑海里跑通”或“靠单测瞎猜交互”。`control-ui` 和 `control-cli` 分别接管图形界面与命令行界面，核心原则都是**先复用仓库自带的测试/演示脚本，没有时才在 `/tmp` 搭临时驱动器，绝不往项目里硬塞新依赖**。

| 维度           | `control-ui`（Web / IDE / Electron）                                               | `control-cli`（交互式 CLI / TUI）                                                     |
| -------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| 首选复用       | 仓库自带 Playwright / Cypress / Storybook / Electron 启动脚本                      | 仓库自带包脚本、e2e 测试、Expect 或 PTY 辅助器                                        |
| 临时驱动方式   | Playwright 启动浏览器，或用 `chromium.connectOverCDP` 连 `--remote-debugging-port` | `tmux` 后台会话（`capture-pane`/`send-keys`），或 Python `pty.openpty()` + `select`   |
| 定位与等待原则 | 用稳定根标记 / `data-*` / ARIA Role 选页，不用 Tab 顺序或盲目坐标点击              | 等待确定的屏幕文本或提示符模式，尽量不用固定 `sleep`                                  |
| 深度取证能力   | 原始 CDP 抓 CPU Profile、Tracing、堆快照与强制 GC、网络限流、明暗色模拟            | `NODE_OPTIONS="--inspect=127.0.0.1:0"` 挂运行时调试器抓启动耗时、慢函数、泄漏与卡死栈 |
| 交互与清理纪律 | “快照 → 单步结构化动作 → 新快照验证”；用完关停 Dev Server，保护隐私不乱存截图      | 单步按键/调整窗口尺寸并保存转录日志；结束清理 `tmux` 会话与临时进程                   |

### 实证与检查：verify-this、run-smoke-tests 与 check-compiler-errors

拿到驱动能力后，还需要把验证过程变成可复现的证据链：

- **`verify-this`（可证伪裁判器）**：拒绝“代码更干净了”“感觉变快了”这类模糊说法。它要求先把主张改写成**包含条件、指标与阈值的可证伪声明**，然后在同一环境分别采集变更前（`baseline`）与变更后（`treatment`）的一手产物，统一落盘在 `/tmp/verify-this/<claim-slug>/` 下的 `claim.md`、`timeline.md`、`baseline/`、`treatment/`、`diff/`、`verdict.md`，最后只能给出三个刚性裁决之一：**`VERIFIED`**（符合预期方向与阈值且无明显混杂因素）、**`NOT VERIFIED`**（未变化、反向恶化或未达阈值，绝不粉饰太平）、**`INCONCLUSIVE`**（基线无效、信号噪声大或环境不一致）。
- **`run-smoke-tests` 与 `check-compiler-errors`**：前者针对 Playwright 端到端冒烟，先保障构建前提，支持全量（`npm run smoketest`）、单文件聚焦或免重复编译的 `smoketest-no-compile` 快速迭代；失败时顺着 trace 与日志挖根因，修好后复跑防偶发 flaky，且除非明确要求否则禁止隔离（quarantine）测试。后者专门处理编译与类型阻塞：把报错按文件和类型归纳，优先修高置信度错误并循环验证到完全清零。

### 分支交付与 CI 闭环：new-branch-and-pr、loop-on-ci 与 review-and-ship

在写完代码到推上 PR 这段路程上，三个技能各司其职：

- **`new-branch-and-pr` 与 `review-and-ship`**：前者负责干净起步——确认工作区干净、从最新 `main` 拉出聚焦单一改动的分支、补齐测试后带验证说明开 PR。后者负责提交前的自检收尾——拉取基线差异并结合近期对话核对用户真实意图，跑针对性测试，必要时并行拉起子代理审查正确性、回归风险与安全性，修完致命问题再选择性提交（严禁绕过 pre-commit hook）。
- **`loop-on-ci` 与轻量后台代理 `ci-watcher`**：这里藏着一个非常实用的 GitHub 实战坑——**判断 PR 能不能合，必须以 `gh pr checks` 为唯一真相，而不能看 `gh run list`**。原因是 `gh run list` 只管 GitHub Actions，会漏掉第三方状态检查和 Bugbot 这类外部 PR Check。`ci-watcher`（设定为 `model: fast`、`is_background: true`）和 `loop-on-ci` 每次 push 后都会重拉 `gh pr checks --json name,bucket,state,workflow,link`（因为检查集合可能动态变化），再用 `gh pr checks --watch --fail-fast` 盯盘；遇到 Actions 失败就用 `gh run view <run-id> --log-failed` 抽日志。如果确认失败来自主干早已修复的无关问题，直接合入最新 `main` 而不是在当前 PR 里硬塞无关改动。

### 复盘与规则沉淀：weekly-review、workflow-from-chats 与两条常驻规则

工程工具链的最后一环，是把零散经验回收进代码库：

- **`weekly-review`**：读取本地 git 用户邮箱，抽取过去 7-10 天的非 merge 提交，只依据真实提交与 diff 产出 2-5 条高管可读的周报摘要，并按 **Bug fix / 技术债 / 净新增功能** 归纳。
- **`workflow-from-chats`（从对话矿井炼规则）**：不是做聊天纪要，而是扫过去 7 天的父对话与子代理记录（只引用父对话 ID，严禁泄露本地路径、密钥或客户隐私），专门捕捉 `"I prefer"`、`"always"`、`"never"`、`"not what I asked"` 等纠偏信号，按触发条件、决策规则、质量门槛、停止条件与置信度（strong / medium / weak / contradicted）提炼成偏好原子，再按 8 种工作流形态聚类分流：有明确触发词的多步流程沉淀为 **Skill**，普适行为约束写成 **Rule**，不好自动触发但有参考价值的写成 **Workflow doc**，低置信度或偶发特例直接丢弃（前后矛盾的则先问人）。
- **两条常驻规则（`alwaysApply: true`）的启发**：`cursor-team-kit/rules/` 里只放了两条极短的 `.mdc` 规则——`no-inline-imports.mdc`（强制 import 放文件顶部，禁止在函数体、类型注解或接口字段里写内联 import，除非存在已记录的严格循环依赖）和 `typescript-exhaustive-switch.mdc`（对联合类型或枚举做 `switch` 时，在 `default` 分支用 `never` 做穷尽校验，让新增枚举成员在编译期直接报错）。它们之所以不写成复杂 Skill 而做成常驻 Rule，恰恰印证了工程性价比：**规则越短、适用面越广、越能靠编译器或格式一致性硬兜底，消耗的上下文就越少，执行确定性反而最高**。

## 容易踩的坑

- **用 `generalPurpose` 顶替 `dyl-agent`**：会跳过 `dyl-mode` 与 `poteto-mode` 的前置加载，导致所有门禁失效；反过来，在 `dyl-review` 内部又绝不能用 `dyl-agent`，否则会触发死循环路由。
- **把 `The Algorithm` 当口号跳过前两步**：不问需求合不合理、不砍多余开关和包装层就直接做性能优化或脚本自动化，最后只是把冗余设计固化下来。
- **拿 `gh run list` 当 PR 绿灯标准**：在接入了外部静态扫描或 Bugbot 的仓库里，`gh run list` 全绿不代表 PR 可合，必须盯死 `gh pr checks`。
- **跳过 `intake.md` 直接写 Figma 页面**：没有先对齐组件库、Token 和主题明暗极性就贴代码，后期几乎必定陷入局部像素打架和整体结构推翻重来。

## 小结

1. **底座复用、门禁叠层**：把 `pstack` 作为共享原则与剧本底座，`dyl-stack` 只保留个人高敏门禁、Playbook 覆盖层与高频工作流，避免魔改上游带来的维护撕裂。
2. **先质疑与删减，最后才自动化**：`The Algorithm` 死卡五步顺序与“必须报出删了什么”的自证机制，从源头上遏制 AI 生成过度设计的包装层。
3. **用“可证伪产物”取代口头汇报**：无论是 `dyl-mode` 的 `Root cause: X because Y` 门禁、`build-figma` 的 7 行视觉裁判量表，还是 `cursor-team-kit` 的 `verify-this` 与 `control-ui`/`control-cli`，核心都是把验证变成可对比、可复现的本地证据。
4. **分清上下文载体**：多步触发流程进 Skill，需要客观对照的检查靠脚本/子代理（如 `ci-watcher`），而低成本高确定性的编码红线（如禁止内联 import、枚举 `never` 穷尽检查）直接用极简常驻 Rule 交给编译器和静态检查兜底。

## 参考

- 综合自官方仓库插件文档 `dyl-stack`（`README.md`、`agents/dyl-agent.md`、`skills/principle-the-algorithm/SKILL.md`、`skills/dyl-mode/SKILL.md` 及 `references/requirements.md`、`playbooks/*.md`、`skills/dyl-review/SKILL.md`、`skills/dyl-ready-pr/SKILL.md`、`skills/build-figma/SKILL.md` 及 `references/*.md`）。
- 综合自 `cursor-team-kit`（`README.md`、`agents/ci-watcher.md`、`skills/control-ui/SKILL.md`、`skills/control-cli/SKILL.md`、`skills/verify-this/SKILL.md`、`skills/run-smoke-tests/SKILL.md`、`skills/loop-on-ci/SKILL.md`、`skills/check-compiler-errors/SKILL.md`、`skills/new-branch-and-pr/SKILL.md`、`skills/review-and-ship/SKILL.md`、`skills/weekly-review/SKILL.md`、`skills/workflow-from-chats/SKILL.md`、`rules/no-inline-imports.mdc`、`rules/typescript-exhaustive-switch.mdc`）。
