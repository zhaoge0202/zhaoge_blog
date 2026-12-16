---
title: "怎样设计对 Coding Agent 友好的 CLI 与代码仓库？"
description: "解析 cli-for-agent 的命令契约规范与 agent-compatibility 的仓库兼容性四维审计。"
breadcrumb: true
article: true
editLink: false
category:
  - "Skills 与工作流"
tag:
  - "项目实战"
  - "体系化"
  - "细节题"
prev:
  {
    text: "除了 Poteto Mode，还有哪些主流 Agent 编排模式？",
    link: "/ai-skills/ai-skills-agent-orchestration-patterns.html",
  }
next:
  {
    text: "另一个团队怎么用 pstack？拆解 dyl-stack 与 cursor-team-kit 工具链",
    link: "/ai-skills/ai-skills-dyl-stack-and-team-kit.html",
  }
---

# 怎样设计对 Coding Agent 友好的 CLI 与代码仓库？

> 一句话点题：人类觉得贴心的交互式引导和花哨终端渲染，往往会把 Coding Agent 卡死或耗尽上下文；真正适合 Agent 协作的工程环境，需要 CLI 层的非交互确定性契约，以及仓库层在冷启动、局部验证与文档一致性上的可运行保障。

## 为什么“人类觉得好用”的工具会变成 Agent 的噩梦？

假设你写了一个内部部署工具 `mycli`。人类工程师坐在终端前敲下 `mycli deploy`，工具弹出一个支持方向键选择的 TUI 菜单，选完环境后再画出一个每秒刷新十次的彩色进度条，最后停在 `Confirm deploy to prod? [y/N]` 等人敲回车。人类觉得这套体验顺滑又安全。

但换到 Coding Agent 手里，这套交互几乎步步是坑。Agent 绝大多数时候是在非 TTY 的子进程管道里调用命令行，没有“眼睛”实时看屏幕，也没有“手指”去按方向键。同样的命令，人类和 Agent 的执行链路截然不同：

```text
人类运行 mycli deploy：
  终端 PTY -> 看菜单按 ↓ -> 看进度条等完成 -> 敲 y 回车 -> 肉眼记下 URL

Coding Agent 运行 mycli deploy：
  子进程无 TTY -> 弹出 "? Which environment?" -> 阻塞等待 stdin -> 超时报错退出
```

把这种错位拆开看，人类友好型工具给 Agent 带来的典型故障有四类：

- **交互式菜单与确认卡死**：只要命令在缺参或高危操作时挂起等待标准输入，Agent 就只能干等到工具超时，白白消耗一轮推理和等待时间。
- **进度条与 ANSI 控制符刷屏**：靠 `\r` 原地重绘的进度条、旋转图标在纯文本采集下会展开成几百行重复日志，既烧 Token，又容易把真正有用的部署 ID 或报错堆栈挤出上下文窗口。
- **一次性倾倒全量手册**：不管执行哪个子命令都把完整说明书打印出来，上千行无关 Flag 挤占推理注意力，反而增加模型幻觉参数的风险。
- **哑谜式报错**：只打印一句 `Invalid input` 或 `Missing parameter`，不给合法枚举值也不给示例调用，Agent 只能靠翻源码或逐个试错去猜。

要让 Agent 稳定接手工程任务，必须同时管好两个层面：单条命令的接口契约（对应 `cli-for-agent` 的设计规范），以及整个代码仓库的启动、验证与文档闭环（对应 `agent-compatibility` 的审计体系）。

## 怎样用 cli-for-agent 契约改造 CLI？

`cli-for-agent` 插件把面向 Agent 的命令行设计归纳为五个核心契约，核心诉求可以总结为一句话：**默认非交互、按需给示例、输出能进管道、报错带解法、重跑不闯祸**。

### 1. 非交互模式第一等公民

所有输入参数都必须能通过命令行 Flag 或标准输入传递，绝不能把方向键菜单、倒计时确认或弹窗授权当作唯一入口。

这里有一个值得专门点清的边界：`cli-for-agents` 的规范里，前面提到“先通过 Flag 接收参数，缺少时再考虑回退到交互模式”，后面又强调“管道或缺少必填参数时不要回退交互提示，而要立刻报错”。这两句话并不矛盾，关键在于区分**运行环境**：

