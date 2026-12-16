---
title: "pstack 怎样做模型分层预算与初始化配置？"
description: "解析 setup-pstack 的角色模型表、预算分级、auto 语义与跨平台配置落盘机制。"
breadcrumb: true
article: true
editLink: false
category:
  - "Skills 与工作流"
tag:
  - "基础"
  - "细节题"
  - "项目实战"
prev:
  {
    text: "Poteto Mode（pstack）是什么？它怎样把 AI 编程变成工程工作流？",
    link: "/ai-skills/pstack/pstack-overview.html",
  }
next:
  {
    text: "poteto-mode 怎样路由任务，提示词该怎么写才不跑偏？",
    link: "/ai-skills/pstack/pstack-router-and-prompting.html",
  }
---

# pstack 怎样做模型分层预算与初始化配置？

> 一句话点题：`/setup-pstack` 不是简单的“选一个全局默认模型”，而是根据你的账号权限探测可用模型，按预算档位给 12 个工程角色分配模型与推理强度，并把结果落盘到对应运行时的规则文件中。

## 为什么不能所有任务都用同一个最强模型？

很多团队刚上手多 Agent 工作流时，容易走两个极端：要么全部塞给最贵、推理最慢的旗舰模型，跑一次 PR 审查把额度烧光；要么图省钱全用轻量模型，写出来的代码靠人工反复兜底。

pstack 的思路是把**角色能力**和**推理预算**拆开管理：写主干功能、修棘手 Bug、跑并发验证、做跨厂商代码评审，本质上是完全不同的脑力活动。初始化脚本 `/setup-pstack` 做的事情，就是先摸清当前环境能调用哪些模型，再帮你把“谁干重活、谁做机械验证、谁负责异构互审”写成一份声明式覆盖表。没有写进表的角色自动回退到技能内置默认值，只改你关心的少数几行即可。

## 安装入口与跨平台配置都在哪？

pstack 最初生于 Cursor 插件生态，后来通过社区移植版 `pstack-claude` 与跨平台安装器 `open-pstack` 扩展到了十余种命令行与 IDE 运行时。安装方式和命令前缀随宿主不同而变化：

- **Cursor**：在对话里直接输入 `/add-plugin pstack`，之后用 `/setup-pstack` 初始化。
- **Claude Code**：支持两条路线——官方上游插件市场 `/plugin marketplace add cursor/plugins` + `/plugin install pstack@cursor-plugins`（走运行时适配器翻译 Cursor 术语）；或者社区移植版 `michael-denyer/pstack-claude`（预翻译提示词并附带 `SessionStart` 自动路由钩子）。注意 Claude Code 会给插件命令加上 `pstack:` 命名空间，因此要执行 `/pstack:setup-pstack`。
- **多工具一键安装（`npx open-pstack`）**：需要 Node 20+（也可用 Homebrew 安装），会自动扫描 `PATH` 上已有的编程工具并弹出勾选列表，支持 `--only claude,pi`、`--yes`、`--dry-run`、`--list` 等参数。它会在本地目录（如 `~/.local/share/open-pstack/pstack`）暂存一份预编译好的技能树，再链接到各个宿主；例如针对 Antigravity 会单独准备一份去掉 `agents/` 目录的 `pstack-agy` 副本，而公共目录 `~/.agents/skills` 默认不勾选，以免 Codex 和 OpenCode 重复加载同一套技能。

这里顺便解释一个常被忽略的工程权衡：为什么 `pstack-claude` 要专门做一层移植，而不是直接让 Claude Code 跑上游 Cursor 适配器？原因在于上游适配器要求 Agent 在运行时把 Cursor 的工具名和模型名逐条翻译成 Claude Code 语义，既白白消耗上下文 Token，又可能翻译出错；而 `pstack-claude` 在安装前就通过模板脚本把工具名、12 个角色表和 `SessionStart` 路由钩子静态生成好，开箱即用。

不同运行时的配置加载机制差异很大——有的原生支持常驻规则，有的只能靠 Hook 注入上下文。下面这张表是各主流端落盘路径与加载方式的对照：

