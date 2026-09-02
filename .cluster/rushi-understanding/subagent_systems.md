# 如是 · 十二系统结构化定义（子系统提取）

> 提取员子代理产出 | 2026-08-26
> 依据文档：8 篇单体论证（论证-丹元/免疫/呼吸/女娲/浮光/皮肤/通衢/阵元，2026-08-02/03）、《十二系统·完整梳理与论证》(2026-07-30)、《十二系统架构评审》(2026-07-23)、《女娲计划2.0-架构设计》(2026-07-16)
> 说明：本文忠实于上述文档，消息频道名、消息格式、协作机制均取自原文；文档未写明的标注"文档未明确"。

---

## ⚠️ 先行说明：文档间的命名漂移与职责冲突（必须让主 agent 知道）

1. **「皮肤」一词有两义**：
   - 《论证-皮肤-输入接口》：**皮肤 = 输入翻译层**（手，感知操作：点击/拖拽/滚轮/键盘 → 翻译成通衢消息）。
   - 《论证-浮光》《十二系统梳理》：**皮影（Piying）= 视觉风格层**（配色/字体/材质），且《论证-浮光》把皮影定义为**浮光下的配置子模块**，不作为独立系统。
   - 《论证-呼吸》则说"皮肤是手（感知操作）、呼吸是眼和耳（信息获取、记忆留存）"。
   - 实际代码（live/integrated.html）里出现"皮肤场景切换皆由此时序驱动"——即"皮肤"在实现里又指**场景/配色切换**。三个文档 + 代码对"皮肤"指代不一致，主 agent 整合时需统一口径。

2. **「时间心跳」的归属冲突**：
   - 《论证-通衢》：**通衢是心跳的拥有者**（time.tick 广播，每 15 分钟游戏时间一个 tick，原型加速为 3 秒）。
   - 《十二系统梳理》：**钟鼓是时间心跳系统**（需从 npc-scheduler.js 拆出独立 zhonggu.js）。
   - 两文档冲突。live 代码中 time.tick 确实由通衢 startHb() 广播，钟鼓尚未拆分。

3. **「呼吸」概念合并史**：原应潮（内容燃料注入）→ 与膜翻牌（场景翻转）合并为"膜翻牌·呼吸"（《十二系统梳理》）；而《论证-呼吸》把呼吸定义为**玩家存在容器**（身份/记忆/操行分/内容燃料）。两者是同一系统在不同文档里的侧重不同，主 agent 应以"呼吸 = 玩家接口"为主线。

---

## 系统 ① 阵元 · 智子（Skeleton / Data 层）

- **职责**：空间本身。如是大爆炸在此时此刻的展开——没有原点、没有"之前的状态"，每一次 `expand()` 从奇点重新计算，同一坐标永远展开出同样的空间结构（确定性纯函数）。它不画地图、不记状态，只做一件事：在任意空间坐标上按任意分辨率展开"格位织物"。格位上的内容（地形/NPC/全息）由注入方（丹元、女娲）自行管理，阵元只提供几何参数。
- **输入**：
  - `grid.expand`（query，来自浮光）：`{ space: {x, y, scale, layerType}, viewport: {width, height} }`
  - `grid.attach`（来自丹元/女娲/呼吸）：`{ id: cellId, layerData: { terrain? / npc? / holo? / content? } }`
- **输出**：
  - `grid.expand`（response，回浮光）：`{ cells: [...], space, viewport }`（每个 cell：`{ id: "s{grain}_{col}_{row}", space:{x,y,scale,grain,col,row}, attached: {} }`）
  - `grid.vacant`（给丹元）：`{ vacantSpaces: [{id, col, row, grain}...] }`