- 人类坐在真实终端（TTY）里手动执行时，缺参弹交互问答是便捷兜底；
- 只要处于**非 TTY 环境**（如 `!process.stdin.isTTY`）或用户显式传了 `--no-input`、`--yes`，缺任何必填 Flag 都必须**零等待快速失败**，绝不能阻塞读取 stdin。

### 2. 分层 `--help` 与可复制示例

Agent 探索陌生 CLI 遵循“渐进式加载”原则：先跑一次 `mycli` 或 `mycli --help` 摸清一级子命令，确定要部署再跑 `mycli deploy --help`。每个子命令应当只维护自己的帮助信息，把无关命令挡在上下文窗口之外。

同时，每个 `--help` 里都必须附带**可直接复制修改的 `Examples` 区块**。对于大语言模型来说，两条真实调用模板比三段散文说明更容易做对模式匹配：

```text
Options:
  --env     Target environment (staging, production)
  --tag     Image tag (default: latest)
  --force   Skip confirmation

Examples:
  mycli deploy --env staging
  mycli deploy --env production --tag v1.2.3
  mycli deploy --env staging --force
```

### 3. 管道友好、结构化输出与稳定退出码

想让 Agent 把多个命令拼成工作流，CLI 自身的命名和输入输出就得高度可预测。`cli-for-agent` 推荐全工具统一采用 `resource + verb` 结构——比如有了 `mycli service list`，那么 `mycli deploy list` 和 `mycli config list` 也应保持同一语序，尽量避免位置参数前后乱跳。

在组合与输出方面，至少守住三条线：

- **支持管道与命令替换**：例如 `cat config.json | mycli config import --stdin` 批量导入，或者用 `mycli deploy --env staging --tag $(mycli build --output tag-only)` 把上一步产物直接喂给下一步。
- **stdout 专心吐数据，stderr 专心吐诊断**：一旦命令替换 `$(...)` 混进了提示性废话，整条管道就会解析失败。
- **成功输出包含机器可用字段**：支持 `--json`，或者至少输出结构规整的键值对纯文本（如 `url`、`deploy_id`、`duration`），不要只打印一句情绪价值满满的 `Done!`：

```text
deployed v1.2.3 to staging
url: https://staging.myapp.com
deploy_id: dep_abc123
duration: 34s
```

### 4. 快速失败与“带下一步动作”的报错

Agent 传错参数不可怕，可怕的是报错只给结论不给路径。好的报错要在退出码非零的同时，立刻指出“缺什么、合法格式是什么、去哪查候选值”：

```text
Error: No image tag specified.
  mycli deploy --env staging --tag <image-tag>
  Available tags: mycli build list --output tags
```

把这三行信息一次性给全，Agent 往往下一轮就能自愈修正，不必再回头读帮助文档或猜源码逻辑。

### 5. 幂等性与 `--dry-run` 安全阀

Agent 遇到超时、网络抖动或半路修 bug 后，经常会重新执行同一条命令。如果 `mycli deploy --env staging --tag v1.2.3` 跑两遍会创建两份冲突资源或直接报错退出，整个自动修复链路就会变得非常脆弱。因此，写入或发布类命令应当尽量做到幂等——重复执行时要么安全无操作，要么明确提示 `already deployed` 并返回既有资源标识。

面对删除、回滚、生产环境变更等高风险操作，一方面要保留给人类使用的默认确认保护，另一方面必须提供 `--yes` / `--force` 供非交互环境跳过确认，并配套 `--dry-run` 让 Agent 先预览将要修改的资源与步骤，确认无误后再真正落盘：

```text
# 1. 先预演变更计划，不产生真实副作用
$ mycli deploy --env production --tag v1.2.3 --dry-run
[dry-run] would update service/api from v1.2.2 -> v1.2.3 (0 changes applied)

# 2. 确认无误后带 --yes 执行；若超时重跑，应安全返回已就绪状态
$ mycli deploy --env production --tag v1.2.3 --yes
already deployed: v1.2.3 on production (deploy_id: dep_abc123)
```

### 改造前后对比