| 运行时                         | 配置文件路径                                                                                             | 加载进上下文的方式                                   | 模型探测来源                          |
| ------------------------------ | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------- |
| Cursor                         | `~/.cursor/rules/pstack-models.mdc`                                                                      | `alwaysApply: true` 常驻规则                         | `Task` 子代理可用 slug 或模型 API     |
| Claude Code（上游版）          | `~/.claude/rules/pstack-models.md`                                                                       | 规则目录加载 + 适配器映射                            | `Agent` 工具允许的模型参数            |
| Claude Code（`pstack-claude`） | `~/.claude/pstack-models.md`（支持 `$CLAUDE_CONFIG_DIR` 或项目根 `.claude/pstack-models.md`）            | 在 `CLAUDE.md` 中显式追加 `@<路径>`                  | `Agent` 接受的家族简称（`opus` 等）   |
| GitHub Copilot                 | `${COPILOT_HOME:-~/.copilot}/pstack-models.md`                                                           | `SessionStart` 钩子校验并注入                        | `task` 工具的 `model` 枚举完整 ID     |
| Antigravity（`agy`）           | `~/.gemini/config/pstack-models.md`                                                                      | `SessionStart` 钩子跨边界注入                        | `invoke_subagent` 的 `Model` 档位枚举 |
| Codex / Pi / OpenCode 2        | `<codex-home>/pstack-models.md` / `~/.pi/agent/pstack-models.md` / `~/.config/opencode/pstack-models.md` | 分别通过 `AGENTS.md`、Pi 扩展、`opencode.jsonc` 引入 | 各自配置的模型列表或 CLI 枚举         |

在 `pstack-claude` 体系下，项目级 `.claude/pstack-models.md` 会随仓库提交，并在该仓库内覆盖用户全局配置（文件首部会带上一句声明，提醒同时加载了两份表的会话以项目级为准），适合团队统一评审面板与推理预算。

还有一些平台受限于沙箱或工具接口，落盘和调用方式会多出一层兜底：

- **Antigravity（`agy`）**：`~/.gemini/config/pstack-models.md` 位于系统保护边界内，Agent 文件工具可能被拦截无法直接读写；此时 `/setup-pstack` 会把完整路径与配置文本打印出来让用户手动保存，并依赖 `SessionStart` 钩子跨边界注入有效行。另外它的 `invoke_subagent` 只接受 `inherit` / `flash_lite` / `flash` / `pro` 四档枚举且没有推理强度参数，因此不写 `default effort` 和 `@level`。
- **Codex 与无独立参数端**：Codex 需要在 `<codex-home>/AGENTS.md` 中粘贴模型行与 `default effort`（但不贴 `session hook` 行），且部分宿主不暴露当前线程的活跃轮次元数据，导致 `session` 无法自动继承时必须显式指定一档 `reasoning_effort`。而在 Vibe、Freehand 等子代理工具没有 `model` 或 `effort` 参数的运行时中，配置表更多用于保留用户意图和记录路由钩子开关。
- **云端临时会话**：在如 `CLAUDE_CODE_REMOTE=true` 的无状态环境中，用户家目录不会持久化到下一次会话；若想稳定关闭自动路由钩子，必须在云端环境设置 `PSTACK_SESSION_HOOK=off` 或提交项目级 `.claude/pstack-models.md`。

## `/setup-pstack` 初始化到底做了哪几步？

不管在哪个端运行，`/setup-pstack` 本质上都是一条幂等的“探测 → 迁移 → 预算映射 → 校验落盘 → 可选增强”流水线。

```mermaid
flowchart LR
    A["1. 探测可用模型<br/>(枚举工具参数/API, 绝不编造 slug)"] --> B["2. 读取旧配置并清理<br/>(剔除退役角色, 升级旧版默认 pin)"]
    B --> C["3. 选择预算与确认角色<br/>(Cursor: large/medium/small<br/>Claude: default effort + @level)"]
    C --> D["4. 校验并幂等覆写<br/>(确认 slug 与推理档位合法, 接线生效)"]
    D --> E["5. 末尾两次可选提议<br/>(/create-verification-skill<br/>/create-formal-verification-skill)"]
```

在**推理预算（Reasoning Budget）**的设计上，Cursor 原版与 `pstack-claude` 有细微演进：