- **协作**：通过通衢与浮光（expand 请求方）、丹元（注入地形）、女娲（注入 NPC）协作。明确不做：不记住上次展开、不持久化、不读 attached 内容、不调用通衢以外的任何模块。与皮肤、呼吸"不直接交互"。
- **当前实现状态**：**代码里有**。`prototype/_legacy-server/array-engine.js`（基础索引，按 col/row 读写格位，已验证）；`live/integrated.html` 内阵元模块注册 `grid.expand / grid.attach / grid.attachBatch` 频道。文档要求补：嵌套子格内容挂载（面包店 8×8 子格=柜台+烤炉+面包架）、视口输出接口（部分已在 live 中）。

---

## 系统 ② 女娲 · 造血（Hematopoiesis / Life 层）

- **职责**：NPC 的生成者与演化者。从人性光谱基因池组合生成 NPC，赛季更替时驱动演化（离去/变异/新生），生成后把 NPC 挂到阵元格位上。不控制 NPC 生成之后怎么活（那是丹元）。
- **输入**：
  - `npc.spawn`（command，来自丹元）：`{ count, cells: [{id, space}] }`
  - `npc.dialogue`（query，来自丹元）：`{ npc: {id, name, role, quote, tag, ...} }`
  - `time.tick`（event，来自通衢广播）：`{ tick, count, gameHour }`（赛季更替触发演化）
  - （女娲计划2.0 补充输入：街道格信息、五行当前状态、已有 NPC 分布）
- **输出**：
  - `grid.attach`（command，→阵元）：`{ id: cellId, layerData: { npc: {...} } }`
  - `npc.spawned`（event，→broadcast）：`{ id, name, role, quote, tag, dx, dy, energy }`
  - `npc.dialogue`（response，→丹元）：`{ npc: {...}, quote: "……" }`
- **协作**：通衢（唯一通讯通道）；丹元（接收生成/演化请求，响应对话）；阵元（经通衢挂载 NPC，不直连）；免疫（出站过滤器审核生成数据）；浮光（不直接交互，浮光从阵元拿 NPC 数据渲染）。
- **核心机制**：spawn() 从名字池/职业池（按格位类型匹配）/品质池/口头禅池组合，随机 OCEAN 五大人格、dx/dy、energy；evolve() 按概率离去(3-7%)/变异(~15%)/新生。禁用品质：恶意、攻击性、冷嘲热讽、虚伪、操控（免疫拦截）。
- **当前实现状态**：**代码里有且最成熟**。`prototype/npc-factory.js`（P1 工厂 10 人样本）、`prototype/npc-evolution.js`（P4+P5 演化引擎 S1→S2 完整循环）、`npc-gene-model.js`、`npc-scheduler.js`（部分）、`wuxing-engine.js` + `wuxing-npc-bridge.js`（P3 五行接入）、`humanity-spectrum.js`；`live/integrated.html` 内女娲模块已注册 `npc.spawn`。待做：挂载通衢注册频道（文档 7/30 时点）——live 中已实现。

---

## 系统 ③ 皮影 · 皮肤（Piying，Expression 层）

- **职责（《十二系统梳理》口径）**：视觉风格——不是"外观"而是"气质"。配色系统、线条质感（宣纸/淡墨/皮影关节）、字体方案。让如是的画面一眼知道"这是如是"。
- **职责（《论证-浮光》口径，注意差异）**：皮肤（Piying）是**挂在浮光下的配置层，不作为独立系统存在**。每帧渲染前浮光调用皮肤获取当前场景视觉参数；皮肤不独立收发通衢消息。配置项：配色映射（场景类型→HSL 调色板，例：街道暖金/全息冷蓝/契约壁深褐）、字体规则（字重/字号/行高）、材质参数（宣纸 alpha/淡墨笔触/皮影关节角度）、栅格线参数（格位边框粗细/颜色/间距）。
- **职责（《论证-皮肤-输入接口》口径，再一差异）**：皮肤 = 输入翻译层。所有物理操作（点击/拖拽/滚轮/键盘）只进皮肤，翻译为通衢消息。输入：Canvas click/wheel/mousedown+move+up、document keydown、浮光视口参数。输出：`player.interact`（→丹元，`{col,row}`）、`view.zoom`（→浮光，`{scale}`）、`view.pan`（→浮光，`{deltaX,deltaY}`）。坐标翻译通过浮光 getCellFromClick，不直连阵元。
- **协作**：作为视觉风格——被浮光每帧调用（不独立收发消息）；作为输入接口——向丹元、浮光发消息，向浮光要视口参数。
- **当前实现状态**：**设计文档里有，独立代码❌**。概念图 ref-01~05、视觉风格文档、AI 生图避讳词已就位；`archive/live-legacy-html/piying-verify.html` 有验证页。live/integrated.html 中"皮肤"以场景/配色切换形式存在（由时序驱动）。文档建议：代码层先做配色映射表 + 字体规则数据结构。

