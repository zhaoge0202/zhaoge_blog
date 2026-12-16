---
title: "开源桌面 Agent 怎样做到低延迟与不抢鼠标？拆解 Freefall 的源码架构"
description: "结合 Freefall 源码拆解流式逐行派发、双模型判定、四层安全闸门与后台 AX 执行。"
breadcrumb: true
article: true
editLink: false
category:
  - "AI 应用开发"
tag:
  - "进阶"
  - "原理深入"
  - "项目实战"
prev:
  {
    text: "实时 Computer Use 怎样打破截图循环？从 OpenAI Skydive 看流式桌面操作与同步安全栈",
    link: "/ai/ai-agent-realtime-computer-use.html",
  }
next:
  {
    text: "MCP 解决什么问题，和 Function Calling、Agent、Skill 有什么关系？",
    link: "/ai/ai-mcp-architecture.html",
  }
---

# 开源桌面 Agent 怎样做到低延迟与不抢鼠标？拆解 Freefall 的源码架构

> 不靠私有实时视频大模型，也能靠“逐行流式派发 + 轻量判定模型 + 本地快路径 + 后台 Accessibility 执行”做出低延迟、可控且不抢鼠标的开源桌面 Agent。

## 没有私有端到端视频模型，开源方案怎么追上实时桌面操控？

上一篇[实时 Computer Use 与 OpenAI Skydive 架构](./ai-agent-realtime-computer-use.html)讲过，闭源原厂的解法是端到端重做推理栈，用持续桌面视频流 + 音频 Token 流把延迟压下去。但如果你没有私有实时多模态推理集群，想基于任意开源或商用大模型（OpenAI、Anthropic、Gemini、OpenRouter 甚至本地 Ollama）在个人电脑上搭一套**免费、可审计、不绑供应商**的桌面 Agent，该怎么破局？

开源项目 **Freefall**（MIT 协议，Swift 原生 macOS 菜单栏客户端 + Python Brain 后端，配套跨语言 JSON Schema 与推进中的 Rust Windows/Linux 客户端）给了一套极具工程含金量的答案：它**不把所有事都塞给一个全能大模型**，而是把“看屏、快判、规划、风控、执行、观测”拆成松耦合的流水线，每一环只干最擅长的事。

| 对比维度     | OpenAI Skydive（闭源原厂）       | Freefall（开源 MIT，基于源码核对）                                                                                   |
| ------------ | -------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| 模型绑定     | 仅 OpenAI（GPT-6.1 Terra）       | 任意模型（Responses/Messages/Gemini/OpenRouter/DeepSeek/本地 Ollama·vLLM，或借 Codex CLI 用现有订阅）                |
| 降延迟主路径 | 端到端实时视频流 + 音频 Token 流 | 变化门控帧流 + **逐行流式命令派发** + **独立快判模型（Decider）** + **1ms 本地即时语法**（另提供 Live 实时预览模式） |
| 鼠标占用     | 视觉指引 + 接管桌面光标          | 默认 **Background 模式**：优先用 macOS Accessibility API 在后台目标 App 内操作，**真鼠标不动**                       |
| 生态复用     | 独立封闭客户端                   | 内置 `freefall mcp`（stdio / 本地 Bearer HTTP），可被 Claude Code、Codex、Cursor 复用                                |
| 隐私可控性   | 音视频不留存，告警留摘要         | 支持 Private 单应用脱敏截屏、本地 `whisper.cpp`（强制 `127.0.0.1`）、全本地模型零外发                                |

## 整条链路怎样把“规划、快判、风控、执行”并行起来？

传统 Agent 慢，往往慢在“整段回复吐完才解析，解析完再串行问风控，风控完再发给系统”。打开 Freefall 的主循环源码（`src/freefall/brain/loop.py`），能看到一条紧凑的异步流水线：

