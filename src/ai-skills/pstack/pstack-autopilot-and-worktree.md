---
title: "多 PR 并行与栈式合入，autopilot、shipping 与 worktree 清理怎样不出错？"
description: "解析 autopilot-full/stack、shipping、figure-it-out、worktree 清理及 benny 自动化。"
breadcrumb: true
article: true
editLink: false
category:
  - "Skills 与工作流"
tag:
  - "项目实战"
  - "体系化"
  - "原理深入"
prev:
  {
    text: "怎样让 Agent 通宵干活不翻车？无人值守契约与决策审计日志",
    link: "/ai-skills/pstack/pstack-overnight-and-audit.html",
  }
next:
  {
    text: "一套 Skill 怎样跑在 14 个 Agent 运行时？对比原版与 pstack-claude 工程设计",
    link: "/ai-skills/pstack/pstack-multi-harness-porting.html",
  }
---

# 多 PR 并行与栈式合入，autopilot、shipping 与 worktree 清理怎样不出错？

> 一句话点题：多 PR 并发落地靠“写、验、控”三权分离与 `git patch-id` 增量校验，未知大工程靠 `/figure-it-out` 先搭门禁再干活，而工作树清理与 Slack 自动化靠“实证交接”兜底不删错状态、不传坏工单。

当无人值守任务从“通宵改一个 Bug”升级成“并行推进 5 个独立 PR”或“跨越几十个包的全仓迁移”时，单 Agent 循环很快会撞上两个天花板：**自己写的代码自己验证容易盲目乐观**，以及**多分支互相覆盖、静默卡死、本地工作树越滚越大**。`pstack` 用三套执行剧本（`autopilot-full`、`autopilot-stack`、`shipping`）、一个通用规划技能（`/figure-it-out`）、一套只读审计清理流程（`worktree-cleanup`）以及一套事件驱动流水线（`benny`）把这些问题拆开解决。

## 为什么不能让写代码的 Owner 自己审批合入？

让写代码的 Agent 顺便自测并合并 PR，本质上是在验证“它以为自己写了什么”，而不是“实际改动在真实用户面上跑成了什么样”。绿 CI 和机器人审批同样算不上业务验收——它们不会像真实用户那样点界面或跑命令行。因此，`autopilot-full` 把一条 PR 的生命周期严格拆成三个互不越权的岗位：

```mermaid
flowchart LR
    O["PR Owner（1 PR = 1 代理）<br/>写码 / deslop / 早开 PR / 跑绿 CI"] -->|上报 code-ready SHA| V["独立验证蜂群（未写过该代码）<br/>活体实操 + diff 审计 → PASS / FAIL"]
    C["根协调器（不写业务码）<br/>降门禁加签 + /loop 1h 副作用巡检"] -->|超时无 push/日志则替换| O
    V -->|仅干净 verdict 授权| M["合入关口（原版由 Owner / 分叉由人）"]
```

### PR Owner：一 PR 一代理，且默认“运行环境随时会死”

每条 PR 分配一个独立 Owner（在各自独立 worktree 或云端实例里运行），负责从构建、写代码到绿 CI 的全过程：

- **尽早提 PR，晚一点宣布就绪**：开发初期就建 PR，让 CI 和仓库检查机器人随手同步跑；直到跑完 `/deslop` 与 `/no-comments` 去除 AI 废话和冗余注释，再 rebase 到最新主干（trunk）上报 `code-ready` 的 commit SHA 并做自证。
- **修错轮次不轻易 rebase**：进入修错阶段后尽量留在当前底座上修改，因为每 rebase 一次就会把刚跑绿的 CI 清零重跑；只有 trunk 出现冲突、把 CI 弄坏或双方改到了同一批文件时才重整底座。
- **抗崩溃交接纪律**：刚启动就要在根调度器指定的目录里建好 `show-me-your-work` 决策轨迹并随手 push；每派发一个子代理，都要把其 ID、状态和同类任务的超时阈值（`stuck-after`）记入轨迹存储，方便宿主崩溃后由根协调器直接探查或替换。强推仅限自己的分支，且 `--force-with-lease` 必须钉死上次自己推的 SHA；一旦发现远端多出不是自己推的提交，立刻停下上报。