---

## 系统 ④ 钟鼓 · 心脏（Zhonggu，Life 层）

- **职责**：时间的心跳。tick 推进游戏时间、触发 NPC 到点去该去的地方、日落日出切换氛围、赛季更替信号。是唯一有"节奏"的系统。
- **输入/输出（文档较简）**：注册 `time.tick`、`time.control`、`time.cycle` 三个频道（文档要求）；tick 粒度每 15 分钟（游戏内）。
- **协作**：服务的对象不止 NPC——膜翻牌的日落氛围、刻痕的记忆衰减、丹元的赛季推演都依赖同一个时间心跳。因此必须独立于 NPC 调度器。
- **⚠️ 归属冲突**：见开头说明。通衢论证主张心跳归通衢，live 代码中 time.tick 也由通衢广播。
- **当前实现状态**：**部分代码（未独立）**。时间逻辑混在 `prototype/npc-scheduler.js`；`p2-scheduler-verification.js` 已验证调度逻辑（GameClock 已实现）。文档要求：拆出独立模块 `zhonggu.js`——**尚未拆**。

---

## 系统 ⑤ 免疫 · 护栏（Mianyi，Cognition 层）

- **职责**：挂在通衢两侧的**出站过滤器**（不是独立模块，是通衢的出站插件）。女娲和呼吸各自对应一个独立防火墙，逻辑隔离。保证不崩塌如是的世界观。
- **输入**：所有模块发送消息时，通衢投递前调用 filter 检查 `rawPacket`。
- **输出**：`{ pass: true }` 放行 或 `{ pass: false, reason: "..." }` 拦截；被拦截消息在通衢日志标红 `✕`。
- **过滤规则**：
  - 女娲防火墙：NPC 生成数据不得含被禁品质（恶意/攻击性/冷嘲热讽/虚伪/操控）；npc.name 不得为空；npc.role 不得为空。
  - 呼吸防火墙：玩家发布文本不含被禁词汇（脏话/广告/攻击性）；操行分低于阈值的玩家某些消息被拦截。
  - 扩展接口：通衢 `addFilter(sourceModule, fn)`。
- **协作**：通过通衢 `addFilter` 注册为插件。明确不做入站过滤、不改消息内容、不做 NPC 行为决策。女娲计划2.0 补充校验维度：风格校验、冲突检测、边界检测、OOC 检测。
- **当前实现状态**：**代码里有（部分）**。`prototype/mirror-tag-audit.js`（镜像标签审核）、`prototype/output-filter.js`（输出过滤器雏形）；`live/integrated.html` 内已实现"免疫 · 两道出站防火墙"（女娲防火墙含被禁品质列表、呼吸防火墙为骨架）。待补：事件内容审计、玩家内容审计（live 中呼吸防火墙目前是骨架）。

---

## 系统 ⑥ 刻痕 · 记忆（Kehen，Cognition 层）