| 维度     | 改造前（人类交互导向）               | 改造后（Agent 契约导向）                          |
| -------- | ------------------------------------ | ------------------------------------------------- |
| 参数输入 | `mycli deploy` 后弹出方向键菜单      | `mycli deploy --env staging --tag v1.2.3 --force` |
| 帮助信息 | 一次输出整份大手册，只有纯文字说明   | 子命令分层 `--help`，必带可直接复制的 `Examples`  |
| 管道组合 | 只能人工复制结果再粘贴到下一条命令   | 支持 `--stdin`、`--output tag-only` 与 `--json`   |
| 成功输出 | 彩色旋转动画加一句 `Deploy success!` | 明确输出 `deploy_id`、`url`、`duration`           |
| 错误提示 | `Error: Invalid input`               | 立刻非零退出，附最小合法调用模板与枚举查询命令    |
| 风险控制 | 阻塞等待 `[y/N]`，重试产生重复副作用 | 提供 `--dry-run` 预演与 `--force`，支持幂等重跑   |

## 只有好 CLI 够吗？怎样用 agent-compatibility 给代码仓库做四维体检？

工具命令写得再规范，也不代表一个 Coding Agent 走进你的代码仓库就能顺利交付代码。真实项目里，Agent 最常卡死的地方往往在仓库本身：文档写的初始化命令早已过时、跑一次小改动验证却要启动整个集群、或者某个关键环境变量根本没写在 `.env.example` 里。

`agent-compatibility` 插件专门解决“仓库对 Agent 友不友好”的体检问题。它没有把赌注全押在静态规则扫描上，而是由 `check-agent-compatibility` 技能把**确定性 CLI 扫描**和**四个只读子代理**串联起来，并强制要求**一类检查对应一个独立子代理**，禁止把所有维度揉进单个提示词里互相干扰：

```mermaid
flowchart LR
    Entry[check-agent-compatibility] --> Scan["compatibility-scan-review<br/>静态/启发式 CLI 扫描"]
    Entry --> Start["startup-review<br/>冷启动路径实测"]
    Entry --> Valid["validation-review<br/>小改动验证闭环"]
    Entry --> Docs["docs-reliability-review<br/>文档与现实一致性"]
    Scan --> Score["加权汇总：70% 静态分 + 30% 工作流均值"]
    Start --> Score
    Valid --> Score
    Docs --> Score
    Score --> Report["默认极简交付：总分 + 高杠杆 Top fixes"]
```

### 四个审查维度各自盯什么？

1. **`compatibility-scan-review`（静态基线扫描）**：通过 `npx -y agent-compatibility@latest --json` 拉取确定性评分（在主控汇总里占 **70%** 权重）。这个 CLI 本身也严格遵循了上文提到的输出契约，支持 `--json`（给 Agent 解析）、`--md`（直接生成报告）、`--text`（纯文本）和 `--config`（覆盖忽略路径与权重）。它还会顺带识别仓库里提交的 Agent 规则/技能等“加速层（accelerator layer）”，但**只用来辅助提建议，绝不虚增基础兼容分**。若当前沙箱因环境原因跑不通 `npx`，子代理会如实说明环境不可用，绝不把这个锅扣在目标仓库头上。
2. **`startup-review`（冷启动实测）**：模拟一个完全陌生的 Agent 在固定时间预算内拉起项目，依次读取 `README`、启动脚本、工具链文件和环境模板。它有一套很务实的容错边界：**Docker、本地数据库这类常规开发前置依赖只算摩擦，不算失败**；遇到 Next.js 锁文件或端口已占用也不武断判死刑，只有真正按步骤拉不起来，或卡在无法获取的私有密钥、外部账号时，才会给低分。
3. **`validation-review`（局部验证闭环）**：检查 Agent 改完几行代码后，能不能找到一条**有针对性、可重复、输出干净**的测试 / Lint / 类型检查路径。如果整个仓库只有一条跑遍全部服务的超重型测试命令，只要它稳定可靠，评分仍会落在可接受的良区（比如 `84` 左右）并标注成本；真正把分数拉进泥潭的，是不知道该跑哪条命令全靠猜，或者满屏无关警告噪音把真实的失败结果淹没掉。
4. **`docs-reliability-review`（文档可靠性校验）**：几乎一字不差地照着 `README`、环境文档和 `AGENTS.md` 走一遍初始化路径，检验文档是不是已经和现实代码库漂移。它的评分原则同样克制——**按“文档漂移带来的实际排查代价”扣分，而不是只要有陈旧描述就一棍子打死**；如果稍微看一眼目录就能轻松补全，分数不会暴跌，但若文档把人带偏到完全错误的路径，就会被重扣。

### 评分锚点与克制的输出哲学