### 独立验证蜂群（Swarm of Verifiers）：没写过这批代码的人来出具结论

验证蜂群由**从未参与编写该代码**的独立代理组成。它们在 `code-ready` SHA 上重跑门禁，并通过平台控制技能（如 `control-ui`、`control-cli` 或多运行时抽象出的 driver）像真实用户一样活体操作核心路径，审完 diff 后出具 `PASS`、`PASS+NOTES` 或 `FAIL`。如果没有这一步活体实测或没有核查 Owner 报告里的真实回执，结论一律不算干净。

为了控制算力消耗，验证编排按改动幅度分成四档，且只以“当前 head 能复现的真实故障、失败门禁或改错的文档”阻塞 PR（基线主干或下层 PR 本来就有的旧毛病不拦当前 PR，除非本 PR 复制了它或把旧路径新暴露给了用户）：

| 变更阶段 / 类型                   | 验证编排策略                       | 阻塞与 follow-up 原则                          |
| --------------------------------- | ---------------------------------- | ---------------------------------------------- |
| 首次到达 `code-ready` head        | 启动全量独立验证蜂群（含活体实操） | 只有用户会踩到的 Bug、失败门禁或错误文档才阻塞 |
| 引入新行为、重设计或大面积新 diff | 重新跑全量验证蜂群                 | 其余代码品味或非阻塞建议全部记入 follow-up     |
| 普通 rebase、解冲突或小修         | 只派 1 个验证者检查新 head         | 确保修补未引入退化，且补丁仍在正确位置         |
| 纯文案修改                        | 不派验证者（仅需新 head 跑绿 CI）  | 避免为无行为变化消耗活体测试成本               |

### 根协调器（Coordinator）：不写业务代码，只管加签与 `/loop 1h` 巡检

根协调器像总控台一样握着两把锁。第一把是**降门禁加签**：只要 Owner 想调高预算上限、往白名单加条目，必须由验证者先出实测证据、再由协调器新鲜加签（countersign），绝不允许留下被禁用或软失败（soft-failed）的检查，也不得绕过代码托管平台强制的审批规则。

第二把是**防失联巡检**：拿到操作者放行指令后，协调器挂载 `/loop 1h` 定时巡检直到队列清空。每次定时唤醒固定做四件事：

1. **防规则漂移**：从当前主干重新读取最新剧本（`pstack-claude` 还会重读持久化在 `notes.md` 里的总目标）；
2. **修记录漂移**：发现有漏报的 head SHA 或没登记的子代理，让对应 Owner 补齐记录；
3. **穿透文案抓假活**：不轻信子代理汇报的状态摘要，一路顺着叶子节点查**真实副作用**——如果一个 Owner 到首次巡检既没 push 过分支也没写轨迹行，或叶子节点超过 `stuck-after` 毫无新产出，立刻判定为静默卡死并马上替换（正在等协调器或人类回复的不算卡死，直接回复放行）；
4. **静默汇报原则**：这轮巡检改变了操作者关心状态才调用 `/ketchup` 同步，一切正常则保持安静。

## autopilot-full、autopilot-stack 与 pstack-claude 分叉怎么选？

面对一批 PR 时，决策核心只有两个：**PR 之间有没有依赖？** 以及 **合入按钮最终由谁来按？**

`autopilot-stack` 给出了一条明确的叠栈底线：**能从 trunk 平行切出，就绝不叠栈**。假设今晚要同时交付 4 个任务——“登录日志埋点”、“新增导出接口”、“重构鉴权中间件”和“基于新鉴权加限流规则”：前 3 个互不依赖，必须全部从 trunk 平行切出、各自独立推进合入；只有第 4 个真正调用了第 3 个的新鉴权签名，才允许以第 3 个分支为底座叠栈。之后每当底层 PR 推了新 head，上层才跟着 restack。

对比 `cursor-plugins/pstack` 原版与 `pstack-claude` 分叉，能明显看出后者为了适配多样化的本地与云端运行时，在控制权和容错上限上做了更严格的收敛：