- **职责**：NPC 之间的记忆、玩家与 NPC 的连接度、玩家足迹和经历。记忆不是数据存储——是关系。有自然衰减（7 天模糊、30 天稳定残值）。
- **输入（文档较简，由通衢/事件驱动）**：监听所有模块的交互事件自动写记忆（文档要求）。
- **输出**：衰减后的记忆状态（fresh → faded → residue）；关系网络。
- **协作**：与呼吸（玩家记忆）边界划分——《论证-呼吸》中玩家记忆归呼吸管理（memory.write/memory.query 频道），NPC 侧记忆归女娲/刻痕。呼吸论证中明确"NPC 侧记忆归女娲，玩家侧记忆归呼吸"，而刻痕论证主张 NPC 记忆 + 玩家记忆都在刻痕。**文档边界存在交叉，主 agent 需协调。**
- **当前实现状态**：**部分代码**。`prototype/npc-player-memory.js`（NPC 记忆已建）；**玩家记忆数据结构为空**（文档明确待补）。刻痕尚未注册通衢频道。

---

## 系统 ⑦ 膜翻牌 · 呼吸（Membrane · Breathing，玩家接口 / Expression 层）

- **职责（《论证-呼吸》）**：玩家在系统中的**存在容器**。管理玩家身份、玩家记忆、操行分、内容燃料注入。呼吸和皮肤是两条不干扰的通道——皮肤是手（感知操作）、呼吸是眼和耳（信息获取、记忆留存）。
- **职责（《十二系统梳理》）**：呼吸 = 膜翻牌（可见面：两个场景往复翻转，阳台↔街道↔星球）+ 应潮（不可见面：内容燃料注入通道，`injectFuel()`）。
- **输入**：
  - `player.login`（经通衢，来自皮肤）：`{ playerId, token }`
  - `time.tick`（→记忆衰减推进）
- **输出**：
  - `memory.write`（→丹元）：`{ playerId, event, npcId, timestamp }`
  - `memory.query`（→丹元）：`{ playerId, npcId }`
  - `memory.write`（→女娲）：`{ npcId, playerId, connectionDelta }`
- **核心数据结构**：玩家记忆（type: dialogue|enter|linger|revisit、connectionDelta、fadeAt 7 天后模糊、residueAt 30 天后残值、state: fresh→faded→residue）；连接度五级（0 陌生人 / 1 面熟 / 2 熟人 3-5 次 / 3 信任 6-10 次+分享故事 / 4 牵挂 10 次以上+长时间安静相处）。
- **协作**：丹元（记忆读写）、女娲（NPC 侧连接度更新）、皮肤（登录事件来源）、通衢（时间心跳）。live 代码中呼吸额外有 `echo.observe`（操行分回响）、`memory.update` 频道。
- **当前实现状态**：**代码里有（部分）**。`archive/阵元膜-翻牌演示.html`（五种翻转模式演示，已验证）；`archive/live-legacy-modules/breath-core.js`；`live/integrated.html` 内呼吸模块已实现 memory.write/query/update + echo.observe（操行分）。待做：补燃料注入接口、翻牌演示升级为真实场景数据。

---

## 系统 ⑧ 浮光 · 视觉输出（Glimmer，Expression 层）

- **职责**：如是**唯一能被玩家看到的层**。从阵元拿空间格位数据，从皮影拿配色规则，合成 Canvas 画面。浮光不产生数据——只呈现数据。它是唯一有权限操作 Canvas 的模块。
- **输入**：
  - `grid.expand`（response，来自阵元）：`{ cells: [...] }`
  - `render.dialogue`（来自丹元）：`{ quote, npc }` 或 `{ text }`（对话气泡或地形描述）
  - `time.tick`（→触发重绘，NPC 微移后）
  - `render.refresh`（来自阵元/丹元）：`{}`（数据层变更后重新拉取视口）
- **输出**：
  - `grid.expand`（query，→阵元）：`{ space: {x,y,scale,layerType}, viewport: {width,height} }`
  - 直接绘制 Canvas（不经过通衢）
