# Evolution Proposal: 记录 Casey 确认的漫画风视觉方向和"感觉优先、细节后补"的工作流程偏好

- Proposal-ID: evo-2026-06-13-comic-style-feel-first
- Status: approved
- Signature: comic-style-feel-first
- Created-At: 2026-06-13 12:43
- Last-Seen-At: 2026-06-13 12:43
- Target-File: MEMORY.md
- Trigger-Type: preference
- Confidence: medium

## Why This Matters
- 记录 Casey 确认的漫画风视觉方向和"感觉优先、细节后补"的工作流程偏好

## Evidence
- Interactive proposal card was present in the session UI.
- The original pending draft file was unavailable at approval time.
- AutoClaw reconstructed this draft from the proposal payload so the review result can still be recorded.

## Duplicate Check
- Checked: pending draft path + signature/proposal fallback
- Result: original draft file missing
- Decision: create surrogate draft from proposal payload

## Proposed Change
### 视觉风格 + 工作流程补充

# MEMORY.md — 长期记忆

## Casey 的偏好

- 所有教学中给的代码，必须带中文注释——注释要解释每一行/每一段是干什么的。Casey 需要看懂代码才能自己独立修改。
- 直接、诚实的反馈。不需要情绪铺垫。
- 项目优先级：先造出来（原型），再邀请人。不搞社区实验。
- **倾向于可视化开发环境**：对 Godot 的可视化编辑器（拖拽摆放、时间轴动画）有明显偏好，认为比纯代码画坐标更直观。
- **合作模式**：Casey 出画面/想法/设计，我出代码/架构/技术实现。
- **完整保留对话记录**：每条对话都要存到 daily note。上下文压缩不等于删除——盘上的文件永不会丢。Casey 需要这个安心。
- **视觉交付流程**：先出感觉，后补细节。Casey 看重整体氛围和风格方向是否正确，细节可以迭代时再丰富。一次到位不如方向对。

## 视觉风格（重要修正）

- **中国元素，不是古代场景**：用中国美学的笔触（淡墨线条、宣纸质感、皮影关节），画一个没有时间感的世界。温暖、干净、简朴，不飞檐斗拱，不是历史复刻。
- **漫画风已确认**：Casey 认可漫画/漫画风方向（"这算是漫画风吧，挺好的"）。用漫画的笔触和表现力承载中国美学——不是写实渲染，不是厚涂插画。
- **参考基调**：宫崎骏电影里那种"不知道哪个年代、但很舒服"的建筑。像千与千寻的街、哈尔的移动城堡里的小镇。用中国画的笔法去画这种温暖。
- **皮影人是视觉语言，不是历史符号**：皮影的关节连接、薄纸质感、背面写字——这些是表达"一个人在这里活过"的方式，不是"我们在演古代戏"
- AI 生图时必须避免的关键词：古建筑、宫殿、寺庙、汉服、古装

## 项目关键状态

- 项目名："如是"（内部代号）；"人生俱乐部"（候选外部名）
- 地面世界已从 MMO 大地图转向 AI 驱动文明模拟器
- 太空电梯替代降落平台；罪恶之城作为天空之城的镜像出口
- 8 章 GDD 全部完成；Excel 经济模型纸面验证通过（3.5/4）
- **三层空间架构确立**：阳台（个体空间·小卷）→ 街道（公共空间·中卷）→ 星球（AI空间·大卷）。统一交互语言：横向滑动。清明上河图式三卷同心。
- GDD-05 新增"偶发善意事件"：现实世界的善意被抽象映射进游戏街道。不喊口号——你只是看见。
- 原型阶段：GitHub Pages 已上线（caseyl-rushi.github.io/rushi/），Canvas 街区 + 动画循环

## 技术栈

- 前端（当前）：HTML + CSS + JavaScript + Canvas 2D（等距渲染）
- 前端（探索中）：Godot Engine（可视化编辑器 + 2D 等距渲染，Casey 偏好）
- 后端（规划）：Node.js + Socket.IO
- AI（规划）：外部 API 调用
- 目标硬件：Casey 的笔记本完全够用

## Apply Plan
1. Keep this reconstructed draft as the approval artifact.
2. Record the proposal content exactly as shown in the interactive card.
3. Append an audit note after approval or rejection.

## User Approval
- Approve: 批准 evo-2026-06-13-comic-style-feel-first
- Reject: 拒绝 evo-2026-06-13-comic-style-feel-first