| 对比维度         | 原版 `autopilot-full`                 | `autopilot-stack`                   | `pstack-claude` 分叉 `autopilot-full`                                    |
| ---------------- | ------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------ |
| 分支拓扑         | 一律从 trunk 平行切出，严禁叠栈       | 仅强依赖分支叠栈，其余平行切出      | 一律从 trunk 平行切出，严禁叠栈                                          |
| 谁执行合并       | Owner 验证通过并核对 trunk 后自行合入 | 全员停在“已验证且绿 CI”，由人点合并 | **Owner 一律停在 `merge-ready`，由操作者合并**                           |
| 规模与修错上限   | 依赖操作者授权的队列范围              | 沿用 full 规则但去掉合入动作        | 超过 3 个 Owner 开跑前须先征得许可；每 PR 最多 2 次 fix-forward          |
| 状态与自唤醒要求 | 依托 Cursor 云端代理与 `/loop 1h`     | 每次 `/loop` 显式携带不合并规则     | 写目标进 `~/.claude/orchestrate/<slug>/notes.md`；**无自唤醒能力即拒跑** |

这里有两个容易被忽略的工程细节：

- **合并前 trunk 移动的三档判断**：两个版本的 `autopilot-full` 都拒绝“trunk 每往前挪一步就无脑 rebase”。只有出现了冲突、双方改过同一文件或改了 CI 触发条件，才需要 rebase 并重跑 CI；如果是锁文件双方都有修改，只要在合并结果上跑一遍 frozen install 通过且变更包解析版本一致，就可以免去 rebase；如果 trunk 改了本 PR 的调用方或被调用依赖，则在合并结果上补跑本 PR 检查即可放行。但一旦合并准备阶段被 trunk 逼到需要**第三次 rebase**，立刻停下交给协调器对冲突任务排队序列化。
- **为什么 `pstack-claude` 收紧合并权与修错上限**：离开统一的云端独占环境后，一个阻塞项连修两轮（fix-forward）还过不去，多半意味着需求边界拆错了或底座有问题。停下来标为 `blocked`，把阻塞证据和验证回执交给人来拍板“再试一轮、拆分缩小 PR 还是关闭”，比无限次重试更省成本；同样，如果会话在当前运行环境下无法实现回合结束后的动态自唤醒，协调器根本无从执行 `/loop` 巡检，此时必须开跑前直接拒跑并告知局限。

## shipping 怎样安全地“自底向上合入 PR 栈”？

当一串叠放的 PR 栈全部开发完准备落地时，`shipping` 剧本负责把连续验证通过的底层部分稳妥合进主干。整个推进节奏如下：

```mermaid
flowchart TD
    A["从栈底向上扫描，停在首个非 PASS/PASS+NOTES 的 PR 前"] --> B["确立连续可合入区段与天花板 (Ceiling)"]
    B --> C{"区段内还有未合入 PR?"}
    C -- 否 --> D["停在 Ceiling，向上扩展需重跑验证"]
    C -- 是 --> E["合入当前最底层 PR（锁定已验证 head SHA）"]
    E --> F["回读远端 PR 与主干历史，确认真正 MERGED"]
    F --> G["将紧邻上层 --base 改回 trunk 并 rebase / replay"]
    G --> H{"对比 git patch-id：指纹一致或仅测试/文档/构建噪声差异?"}
    H -- 是 --> I["复用旧验证结论，等新 head CI 全绿"]
    H -- 否 --> J["派验证者重新验收当前行为"]
    I --> C
    J --> C
```

### 连续区段与基于 `git patch-id` 的增量校验

用一条 4 层 PR 栈走一遍推演：假设从栈底到栈顶依次为 `#101 (PASS)` → `#102 (PASS+NOTES)` → `#103 (FAIL)` → `#104 (PASS)`。从底部往上数，第一道断层出现在 `#103`，所以本次可合入的连续区段只有 `#101` 和 `#102`，天花板（Ceiling）停在 `#102`。哪怕 `#104` 自己标着 `PASS`，也不能跳过 `#103` 合入——因为它的底座里混进了 `#103` 的未过审代码；除非 `#104` 压根用不到 `#103`，那也必须先把它挪回 trunk 底座并重新跑一遍独立验证，毕竟之前的结论是在有 `#103` 垫底的环境里跑出来的。

