/**
 * npc-gene-model.js — NPC 基因模型（女娲 2.0 核心数据结构）
 * 
 * 每个 NPC 由以下维度定义：
 *   1. 身份 (Identity)   — 名字、年龄、职业、社会角色
 *   2. 性格 (Personality) — 大五人格（开放性/尽责性/外向性/宜人性/神经质）
 *   3. 说话风格 (Speech)   — 语气、语速、口头禅、偏好主题
 *   4. 日程 (Schedule)   — 日循环 / 周循环 / 赛季事件
 *   5. 空间 (Spatial)    — 活动格、固定位置、是否流动者
 *   6. 关系网 (Relations) — 与谁认识、好感度
 *   7. 记忆 (Memory)     — 关键事件摘要，有衰减
 *   8. 状态 (State)      — 当前心情、健康、忙碌/空闲、所在位置
 *   9. 外观 (Appearance) — 皮影人变体、随身物品
 *
 * 设计原则：
 *   - 每个维度都是可参数化的——工厂可以从分布中抽样
 *   - 每个维度在赛季演化中可变异
 *   - 质量护栏可以校验每个维度的合理性
 */

// =========================================================================
// 一、基础类型定义
// =========================================================================

/**
 * 大五人格模型（Big Five Personality Traits）
 * 所有值域 [0, 1]
 * 
 * 开放性 (Openness)       — 高：好奇、爱想象、喜欢新体验；低：务实、传统、喜欢常规
 * 尽责性 (Conscientiousness) — 高：有条理、自律、可靠；低：随性、灵活、不按计划
 * 外向性 (Extraversion)   — 高：社交、活跃、健谈；低：安静、内敛、独处
 * 宜人性 (Agreeableness)  — 高：友善、合作、信任；低：好争、多疑、直接
 * 神经质 (Neuroticism)    — 高：敏感、焦虑、情绪波动；低：稳定、沉着、抗压
 */
class Personality {
  constructor(openness = 0.5, conscientiousness = 0.5, extraversion = 0.5, agreeableness = 0.5, neuroticism = 0.5) {
    this.openness = this._clamp(openness);
    this.conscientiousness = this._clamp(conscientiousness);
    this.extraversion = this._clamp(extraversion);
    this.agreeableness = this._clamp(agreeableness);
    this.neuroticism = this._clamp(neuroticism);
  }

  _clamp(v) { return Math.max(0, Math.min(1, v)); }

  /** 从性格推断说话风格标签 */
  inferSpeechStyle() {
    const styles = [];
    if (this.extraversion > 0.6) styles.push('健谈');
    else if (this.extraversion < 0.4) styles.push('寡言');
    if (this.agreeableness > 0.6) styles.push('温和');
    else if (this.agreeableness < 0.4) styles.push('直接');
    if (this.openness > 0.6) styles.push('幽默');
    if (this.neuroticism > 0.6) styles.push('敏感');
    else if (this.neuroticism < 0.4) styles.push('沉着');
    return styles.length ? styles : ['平常'];
  }
}

/**
 * 说话风格
 */
class SpeechStyle {
  constructor(tone, pace, favoriteThemes, catchphrase) {
    this.tone = tone;                 // 语气标签数组：['温和', '直接', '幽默', ...]
    this.pace = pace;                 // 语速：'慢' | '中' | '快'
    this.favoriteThemes = favoriteThemes; // 对话偏好主题
    this.catchphrase = catchphrase;   // 标志性的一句话（口头禅）
  }
}

/**
 * 时间槽 —— 日程表的一个条目
 */
class TimeSlot {
  constructor(startHour, endHour, activity, location) {
    this.startHour = startHour; // 开始小时（0-23）
    this.endHour = endHour;     // 结束小时
    this.activity = activity;   // 活动描述：'工作' | '休息' | '通勤' | '闲暇' | '睡眠'
    this.location = location;   // 位置描述
  }
}

/**
 * 日程表
 * 日循环为基础，周循环为覆盖层，赛季事件为特殊节点
 */
class Schedule {
  constructor(dailySlots = [], weeklyOverrides = [], seasonalEvents = []) {
    this.daily = dailySlots;           // 日常时间槽数组
    this.weekly = weeklyOverrides;     // 周循环修改：[{ dayOfWeek: 6, slots: [...] }]
    this.seasonal = seasonalEvents;    // 赛季特殊事件：[{ event: '除夕', slots: [...] }]
  }
}

/**
 * 空间信息
 */