```mermaid
flowchart LR
    subgraph Client["本地客户端（Swift / Rust）"]
        Cap["变化门控截屏<br/>(ScreenCaptureKit)"]
        AX["Accessibility 元素表<br/>(#N 编号，过滤密码框)"]
        Audio["语音 / 文本输入"]
        Exec["Executor 执行器<br/>(Dry-run / Background / Drive / Guide)"]
    end

    subgraph Brain["Python Brain（本地 WebSocket）"]
        Inst["Instant Commands<br/>(本地 1ms 规则匹配)"]
        Plan["Planner 大模型<br/>(流式逐行吐命令)"]
        Dec["Decider 快判模型<br/>(5 类有界问题)"]
        Gate["Safety Gate<br/>(4 层规则 + Fast Path)"]
        Disp["单消费者有序派发队列<br/>(失败即停防串台)"]
    end

    Cap --> Plan
    AX --> Plan
    Audio --> Inst
    Inst -->|命中简单指令| Gate
    Inst -->|复杂任务| Plan
    Plan -->|每完成一行立即入队| Gate
    Dec -->|风险 / 结束 / 重规划| Gate
    Gate --> Disp
    Disp --> Exec
    Exec -->|新变化帧 + AX 回读| Cap
```

这里面藏着四个特别实用、可以直接搬进自研 Agent 的低延迟技巧：

### 1. 逐行流式解析与“失败即停”

Planner 被约束成**每行输出一条极简命令**（如 `press #4`、`type #4 "Jev"`、`click 420 180`、`scroll ...`）。`LineParser` 在模型吐出第一个换行符的瞬间就把该行推入派发队列——**第一行点击已经在客户端跑起来时，模型还在吐第二行**。

更关键的是防错约束：`Brain` 设置了 `stops_on_refused_line = True`。只要本轮某条写动作被风控拒绝或执行失败，后面排队的所有行立刻中止——避免出现 `open "Safari"` 失败后，紧随其后的 `type` 把文字误敲进上一个窗口的事故。

### 2. 把“是非题”剥离给轻量 Decider，并做 Fail-Closed

在 `src/freefall/decide/base.py` 里，Freefall 把桌面交互中最高频的五类小判断抽象成了统一的**有界类型契约（`predicate / choice / score`）**，交给专门的快判后端（如 OpenAI Decisions API、结构化小模型、TypeSafe Jev 或离线启发式）：

1. `addressed_to_agent`：麦克风录到的这句话是不是在对助手说（过滤旁人闲聊）？
2. `target`：用户说“点这个/那个”时，对应候选控件列表里的哪一个？
3. `step_done`：看最新一帧，刚才的动作是不是已经生效了？
4. `risk`：这条动作是不是不可逆高危操作（0–4 分）？
5. `needs_replan`：屏幕出现超过 2% 面积的意外突变（非自家动作触发），要不要立刻中断本轮计划？

这里有个非常严谨的安全细节：如果 Decider 仅仅是网络超时或连不上，系统允许降级到离线规则 `LocalDecider`；但如果后端返回了**格式损坏、字段缺失或越界数值（`MalformedDecision`）**，安全闸门会**直接 Fail-Closed 弹出人工确认**，绝不静默降级放行。

同时，主循环还会并行挂起 `_early_done` 任务：如果一轮操作完模型忘了输出 `done`，在启动下一轮规划的同时并行问一次 `step_done`（阈值 `0.8`），一旦确认已完成就直接收尾，省掉一整轮多余推理和误点击。

### 3. 1ms 本地即时命令，以及“故意做慢”的浏览器作用域保护

对于 `scroll down`、`next tab`、`zoom in`、`open Safari`、`again`（15 秒内重复上次滚动）这类固定短语，`src/freefall/instant.py` 会在调用模型前用正则直接命中，约 **1 毫秒**生成标准命令并送入同一道安全闸门。

但 Freefall 踩过一个很经典的坑并做了主动回退：`find`（`Cmd+F`）、`back`（`Cmd+[`）、`reload`（`Cmd+R`）、`new tab`（`Cmd+T`）这类快捷键，**在浏览器以外的软件里含义完全不同**——`Cmd+R` 在 Xcode 里是运行、在 Mail 里是回复，`Cmd+[` 在代码编辑器里是减少缩进。

因此代码里专门划了一条 `BROWSER_ONLY` 红线：只有确认当前目标 App 在已知浏览器列表内，才走 1ms 本地快捷键；落在其他应用或未知应用时，宁可退回给大模型慢一拍，也绝不乱发快捷键。

## 四层安全闸门 + Fast Path，怎样挡住绕过与误操作？