- **Cursor 版的阶梯预算**：围绕 `xhigh > high > medium > low` 四级梯子做整体平移，提供 `large`（保持默认 `xhigh`）、`medium`（全员降一档）、`small`（全员降两档）三个选项。所有角色封顶 `xhigh`，如果某一步降档后的目标 slug 在当前账号下不可用，脚本会自动往下找同一家族里不高于目标档位的最高可用 slug。不同模型家族的命名规则也不一样：
  - `claude-opus-5-5-xhigh-fast` 在 `medium` 下变成 `claude-opus-5-5-high-fast`，在 `small` 下变成 `claude-opus-5-5-medium-fast`（Opus 5.5 固定带 `-fast` 后缀）；
  - 本身默认在 `high` 的 `swarm workers`（`claude-opus-5-5-high-fast`），在 `small` 下会一路降到 `claude-opus-5-5-low-fast`；
  - 面板里的 `gemini-4-neon-xhigh` 在 `medium` / `small` 下依次变为 `gemini-4-neon-high` / `gemini-4-neon-medium`，且 Fable 5.2 与 Gemini 都没有 `-fast` 变体，生成时绝不会硬拼后缀。
- **`pstack-claude` 的灵活后缀**：支持 `low`、`medium`、`high`、`xhigh`、`max` 五档，默认 `default effort: session`（跟随当前会话档位），同时允许单个角色或评审面板里的某一个席位单独挂载 `@<level>`。这样既能保留全局省钱基调，又能在关键裁决席位临时拉满算力。一份典型的 `pstack-models.md` 片段长这样：

```markdown
feature, refactoring: sonnet
bug-fix: opus @xhigh
arena runners: opus, fable, sonnet, haiku
swarm workers: opus @medium

default effort: session
session hook: on
```

上面这份配置里，`feature, refactoring` 走继承自父会话的推理档位，而 `bug-fix` 单独钉在 `@xhigh`、`swarm workers` 降到 `@medium`；如果你想让某个角色恢复技能内置默认值，直接把对应那一行删掉即可。

## 12 个角色怎么分层，为什么这样分工？

在 `pstack-claude` 中，所有角色默认映射都收敛在单一真相源 `models.json` 里：它先把模型抽象成 `default`、`strongest`、`worker` 和 `panel` 四个能力档位（比如 Claude 对应 `opus` / `fable` / `sonnet` / 4 席面板，Codex 对应 `gpt-6.2-sol` / `gpt-6.2-astra` / `gpt-6.2-sol` / 4 席 GPT 面板，Muse 对应 `muse-wonder-1.0` / `muse-wonder-full-1.0` / `muse-spark-1.3` / 3 席面板），再把 12 个角色分别绑定到这四个档位上，并由 `tools/generate.mjs` 编译进各个技能文件。

把早期 Cursor 版的 9 个角色与 `pstack-claude` 扩充后的 12 个角色放在一起看，就能摸清 poteto 设计这套分层表的底层逻辑：

| 角色分组                         | 具体角色名                                                         | Cursor 默认值（`large`）                                                                 | `pstack-claude` 默认（Claude Code）                                 | 分层定位与原因                                         |
| -------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------ |
| 代码执行代理（Code Delegates）   | `feature, refactoring`                                             | `claude-opus-5-5-xhigh-fast`                                                             | `sonnet`（`worker` 档）                                             | 新特性与结构重构讲究高吞吐，新版拆给 `worker` 降本提速 |
| 高难度代码代理                   | `bug-fix`、`perf-issue`、`hillclimb`                               | `claude-opus-5-5-xhigh-fast`                                                             | `opus`（`default` 档）                                              | 根因排查、性能剖析与指标爬坡容错率低，需要高推理上限   |
| 裁决与文本写作                   | `judgment and prose`、`strongest judgment`（`pstack-claude` 新增） | `claude-opus-5-5-xhigh-fast`                                                             | `opus` / `fable`（`strongest` 档）                                  | 平时裁决靠 Opus；极难卡点再熔断升级到 Fable            |
| 多模型评审面板（Panels）         | `arena runners`、`arena cross-judge pool`、`interrogate reviewers` | 三家异构：`fable-5-2` + `opus-5-5` + `gemini-4-neon`（交叉裁判池仅留 `opus` + `gemini`） | `["opus", "fable", "sonnet", "haiku"]`（Codex/Muse 用各自多模型池） | 多席位并行出方案或挑刺，靠异构模型抵消单一模型盲区     |
| 群体与验证工人                   | `swarm workers`                                                    | `claude-opus-5-5-high-fast`                                                              | `opus`（运行时常降推理档或配便宜模型）                              | 并发拆分子任务或跑验证脚本，机械性更强，不需 `xhigh`   |
| 专项审计（`pstack-claude` 新增） | `thermos reviewers`、`no-comments reviewer`                        | 无（合并在通用评审中）                                                                   | `opus`                                                              | 双路并行查安全/质量（`thermos`）以及提交前清理冗余注释 |

