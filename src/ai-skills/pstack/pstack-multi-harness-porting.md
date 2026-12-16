---
title: "一套 Skill 怎样跑在 14 个 Agent 运行时？对比原版与 pstack-claude 工程设计"
description: "深入对比原版运行时映射与 pstack-claude 构建期转译、Hooks 路由及各宿主踩坑。"
breadcrumb: true
article: true
editLink: false
category:
  - "Skills 与工作流"
tag:
  - "进阶"
  - "原理深入"
  - "体系化"
prev:
  {
    text: "多 PR 并行与栈式合入，autopilot、shipping 与 worktree 清理怎样不出错？",
    link: "/ai-skills/pstack/pstack-autopilot-and-worktree.html",
  }
next:
  {
    text: "怎样让工作流越用越懂你？automate-me、reflect、correct 与双盲 eval",
    link: "/ai-skills/pstack/pstack-self-evolution-and-eval.html",
  }
---

# 一套 Skill 怎样跑在 14 个 Agent 运行时？对比原版与 pstack-claude 工程设计

> 一句话点题：多宿主 Skill 移植的核心分水岭在于**把“模型运行时脑内查表”变成“构建期静态转译 + 宿主生命周期注入 + 自动化门禁”**——原版靠会话里人肉翻译 Cursor 原语不仅烧 Token 还频频翻车，而 `pstack-claude` 通过同步管线、单源广播与钩子协议，把同一套工作流稳定地跑在了 14 个核心目标和 16 个运行时入口上。

---

## 为什么原版「运行时脑内转译」会越跑越脆？

原版 Cursor `pstack` 在跨平台初期（见 `docs/harness/claude-code.md`）采取的是**“原文不动、现场查表”**策略：所有 `SKILL.md` 里依然保留 Cursor 的原生术语，然后要求 Claude Code 在每次会话启动时先读一遍 `claude-code.md`，靠模型在推理期实时把原语替换成目标宿主接口。

| 维度       | 上游 Cursor 原文                         | 原版方案（运行时脑内查表）                               | `pstack-claude`（构建期静态转译）                        |
| ---------- | ---------------------------------------- | -------------------------------------------------------- | -------------------------------------------------------- |
| 工具调用   | `Task`、`AskQuestion`                    | 会话里靠查表临时改成 `Agent`、`AskUserQuestion`          | `sync.mjs` 在构建期直接改写成 Claude 原语                |
| 技能调用   | 带 `disable-model-invocation: true`      | `Skill` 工具拒调，只能退化为 `Read` 文件正文             | 剥离该标记，恢复原生 `Skill` 自动调用能力                |
| 子代理定义 | `poteto-agent` 头硬编码 Cursor 模型 Slug | 每次调用必须手工传 `model` 覆盖，漏传即报错              | `substitutions.json` 删掉 `model:` 行，由调用方按表传参  |
| 模型配置   | `~/.cursor/rules/pstack-models.mdc`      | 映射为 `~/.claude/rules/pstack-models.md` 并在规则里转换 | 统一成各宿主的 `pstack-models.md`，由 Hook 校验注入      |
| 扩展成本   | 仅面向 Cursor                            | 每新增一个宿主都要模型做“Cursor → Claude → 宿主”两跳转译 | 以 Claude 原语作唯一 IR，各宿主只需维护单跳 `*-tools.md` |

在白板上推演就会发现，原版思路在只有一两个宿主时勉强能跑，一旦进入真实工程高频使用，会立刻暴露出四个硬伤：

1. **白烧上下文 Token**：每次新会话都要把整份映射规则塞进上下文，且模型在多步编排中只要漏掉一次映射就会把 `Task` 或 `generalPurpose` 传给工具导致 Schema 报错；
2. **`Skill` 工具直接拒调**：上游给几乎所有 Skill 的 frontmatter 都加了 `disable-model-invocation: true`，导致 Claude Code 的 `Skill` 工具拒绝拉起工作流，原版只能让模型退化为直接 `Read` 文件正文；
3. **`poteto-agent` 携带 Cursor Slug 透传风险**：原版 `poteto-agent` 文件头写死了 Cursor 模型标识（如 `claude-opus-5-5-xhigh`），一旦主代理调用 `Agent` 时忘了同时传递 `model` 和 `effort` 覆盖，Cursor Slug 就会直达 API 报错；
4. **多宿主两跳必崩**：如果再往 Codex、Copilot、Pi、Antigravity 等十几个宿主扩展，指望模型现场完成两跳转译根本无法保证可靠性。更麻烦的是配置层也得跟着人工拆解：原版连 `setup-pstack` 都要在文档里手把手教模型把 `claude-opus-5-5-xhigh-fast` 改写为 `opus xhigh`、把 `gemini-4-neon-xhigh` 改写为 `inherit-parent`，并反复叮嘱不得写进 `CLAUDE.md` 而只能覆写 `~/.claude/rules/pstack-models.md`。