打开 `src/freefall/safety/gate.py` 会发现，它并不是一句“让 LLM 帮我判断安不安全”就完事，而是一套经过大量边界单测打磨的**四层裁决 + 严格受限快路径**：

1. **第一层：Hard Deny + Shell 反混淆（`normalize_for_deny`）**
   - 直接硬拒绝 `rm -rf`、`sudo`、`mkfs`、`dd if=`、`diskutil erase`、`curl ... | sh`（及 Windows 侧的 `del / format / reg delete / powershell -enc` 等）。
   - 专门写了反混淆预处理器：检查前先把 `$IFS`、反斜杠续行、引号拆词（`ba''sh`、`$'curl'`）、字母前转义（`s\udo`）还原，同时能识别 `curl x | env -i sh`、`sh -c "$(curl x)"` 等管道包装与进程替换，但放过 `curl x | shasum` 和多行 Markdown 表格，且刻意控住正则回溯，2000 字符最坏耗时仅约 9ms。
2. **第二层：Always-Confirm（不可逆组合键与隐蔽提交字符）**
   - 必问删除快捷键（macOS `Cmd+Delete` 等、Windows `Shift+Delete`）与发送快捷键（`Cmd+Return`、`Cmd+Shift+D`、`Ctrl+Enter`）。
   - **抓隐蔽换行与焦点逃逸**：只要 `type` 的文本包含任意 Unicode 换行/回车符（可能触发聊天框发送），或者包含 `Tab` 等控制字符后又紧跟空格/回车（可能跳出输入框误按提交按钮），一律强制拦截确认。
3. **第三层：Decider 风险打分（带超时与 Fail-Closed）**
   - 聚焦四类不可逆高危场景：发消息/邮件、删除、支付购买、输入凭据。普通点击、滚动、切换标签页不再频繁弹窗打扰。
4. **第四层：Name Floor（控件名底线兜底）**
   - 同一按钮让模型打分每次可能有波动。只要目标控件名（或 `Space/Return` 作用下的焦点控件名、非 Cancel 的对话框按钮）本身命中风险词（`Delete / Send / Submit / Pay` 等），**就算 Decider 打了低分也必须弹窗确认**。低分永远不能覆盖第 1、2 层与 Name Floor。

### Fast Path 为什么坚决不对像素点击、TextArea 和 ComboBox 放行？

为了不让每次在搜索框里打几个字都白白等 400ms 的风控模型，Freefall 给普通输入开了一条 **Fast Path**，但约束极严：

- 仅允许 Accessibility 表里**具名、非对话框内**的 `AXTextField` 和 `AXSearchField` 的 `press #N` 或单行纯文本 `type #N "..."`。
- **排除像素点击**：像素坐标可能误点到输入框旁边的无名发送按钮，且截断的元素表会误导命中测试。
- **排除 `AXTextArea`**：它可能是终端、代码编辑器或邮件正文，敲进去的风险完全不同。
- **排除 `AXComboBox`**：下拉组合框敲一个字母就可能直接选中 `Delete` 选项。
- **多语言敏感词干过滤**：字段名、label、placeholder 只要命中多语种的密码、卡号、CVV、OTP、助记词、证件号词干，立即退回完整风控。
- **禁止静默降级（`ax_only`）**：走 Fast Path 下发的命令自带 `ax_only` 标记；如果客户端通过 AX 聚焦失败，**严禁偷偷回退成“点击元素中心坐标”**，必须返回 `ax_focus_failed` 让 Brain 走完整安全检查重新裁决。

## Swift 客户端怎样做到“后台不抢鼠标”、物理断路与隐私防穿透？

很多桌面 Agent 之所以让人不敢开，是因为鼠标一动就被抢走，或者切到聊天软件时一不小心点歪。读完 `app/Sources/FreefallClient/Executor.swift`，能看到原生客户端侧的四道硬保护：