这里面有三条非常关键的设计原则，面试或自建 Agent 团队时很容易被问到：

1. **为什么平时全用 `Opus`（`default`），却把 `Fable 5.2`（`strongest judgment`）锁在门外？**
   在评审面板之外，pstack 明确规定：**只因为“任务难”绝不足以触发 Fable 5.2**。它只在两种情况下允许出场——要么用户点名要用它，要么用任务默认模型在 `xhigh` 下跑了**两轮**同一份 brief 仍然验证失败。这是一道算力熔断器：绝大多数工程难题用 Opus 跑通 1-2 轮即可解决，把最重、最慢的模型留作最后的兜底，避免日常任务延迟爆炸。
2. **为什么验证工人（Verification）和 `swarm workers` 可以降档？**
   `poteto-mode` 规定所有验证子代理都走 `swarm workers` 这一行配置。写方案和改复杂逻辑是“开放空间搜索”，需要强推理；而按照既定验证技能去驱动 CLI、点击界面、比对输出是“有明确真值标准的确定性执行”，降低一到两档推理强度甚至换成更快的 `worker` 模型，省下的 Token 和时间非常可观，正确率却几乎不掉。
3. **为什么评审面板强调“跨厂商异构”？**
   同一厂商的同代或近亲模型往往共享训练语料和偏好盲区。Cursor 版早年曾把 Fable 和 Opus 一起放进 `arena cross-judge pool`，后来发现它俩同属 Anthropic 家族——凡是 Opus 看不出来的毛病，Fable 也常常盲从。因此新版特意把 cross-judge pool 收敛成“非父模型家族的优先级队列”，在多厂商环境下优先挑完全不同家族的模型担任裁判。

## 容易踩的坑：那些最常被误解的配置细节

### 1. `auto` 和 `inherit-parent` 不是模型名

很多用户习惯在配置里写 `auto`，以为这是某个智能路由模型。其实在 pstack 里，`auto` 和 `inherit-parent` 完全等价，它们都是**指令标记而非模型 slug**。只要某个角色填了这两个值之一，pstack 在派发子代理时就会**省略 `model` 参数**（在 Cursor 中还会改用 `generalPurpose` 而非默认绑定 Opus 的 `poteto-agent`），从而让子代理继承当前主对话的模型。在面板列表里写 `auto` 依然会占用一个并发槽位，但在 `arena cross-judge pool` 中会被直接跳过——因为继承父模型根本做不到“跨家族独立裁判”。

### 2. 面板列表的两种截然不同语义

同样是逗号分隔的模型列表，不同角色用法完全不同：

- **`arena runners` 和 `interrogate reviewers` 是并发清单**：列表里有几项，就并行启动几个子代理。想省钱最快的方式就是把列表从 4 个删减到 2 个。
- **`arena cross-judge pool` 是按序降级候选池**：每次只启动 **1 个** 裁判。调度器会从左到右扫描列表，跳过与父会话同厂商的条目，命中第一个异构模型就停止。