class SpatialInfo {
  constructor(homeGrid, homeLocation, isRoamer = false) {
    this.homeGrid = homeGrid;         // 活动格：'第一格·广场' | '第二格·生活街' | '第三格·边缘'
    this.homeLocation = homeLocation; // 具体位置描述：'广场第三棵树下'
    this.isRoamer = isRoamer;         // 是否为流动 NPC（无固定位置）
  }
}

/**
 * 关系条目
 */
class Relationship {
  constructor(targetId, type, affinity) {
    this.targetId = targetId;  // 对方 NPC id
    this.type = type;          // 关系类型：'friend' | 'acquaintance' | 'rival' | 'secret' | 'family'
    this.affinity = affinity;  // 好感度 [-1, 1]，负值 = 恶感
    this.history = [];         // 关键交互摘要
  }
}

/**
 * 记忆条目
 */
class MemoryItem {
  constructor(timestamp, summary, importance, category) {
    this.timestamp = timestamp;  // 发生时间
    this.summary = summary;      // 事件摘要
    this.importance = importance; // 重要性 [0, 1]：越高衰减越慢
    this.category = category;    // 类别：'conversation' | 'kindness' | 'conflict' | 'world_event'
  }
}

/**
 * 当前状态
 */
class NPCState {
  constructor() {
    this.mood = 0;              // 心情 [-1, 1]，负值 = 情绪低落
    this.health = 1;            // 健康 [0, 1]
    this.busy = false;          // 是否忙碌中
    this.currentLocation = '';  // 当前位置
    this.currentActivity = '';  // 当前活动
  }
}

/**
 * 外观描述
 */
class Appearance {
  constructor(spriteType, props = [], animationHints = []) {
    this.spriteType = spriteType;       // 皮影人变体
    this.props = props;                 // 随身物品
    this.animationHints = animationHints; // 动作提示
  }
}

// =========================================================================
// 二、完整的 NPC 基因（一个 NPC 的所有数据）
// =========================================================================

class NPCSoul {
  constructor(
    id,
    name,
    age,
    occupation,
    socialRole,
    personality,
    speech,
    schedule,
    spatial,
    relationships,
    memories,
    state,
    appearance
  ) {
    this.id = id;                     // 唯一标识
    this.name = name;                 // 姓名
    this.age = age;                   // 年龄
    this.occupation = occupation;     // 职业
    this.socialRole = socialRole;     // 社会角色标签：'退休工人' | '小学老师' | '公交司机' ...
    this.personality = personality;   // 大五人格
    this.speech = speech;             // 说话风格
    this.schedule = schedule;         // 日程表
    this.spatial = spatial;           // 空间归属
    this.relationships = relationships; // 关系网
    this.memories = memories;         // 记忆列表
    this.state = state;               // 当前状态
    this.appearance = appearance;     // 外观
    this.createdAt = Date.now();      // 创建时间戳
    this.generation = 1;              // 第几代（用于演化追踪）
    this.tags = [];                   // 额外标签
  }

  /** 简要描述——用于快速输出 */
  summary() {
    return `${this.name} | ${this.socialRole} | ${this.occupation} | ${this.spatial.homeGrid} | "${this.speech.catchphrase}"`;
  }

  /** 完整描述——用于调试和审核 */
  describe() {
    const p = this.personality;
    const s = this.speech;
    const sp = this.spatial;
    return [
      `【${this.name}】 ${this.socialRole}（${this.occupation}）`,
      `  年龄: ${this.age}  |  格位: ${sp.homeGrid}${sp.isRoamer ? '（流动）' : ''}`,
      `  性格: O=${p.openness.toFixed(1)} C=${p.conscientiousness.toFixed(1)} E=${p.extraversion.toFixed(1)} A=${p.agreeableness.toFixed(1)} N=${p.neuroticism.toFixed(1)}`,
      `  说话: ${s.tone.join('/')} | 语速${s.pace} | 主题: ${s.favoriteThemes.join('、')}`,
      `  口头禅: "${s.catchphrase}"`,
      `  日程: ${this.schedule.daily.length} 个时段`,
      `  关系: ${this.relationships.length} 人  |  记忆: ${this.memories.length} 条`,
      `  状态: 心情${this.state.mood > 0 ? '+' : ''}${this.state.mood.toFixed(1)} | 健康${(this.state.health * 100).toFixed(0)}%`,
    ].join('\n');
  }
}

// =========================================================================
// 三、导出
// =========================================================================

module.exports = {
  Personality,
  SpeechStyle,
  TimeSlot,
  Schedule,
  SpatialInfo,
  Relationship,
  MemoryItem,
  NPCState,
  Appearance,
  NPCSoul,
};