---

## `pstack-claude` 的核心转向：构建期转译与校验门禁

`pstack-claude` 彻底抛弃了“Cursor 原文留仓、运行时查表”的做法，改为以 **Claude Code 原语作为唯一中间表示（IR）**：在仓库构建与同步阶段就把 Cursor 概念清洗干净，把 **69 个 Skill 目录**（45 个公开技能 + 24 个 `principle-*` 原则叶子）变成一份干净、标准化的共享资产，再通过“生成器广播 + 分发器隔离安装”送到各个宿主。

```mermaid
flowchart LR
  U["upstream.json<br/>锁定 pstack / team-kit / thermos SHA"] --> S["sync.mjs<br/>substitutions.json 替换 + deriveSkill"]
  F["forks.json<br/>声明式策略分叉登记"] --> S
  S -->|"三方合并 + denylist 扫描"| P["plugins/pstack/skills/<br/>共享 Claude-IR 技能树"]
  M["models.json + VERSION + runtimes.mjs"] --> G["generate.mjs<br/>广播版本/模型/前言 + --check 门禁"]
  P --> G
  G --> O["open-pstack<br/>原子暂存 + 按宿主 layout 装配"]
  O -->|"标准插件 / 剔除 agents / 覆写根清单"| H["14 个核心宿主 + 共享技能目录"]
```

### 1. `upstream.json` + `sync.mjs`：把 Cursor 清洗和策略分叉关进笼子

仓库通过 `tools/upstream.json` 锁定三个上游组件的精确 SHA——`pstack`（`b87eb86`）、`cursor-team-kit`（`e46364b`）和 `thermos`（`118e73b`），并用 `exclude` 字段把 `.cursor-plugin/`、`automations/`、`make-bot-ui/`、`control-cli/`、`control-ui/` 等 Cursor 专属产物挡在门外。

每次同步上游时，`tools/sync.mjs` 先用 `tools/substitutions.json` 对上游文本做有序替换，随后调用 `deriveSkill` 派生出目标形态，再执行**旧上游 vs 新上游 vs 本地仓**的三方合并。这里有几条非常扎实的工程防线：

- **前缀包容顺序校验**：`parseSubstitutions` 会检查所有字面量替换规则，如果后面规则的 `pattern` 包含了前面某条规则的 `pattern`（例如 `.cursor/skills/` 排在 `~/.cursor/skills/` 前面会导致后者永远匹配不到），解析期直接报错中断；
- **`forks.json` 强制登记**：任何本地策略分叉或端口特性（`kind` 限定为 `policy` 或 `port-feature`，必须填写 `why`、`since`、`upstream`）都要登记在 `tools/forks.json`。未登记的分叉文件会直接阻断同步写入；
- **`denylist` 残余拦截**：合并后的所有有效文本——哪怕是带着 `<<<<<<< local` 冲突标记的文件——都会被 `denylist` 逐行扫描。只要还残留 `AskQuestion`、`generalPurpose`、`.cursor/`、`/visualize` 或带后缀的 Cursor 模型 Slug，同步立刻失败并给出修复提示。

### 2. Frontmatter 清洗与布局治理

在 `tools/generate.mjs` 的 `portFrontmatter` 和 `validatePluginLayout` 中，构建期直接消除了几个经典的多宿主冲突：