1. **Background 模式：AX 优先 + PID 定向投递**
   - 默认不走全局 HID 事件流，而是优先调用 macOS Accessibility 接口（`ax-press`、`ax-focus`、`ax-insert`、`ax-value`、`ax-confirm`）直接操作后台目标 App 的控件；AX 不支持时才退化为 `CGEventPostToPid` 定向发给目标进程 PID。**你的真实鼠标一动不动，前台可以继续写代码或看文档。**
   - 源码里还专门填了一个 Chromium / Electron 的真实坑：这类应用的 `contenteditable` AX 树写入是异步生效的，刚写完立刻检查会误以为没写进去，如果立刻 fallback 发键盘事件就会打出一模一样的两份字。`Executor` 因此加了 `axTypeSettleTimeout = 0.2s` 轮询回读 `AXValue`，等异步树稳定后再决定要不要回退。
2. **Dry-run 与 Guide 模式的“物理断路”**
   - 在 `Executor.init` 中，只要处于 `.dryRun` 或 `.guide` 模式，底层 `poster` 直接实例化为只能记录日志的 `RecordingPoster()`，**根本不创建能向操作系统注入事件的 `CGEventPoster()`**。哪怕云端大模型被页面上的间接提示注入骗着吐出了点击命令，客户端在代码结构上也物理发不出去。
3. **Private 模式的窗口 Z 序遮挡检查与名称脱敏**
   - Drive 模式开启目标 App 限定后，每次点击前都会调用 `CGWindowListCopyWindowInfo` 按从前到后的 Z 序扫描屏幕上所有可见窗口（含菜单栏、Dock、弹窗，仅跳过自家透明且 click-through 的浮层）。
   - 如果目标点被别的软件挡住，直接拒绝并返回 `off_target_window`。更细心的是隐私防泄漏：**挡路软件的真实名字绝不回传给 Brain 或大模型**——模型只收到 `blocked by another app's window`，只有本地用户浮层才会显示 `Blocked by Slack`。
4. **松手回位（`pressedAt`）与双按 `Esc` 急停**
   - 全模式 1 秒内连按两次 `Esc` 立即中止并释放所有按住的修饰键和鼠标键；如果正好在拖拽半途被中断，客户端会在**最初按下的坐标 `pressedAt` 松手**，防止把文件误丢进途经的垃圾桶或陌生聊天窗口。

## 跨语言协议、MCP 桥接与“六时钟”离线基准

作为一个面向多端和多 Agent 生态的开源底座，Freefall 在工程基础设施上还有三个亮点值得借鉴：

- **单一 Schema 驱动四端契约（`protocol/freefall-protocol.v1.json`）**：本地 WebSocket（`ws://127.0.0.1:8765/v1/session`）的文本信封与 13 字节二进制媒体帧头全部由 JSON Schema 定义，且开启 `additionalProperties: false`。`make test-protocol` 同时校验 Python Brain、Swift macOS 客户端以及推进中的 Rust Windows/Linux 客户端与 Rust Brain，避免字段漂移。
- **可复用例程（Saved Routines）的防脆化约束**：协议明确禁止把元素编号 `#N`、像素坐标、表单值或原始输入文本存进例程，只允许保存控件的 `role + label`（单次左键点击可转为具名控件按压），且回放时每一步照样过完整安全闸门，遇到页面变化找不到唯一控件就交回 Planner 兜底。
- **通过 MCP 让其他编程 Agent 复用同一道安全闸门**：`freefall mcp` 通过本机 Unix Domain Socket（Windows 为带随机 token 的 loopback 控制端口）桥接运行中的 Brain，对外提供 `freefall_observe`、`freefall_run_task`、`freefall_act`、`freefall_decide`、`freefall_stop` 等工具；HTTP 模式强制绑定 `127.0.0.1`、要求 32 位以上随机 `FREEFALL_MCP_TOKEN` 并用 `hmac.compare_digest` 恒定时间校验。Claude Code、Codex、Cursor 接入后，不用自己重写一遍截屏与风控。
- **可离线复现的“六时钟”性能剖析（`src/freefall/clock.py` + `BENCHMARKS.md`）**：每条命令都在单调时钟上记清 `observation`（帧龄）、`transport`（首包网络）、`inference`（首字推理）、`line`（命令吐出）、`dispatch`（风控+投递）、`app_response`（首帧响应）和 `feedback`（回流下轮）。凭借这套离线注入基准（STT 300ms、首字 1200ms、安全判定 400ms），团队量化验证了几项很实在的优化：
  - **安全判定期间提前画出目标指针**：`click` 的视觉指针 p50 从 `2435 ms` 降到 `2030 ms`（提前 400ms 给用户视觉反馈，但真实点击依然等安全闸门放行）。
  - **会话打开时预热 Codex app-server**：首个请求的 `search` 动作 p50 从 `2453 ms` 压到 `917 ms`。
  - **语音端点稳态噪声逃逸（Noise escape）**：修复持续风扇底噪导致 `30/30` 次无法触发语音结束的故障，降至 `0/30`（endpoint p50 `820 ms`，且 `0/30` 误截断）。