当 `#101` 合入主干后，`#102` 必须把 `--base` 改回 trunk 并把自己的提交重放到新主干上，这会导致 `#102` 的每个 commit SHA 全都变样。为了不因为 SHA 变了就重跑昂贵的活体蜂群，`shipping` 用 **`git patch-id`** 给补丁逻辑算指纹：

- 若新 head 与旧验证 SHA 的 `patch-id` 一致，且合入目标分支和依赖未变，则旧验证结论直接沿用，只需等新 head 的 CI 跑绿；
- 若补丁差异仅落在测试、文档或 lint 配置上，且各自产物构建出来除了固有“噪声”（例如两次独立构建本来就会变的字段，或写死在产物里的 commit SHA，报告中须按文件列明噪声类型）之外完全一致，原有验证结论同样保留；但像 dev server 这类没有静态构建产物的通道无法对比构建输出，必须老老实实重跑一次活体验证。

### 防假成功、防错合父分支与 `pstack-claude` 竞态锁

合入栈式 PR 时最危险的是“自以为合进了主干，实际只进了排队或者合进了父分支”。`shipping` 在合并工具链（优先探测 `origin pr`，不可用再回落 `gh`，从不强依赖 `gt`）之上加了几道硬检查：

1. **回读真实状态防假成功**：开启 Merge Queue 时，`gh pr merge` 返回成功可能只是“成功入队”，`--auto` 也只是挂了条件；而在 GitHub 上如果忘了先把子 PR `--base` 改回 trunk，子 PR 甚至会合进已关闭或即将消失的父分支（而 Origin 工具链上对上层执行普通合并还可能顺带把下层一串都带走）。因此每次合并后，必须回读 PR 状态确认处于 `MERGED`、`baseRefName` 指向主干，并拉取目的分支验证合并提交确实出现在主干提交历史中。
2. **`pstack-claude` 的 `ship-pr` 竞态清理链**：因为 GitHub 的 `--match-head-commit` 只校验 head SHA 而**不校验 base 分支**，`pstack-claude` 在 `merge-safety.md` 里补充了一套改拓扑前的强清理流程（执行顺序不能乱）：

```sh
# 1. 改拓扑或 push 前，先检查并取消受影响链条上残留的 auto-merge 与队列排队
ship-pr inspect --repo "$owner/$repo" --pr "$pr" > "$record_file"
ship-pr cancel-pending --record "$record_file"   # 必须拿到 kind: cancelled (exit 0)

# 2. 用明确捕获到的远端 SHA 锁死租约，仅重放子 PR 自身提交区间
git merge-base --is-ancestor "$old_parent_tip" "$child"
git rebase --onto "$trunk_tip" "$old_parent_tip" "$child"
git push --force-with-lease="refs/heads/$child:$captured_remote_head" origin "HEAD:refs/heads/$child"
```

此外，`pstack-claude` 的监视器（`watch-pr --queued-stack`）明确区分了阻塞类型：`BLOCKER` 里的冲突或 `behind-base` 路由给拓扑负责人，评审线程和 CI 路由给 PR Owner，人工审批门停下等待；`WAITING`（包括 `merge-queue`）属于非终态而非失败，而 `TIMEOUT` 或 `status-query` 报错时绝不允许推进合并。如果遇到 Claude Code 云端会话被 GitHub 拒绝 GraphQL（`ship-pr inspect` 报 `unavailable`）或会话不支持自唤醒，则禁止开启 `--auto` 或入队，一律停在 `merge-ready` 并切换成 REST 只读查询状态。

## 固定剧本兜不住大工程时：/figure-it-out 与 #567 协调器血泪规则

遇到跨几十个模块的全仓迁移或底层引擎替换时，固定队列剧本装不下这种开放式复杂工程。`/poteto-mode` 会将它交给 `/figure-it-out`：**在写第一行业务代码之前，先把专门服务本次工程的“可审计阶段流程”设计出来。**