举个实际运行时的例子：假设你当前在 Cursor 主对话里用的是 `claude-opus-5-5-xhigh-fast`（父模型属于 Anthropic / Claude 家族），此时 `arena cross-judge pool` 配的是 `claude-opus-5-5-high-fast, gemini-4-neon-xhigh`。调度器扫描第一项发现同属 Claude 家族直接跳过，命中第二项 `gemini-4-neon-xhigh` 后立刻派出这 1 位跨厂商裁判；而如果你自己手误把列表写成了 `auto, claude-opus-5-5-high-fast, claude-fable-5-2-high`，`auto` 会因为代表父模型而被跳过，剩下两项又都是 Claude 家族，最终就找不到真正的异构裁判了。

### 3. 升级旧配置时，怎么区分“用户手改”和“过时默认 pin”？

Cursor 早期版本的 `/setup-pstack` 会把所有角色的默认值一股脑写进 `.mdc` 文件，结果一旦插件升级换了新默认模型，老用户的规则文件就会把过时模型“钉死（pin）”在上面。为了解决这个问题，新版规则引入了 `# defaults: 3` 版本锚点，重跑 `/setup-pstack` 时会执行一套保守迁移：

```yaml
---
description: pstack per-role model choices (overrides skill defaults)
alwaysApply: true
---
# defaults: 3
# budget: large (xhigh)
feature, refactoring: claude-opus-5-5-xhigh-fast
arena cross-judge pool: claude-opus-5-5-high-fast, gemini-4-neon-xhigh
```

- **剔除退役角色**：Cursor 端会清理 `hardest tasks`、`architect runners`、`reflect tooling`、`why investigators`，Claude Code 端还会清理 `how critics`。
- **识别旧版默认残留**：Cursor 端把 `# budget: unlimited` 收敛为 `large`；把缺少 `# defaults: 2` 时残留的 `grok-*` 默认槽位，以及旧版面板里的 `gemini-4-neon-high`、非 `neon` 的 `gemini-4-*` 或同厂商 `fable + opus + gemini` 交叉裁判组合，自动替换成新默认值并打印替换清单。Claude Code 端则额外把老配置里 `Agent` 工具不再接受的 `claude-` 完整模型 ID 自动改写为家族简称（即去掉 `claude-` 前缀后的单词）。
- **保留用户自定义**：凡是不符合“旧默认指纹”的行（例如用户刻意指定的某个模型或 `auto`），一律视为用户主动选择予以保留。想恢复某个角色到最新默认，只需直接删掉那一行即可。

### 4. GitHub Copilot 的“零默认”与沙箱约束

与 Cursor、Claude Code 不同，pstack 在 GitHub Copilot 上**不自带任何内置默认模型**。原因有两个：一是 Copilot 账号订阅下的可用模型差异极大，且不允许把 Claude 简写（如 `opus`）写进 Copilot 配置；二是 Copilot 的文件沙箱严格，Agent 直接用 `bash` 探测或读写 `~/.copilot/` 会频繁弹窗索权。

因此 Copilot 走了一套专门的 `copilot.md` 流程：首次使用必须交互式选出各档位模型，并用两段式单选（先选厂商再选模型 ID，当候选总数加 `inherit-parent` 不超过 8 个时才合并成一题）绕开客户端没有多选框的限制；如果是无交互模式（`-p` 或 `--no-ask-user`）且缺少配置，宁可退回 `inherit-parent` 并提示用户去交互会话补跑，也绝不擅自替用户拍板模型。写完后必须通过单次 `bash` 调用执行 `check-sheet.sh` 校验全部 12 个角色是否齐全、面板是否包含至少两家厂商（除非显式写入 `panel vendors: any`）；之后新会话由 `SessionStart` 钩子自动把配置表注入上下文。由于 Copilot 不会展开用户指令里的 `@~/` 路径，如果发现 `SessionStart` 上下文被其他插件顶掉，脚本还会建议把兜底路由说明直接追加进 `~/.copilot/copilot-instructions.md`。此外官方实测还踩过一个坑：**千万不要用 Haiku 级别的弱模型跑初始化**——冒烟测试中约有一半概率会幻觉出用户根本没选过的模型，至少要用 `gpt-5.4-mini` 或 Sonnet 级模型来执行 `/setup-pstack`。

## 初始化末尾的两个验证提议与成本控制

配置写完后，`/setup-pstack` 还会顺手检查你的项目里是否已经存在可驱动真实应用的验证能力，并按顺序提出两次一次性建议：