- **核心算法**：render() 请求视口→存 cells→按 terrain 选底盘颜色、attached.npc 在 dx/dy 画 NPC、attached.holo 渲染全息块→右下角标注层级/缩放；showDialog(d) 屏幕底部气泡 4 秒自动消失；getCellFromClick(ex,ey) 像素坐标→格位对象（供皮肤/呼吸用）。
- **协作**：阵元（expand 数据源）、丹元（对话内容源）、皮影（配色规则，每帧渲染前调用）、通衢（time.tick）。
- **当前实现状态**：**代码里有（live 集成）**。live/integrated.html 内浮光模块（光照/渲染/气泡/刷新）；`archive/live-legacy-html/fuguang-verify.html` 验证页。文档指出其曾"散落在多个 HTML 无统一接口"，要求抽独立 `glimmer-engine.js`（Canvas 分层背景/NPC/UI、视口裁剪）——**独立引擎尚未抽出**，渲染逻辑在 integrated.html 内。

---

## 系统 ⑨ 丹元 · 大脑（Cinnabar · Core / Cognition 层）

- **职责**：如是的**决策和推演中枢**。决定"这片空间是什么"（地形生成）、"这个世界发生了什么"（事件调度）、"什么人该出现在这里"（NPC 调度决策）。丹元不直连任何模块的数据——所有输入来自通衢，所有输出通过通衢路由。
- **输入**：
  - `grid.vacant`（来自阵元）：`{ vacantSpaces: [{id,col,row,grain}], space, vp }`（为空格位生成地形）
  - `player.interact`（来自皮肤/经呼吸）：`{ npc, space }`（决定点击的行为）
  - `time.tick`（来自通衢）：`{ tick, count, gameHour }`（NPC 微移、时间推进、赛季检查）
  - `npc.spawn`（来自浮光）：`{ count, cells }`（提示"这些格位需要 NPC"→转给女娲）
- **输出**：
  - `grid.attach`（→阵元）：`{ id, layerData: {terrain} }`（注入地形：路/建筑/公园/空地）
  - `npc.spawn`（→女娲）：`{ count, cells }`
  - `npc.dialogue`（→女娲，query）：`{ npc }`
  - `npc.evolve`（→女娲）：`{ season }`（赛季更替触发演化）
  - `grid.query`（→通衢/阵元）：`{ space, viewport }`（为 NPC 微移获取格位快照）
  - （live 中另发：`render.dialogue`/`render.bubble`/`render.refresh` → 浮光；`memory.write`/`memory.query` → 呼吸）
- **核心算法**：terrainFor(col,row,layerType) 确定性坐标哈希生成地形；handleInteraction(npc,space)——有 NPC 查女娲对话转发浮光，无 NPC 发地形描述文本。
- **协作**：阵元（地形注入/空格位报告/快照查询）、女娲（生成/对话/演化）、浮光（对话渲染）、呼吸（记忆）、皮肤（点击来源）、通衢（全部消息路由）。
- **⚠️ 已知限制（论证原文）**：AI 叙事引擎部分（全局事件生成、文明推演）**暂未实现**，当前只做地形生成 + 对话路由；五行推演算法待 Casey 决策；丹元不维护世界状态持久化。文档（7/30）建议"先做空壳等 Casey"，但 live 代码已远超空壳。
- **当前实现状态**：**代码里有（live 集成，未含 AI 叙事）**。`archive/live-legacy-modules/danyuan-core.js`（已归档早期版）；`live/integrated.html` 内丹元模块已实现：地形生成、NPC 行为调度（活跃时段/微移）、待生成建筑→女娲 npc.spawn、传言来源记录、气泡/流言渲染、赛季投票。AI 叙事与五行推演完整版：**待开发**。

---

## 系统 ⑩ 通衢 · 循环（Thoroughfare，Communication 层）