三个行为审查子代理都会刻意避开粗糙的“整十数”打分，而是围绕五档连续锚点根据实测证据微调（如打出 `82`、`86`、`91` 这类具体分数），再取三者均值作为 `workflow` 分，最后按 `round(deterministic * 0.7 + workflow * 0.3)` 算出总分：

| 锚点区间 | `startup-review`（冷启动）       | `validation-review`（验证闭环）      | `docs-reliability-review`（文档一致）  |
| -------- | -------------------------------- | ------------------------------------ | -------------------------------------- |
| 约 93 分 | 预算内顺利启动（含正常本地依赖） | 可重复验证、信号有效                 | 按文档几乎零修正即可跑通               |
| 约 84 分 | 需少量排查或额外恢复步骤         | 能验证但偏重（如只能全仓跑或分多步） | 局部过时，但不用猜太久就能纠偏         |
| 约 68 分 | 路径大概率存在但太手工或歧义大   | 不确定该跑哪条，或日志噪音淹没结果   | 过时严重，必须从目录树或 CI 配置反推   |
| 约 27 分 | 按仓库与文档找不到可信启动路径   | 找不到真正可用的验证闭环             | 文档直接把人带到错误路径或漏掉关键前提 |
| 约 12 分 | 卡在无法获取的密钥、账号或内网   | 验证本身依赖无法访问的密钥或基建     | 关键运行路径藏在仓库外私有文档里       |

更值得一提的是 `check-agent-compatibility` 对**输出噪音的克制**：默认情况下，它绝不把权重公式、子项得分、长篇推理或代码块全倒给用户，而是只吐出一个总分标题和一份按杠杆率排序的平铺修复清单（注意输出规范本身要求极简纯 Markdown，不使用多余围栏代码块）：

```markdown
## Agent Compatibility Score: 72/100

Top fixes

- 补充 .env.example 并说明本地启动所需的最小环境变量
- 为核心服务增加单包单测脚本，避免每次改一行都跑全仓测试
- 修正 README 中已废弃的启动命令路径
```

只有当开发者主动追问“为什么是 72 分”时，才展开各维度细分和推理过程。这样既省了双方上下文，也把精力精准聚焦在当天就能动手修的高收益问题上。

## 容易踩的坑

- **以为仓库里放满规则文件就等于高兼容**：`AGENTS.md` 或各种提示词规则属于加速层，它们能帮 Agent 少走弯路，但救不了缺失的环境变量模板和跑不通的测试脚本。
- **只看静态扫描分数，跳过真实冷启动与验证实测**：目录结构和 `package.json` 脚本齐全，不代表命令在干净环境里真能执行成功；文档与现实脱节往往只有“照着走一遍”才能暴露。
- **用情绪化低分惩罚“有正常前置依赖”的项目**：把需要本地 Docker 的项目直接打成不可用，或者把工具沙箱没网导致的 `npx` 失败算成仓库缺陷，都会失真并误导团队的优化优先级。
- **本地开发顺手留了交互回退，线上和 Agent 场景忘关**：本地测试时自己按两下回车就过去了，忘了加非 TTY 检测和 `--no-input` 快速失败，往往要到接入自动化流水线才会暴露卡死问题。

## 小结

- 面向 Coding Agent 的 CLI 要把**非交互模式**当成第一等公民：所有参数可 Flag 化，非 TTY 下缺参立即报错退出，绝不阻塞等 stdin。
- 好的 CLI 依靠**分层 `--help` + 可复制 `Examples` + 带合法示例和枚举查询命令的报错**来压低 Agent 试错成本，用**幂等性**和 **`--dry-run` / `--force`** 守住重试与高危操作边界。
- 评估代码仓库是否适合 Agent 协作，不能只靠静态文件扫描，必须结合**冷启动实测、小改动局部验证闭环、文档与实际路径一致性**交叉审计。
- 兼容性审计的最终交付应当克制：默认只给**综合评分与最高杠杆的 `Top fixes` 清单**，需要时再展开明细，把注意力留在真正能落地的修复动作上。

## 参考

- `docs/cursor-plugins/cli-for-agent/README.md` 与 `skills/cli-for-agents/SKILL.md`（非交互优先、分层帮助、管道组合、可操作报错、幂等性与 `--dry-run` 规范）
- `docs/cursor-plugins/agent-compatibility/README.md`、`skills/check-agent-compatibility/SKILL.md` 及四个只读审查子代理规范（`compatibility-scan-review`、`startup-review`、`validation-review`、`docs-reliability-review`）