- **删除 `commands/` 目录**：Claude Code 会同时把 `commands/` 和 `user-invocable` 的 Skill 列进斜杠菜单，留着 `commands/` 只会让每个命令重复出现两次；
- **删除插件根 `plugin.json`**：Codex 会优先读取根目录符合 Agent Plugins 规范的 `plugin.json` 而跳过 `.codex-plugin/plugin.json`，导致 Codex 彻底漏掉 `SessionStart` hooks，因此各宿主清单必须留在各自子目录（`.claude-plugin/`、`.codex-plugin/`、`.github/plugin/`、`.muse-plugin/`）；
- **移除 `disable-model-invocation: true`**：构建期将其剥离后，自动路由钩子才能用 `Skill` 工具正常拉起 `poteto-mode`；
- **隐藏原则叶子并兼容 Codex**：24 个 `principle-*` 叶子在构建期被改写为 `user-invocable: false`，不占用斜杠菜单；但 Codex 会忽略该字段，于是 `tools/harnesses/codex.mjs` 的 `planFiles` 专门为每个 `principle-*` 生成 `agents/openai.yaml`（写入 `allow_implicit_invocation: false`），阻止其进入 Codex 隐式目录；
- **命名空间强校验**：`.claude-plugin/plugin.json` 禁止手写 `"agents"` 数组（保留 Claude Code 默认注册 `agents/` 目录），同时扫描全树 `subagent_type` 调用，禁止出现裸写的 `poteto-agent` 或 `comment-sicko`，强制写成 `pstack:poteto-agent`。

### 3. `generate.mjs` 单源广播与 `open-pstack` 原子安装

`tools/generate.mjs` 充当全仓事实的单源广播器：它从 `VERSION`、`plugins/pstack/models.json` 和 `tools/runtimes.mjs` 自动向各宿主清单、Skill 的 `## Models` / `## Reasoning effort` 小节、Copilot 的 `sheet.awk` 角色表以及 `README.md` 的自动路由名单同步信息。对设置了 `skillPreambles: true` 的宿主（如 Codex、Copilot），生成器还会根据该宿主映射表 `Per-skill notes` 里的技能清单，自动在对应 `SKILL.md` 首个标题下方注入导读前言。CI 中运行 `bun tools/generate.mjs --check`，一旦发现陈旧副本、非生成区硬编码 `claude-*` 模型名（`strayModelSlugs`）、失效相对链接或缺少可执行权限的 Hook 脚本即刻阻断。

分发层的 `open-pstack`（`installer/`）则解决了包管理器路径漂移与并发崩溃问题：npm 缓存和 Homebrew 版本目录每次升级都会变，直接做软链接必然断裂。`open-pstack` 先把插件暂存到固定路径 `~/.local/share/open-pstack/pstack`（或 `$XDG_DATA_HOME` 下），并采用“同级 `.pstack-stage-<pid>-<dest>-XXXXXX` 临时目录”机制：

1. 先把文件拷贝进临时目录下的 `new/` 子目录，按宿主的 `layout` 规则剔除（如 Antigravity 剔除 `agents/`）或覆写（如 Vibe 把 `vibe/plugin.json` 铺到根目录）；
2. 将旧版重命名为 `old/`，再把 `new/` 原子 `renameSync` 到目标路径，若中间出错则把 `old/` 换回；
3. 把 `new/` 和 `old/` 压在临时目录下一层，可以防止像 Vibe 这样扫描父目录所有清单的宿主在崩溃后误把残留目录当成第二个 `pstack`；下次运行还会跳过活着的 PID 清理死掉的残留目录。

同时，共享目录 `~/.agents/skills/`（`id: "skills"`）**默认不勾选**，专门留给 Gemini CLI、Prime Agent 或 DeepSeek Harness，避免 Codex 和 OpenCode 既读原生插件又读共享目录导致每条技能加载两次。

---

## 14 个核心目标与 16 个入口怎么对齐？宿主差异全景

先对齐一组常被混淆的数字：`docs/reference.md` 的支持表列出了 **16 个运行时入口**，而 `tools/runtimes.mjs` 注册了 **13 个非 Claude 运行时（`RUNTIMES`）**，加上基准的 `CLAUDE_CODE` 构成 `OBLIGED` 中的 **14 个核心目标**；其余 2 个（Gemini CLI、Prime Agent）没有独立构建适配器，直接复用 `~/.agents/skills/` 共享目录映射。