- **职责**：如是的**唯一通讯总线**。所有模块之间不直连——消息必须经过通衢路由。通衢同时承担时间心跳（tick 信号发生器）。不读 payload 内容（信封不拆信）、不等回应（异步非阻塞）、不做超时/重发、不缓存不持久化。
- **输入**：`register(name, channels, handler)`；`send(rawPacket)`；`addFilter(sourceModule, fn)`（免疫注册）。
- **输出**：定向投递到目标模块 handler；`to: broadcast` 广播给对应 channel 所有订阅者；出站消息先过免疫过滤器。
- **消息信封**：`{ id, type: "query|event|command|response", from, to: "浮光"|"broadcast", channel, payload, ts, replyTo }`
- **核心机制**：send() ①免疫过滤→②组装 packet 补 id/ts→③payload 完整性自检→④日志→⑤路由（broadcast/定向）→⑥异步投递 setTimeout(0)；返回 packet.id。内置 5 条自检规则（render.dialogue 缺 text/quote、npc.spawn 缺 count、grid.attach 缺 space、payload.npc 缺 name、未知消息类型）。
- **时间心跳**：每 15 分钟游戏时间一个 tick（原型加速为 3 秒）；广播 `time.tick`。用途：女娲（NPC 按时刻调度）、刻痕（记忆衰减）、丹元（推演推进）、浮光（昼夜渲染）。
- **协作**：与所有模块（唯一通道）；免疫（addFilter 插件）；自检（内置）。
- **当前实现状态**：**代码里有，v1 完成**。`prototype/_legacy-server/thoroughfare.js` + `thoroughfare-test.js`（28/28 验证通过，含注册/订阅/定向/广播/异步/日志）；`archive/live-legacy-modules/thoroughfare-core.js`；`live/integrated.html` 内通衢模块（register/send/startHb/addFilter）。文档结论：通衢已完成本阶段一切，**无需改动**。

---

## 系统 ⑪ 传言 · 口舌（Chuanyan，Expression 层）

- **职责**：NPC 说话。对玩家说话、NPC 之间闲聊（流言系统）、用气泡展示而非面板、NPC 之间对话可影响关系网络。
- **协作**：丹元（决定谁说、说什么场景）；离线版基于 NPC 口头禅池（女娲 P1 已生成）；AI 版依赖丹元的 AI 能力。
- **文档明确的两版路线**：第一版离线模板——点击 NPC→气泡→从口头禅池选一句；第二版 AI 生成——基于 NPC 性格+状态+连接度+五行气候生成 1-3 句话。
- **当前实现状态**：**代码里有（live 集成，离线版雏形）**。live/integrated.html 已有"传言系统：NPC 之间偶尔提到你——不是推送，是你恰好听见"（trySpreadRumor），玩家与 NPC 互动后其他 NPC 可能提起。独立传言模块（含流言关系影响）与 AI 版：**待开发**。十二系统梳理（7/30）标注"无代码"，但 live 已实现雏形——状态以 live 为准。

---

## 系统 ⑫ 界碑 · 门禁（Jiebei）

- **职责**：登录、权限、操行分。双向选择——你选择进来，世界也选择你。操行分过低限制功能，直至永久关闭。永久关闭需要真人审核——剥夺存在权不能交给算法。
- **协作**：与呼吸的操行分数据衔接（文档未明确具体频道）；与玩家内容免疫（呼吸防火墙拦截低操行分玩家消息）衔接。
- **当前实现状态**：**待开发（设计文档里有）**。操行分设计文档在 MEMORY.md；代码❌。文档结论：Alpha 阶段才需要，原型阶段一个人玩不需要登录权限，优先级 P4。

---

# 系统间协作总览（按数据流）

**总体架构**：五层协议栈。表达层（浮光/皮影/传言/膜翻牌/界碑）→ 认知层（丹元/刻痕/免疫）→ 通信层（通衢）→ 生命层（女娲/钟鼓）→ 数据层（阵元）。**关键约束：上层不直连下层数据；层只能和紧邻的上下层通过通衢通信，不跳层。**

