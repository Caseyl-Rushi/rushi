# Evolution Proposal: MEMORY.md 顶部新增"当前任务"区块，确保跨会话间隙后能立即定位进行中的工作

- Proposal-ID: evo-2026-07-06-current-task-header
- Status: approved
- Signature: current-task-header
- Created-At: 2026-07-06 10:15
- Last-Seen-At: 2026-07-06 10:15
- Target-File: MEMORY.md
- Trigger-Type: preference
- Confidence: medium

## Why This Matters
- MEMORY.md 顶部新增"当前任务"区块，确保跨会话间隙后能立即定位进行中的工作

## Evidence
- Interactive proposal card was present in the session UI.
- The original pending draft file was unavailable at approval time.
- AutoClaw reconstructed this draft from the proposal payload so the review result can still be recorded.

## Duplicate Check
- Checked: pending draft path + signature/proposal fallback
- Result: original draft file missing
- Decision: create surrogate draft from proposal payload

## Proposed Change
### MEMORY.md

# MEMORY.md — 长期记忆

## 🚧 当前任务

_（每次会话结束时更新，让我下次启动时立刻知道在做什么。）_

- **进行中**：用 Cities: Skylines 为"如是"项目画路网原型
- **上次状态**：刚下载 CS1，还在熟悉工具

---

## Casey 的偏好
- 所有教学中给的代码，必须带中文注释——注释要解释每一行每一段是干什么的。Casey 需要看懂代码才能自己独立修改。
- 直接、诚实的反馈。不需要情绪铺垫。
- 项目优先级：先造出来（原型），再邀请人。不搞社区实验。
- **倾向于可视化开发环境**：对 Godot 的可视化编辑器（拖拽摆放、时间轴动画）有明显偏好，认为比纯代码画坐标更直观。
- **合作模式**：Casey 出画面想法/设计，我出代码架构/技术实现。
- **完整保留对话记录**：每条对话都要存入 daily note。上下文压缩不等于删除——盘上的文件永不会丢。Casey 需要这个安心感。

## 视觉风格（重要修正）

- **漫画风（comic style），先求感觉，再补细节。** 参考图五张 + 四面墙概念图均已走通。温暖、干净、3D手绘质感。
- **中国元素，不是古代场景**：用中国美学的笔触（淡墨线条、宣纸质感、皮影关节），画一个没有时间感的世界。温暖、简朴，不飞檐斗拱，不是历史复刻。
- **参考基准**：宫崎骏电影里那些不知道哪个年代、但很舒服的建筑。像千与千寻的街、哈尔的移动城堡里的小镇。
- **皮影人是视觉语言，不是历史符号**：皮影的关节连接、薄纸质感、背面写字——这些是表达"一个人在这里活着"的方式。
- AI 生图时必须避免的关键词：古建筑、宫殿、寺庙、汉服、古代

## 项目关键状态
- **设计哲学**：纯粹。不是零散的视觉灌注，不是片段观点的刺入。是理解和整合后，一种对自己的迭代。玩家走的时候比来的时候更清楚自己是谁。
- 项目名："如是"（内部代号）。"人生俱乐部"（候选外部名）。
- 地面世界已从 MMO 大地图转为 AI 驱动文明模拟。
- 太空电梯替代降落平台；罪恶之城作为天空之城的镜像出口
- 8 个 GDD 全部完成；Excel 经济模型纸面验证通过 3.5/4。
- **三层空间架构确立**：阳台（个体空间·小卷）→ 街道（公共空间·中卷）→ 星球（AI空间·大卷）。统一交互语言：横向滑动。清明上河图式三卷同心。
- GDD-05 新增"偶发善意事件"：现实世界的善意被抽象映射进游戏街道。不喊口号——你只是看见了。
- 原型阶段：GitHub Pages 已上线（caseyl-rushi.github.io/rushi/），Canvas 街区 + 动画循环
- **GDD-09 阳台设计框架已定**：四方盒子四面墙（留白角落/工作台/阳台/契约壁），漫画风视觉
- **赛季制度**：一个赛季一个农历年。除夕关服发文明报告，初一零点新赛季。过年 = 新世界诞生。
- **操行分系统**：你选择我，我也在选择你。操行分过低限制功能，直至永久关闭。永久关闭需要真人审核——剥夺存在权不能交给算法。
- **第二层（街道）内容容器**：不是一个设计好的场景，是社区共同书写的长卷。内容密度不亚于星球。共建精神世界，提供精神力量。
- **星球分阶段引入生态要素**：S1 土地 → S2 大气 → S3 水 → S4 生物。一季一季逐步引入新变量，像生态系统养成。每个赛季开服时一个新觉醒。
- **交换系统**：叫"交换"不叫"交易"。物品装饰作用，不改变房间结构。有限摆放位置。来自世界获得+全息终端交换
- **含蓄·隐藏意图**：借用元素，不完整呈现。乐谱藏在路网里但不画在地上。橘子挂在门把手上不告诉你谁放的。看见的人自己会笑一下，没看见的人只觉得舒服。
- **偶发善意 ≠ 歌颂苦难**：善意是日常的、轻的、不需要解释的。梅阿姨不是"可怜的退休老人"——她就是做了包子，多了，放在那。没有人需要被同情。
- **NPC 可以是任何东西**：未必是人，未必是动物，可以是一件东西。一个亮着的路灯、一双长椅下的鞋。需要的是**暗示**，不是角色。

## 技术栈

- 前端（当前）：HTML + CSS + JavaScript + Canvas 2D（等距渲染）
- 前端（探索中）：Godot Engine（可视化编辑器 + 2D 等距渲染，Casey 偏好）
- 后端（规划）：Node.js + Socket.IO
- AI（规划）：外部 API 调用。AI 大模型进化速度很快（DeepSeek 等），AI驱动的世界可行性在加速。
- 目标硬件：Casey 的笔记本完全够用

## Casey 的 UI/UX 偏好
- **界面极致干净**：痛恨论坛链接、攻略入口、消费引导——"无非都是刺激消费而已"
- **点击反馈**：浮动出现，从模糊到清晰（漂浮感）——"我们整个游戏不就漂浮在脑子里"
- **NPC交互**：点一下→说话+小动作小表情。不是对话框弹出。
- **信息密度**：高度集中，没废话。
- **节奏**：日常即时反馈。大事需要确认。AI也需要反应时间。
- **内容 > 手感 > 画面**：画面够用（冰河时代风格的低多边形2.5D就够），内容最重要。

## Apply Plan
1. Keep this reconstructed draft as the approval artifact.
2. Record the proposal content exactly as shown in the interactive card.
3. Append an audit note after approval or rejection.

## User Approval
- Approve: 批准 evo-2026-07-06-current-task-header
- Reject: 拒绝 evo-2026-07-06-current-task-header