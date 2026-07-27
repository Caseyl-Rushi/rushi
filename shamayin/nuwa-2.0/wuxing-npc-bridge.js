/**
 * wuxing-npc-bridge.js — 五行→NPC 数据桥（女娲 2.0 P3 核心）
 * 
 * 作用：让 NPC 世界不再孤立运行。五行波动驱动 NPC 的生成、行为、情绪。
 * 
 * 连接点：
 *   1. NPC 工厂 — 五行状态影响职业解锁、生成倾向
 *   2. 调度器 — 五行状态影响 NPC 活动频率、户外/户内倾向
 *   3. 事件生成器 — 五行状态提供对话主题、事件类型偏向
 *   4. 演化器（P4 预留）— 赛季更替时五行驱动 NPC 去留
 *
 * 设计原则：
 *   不是"五行给 NPC 贴标签"——五行是 NPC 世界的底层物理定律。
 *   生成器从五行中读取当前季的气候，然后问：
 *     "在这个世界里，什么样的人会出现？"
 */

const { WUXING_NPC_EFFECTS } = require('./wuxing-engine.js');

// =========================================================================
// 一、五行上下文快照（传递给工厂和调度器）
// =========================================================================

class WuxingContext {
  constructor(engine) {
    this.engine = engine;
    this.snapshot = null;
    this.lastUpdate = 0;
    this.updateIntervalMs = 60000; // 60 秒刷新一次
  }

  /** 获取当前五行状态的简洁快照 */
  refresh() {
    if (!this.engine) return null;
    const now = Date.now();
    if (this.snapshot && now - this.lastUpdate < this.updateIntervalMs) {
      return this.snapshot;
    }

    const exp = this.engine.export();
    this.snapshot = {
      values: {},
      labels: {},
      temperatures: {},
      dialogueThemes: [],
      moodImpact: 0,
      activityModifiers: { outdoor: 1.0, indoor: 1.0 },
      eventTypeBias: [],
      newOccupations: [],
      spawnRateMultiplier: 1.0,
      retentionMultiplier: 1.0,
      relationMultiplier: 1.0,
      valueShifts: {},
    };

    // 遍历五个元素，聚合影响
    for (const [key, elData] of Object.entries(exp.elements)) {
      const value = elData.value;
      const effects = WUXING_NPC_EFFECTS[key].effects;
      this.snapshot.values[key] = value;
      this.snapshot.labels[key] = elData.stateLabel;
      this.snapshot.temperatures[key] = elData.temperature;

      // 情绪影响（累加）
      if (effects.moodImpact) {
        this.snapshot.moodImpact += effects.moodImpact(value);
      }

      // 对话主题（收集）
      if (effects.dialogueThemes) {
        this.snapshot.dialogueThemes.push(...effects.dialogueThemes(value));
      }

      // 活动调整（取最极端值）
      if (effects.activityModifier) {
        const mod = effects.activityModifier(value);
        this.snapshot.activityModifiers.outdoor *= mod.outdoor;
        this.snapshot.activityModifiers.indoor *= mod.indoor;
      }

      // 新职业解锁
      if (effects.newOccupations) {
        this.snapshot.newOccupations.push(...effects.newOccupations(value));
      }

      // 生成率
      if (effects.spawnRateModifier) {
        this.snapshot.spawnRateMultiplier *= effects.spawnRateModifier(value);
      }

      // 留存率
      if (effects.retentionModifier) {
        this.snapshot.retentionMultiplier *= effects.retentionModifier(value);
      }

      // 关系复杂度
      if (effects.relationModifier) {
        this.snapshot.relationMultiplier *= effects.relationModifier(value);
      }

      // 事件类型偏向
      if (effects.eventTypeBias) {
        this.snapshot.eventTypeBias.push(...effects.eventTypeBias(value));
      }

      // 价值观偏移
      if (effects.valueShiftModifier) {
        const shift = effects.valueShiftModifier(value);
        for (const [dim, s] of Object.entries(shift)) {
          this.snapshot.valueShifts[dim] = (this.snapshot.valueShifts[dim] || 0) + s;
        }
      }
    }

    // 钳制异常值
    this.snapshot.spawnRateMultiplier = Math.max(0.2, Math.min(3.0, this.snapshot.spawnRateMultiplier));
    this.snapshot.retentionMultiplier = Math.max(0.3, Math.min(1.5, this.snapshot.retentionMultiplier));
    this.snapshot.relationMultiplier = Math.max(0.5, Math.min(2.0, this.snapshot.relationMultiplier));
    this.snapshot.moodImpact = Math.max(-1.0, Math.min(1.0, this.snapshot.moodImpact));
    // 去重
    this.snapshot.dialogueThemes = [...new Set(this.snapshot.dialogueThemes)];
    this.snapshot.eventTypeBias = [...new Set(this.snapshot.eventTypeBias)];

    this.lastUpdate = now;
    return this.snapshot;
  }

  /** 一句话描述当前世界气候 */
  climateDescription() {
    const ctx = this.refresh();
    if (!ctx) return '世界正在运转。';

    const parts = [];
    const values = ctx.values;
    
    // 找出最虚和最强的元素
    let weakest = null, weakestVal = Infinity;
    let strongest = null, strongestVal = -Infinity;
    for (const [k, v] of Object.entries(values)) {
      if (v < weakestVal) { weakestVal = v; weakest = k; }
      if (v > strongestVal) { strongestVal = v; strongest = k; }
    }

    const wxLabels = { water: '水(自然)', wood: '木(科技)', fire: '火(经济)', earth: '土(人口)', metal: '金(文化)' };

    if (weakestVal < 35) parts.push(`${wxLabels[weakest]}偏低`);
    if (strongestVal > 65) parts.push(`${wxLabels[strongest]}偏旺`);

    if (ctx.dialogueThemes.length > 0) {
      parts.push(`街头谈论着${ctx.dialogueThemes.slice(0, 2).join('和')}`);
    }

    return parts.length > 0 ? parts.join('，') + '。' : '五行平和，世界安静。';
  }
}