| 阶段             | 核心动作                                          | 防偷懒硬门槛                                                            |
| ---------------- | ------------------------------------------------- | ----------------------------------------------------------------------- |
| Phase A 定框     | 把完成标准写成可证伪谓词，量化单元规模与阻塞      | 不可逆破坏半径越大，门禁越重；严谨靠检查与产物，不靠“更努力”            |
| Phase B 设计     | 最高风险未知项优先；先搭基线对照 harness 再动功能 | 不可逆架构抉择用 `/architect`（`arena`）跑一次，机械活不滥用            |
| Phase C 实验循环 | 每个单元按“假说→最小改动→真产物实测”推进          | 没推进就回滚；结果严格分为 `VERIFIED` / `NOT VERIFIED` / `INCONCLUSIVE` |
| Phase D & E 闭环 | 边做边往 `show-me-your-work` 记轨迹；收尾全量验收 | 反复踩到的纠偏必须固化进 lint、检查脚本或结构约束                       |

尤为宝贵的是 `pstack-claude` 在 Phase A–C 中吸纳了 `#567` 协调器长达六周长跑后总结出的 **4 条血泪规则**：

1. **外部阻塞门禁必须建本地替身与负责人**：
   - _踩坑现象_：后续模块依赖漫长的线上 soak 观察或外部团队审批，最初只在文档里留一条“待某某确认”的备忘，结果拖到收尾才发现前面全白干。
   - _解法_：任何被搁置的外部门禁都必须立成正式任务单元，绑上明确负责人（owner）并配套一个**本地替身检查（local stand-in）**，让本地研发与验收先跑通闭环。
2. **门禁首次上线必须完成“四重验真”**：
   - _踩坑现象_：脚本配错目录或参数过滤过宽，扫描了 0 个文件却返回退出码 0，一路绿灯掩盖了根本没查的真相。
   - _解法_：新门禁只有首次跑通就显式输出**绑定对象**、**实际检查条数与预期条数对比**、**每个子步骤的独立退出码**，并且人为往里植入一个失败样本能**确实变红**，才算真正生效。
3. **共享运行时资源先分拆再加锁，并发度受限于最慢独占门禁**：
   - _踩坑现象_：十几个并发子代理同时写同一个包缓存 store、共用同一个 virtualenv 或抢同一套测试库，表面上开了高并发，实际上全堵在锁门口相互踩坏状态。
   - _解法_：先清点共享运行时资源，能按 Worker 拆开隔离的绝不加锁硬扛；拆不开的那个最慢独占门禁，直接决定整个工程的最大并发度与合入批次上限。
4. **同类设计判定卡住两次，就问一次通用准入规则**：
   - _踩坑现象_：人类先前已经特批放行过某种代码结构，结果门禁在下一个包遇到同款结构又报红，代理每次去问或打特判补丁绕开。
   - _解法_：同一类设计形状第二次被门禁拦住时，一次性向操作者要回“这一类的通用准入规则”以及“证明归属该类的控制校验”，把门禁调整到与人类裁决同一对比层级上，原先更苛刻的版本降级保留作诊断信息。

## 清理工作区与事件驱动自动化：worktree-cleanup 与 benny

### worktree-cleanup：脚本标 `safe` 不等于能删

这是 `pstack` 中唯一**不经过代码评审、直接删除本地用户状态**的剧本。只读巡检脚本 `worktree-audit.sh`（在 `pstack-claude` 中进化为跨多运行时的 `worktree-audit.mjs`）严禁人肉拼接路径，必须从 `git worktree list` 提取全量目录（防止漏掉藏在 `.cursor/worktrees/` 或 `.worktrees/` 下的孤立目录），按体积排序后归入不同处置桶：