在分发维度上，`installer/lib/harnesses.mjs` 又把这些入口划成三类：第一类（Claude Code、Codex、Pi、Copilot、OMP、OpenCode 2）由宿主自带的 `plugin` / `install` 命令直接拉取 Git 仓库，无需本地副本；第二类（Muse、Grok Build、MiniMax Code、Vibe、Antigravity、Freehand）依赖 `open-pstack` 暂存的本地插件副本完成拷贝、覆写或软链；第三类（Gemini CLI、Prime Agent、DeepSeek Harness）则通过 `open-pstack --only skills` 统一软链到 `~/.agents/skills/`。

| 运行时入口                   | 所属层级               | 自动路由方式                                       | 子代理与 Worktree 隔离                                               | 模型与推理强度映射                                                  | 核心工程约束与差异                                                             |
| ---------------------------- | ---------------------- | -------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| **Claude Code**              | `CLAUDE_CODE` 基准     | `SessionStart` Shell Hook                          | `Agent` + 原生 `isolation: "worktree"`                               | `opus`/`fable`/`sonnet`/`haiku` + `effort`                          | 云端 `$HOME` 为空需靠环境开关；GraphQL 被拒时降级 REST                         |
| **Codex**                    | `RUNTIMES`（前缀）     | `SessionStart`（POSIX + PS1），需 `/hooks` 信任    | `spawn_agent` + 手动建 worktree                                      | 需查实时 schema；`session` 靠 `codex-session-effort.mjs` 读 rollout | 默认 `workspace-write` 锁死 `.git`，写检查点需提权或配白名单                   |
| **Pi**                       | `RUNTIMES`（前缀）     | 扩展于每次 Agent 启动注入系统提示                  | `pi --mode rpc` 或 `hc`/`t3`/`orca`/`rex` 宿主，原生 worktree        | 按当前登录 Provider 查 `models.json` 映射 + `--thinking`            | 20 个 TS 文件补齐 62 项等价层；后台运行期拦截 `sleep >= 2s`                    |
| **GitHub Copilot**           | `RUNTIMES`（前缀）     | `.github/plugin/` 独立 `SessionStart` Hook         | `task`（CLI 用 worktree，App 用 `create_session`）                   | 无默认模型；`setup-pstack` 现场选模 + `reasoning_effort`            | `PreToolUse` 白名单放行插件读取与脚本，永远返回 `exit 0`                       |
| **Muse**                     | `RUNTIMES`             | 原生插件 `SessionStart`，需 `muse plugins approve` | `subagent_spawn`（`worktree_isolation`）或 Workflow 子节点           | `subagent_spawn` 无法传模；仅 Workflow 子节点可配 `model`/`effort`  | 目录上限 32 KB 会压缩技能描述；单模型家族下多模型对抗降级                      |
| **Antigravity (`agy`)**      | `RUNTIMES`             | `SessionStart` 输出 `injectSteps` JSON             | `invoke_subagent` 路由到内置 `self`/`research`，`Workspace: "share"` | 仅认 `inherit`/`flash_lite`/`flash`/`pro`，无 `effort`              | 安装时刻意剔除 `agents/` 避开 4 倍配额账单；单厂商无法跨家族盲审               |
| **MiniMax Code**             | `RUNTIMES`             | 复用 Claude Hook（识别 `MINIMAX_PLUGIN_ROOT`）     | `task` 指定 `pstack:*` 或 `worker`，需手动建 worktree                | `<provider>/<model>` + `effort`（不匹配型号会直接报错）             | 环境变量固定白名单过滤了 `MINIMAX_DATA_DIR`，sheet 固定写 `~/.minimax/`        |
| **OpenCode 2**               | `RUNTIMES`             | 插件在根会话每步模型调用时注入                     | `subagent` + `session.move` 迁入预先建好的 worktree                  | `providerID/modelID#variant`，无独立 effort 字段                    | 默认无 `cancel` 取消工具；`reflect` 依赖 `OPENCODE_SESSION_ID` 导出            |
| **Vibe**                     | `RUNTIMES`             | `session_start` Hook（Bash/PS1）                   | `agents.spawn` 绑定 `config_name`，需先建 worktree                   | 无逐次传模字段，模型靠 `agents/*.toml` 的 `active_model` 静态绑定   | 原生清单必须铺在插件根目录；无内置唤醒工具，不可自唤醒                         |
| **OMP**                      | `RUNTIMES`             | 插件在主代理每回合前注入                           | `task` 调广告 roster，靠前置 worktree 隔离                           | 依赖 `omp models` 与 `task.agentModelOverrides`                     | 技能使用 `skill://pstack/<name>` URL；受 `restrictedFolders` 限制不能直接 `cd` |
| **Kimi Code CLI**            | `RUNTIMES`             | 启用插件时静态写入系统提示                         | `Agent` 映射到 `coder`/`explore`/`plan`                              | 由运行时决定，无单次 `effort` 参数                                  | 不支持 `user-invocable` 隐藏原则技能；无运行中 `SendMessage` 机制              |
| **Grok Build**               | `RUNTIMES`             | 仅靠技能描述软提示，不保证注入                     | `spawn_subagent`（支持 `isolation: "worktree"`）                     | 无 `effort` 参数，默认省略 `model`                                  | 无 `SessionStart` 硬注入；`send_subagent_message` 默认关闭                     |
| **DeepSeek Harness**         | `RUNTIMES`（技能直连） | 无自动路由（需手动点名 `poteto-mode`）             | `subagent` + `cwd` 指向手建 worktree                                 | `list_subagent_models` 查询三元组（provider/model/effort）          | 仅走 `~/.agents/skills/` 软链；无插件包、Hook 与全局角色表                     |
| **Freehand**                 | `RUNTIMES`（技能直连） | 无自动路由（会话首条 `/poteto-mode`）              | 无原生子代理分发工具                                                 | 启动参数 `--model` / `--effort` 控制全会话                          | 仅装入 `~/.freehand/skills/`；需独立审查的流程受限                             |
| **Gemini CLI / Prime Agent** | 共享目录映射           | 无自动路由                                         | 各自遵循 `~/.agents/skills/` 发现机制                                | 依赖宿主自身模型配置                                                | 文档级共享目录对齐，未做真机全链路验证                                         |