1. **`/create-verification-skill`（新手强烈建议答应）**：如果项目没有 `verify-*` 技能或现成端到端测试脚手架，它会提议生成一个项目本地技能，教会后续 Agent 像真实用户一样启动服务、点接口或跑 CLI，并在交付前先实跑验证一次。能让 Agent 自己闭环验活，是 pstack 提效最明显的一步。
2. **`/create-formal-verification-skill`（按需开启）**：单元测试只测人想得到的用例，而形式化验证能在限定范围内穷举检查某个核心不变量（比如“同一任务绝不会并发执行两次”）。只有当项目涉及**并发调度、重试幂等、复杂状态机或解析器**时才值得开启，普通 CRUD 项目直接回绝即可，日后需要再补。

最后，如果在日常使用中觉得 Token 消耗太快，有 4 个立竿见影的调节旋钮：

- **预算降档与强弱搭配**：重跑 `/setup-pstack`，把推理预算降到 `medium` 或 `small`；更实用的组合是“主对话留强模型做架构规划与验收，`feature, refactoring` 与 `swarm workers` 换成更快更便宜的模型”（`pstack-claude` 默认把新特性与重构拆到 `sonnet` 档正是这个思路）。
- **善用 `auto` / `inherit-parent`**：把不追求独立视角的辅助角色设成 `auto` 或 `inherit-parent`，直接复用当前聊天窗口的模型与配额。
- **缩减面板并发席位**：`arena runners` 与 `interrogate reviewers` 每多填一个模型就会多派一个并行子代理，把 4 席或 3 席裁成 2 个异构模型，评审开销立减三到五成。
- **把 `/poteto-mode` 留给高风险任务**：它天生会开启 Playbook 编排、独立审校与验证闭环，适合跨文件重构、疑难 Bug 和性能调优；改一行文案或明显的小修直接普通对话完成即可。

## 小结

- `/setup-pstack` 的核心产物是一份**按角色覆写的模型与推理强度清单**，缺省行自动回退到技能内置默认，方便只覆盖少数关心的角色。
- 模型分层遵循**“日常默认走主力强模型、极难卡点再熔断升级 Fable、机械验证降档走 `swarm workers`、评审面板强制跨厂商异构”**四条原则。
- `auto` / `inherit-parent` 不是模型名而是“省略 `model` 参数以继承父会话”；`arena runners` 列表长度决定并发数，而 `arena cross-judge pool` 是按顺序挑 1 个异构裁判的候选池。
- 跨运行时差异主要落在配置文件路径与加载时机（如 Cursor `.mdc` 常驻、Claude Code `@` 引用与项目级覆盖、Copilot 零默认且依赖 `SessionStart` 注入与 `check-sheet.sh` 校验）。
- 善用 `/create-verification-skill` 建立闭环自检，并通过降档预算、缩减面板席位、合理使用 `auto` 和按需触发 `/poteto-mode` 来守住 Token 成本。

## 参考

- 综合自 `cursor/plugins` 仓库 `pstack` 文档：[01-setup.md](file:///Users/zhaoge/Desktop/wmz/develop/interview/docs/cursor-plugins/pstack/docs/guide/01-setup.md) 与 [setup-pstack/SKILL.md](file:///Users/zhaoge/Desktop/wmz/develop/interview/docs/cursor-plugins/pstack/skills/setup-pstack/SKILL.md)
- 交叉验证自 `pstack-claude` 跨平台移植仓库：[models.json](file:///Users/zhaoge/Desktop/wmz/develop/interview/docs/pstack-claude/plugins/pstack/models.json)、[setup-pstack/SKILL.md](file:///Users/zhaoge/Desktop/wmz/develop/interview/docs/pstack-claude/plugins/pstack/skills/setup-pstack/SKILL.md)、[copilot.md](file:///Users/zhaoge/Desktop/wmz/develop/interview/docs/pstack-claude/plugins/pstack/skills/setup-pstack/copilot.md) 及 [runtimes.md](file:///Users/zhaoge/Desktop/wmz/develop/interview/docs/pstack-claude/plugins/pstack/skills/setup-pstack/references/runtimes.md)