## 容易踩的坑与当前边界

读完源码和实测说明，把 Freefall（或类似开源桌面 Agent）引入工作流时，有四个边界必须先看清楚：

1. **不要把 Background 模式当成“所有软件 100% 有效”**：Background 高度依赖目标应用的 Accessibility 树质量；遇到自绘 Canvas、游戏、远程桌面或残缺 AX 树时仍会退化为 `CGEventPostToPid` 甚至需要切到 Drive 模式。
2. **Live 实时模式与本地 Whisper 互斥，且仍处 Preview**：开启 `--stt whisper-local`（强制 `127.0.0.1`、禁重定向、禁代理）可以保证语音不出本机，但它会主动拒绝 Live 模式——因为 Live 模式本身就需要把实时音频和画面流直推给云端实时模型；源码文档也坦承 Live 模式的真实模型效果仍在评测中。
3. **跨平台与签名仍在进行中**：目前最完整的是 macOS 14+ 客户端（暂未做 Apple Developer ID 签名公证，自编译频繁改代码时要用 `make app-stable` 固定本地自签身份，否则每次 ad-hoc 重编译都会让 macOS 静默失效此前授予的录屏与辅助功能权限）；Windows 与 Linux 的 Rust 客户端仍在推进，绘制能力（`draw`）尚未对齐 macOS。
4. **业务终态核对依然不能省**：无论是 Skydive 的端到端视频流，还是 Freefall 的 AX 回读与 `step_done` 判定，界面反馈都只是观测证据，详见[Computer Use Agent 怎样操作界面](./ai-agent-computer-use.html)。涉及资金、工单终态和生产变更，仍应优先走受控的业务 API 或 MCP 工具。

## 小结

1. **解耦换速度**：开源方案没有私有端到端视频模型时，可通过“变化门控帧流 + 逐行流式命令派发 + 独立快判模型（Decider）+ 本地 1ms 即时语法”显著压缩端到端延迟。
2. **四层风控与受限 Fast Path**：硬拒绝反混淆、不可逆组合键与换行/焦点逃逸检查、Decider 风险打分（格式异常 Fail-Closed）和控件名底线缺一不可；快路径必须限制在具名普通输入框且带 `ax_only` 防静默降级。
3. **客户端原生隔离**：Background 模式用 AX + `CGEventPostToPid` 保住用户鼠标，Dry-run/Guide 通过物理断路 `RecordingPoster` 杜绝误注入，Private 模式做窗口 Z 序遮挡校验并对第三方 App 名称脱敏。
4. **可测、可复用的工程底座**：单份 JSON Schema 约束多端协议、六时钟离线基准把每项速度优化量化可复现、`freefall mcp` 让其他编程 Agent 共享同一道桌面安全闸门。

## 参考

本文基于拉取至本地 `docs/freefall/` 的开源项目源码（2026-12-16 拉取核对）整理改写，并与本站[Computer Use Agent 怎样操作界面](./ai-agent-computer-use.html)、[实时 Computer Use 与 OpenAI Skydive 架构](./ai-agent-realtime-computer-use.html)及[MCP 架构与边界](./ai-mcp-architecture.html)形成体系对照。

- [walidboulanouar/freefall（GitHub 开源仓库，MIT）](https://github.com/walidboulanouar/freefall)
- 核心核对源码：`docs/freefall/src/freefall/brain/loop.py`、`src/freefall/safety/gate.py`、`src/freefall/decide/base.py`、`src/freefall/instant.py`、`src/freefall/clock.py`、`src/freefall/mcp/__init__.py`、`app/Sources/FreefallClient/Executor.swift`、`protocol/README.md`、`BENCHMARKS.md`