---

## 典型宿主深度拆解：Hooks 绕沙箱、4 倍计费规避与扩展补全

真正决定移植成败的，往往不是工具名替换，而是各个宿主在**Hooks 注入边界、计费策略、进程调度与权限沙箱**上的真实暗坑。

```mermaid
flowchart TD
  H["session-start.sh <runtime>"] --> R["read-sheet.sh 读并转码 sheet<br/>（支持 UTF-16LE）"]
  R --> C{"PSTACK_SESSION_HOOK=off<br/>或 sheet 含 session hook: off ?"}
  C -->|"是"| B{"runtime 类型"}
  B -->|"claude / codex / vibe / minimax"| E1["直接 exit 0 静默退出"]
  B -->|"agy / copilot / muse"| E2["置 off=1 继续执行<br/>仅剔除路由指令，保留校验后的角色行"]
  C -->|"否"| O["按宿主格式输出<br/>JSON / injectSteps / 纯文本"]
```

### Claude Code：基准层与云端会话降级

`hooks/session-start.sh` 在 Claude Code 下会优先读取项目根目录的 `.claude/pstack-models.md`（覆盖用户目录 `~/.claude/pstack-models.md`）。但在云端 Claude Code 会话中，`$HOME` 启动时是空的、用户级配置文件传不进去，想要关掉自动路由就只能依赖环境变量 `PSTACK_SESSION_HOOK=off`。此外，云端会话还会拒绝 GitHub 的 GraphQL 请求，因此 `watch-pr`、`ship-pr` 和 `babysit` 在捕获 `graphql-refused` 错误后，会自动降级到 `gh api repos/<owner>/<repo>/pulls/<number>` 等 REST 接口读取 PR 与检查状态。

### Antigravity（`agy`）：剔除 `agents/` 规避 4 倍配额与 24 KB 截断

Antigravity 的适配是最具代表性的“反直觉”工程决策：