| 分类桶               | 触发条件                                                            | 处置原则                                                         |
| -------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `hold-wip`           | 存在 tracked 未提交改动（`pstack-claude` 含 `hidden`、`autostash`） | **暂停**：展示完整状态与 diff，由操作者拍板                      |
| `hold-open-pr`       | 分支还挂着 `open` 或 `draft` 状态的 PR                              | **暂停**：保留工作树给后续迭代                                   |
| `verify-recent-chat` | 近 4 天内有对话记录在该目录执行过操作                               | **核实**：派 subagent 并行读 transcript 查是否仍在使用           |
| `safe`               | 已合入主干或对应 PR 已结束，且近期无对话记录                        | **待复核**：必须反查用户固定对话（pinned chats）确认未被占用才删 |
| `review`             | 部分状态探测失败（如日志解码出错）或关系不明                        | **暂停**：交由人类审查判断                                       |

剧本反复强调：**脚本给的 `safe` 只是建议，不是删除授权**。用户固定的对话（pinned chats）经常通过后台子代理把 `arena` 对抗或问题复现放进兄弟 worktree 里跑，这些目录根本不会出现在主聊天侧边栏；因此对 `verify-recent-chat` 或任何存疑条目，必须派子代理读取转录日志核实。

同时，`pstack-claude` 专门堵上了原生 `git status` 会漏判的五类隐形状态，但凡命中直接拦截（`hold-untracked` / `hold-reflog` / `hold-ignored` / `hold-locked`）：

- **`hidden`（`skip-worktree` / `assume-unchanged`）**：被隐藏修改标记的已跟踪文件，原生 `git status` 看不出异常，且 `git worktree remove` **连 `--force` 都不会问就直接删掉它们**；
- **`autostash` 与 `reflog` 孤儿提交**：中断的 `rebase/merge --autostash` 把暂存藏在工作树或子模块的 git 目录里，而游离 HEAD 上的提交全靠该 worktree 自己的 reflog 挂着，删树即永失；
- **非缓存 `ignored` 与 `hold-locked`**：如 `.env`、`.claude/settings.local.json` 这类不在 `DISPOSABLE` 构建缓存白名单里的被忽略文件，以及子模块内部的修改与提交，清理前必须逐项列出；遇到被其他工具加锁的 `hold-locked` 目录，严禁用 `rm -rf` 绕过锁强删。清理前可用这组只读命令做二次核实：

```sh
git -C <path> ls-files -v                                                     # 标 S 或小写字母即 hidden
git -C <path> status --porcelain --untracked-files=all --ignore-submodules=none
git -C <path> status --porcelain --ignored=matching                             # 核对被忽略的本地文件
```

确认清理的工作树用 `git worktree remove --force` 移除，若因忽略产物残留空壳目录再 `rm -rf` 并补 `git worktree prune`；空间还不够时，再按用户意愿清理测试模拟器（`xcrun simctl --set testing delete all`、旧运行时）、Xcode `DerivedData` 或编辑器/包管理器缓存。

### automations/benny：原版专属的双段 Slack 报障流水线

在 `cursor-plugins/pstack` 中还附带了一套面向 Cursor Automations 的休眠自动化包 `benny`。它不是通用的 `/` 斜杠命令，安装后整包合并提交进目标仓库的 `.cursor/automations/benny/`，而用户配置、路由表、功能地图和密钥一律放在包目录外部，通过 `.cursor/settings.json` 启用 `pstack` 来复用 `why`、`tdd`、`unslop` 等共享依赖。

它把 Slack 频道报障拆成串行两段，并死守**“绝不在源频道发新根消息、子代理不碰 Slack 凭证”**的边界：

```mermaid
flowchart LR
    S["Slack 源频道新顶层报障"] --> T["Stage 1：分诊（查重/建单/原帖打标记）"]
    T -->|"[benny:bug] 等信任标记"| R["Stage 2：查认领 → UI 复现两次 + 截图录屏"]
    T -->|预期行为/转交/非 Bug| X1["随时叫停"]
    R -->|已有 PR| V["转去验证现有 PR，不抢写"]
    R -->|未认领且有把握| F["有限根因修复 + 前后实证 → Draft PR"]
    R -->|无法复现或风险过高| X2["随时叫停"]
```