// =========================================================================
// 二、NPC 工厂适配：应用五行偏移
// =========================================================================

/**
 * 在 NPC 生成时，注入五行上下文，微调性格和标签
 * 
 * @param {NPCSoul} npc 原始生成的 NPC
 * @param {Object} wuxingCtx 五行上下文快照
 * @returns {NPCSoul} 调整后的 NPC
 */
function applyWuxingToNPC(npc, wuxingCtx) {
  if (!wuxingCtx) return npc;

  const p = npc.personality;
  const shifts = wuxingCtx.valueShifts || {};

  // 1. 五行驱动的性格微调（每次生成时小幅偏移）
  if (shifts.openness) p.openness = clamp(p.openness + shifts.openness * 0.1);
  if (shifts.extraversion) p.extraversion = clamp(p.extraversion + shifts.extraversion * 0.1);

  // 2. 气候驱动的初始情绪
  npc.state.mood += (wuxingCtx.moodImpact || 0) * 0.3;

  // 3. 附加气候标签
  if (wuxingCtx.dialogueThemes && wuxingCtx.dialogueThemes.length > 0) {
    npc.tags.push(`气候:${wuxingCtx.dialogueThemes.slice(0, 2).join('/')}`);
  }

  // 4. 记录生成时的五行快照
  npc._wuxingAtBirth = { ...wuxingCtx.values };

  return npc;
}

function clamp(v) { return Math.max(0.05, Math.min(0.95, v)); }

// =========================================================================
// 三、调度器适配：五行影响 NPC 活动
// =========================================================================

/**
 * 根据五行上下文调整 NPC 的活动选择
 * 
 * 水灾（水旺）→ NPC 减少户外活动
 * 经济繁荣（火旺）→ NPC 加班增多
 * 科技突破（木旺）→ 新职业 NPC 出现频率提高
 */
function getWuxingActivityModifier(wuxingCtx) {
  if (!wuxingCtx) return { outdoor: 1.0, indoor: 1.0, description: '正常' };
  const mod = wuxingCtx.activityModifiers || { outdoor: 1.0, indoor: 1.0 };
  let desc = '';
  if (mod.outdoor < 0.6) desc = '天气影响，户外活动减少';
  else if (mod.outdoor > 1.3) desc = '适宜天气，户外活动增多';
  else desc = '正常活动';
  return { ...mod, description: desc };
}

// =========================================================================
// 四、事件生成器适配：五行影响叙事
// =========================================================================

/**
 * 根据五行上下文，为事件生成器提供当前世界背景
 * 影响：对话主题倾向、事件类型倾向、NPC 开场白
 */
function getWuxingEventContext(wuxingCtx) {
  if (!wuxingCtx) return { themes: [], eventTypes: [], climate: '世界安静地运转着。' };

  return {
    themes: wuxingCtx.dialogueThemes || [],
    eventTypes: wuxingCtx.eventTypeBias || [],
    climate: wuxingCtx._climateDescription || '',
    // 世界背景导入 NPC 对话中
    dialoguePrefix: (wuxingCtx.dialogueThemes && wuxingCtx.dialogueThemes.length > 0)
      ? `（街头的氛围：${wuxingCtx.dialogueThemes.slice(0, 3).join('、')}）`
      : '',
  };
}

// =========================================================================
// 五、P3 一体化接口
// =========================================================================

/**
 * WuxingNPCBridge — P3 总控
 * 
 * 用法：
 *   const bridge = new WuxingNPCBridge(wuxingEngine);
 * 
 *   // 每次生成 NPC 时：
 *   const ctx = bridge.getContext();
 *   const npc = applyWuxingToNPC(createNPC(...), ctx);
 *
 *   // 每个调度 tick 时：
 *   const actMod = bridge.getActivityModifier();
 *   
 *   // 每个事件生成时：
 *   const evtCtx = bridge.getEventContext();
 */
class WuxingNPCBridge {
  constructor(wuxingEngine) {
    this.engine = wuxingEngine;
    this.context = new WuxingContext(wuxingEngine);
  }

  /** 获取当前五行上下文 */
  getContext() {
    return this.context.refresh();
  }

  /** 获取气候一句话描述 */
  getClimate() {
    return this.context.climateDescription();
  }

  /** 获取活动修正量 */
  getActivityModifier() {
    return getWuxingActivityModifier(this.context.refresh());
  }

  /** 获取事件上下文 */
  getEventContext() {
    const ctx = this.context.refresh();
    ctx._climateDescription = this.context.climateDescription();
    return getWuxingEventContext(ctx);
  }

  /** 为新生成的 NPC 应用五行偏移 */
  blessNPC(npc) {
    return applyWuxingToNPC(npc, this.context.refresh());
  }

  /** 推进一轮五行传播 + 刷新上下文 */
  tick() {
    this.engine.propagate();
    this.context.refresh();
    return this.engine.summary();
  }
}

// =========================================================================
// 六、导出
// =========================================================================

module.exports = {
  WuxingContext,
  WuxingNPCBridge,
  applyWuxingToNPC,
  getWuxingActivityModifier,
  getWuxingEventContext,
};