- **主动砍掉 `agents/` 目录**：Antigravity 对插件自带的自定义代理按标准 Gemini 配额的 **4 倍**计费（`antigravity-cli#1890`），而内置的 `self` 和 `research` 子代理按标准费率计费。因此 `open-pstack --only agy` 在暂存到 `pstack-agy` 时特意排除顶层 `agents/` 目录，`agy-tools.md` 规定读写命令/MCP 场景一律派发 `TypeName: "self"`，纯只读检索才用 `TypeName: "research"`，并把 `comment-sicko.md` 等便携指令文件放到 `poteto-mode/references/agents/` 下供子代理按需读取；
- **显式防截断读取**：Antigravity 原生加载器只会注入 Skill 正文的前 **24,000 字节**，所以映射要求主代理和子代理必须显式调用 `read_file` 完整读取 `poteto-mode/SKILL.md`，以免遗漏文末的 `## Models` 与 `## Reasoning effort`；
- **越过保护边界喂给配置**：`~/.gemini/config/pstack-models.md` 位于 Antigravity 系统保护边界之后，模型工具无法直接读取，于是 `session-start.sh` 在钩子进程里校验该表，即使用户开启了 `session hook: off` 也依然把合法角色行重建进 `injectSteps` 的 `systemMessage`；
- **接纳能力缺失而非造假**：`invoke_subagent` 的 `Model` 只认 `inherit`、`flash_lite`、`flash`、`pro`，不能跨厂商选模。`agy-tools.md` 严禁模型用 `pro`/`flash`/`flash_lite` 假装多模型对抗，要求 `arena` 和 `interrogate` 保持默认继承并直接向用户报告“未建立模型多样性”，同时跳过 `arena` 的跨家族裁判阶段。

### Pi：20 个 TS 文件补齐 62 项等价层与禁轮询拦截

Pi 不原生提供 Claude Code 风格的子代理生命周期工具，因此 `pstack-claude` 在 `plugins/pstack/pi/` 下用 **20 个 TypeScript 文件**写了一套完整的等价运行时扩展，并在 `docs/pi-equivalence.md` 维护了一张 **62 条细分条目**的对照矩阵（覆盖工具、Agent、Hooks、路径、技能、CLI 与模型七大类，标注了每条的 `extension`/`native`/`mapping`/`difference` 状态及自动化或真机 `VERIFIED` 证据）。

这套扩展有三个亮点：

1. **五种代理宿主平滑切换**：子代理默认以隐藏的 `pi --mode rpc` 子进程启动，通过 stdin 的 JSON-RPC `steer` 接收 `send_message`；如果在配置表写了 `pi agent host:`，还可以把子代理直接打开到 `t3`（T3 Code 线程）、`hc`（herdr-core 终端）、`rex`（Rex 标签页）或 `orca`（Orca 工作区标签页）里让人实时围观（优先级 `t3 > hc > rex > orca > rpc`）；
2. **用钩子拦截模型轮询坏习惯**：即使提示词里强调“后台代理完成后会自动唤醒，不要 `sleep` 轮询”，模型还是经常忍不住在 `bash` 里写 `sleep 30`。于是 `agent-tools.ts` 结合 `sleep-wait.ts` 注册了 `tool_call` 拦截器——只要当前仍有后台代理在运行（`runner.busy`）且 `bash` 命令里包含时长大于等于 2 秒的前台 `sleep`（忽略引号内字符和直接加 `&` 放后台的命令），扩展直接拦截并退回错误提示，逼着模型结束回合等待通知；
3. **费用透明提醒**：Pi 允许用 ChatGPT 登录走 OpenAI 模型或直连 Anthropic，但通过 Pi 调 Claude 模型是按 Token 额外计费、不走 Claude 订阅额度的，文档明确提醒每个子代理都会叠加账单。

### GitHub Copilot：UTF-16LE 校验、白名单放行与永不非零退出

GitHub Copilot CLI 与 Copilot App 共享 `~/.copilot` 插件目录，其适配难点集中在权限沙箱与钩子协议：

