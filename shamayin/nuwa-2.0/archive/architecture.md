# 如是 · 架构文档

> 任何一个人（或 AI）接手这个项目，先读这个。

---

## 一、核心概念

**如是 = 容器 + 造血系统 + 结构框架**

```
如是（容器：三层空间哲学）
  ├── 阳台（个体空间·小卷）
  ├── 街道（公共空间·中卷）
  └── 星球（AI 空间·大卷）

女娲（造血系统：NPC 生成与演化）
  ├── P1 创生（NPC 工厂）
  ├── P2 运转（调度器 + 事件）
  ├── P3 五行（世界物理定律）
  ├── P4 演化（赛季去留/变异/新生）
  └── P5 护栏（质量 + 审计）

阵元（结构框架：统一坐标体系）
  └── cells[col][row] = 所有尺度的基本单元
      ├── 阳台尺度：一个格 = 一个物品/一段记忆
      ├── 街道尺度：一个格 = 一个 NPC/一个店铺
      └── 星球尺度：一个格 = 一个文明指标
```

---

## 二、模块关系

```
五行引擎 (wuxing-engine)
  ├── 生克矩阵 (SHENG_MATRIX + KE_MATRIX)
  │    └── 驱动五个元素的相生相克传播
  ├── 元素状态 (ElementState)
  │    ├── value: [1, 99] 当前值
  │    ├── yinyang: [0, 1] 阴阳比
  │    ├── temperature(): 寒热衍生
  │    └── snapshot(): 记录历史
  ├── 燃料注入 (injectFuel)
  │    └── 接收外部事件（新闻/标注/玩家纸条）
  └── 投票处理 (applyVotes)
       └── 赞踩角力，一分为二推拉

五行→NPC 桥梁 (wuxing-npc-bridge)
  ├── WuxingContext: 五行状况快照
  │    ├── moodImpact: 全局情绪影响
  │    ├── dialogueThemes: 当前话题
  │    ├── spawnRateMultiplier: NPC 生成率
  │    └── activityModifiers: 户外/户内活动频率
  └── WuxingNPCBridge: 一键接口
       ├── getContext(): 获取五行气候
       ├── blessNPC(): 给新 NPC 施加五行影响
       └── getClimate(): 一句话气候描述

NPC 工厂 (npc-factory)
  ├── 输入: 格位 + 性别 + 已有 NPC 列表
  ├── 职业模板库 (OCCUPATION_TEMPLATES): 30+ 种
  ├── 格位气质偏置 (GRID_PERSONALITY_BIAS): 影响性格分布
  ├── 名字池: 150 姓 + 262 男名 + 255 女名
  ├── 口头禅池 (CATCHPHRASE_TEMPLATES): 314 条
  ├── 日程生成 (generateDailySchedule): 按职业
  └── 输出: NPCSoul (完整 NPC)

人性光谱 + 镜像标签 (humanity-spectrum)
  ├── TRAITS_POSITIVE: 8 推崇品质（善意/清醒/坚韧/幽默…）
  ├── TRAITS_NEUTRAL: 8 中性品质（困惑/疲惫/孤独…）
  ├── TRAITS_EXCLUDED: 5 剔除品质（恶意/攻击/冷嘲热讽/虚伪/操控）
  ├── MIRROR_TAGS: 32 个镜像标签（状态/底色/切面三层）
  ├── assignMirrorTags(): 加权 + 兼容过滤 + 不兼容替换
  └── validateCatchphrase(): 口头禅白名单

NPC 内存 (npc-player-memory)
  ├── Connection: 五级连接度 [0-10]
  │    └── 陌生人 → 面熟 → 熟人 → 信任 → 牵挂
  ├── createMemoryFromAction(): 8 种事件类型
  └── generateGreeting(): 连接度→开场白

输出过滤器 (output-filter)
  ├── checkTagRedundancy(): 标签冗余
  ├── checkTraitCoverage(): 品质覆盖率
  ├── checkCatchphraseOOC(): 口头禅-OOC
  └── createWithAudit(): 带重做循环的生成

内容池更新 (content-pool-updater)
  ├── system_update: 月度自动更新（15% 低频替换）
  └── admin_inject: 管理员手动注入（热点事件）

调度器 (npc-scheduler)
  ├── GameClock: 可配置时间流速
  ├── NPCScheduler: 注册 + tick + 位置索引
  ├── EventGenerator: 5 种事件模板
  │    └── 日常相遇 / 闲聊 / 偶发善意 / 工作 / 熟叙旧 / 安静时刻
  └── SPECIAL_SCHEDULES: 梅阿姨包子 + 面包盲盒 + 茶馆蒸汽…

演化 + 护栏 (npc-evolution)
  ├── MemoryDecay: 7天后模糊, 30天后低重要性丢弃
  ├── RelationshipEvolution: 关系互动 + 淡化
  ├── EvolutionEngine: 赛季去留 + 变异 + 新生
  └── QualityGuard: 审计 + 健康检查 + 赛季报告
```

---

## 三、数据流

```
                         外部燃料
                     (新闻/标注/纸条)
                           │
                           ▼
五行引擎 ──→ 桥梁 ──→ NPC 工厂 ──→ 输出过滤 ──→ 调度器
   │                      │              │            │
   │                      ▼              ▼            ▼
   │                 镜像标签         重做循环     事件生成器
   │                      │                           │
   │                      └──── 演化引擎 ──────┤
   │                                    │          │
   ▼                                    ▼          ▼
内容池更新 ──────────────────→ 赛季更替 ←── 质量护栏
```

- **五行引擎** 是底层物理定律——所有模块都从它读取世界状态
- **NPC 工厂** 生成角色，每次都从五行桥梁拿气候上下文
- **输出过滤** 确保不崩塌世界观；不合格打回工厂重做
- **调度器** 推进所有 NPC 的时间线，驱动事件生成
- **演化引擎** 在赛季更替时处理去留/变异，调用记忆衰减
- **内容池** 独立维护，月度自动刷新，管理员可随时注入

---

## 四、关键设计决策

1. **数据结构先行**：所有游戏数据存在纯 JS 对象/数组，渲染层只读取数据显示。换渲染器不影响任何逻辑代码。
2. **模块解耦**：每个 `.js` 文件独立 `require`，可以单独运行验证脚本。
3. **五百罗汉模型**：NPC 不是功能角色，是人格面向的映射。玩家在如是世界寻找"对应自己"的 NPC。
4. **阵元坐标系**：阳台/街道/星球使用同一套 `cells[col][row]`，不同尺度的同一个坐标。
5. **画师后置**：数据和视觉完全剥离后，画师只需替换渲染层的图片素材。

---

> *最后更新: 2026-07-20*