### 一、主循环：心跳驱动
1. **通衢**以固定节奏广播 `time.tick`（唯一时间源）。
2. 各订阅者响应同一心跳：**女娲**按时刻调度 NPC（6 点起床/12 点广场/18 点回家）；**刻痕/呼吸**检查记忆衰减点（7 天模糊/30 天残值）；**丹元**推进推演（NPC 微移、赛季检查）；**浮光**昼夜渐变重绘。
   - 节奏主线上："时间"是万物之首，所有"到点该发生什么"都挂在同一个 tick 上（文档未明确 tick 内各模块的执行顺序/优先级——标注：**文档未明确**）。

### 二、数据层装配流：谁先谁后（阵元 → 丹元 → 女娲 → 浮光）
1. **浮光**发出 `grid.expand`（query）向**阵元**要视口内的格位。
2. **阵元**纯函数展开，返回 cells（attached 全空）——只给几何。
3. **丹元**收到 cells → 计算每个格位地形 → 通过 `grid.attach` 注入 terrain。
4. **女娲**在有建筑的格位挂 NPC（`grid.attach` 注入 npc）并广播 `npc.spawned`。
5. 所有注入完成后 → **浮光**拿到完整 cells 渲染。
   - 注意：阵元论证指出"注入的协调方式（同步等待或异步回调）由通衢的响应链路决定"——**文档未明确具体协调机制**。
   - 空格位回流：阵元在展开时把空格位上报 `grid.vacant` → **丹元**为它们生成地形 → 地形产生建筑后由丹元请求**女娲** `npc.spawn` 造血。

### 三、玩家交互流：皮肤 → 丹元 →（女娲/浮光/呼吸）
1. **皮肤**捕获物理操作（点击/滚轮/拖拽/键盘），把像素坐标翻译成格位，发出 `player.interact`。
2. **丹元**判断点击含义：格位有 NPC → 向**女娲**查 `npc.dialogue` → 把对话转发**浮光** `render.dialogue`（气泡）；格位无 NPC 有建筑 → 直接给浮光发地形描述文本。
3. 同一交互**丹元**通知**呼吸** `memory.write`/`memory.query` 记录玩家记忆、更新与 NPC 的连接度（NPC 侧连接度回写女娲）。
4. 交互结果经**浮光**呈现给玩家；互动记录成为**传言**的素材来源（其他 NPC 可能提起你）。

### 四、赛季更替流：丹元 → 女娲 →（免疫/阵元）
1. **丹元**在 `time.tick` 中检测到赛季更替 → 发 `npc.evolve`（command）给**女娲**。
2. **女娲**执行演化：离去（从阵元卸载）/ 变异（personality 微调）/ 新生（补人口）→ 返回演化报告（departed/mutated/newborn/survivalRate）。
3. 演化产生的新 NPC 数据经**免疫**（出站过滤器）审核后才进入通衢——含被禁品质即拦截。
4. 免疫同时负责赛季更替时的**人口分布审计**（文档提及，具体审计逻辑未展开）。

### 五、横切机制：免疫与自检
- **免疫**不是数据流中的一环，而是挂在通衢上的**横切护栏**：任何出站消息（尤其女娲的 NPC 数据、呼吸的玩家内容）在路由前先过对应防火墙；拦截消息日志标红。
- **通衢自检**：每条消息投递前做 payload 完整性检查（5 条规则），错误日志标红但消息仍投递。

### 六、尚未闭环的部分（文档标注）
- **界碑**（门禁）尚未接入数据流——登录/操行分与呼吸的操行分回响（echo.observe）的关系**文档未明确**。
- **皮影**作为独立系统与浮光的关系存在两套口径（子模块 vs 独立系统）——见开头说明。
- **钟鼓 vs 通衢**的时间源归属冲突未解决——live 以通衢为准。
- **丹元 AI 叙事**（全局事件生成、文明推演）未实现——对应事件流（传言 AI 版、偶发善意事件生成器）仍待开发。

---

*以上全部内容均摘自上述文档原文，频道名与格式忠实于文档。标注"文档未明确"处即原文无明确机制。*