- **声明顺序去重**：Copilot 优先加载 `.github/plugin/plugin.json` 而忽略 `.claude-plugin/plugin.json`，项目借此把 Copilot 专属的 `hooks/copilot-hooks.json` 挂在前面，避免 Claude Code 的钩子被重复执行；
- **绕过路径沙箱与编码坑**：Copilot 限制模型读取工作区外的文件，且不自带默认模型列表。首次触发时由 `setup-pstack` 枚举 `task` 工具里可见的模型供用户按厂商挑选，写入 `~/.copilot/pstack-models.md`。之后 `SessionStart` 和 `PreToolUse` 共用 `read-sheet.sh`（支持 Windows 常见的 **UTF-16LE** 解码）和 `sheet.awk` 校验该表，在 Hook 层把合法角色重建进上下文——这样模型不需要申请工作区外的文件读权限；
- **严格白名单与永远 `exit 0`**：`hooks/pre-tool-use.sh` 拦截 `view|task|bash` 三类调用并按三套规则决策：
  - `view`：路径位于 `COPILOT_PLUGIN_ROOT` 内且不含 `.`、`..` 分段时直接放行，免去用户每次确认插件目录读权限；
  - `bash`：仅当调用注册脚本（`log.sh`、`check-sheet.sh`、`find-transcript.mjs`、`resume.mjs`、`check-playbooks.mjs`、`worktree-audit.mjs`）且参数契约合法、无 `; | & $ \` < > ( ) \ "` 等元字符、路径解析在工作区内部时才放行；
  - `task`：当 `agent_type` 以 `pstack:` 开头且 `model` 不在已保存的合法模型列表中时直接拒绝，并在原因里列出允许的模型 ID。

  最关键的一条协议约束是：**只要 Copilot 的 `PreToolUse` hook 返回非零退出码，宿主就会直接判工具调用失败**；因此 `pre-tool-use.sh` 所有分支末尾都必须强制 `exit 0`，靠 stdout 输出 JSON 决定放行或拒绝。

- **跨回合自唤醒能力的宿主分层**：在无人值守场景（如 `babysit`、`autopilot-full`）下，各宿主的“回合结束后自唤醒（`wakeUp`）”能力并不对等——Claude Code 依赖动态 `/loop`、Pi 扩展提供最小限幅 60 秒的 `schedule_wakeup`、Copilot App 依赖 `save_session_automation`、Codex CLI 交互会话靠 `create_goal`（但 `codex exec` 退出即终止），而 Antigravity、Vibe、Muse、DeepSeek Harness 等均按“无法自唤醒”降级为仅在当前回合内执行。

---

## 跨宿主适配中绕不开的三大架构取舍

1. **只读子代理大多无法“硬件强制”**
   除了 Claude Code 的 `Explore`、Copilot 的 `explore`/`code-review`、Kimi 的 `explore` 或 OpenCode 显式拒绝写权限的代理之外，Codex（`agent_type` 仅是角色倾向而非沙箱）、Muse、Vibe、Grok Build、DeepSeek Harness 和 Antigravity `self` 都不提供工具级的 `readonly` 参数。工程上的妥协是**“提示词声明只读 + 事后主代理查 `git diff` 核对”**；若某条流水线硬性要求文件系统级只读隔离，则必须切到支持只读沙箱的宿主或直接标记该步骤阻塞。

2. **Codex `workspace-write` 锁死 `.git` 目录与检查点绕行**
   在 Codex 默认的 `workspace-write` 沙箱下，`.git` 目录处于只读保护中，而多 worktree 共享的检查点机制（`resume.mjs`）恰恰需要把状态写入 Git common directory 下的 `.git/pstack/`，从而在 `begin`/`publish` 时触发 `EPERM`。工程上只能分两种情况处理：
   - 交互式 `on-request` 策略下，通过 `sandbox_permissions: "require_escalated"` 弹窗请求用户提权放行单次写入；
   - 无人值守的 `never` 策略下，必须在 `~/.codex/config.toml` 中配置 `[permissions.pstack.filesystem]` 显式授予 `.git/pstack` 绝对路径写权限，并用 `codex exec -c 'default_permissions="pstack"'` 启动（且不可同时传 `-s`/`--sandbox`，否则会覆盖权限 profile）：

     ```toml
     [permissions.pstack]
     extends = ":workspace"

     [permissions.pstack.filesystem]
     "/absolute/path/to/repo/.git/pstack" = "write"
     ```

3. **单厂商环境下的多模型对抗退化**
   `arena` 和 `interrogate` 的核心价值在于跨模型家族或跨厂商盲评，但在 Antigravity、Muse（单模型家族）或仅接入单一模型的环境中根本选不出异构模型。`pstack-claude` 的原则是**宁可降级也不伪造多样性**：在支持调整思考强度的宿主（如 Codex、Copilot 单厂商账号）改用不同 `reasoning_effort` 梯度，并在结论中显式标注“多样性已降低”；在 Antigravity 等连型号都无法异构切换的宿主，则直接跳过跨家族裁判并报告“模型多样性未建立”。

