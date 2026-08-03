# 如是 · 架构约束（面向规模）

> 最后更新: 2026-07-29
> 约束比代码重。

---

## 原则

**现在写三个 NPC 和将来三百个 NPC 必须是同一套代码。** 不允许"先凑合，以后优化"——那种代码一旦上线就改不动了。

测试基准：
- 100 玩家同时在线
- 1000 NPC 活动
- 街道画卷无限横向滚动
- 浏览器帧率 ≥ 30fps（60fps 目标）

低于这个基准的架构决策 = 不合格。

---

## 渲染约束

### Canvas 分层，不是单层

```
Layer 0: 背景（建筑、路面、树）    — 只在玩家移动时重绘
Layer 1: NPC 角色层                — 按需重绘
Layer 2: UI 气泡/悬浮提示          — DOM 层，不碰 Canvas
```

**违规做法：** 所有东西画在一个 Canvas 上，每次帧清空全部重画。（膜翻牌演示目前就是这么做的——40×30 全量重绘。作为演示可以，作为引擎不行。）

### 视口裁剪（frustum culling）

不在屏幕内的不画。

```javascript
// 伪代码
for (let npc of npcList) {
  if (npc.screenX < -margin || npc.screenX > viewportWidth + margin) continue;
  npc.draw(ctx);
}
```

### 脏矩形更新

只有发生变化的小区域才重绘。街道静止时 Canvas 零消耗。

---

## 数据约束

### 引用计数，不是遍历搜索

错误做法：
```javascript
// 每次查"这个 NPC 在哪"都遍历整个数组 O(n)
npcList.find(n => n.id === targetId);
```

正确做法：
```javascript
// 通衢发消息时直接引用目标模块 O(1)
thoroughfare.send({ to: '浮光', channel: 'render.npc.move', payload: { npcId, x, y } });
```

所有状态查询走通衢消息 → 异步回调。禁止全量扫描。

### 客户端数据窗口

街道可能有 300 列 × 9 格 = 2700 个格位。客户端只拉取当前视口附近 ±2 列的数据。

```javascript
// 请求范围
thoroughfare.send({
  to: '阵元',
  channel: 'grid.query',
  payload: { colStart: playerCol - 2, colEnd: playerCol + 4 }
});
```

### 增量同步，不是全量同步

玩家移动时只广播位置变化，不是整个街道状态。

```javascript
// 错误: socket.emit('worldState', entireWorldData);
// 正确: socket.emit('playerMove', { id, x, y });
```

---

## 网络约束

### 消息合并

如果玩家快速移动，不要把每个像素变化都发包。合并到 ~100ms 一批。

### 权威在服务端

客户端只发送输入。实际位置、碰撞、交互逻辑在服务端计算后下发给所有客户端。

### 房间（Room）分片

```
一条街道 = 一个 Socket.IO Room
跨街道事件 = 全局 Room
```

100 个人在 3 条街上，每条街只有 30 多人。消息量不会爆炸。

---

## 存储约束

### localStorage 有硬顶（5-10MB）

当前阶段本地原型用 localStorage 没问题。但 Alpha 阶段必须切到：

- **客户端：** IndexedDB（无容量限制，异步读写）
- **服务端：** SQLite → PostgreSQL

### 数据版本号

```javascript
const saveData = { version: 2, player: {...}, ... };
if (saveData.version < CURRENT_VERSION) migrate(saveData);
```

数据结构会变。没有版本号的存盘 = 某天更新后沉默崩溃。

---

## 现有代码需要改的地方

| 文件 | 问题 | 整改 |
|---|---|---|
| 阵元膜-翻牌演示.html | 每帧全量重绘 40×30 tiles | 拆分为独立 glimmer-engine.js，视口裁剪 + 脏矩形 |
| npc-scheduler.js | 没有分片处理大数量 NPC | 加 batch processing |
| server.js | 硬编码旧路径，静态文件服务器 | 重写为 Express + Socket.IO 结构 |
| 通衢（已满足） | — | 异步投递、模块注册，基本规模设计合格 |

---

## 不能妥协的底线

- 禁止 `for (let i = 0; i < allNPCs.length; i++)` 做全量遍历
- 禁止 "先这样，以后重构"
- 新加的功能如果 O(n²)，先写 O(n log n) 再上线
- 所有渲染必须做视口裁剪