1. **阶段一（分诊 Triage）**：从源频道新顶层帖子启动并锁定原帖线程，读完上下文与附件后归类为故障、性能、需求或转交，查工单系统去重（仅在确认全新 Bug 时开新单），最后在原帖线程回复唯一一条带可信标记（如 `[benny:bug]`）的简短结论。
2. **阶段二（复现与草拟修复）**：等待原帖出现可信标记后推进。先检查有没有人明确认领或是否已有 PR/合并提交可修——**若已有 PR，转去替对方做验证而不抢写竞争代码**。确认没人接手后，调用仓库控制适配器在真实 UI 上复现两次症状，附带**截图、录屏和只读状态交叉核对**；若进一步尝试有边界的根因修复，必须通过“改前 vs 改后”实证才能开出 **Draft PR**，绝不自动合入或发布。

让这套自动化靠得住的核心纪律就两条：**每个阶段皆可随时叫停流水线**（确认正常行为、无法复现或风险过高都是高价值退出，阻止劣质工单流向下游），以及**上下游只凭截图和录屏等实证交接**——审核人不用先读代码就能确认修对了问题。

## 容易踩的坑

- **拿“固定时长”当成循环结束条件**：把目标写成“跑 4 个小时”没有任何可证伪信号，只会换来四小时空转而非可验收产物；`/loop` 必须绑定能判真假的谓词。
- **看见脚本标 `safe` 就直接批量 `rm -rf`**：既可能误删正在被固定对话后台 `arena` 占用的兄弟目录，也可能连带清掉 `skip-worktree` 隐藏修改、`.env` 等非缓存忽略文件或 `hold-locked` 加锁树。
- **忽略“噪声”与真改动边界**：`git patch-id` 不同步时如果混入了业务代码修改，绝不能借口“只差了构建噪声”跳过行为验证；无静态构建产物的活体通道（如 dev server）也无法复用旧结论。

## 小结

1. **多 PR 并行靠“写、验、控”三权分离防盲区**：Owner 走到 `code-ready` 与绿 CI，未写代码的独立验证蜂群在真实运行面出具结论，协调器掌管降门禁加签与 `/loop 1h` 副作用巡检（原版允许 Owner 合入，`pstack-claude` 则一律停在 `merge-ready` 交由操作者点击合并并限制两次 fix-forward）。
2. **`autopilot-stack` 与 `shipping` 靠“仅强依赖叠栈 + 自底向上 + `git patch-id`”稳步落地**：只合并连续已验证的栈底区段到天花板，用 `patch-id` 与去噪构建对比复用 rebase 后的旧验证，合并前清理残留排队/自动合入并锁定 head SHA，合并后回读远端历史防假成功。
3. **跨模块大工程交给 `/figure-it-out` 先设计流程**：重点落实 `#567` 四条实战规矩——外部门禁建本地替身、新门禁四重验真、共享资源先拆分再按最慢独占门禁限流、同类设计卡两次直接对齐通用准入规则。
4. **`worktree-cleanup` 与 `benny` 用实证与隐形状态防线兜底**：清理前必核对固定对话转录并拦截 `hidden` / `autostash` / `reflog` / 非缓存 `ignored` / `locked` 目录；Slack 报障流做到每段可叫停、只凭截图录像交接、最多产出 Draft PR。

## 参考

- 综合自 `cursor-plugins/pstack` 仓：`docs/guide/07-overnight.md`、`skills/poteto-mode/playbooks/{autopilot-full,autopilot-stack,shipping,worktree-cleanup}.md`、`skills/poteto-mode/scripts/worktree-audit.sh`、`skills/figure-it-out/SKILL.md` 与 `automations/benny/{README,FOR_AGENTS}.md`。
- 交叉验证自 `pstack-claude` 仓：`plugins/pstack/skills/poteto-mode/playbooks/{autopilot-full,autopilot-stack,shipping,worktree-cleanup}.md`、`references/merge-safety.md`、`scripts/worktree-audit.mjs` 与 `skills/figure-it-out/SKILL.md`，补充对比了 `pstack-claude` 在合并终审权回收、GraphQL/自唤醒降级保护、`#567` 四条协调器实战规则及隐藏 Git 状态防误删上的工程加固。