---

## 容易踩的坑

- **把 `~/.agents/skills/` 同时选进 Codex 或 OpenCode**：这两个宿主本来就读自己的原生插件目录，一旦再链接进共享目录，每条技能都会被加载两份，产生重复触发和上下文膨胀；
- **触碰插件目录静态安全扫描器的隐性关键词**：`substitutions.json` 专门把 `` `eval` `` 改写成无反引号文本（防止 Claude 插件目录校验器把反引号 `eval` 误判成 shell 执行），`forks.json` 里 `watch-pr` 和 `statechart` 甚至要把变量名 `key` 避开写成 `keyword` 或 `fact`（防止文件读取旁出现 `key` 标识符被扫描器判为 `MCP_FORWARDS_CREDENTIAL_ENV` 凭据泄漏）；
- **Windows 下 Hook 权限与路径陷阱**：Copilot 的 `PreToolUse` 在 Windows 上直接降级成 `powershell: "exit 0"`，不走插件路径免批白名单；而 Codex/Copilot/Muse/Vibe 的 `session-start.ps1` 虽然带了 `-ExecutionPolicy Bypass`，但企业组策略（Group Policy）会覆盖该参数导致 Hook 静默失效；
- **把子代理 `idle` 或停止指令响应当成停机完成**：在 Codex 和 OpenCode 2 中，`close_agent` / `interrupt_agent` 返回的是请求停止前的状态，`<background-result>` 也只代表子代理进入空闲。复用或清理 worktree 前必须再次确认子代理及其派生后台进程已彻底退出。

---

## 小结

1. **从运行时译码转向构建期 IR**：原版靠大模型现场查 `claude-code.md` 映射表，既烧 Token 又被 `disable-model-invocation: true` 和硬编码 Cursor Slug 卡住；`pstack-claude` 用 Claude 原语作唯一 IR，靠 `sync.mjs` + `substitutions.json` + `forks.json` + `denylist` 在构建期彻底完成清洗。
2. **单源事实与自动门禁**：`generate.mjs` 从 `VERSION`、`models.json`、`runtimes.mjs` 广播生成所有衍生片段与宿主导读前言，并在 CI 用 `--check` 卡死链接失效、游离模型 Slug、命名空间遗漏和 Hook 权限问题。
3. **宿主差异下沉到 Hooks 与扩展协议**：Claude Code 解决云端空 `$HOME` 与 GraphQL 降级，Antigravity 剔除 `agents/` 规避 4 倍配额并绕开 24 KB 截断，Pi 用 20 个 TS 文件补全 62 项等价层与 `sleep >= 2s` 拦截，Copilot 用 `sheet.awk` 绕路径沙箱并严守 `exit 0`。
4. **对宿主硬边界保持诚实降级**：面对无法硬件强制只读、Codex 锁死 `.git`、单厂商缺少多模型对抗等底层限制，系统通过 `git diff` 事后核查、白名单提权和显式报告多样性缺失来兜底，而不是硬撑等效。

---

## 参考

- 原版运行时映射思路与局限：[`cursor/plugins/pstack/docs/harness/claude-code.md`](https://github.com/cursor/plugins/blob/main/pstack/docs/harness/claude-code.md)
- `pstack-claude` 架构术语、参考手册与 Pi 等价矩阵：`CONTEXT.md`、`docs/reference.md`（16 个运行时入口与 69 个技能统计）、`docs/pi-equivalence.md`（62 项等价核查）
- 构建与分发源码分析：`tools/upstream.json`、`tools/sync.mjs`、`tools/substitutions.json`、`tools/forks.json`、`tools/generate.mjs`、`tools/runtimes.mjs`、`installer/lib/{harnesses,steps,bundle}.mjs`
- 典型宿主 Hook 与映射源码：`plugins/pstack/hooks/{session-start,pre-tool-use}.sh`、`plugins/pstack/pi/{agent-tools,sleep-wait}.ts`、`plugins/pstack/skills/poteto-mode/references/{agy,codex,copilot,muse,opencode,vibe,omp,kimi,minimax,dsh,freehand}-tools.md`、`grok.md`
