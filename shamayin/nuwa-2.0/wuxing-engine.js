/**
 * wuxing-engine.js — 五行引擎（如是星球底层物理模型）
 * 
 * 实现五行相生相克 + 阴阳虚实寒热六字一体
 * 五区各偏向一元素，总量守恒
 * 全图多步传播，非简单相邻
 * 三种燃料来源：AI抓新闻 / 人工标注 / 玩家小纸条
 * 投票=赞踩角力，一分为二同时推拉
 * 气球不破，生生不息
 */

// =========================================================================
// 一、元素定义
// =========================================================================

const ELEMENTS = ['water', 'wood', 'fire', 'earth', 'metal'];

const ELEMENT_LABELS = {
  water: { name: '水', domain: '自然', icon: '💧' },
  wood:  { name: '木', domain: '科技', icon: '🌿' },
  fire:  { name: '火', domain: '经济', icon: '🔥' },
  earth: { name: '土', domain: '人口', icon: '🏔️' },
  metal: { name: '金', domain: '文化', icon: '⚜️' },
};

/** 值区间标签 */
function valueLabel(v) {
  if (v < 20) return '崩溃';
  if (v < 35) return '虚';
  if (v <= 65) return '平';
  if (v <= 80) return '旺';
  return '过盛';
}

/** 阴阳区间标签 */
function yinyangLabel(ratio) {
  if (ratio < 0.3) return '极阴';
  if (ratio < 0.45) return '偏阴';
  if (ratio <= 0.55) return '平衡';
  if (ratio <= 0.7) return '偏阳';
  return '极阳';
}

// =========================================================================
// 二、生克矩阵
// =========================================================================

/**
 * 相生（generate）和相克（restrain）
 * 行 = 源元素，列 = 目标元素
 */
const SHENG_MATRIX = {
  water: { wood: +0.30 },
  wood:  { fire: +0.30 },
  fire:  { earth: +0.30 },
  earth: { metal: +0.30 },
  metal: { water: +0.25 },
};

const KE_MATRIX = {
  water: { fire: -0.25 },
  wood:  { earth: -0.20 },
  fire:  { metal: -0.20 },
  earth: { water: -0.20 },
  metal: { wood: -0.20 },
};

// =========================================================================
// 三、单个元素状态
// =========================================================================

class ElementState {
  constructor(key, initialValue = 50) {
    this.key = key;
    this.label = ELEMENT_LABELS[key];
    this.value = Math.max(1, Math.min(99, initialValue)); // [1, 99]
    this.yinyang = 0.5;        // 阴阳比 [0, 1]，0=全阴，1=全阳，0.5=平衡
    this.trend = 0;            // 当前趋势 [-1, 1]，正=增长，负=衰减
    this.history = [];         // 历史值快照
    this.events = [];          // 该元素触发的叙事事件
  }

  /** 当前状态标签 */
  stateLabel() { return valueLabel(this.value); }
  yinyangLabel() { return yinyangLabel(this.yinyang); }

  /** 寒热：阴阳虚实的衍生质地 */
  temperature() {
    const yy = this.yinyang;
    const v = this.value;
    const isReal = v > 40;
    const isDeficient = v < 30;

    if (yy > 0.55 && isReal) return '热';     // 阳+实=热
    if (yy > 0.55 && isDeficient) return '燥热'; // 阳+虚=燥热
    if (yy < 0.45 && isReal) return '寒';     // 阴+实=寒
    if (yy < 0.45 && isDeficient) return '寒凉'; // 阴+虚=寒凉
    return '中和';
  }

  /** 应用一个变化量，自动钳制 */
  applyDelta(delta) {
    const before = this.value;
    this.value = Math.max(1, Math.min(99, this.value + delta));
    this.trend = this.value - before;
    return this.value - before; // 实际变化量
  }

  /** 调整阴阳 */
  shiftYinyang(delta) {
    this.yinyang = Math.max(0, Math.min(1, this.yinyang + delta));
  }

  /** 记录快照 */
  snapshot() {
    this.history.push({
      time: Date.now(),
      value: this.value,
      yinyang: this.yinyang,
      temperature: this.temperature(),
    });
    // 只保留最近 365 个快照
    if (this.history.length > 365) this.history.shift();
  }

  /** 简要信息 */
  summary() {
    return `${this.label.icon} ${this.label.name}(${this.label.domain}): ${this.value.toFixed(1)} (${this.stateLabel()}) | 阴阳:${this.yinyang.toFixed(2)}(${this.yinyangLabel()}) | 寒热:${this.temperature()}`;
  }
}

// =========================================================================
// 四、五行引擎
// =========================================================================

class WuxingEngine {
  constructor(initialValues = {}) {
    this.elements = {};
    for (const key of ELEMENTS) {
      this.elements[key] = new ElementState(key, initialValues[key] || 50);
    }
    this.tickCount = 0;
    this.seasonalEvents = [];  // 赛季级大事件
    this.currentSeason = 1;
  }

  /** 获取单个元素 */
  get(key) { return this.elements[key]; }

  /** 获取所有元素的当前值映射 */
  values() {
    const v = {};
    for (const key of ELEMENTS) v[key] = this.elements[key].value;
    return v;
  }

  /**
   * 执行一轮生克传播（日/周粒度）
   * 
   * 流程：
   *   1. 相生：上游元素 × 生系数 → 加到下游
   *   2. 相克：上游元素 × 克系数 → 从下游减去
   *   3. 阴阳修正生克强度
   *   4. 记录快照
   *   5. 气球不破：自动回补虚元素、抑制旺元素
   */
  propagate() {
    this.tickCount++;
    const deltas = {}; // { key: accumulatedDelta }

    for (const key of ELEMENTS) deltas[key] = 0;

    // 1. 相生
    for (const [sourceKey, targets] of Object.entries(SHENG_MATRIX)) {
      const source = this.elements[sourceKey];
      for (const [targetKey, coefficient] of Object.entries(targets)) {
        let delta = source.value * coefficient * 0.01; // 归一化
        // 阴阳修正：偏阳→生得更快，偏阴→生得慢
        if (source.yinyang > 0.6) delta *= 1.2;
        else if (source.yinyang < 0.4) delta *= 0.8;
        deltas[targetKey] += delta;
      }
    }

    // 2. 相克
    for (const [sourceKey, targets] of Object.entries(KE_MATRIX)) {
      const source = this.elements[sourceKey];
      for (const [targetKey, coefficient] of Object.entries(targets)) {
        let delta = source.value * coefficient * 0.01;
        // 阴阳修正克
        if (source.yinyang > 0.6) delta *= 1.3; // 偏阳克得更猛
        else if (source.yinyang < 0.4) delta *= 0.8; // 偏阴克得温和
        deltas[targetKey] -= delta;
      }
    }

    // 3. 应用变化
    for (const key of ELEMENTS) {
      this.elements[key].applyDelta(deltas[key]);
    }

    // 4. 气球不破：自动稳压
    for (const key of ELEMENTS) {
      const el = this.elements[key];
      if (el.value < 10) {
        // 虚到极点 → 反哺（物极必反）
        el.applyDelta(5);
        el.shiftYinyang(-0.05); // 偏阴收敛
      } else if (el.value > 90) {
        // 旺到极点 → 自发衰减
        el.applyDelta(-5);
        el.shiftYinyang(-0.03); // 稍微回调
      }
    }

    // 5. 记录快照
    for (const key of ELEMENTS) {
      this.elements[key].snapshot();
    }
  }

  /**
   * 注入外部燃料（新闻/标注/玩家纸条）
   * @param {Array} fuels [{ element: 'water', delta: 3, yinyangShift: 0.05, source: 'news', topic: '...' }]
   */
  injectFuel(fuels) {
    const applied = [];
    for (const fuel of fuels) {
      const el = this.elements[fuel.element];
      if (!el) continue;
      const actual = el.applyDelta(fuel.delta || 0);
      if (fuel.yinyangShift) el.shiftYinyang(fuel.yinyangShift);
      applied.push({
        element: fuel.element,
        delta: actual,
        yinyangNow: el.yinyang,
        source: fuel.source,
        topic: fuel.topic,
      });
    }
    return applied;
  }

  /**
   * 玩家投票（赞踩角力）
   * @param {Array} votes [{ element: 'water', up: 0.6, down: 0.4 }]
   */
  applyVotes(votes) {
    const applied = [];
    for (const vote of votes) {
      const el = this.elements[vote.element];
      if (!el) continue;
      // 赞=推(阳)，踩=拉(阴)
      const upForce = (vote.up || 0) * 2;   // 最大 ±2
      const downForce = (vote.down || 0) * 2;
      el.applyDelta(upForce - downForce);
      el.shiftYinyang((upForce - downForce) * 0.02); // 阴阳微调
      applied.push({
        element: vote.element,
        netForce: upForce - downForce,
        valueNow: el.value,
      });
    }
    return applied;
  }

  /** 获取当前五行状态摘要 */
  summary() {
    const lines = ['═══ 五行状态 ═══'];
    for (const key of ELEMENTS) {
      lines.push(this.elements[key].summary());
    }
    return lines.join('\n');
  }

  /** 导出可序列化的状态 */
  export() {
    const state = {};
    for (const key of ELEMENTS) {
      const el = this.elements[key];
      state[key] = {
        value: el.value,
        yinyang: el.yinyang,
        temperature: el.temperature(),
        stateLabel: el.stateLabel(),
        trend: el.trend,
        historyLength: el.history.length,
      };
    }
    return { tick: this.tickCount, season: this.currentSeason, elements: state };
  }
}

// =========================================================================
// 五、五行→NPC 影响映射
// =========================================================================

/**
 * 定义各元素状态变化时对 NPC 世界的具体影响
 */
const WUXING_NPC_EFFECTS = {
  water: {
    label: '水·自然',
    // 自然资源状态 → 影响 NPC 对话主题、情绪基线
    scarcity: 30,  // ≤30 = 资源匮乏
    abundance: 70, // ≥70 = 丰沛/洪水
    effects: {
      // 对 NPC 情绪的影响
      moodImpact: (value) => {
        if (value < 25) return -0.3;  // 干旱→忧虑
        if (value < 35) return -0.1;  // 偏匮乏→轻微忧虑
        if (value > 80) return -0.2;  // 洪水→焦虑
        if (value > 65) return 0.1;   // 丰沛→安心
        return 0;
      },
      // NPC 对话主题倾向
      dialogueThemes: (value) => {
        if (value < 35) return ['干旱', '收成', '雨水', '节水'];
        if (value > 70) return ['洪水', '天气异常', '防灾', '路不好走'];
        return [];
      },
      // NPC 行为频率调整
      activityModifier: (value) => {
        if (value < 25) return { outdoor: 0.5, indoor: 1.2 }; // 少出门
        if (value > 80) return { outdoor: 0.3, indoor: 1.5 }; // 极端天气不出门
        return { outdoor: 1.0, indoor: 1.0 };
      },
    },
  },

  wood: {
    label: '木·科技',
    breakthrough: 70, // ≥70 = 科技突破期
    stagnation: 30,   // ≤30 = 科技停滞
    effects: {
      // 科技水平 → 新职业解锁
      newOccupations: (value) => {
        if (value > 75) return ['无人机飞手', 'AI训练师', '基因编辑员'];
        if (value > 60) return ['程序员', '电子工程师'];
        return [];
      },
      // NPC 对话内容
      dialogueThemes: (value) => {
        if (value > 70) return ['新技术', '变革', '适应'];
        if (value < 30) return ['老方法', '手艺', '怕失传'];
        return [];
      },
    },
  },

  fire: {
    label: '火·经济',
    prosperity: 65,  // ≥65 = 繁荣
    recession: 35,   // ≤35 = 衰退
    effects: {
      // 经济状态 → NPC 留存率调整
      retentionModifier: (value) => {
        if (value < 25) return 0.6;  // 经济崩溃→大量离开
        if (value < 35) return 0.8;  // 衰退→部分离开
        if (value > 80) return 1.2;  // 过热→吸引新人
        return 1.0;
      },
      // NPC 忙碌程度
      busyModifier: (value) => {
        if (value < 30) return -0.3; // 萧条→闲
        if (value > 80) return 0.3;  // 过热→忙
        return 0;
      },
      // 对话主题
      dialogueThemes: (value) => {
        if (value < 40) return ['生意不好', '省钱', '担忧', '节流'];
        if (value > 70) return ['忙不过来', '涨价', '机会', '新买卖'];
        return [];
      },
    },
  },

  earth: {
    label: '土·人口',
    growth: 65,    // ≥65 = 人口增长期
    decline: 35,   // ≤35 = 人口衰减
    effects: {
      // 人口密度 → NPC 生成率
      spawnRateModifier: (value) => {
        if (value < 25) return 0.3;  // 人口暴跌→少生成
        if (value < 35) return 0.6;
        if (value > 80) return 1.5;  // 人口暴增→多生成
        return 1.0;
      },
      // 人际关系复杂度
      relationModifier: (value) => value > 60 ? 1.5 : 1.0,
      // 对话主题
      dialogueThemes: (value) => {
        if (value < 30) return ['人走了', '空房子', '冷清'];
        if (value > 75) return ['孩子多', '热闹', '拥挤'];
        return [];
      },
    },
  },

  metal: {
    label: '金·文化',
    flourishing: 65,  // ≥65 = 文化繁荣
    repression: 35,    // ≤35 = 文化沉寂
    effects: {
      // 文化风气 → NPC 价值观偏移
      valueShiftModifier: (value) => {
        if (value < 30) return { openness: -0.1 }; // 文化压抑→保守
        if (value > 75) return { openness: 0.1, extraversion: 0.05 };
        return {};
      },
      // 公共事件类型倾向
      eventTypeBias: (value) => {
        if (value > 70) return ['festival', 'art', 'debate'];
        if (value < 30) return ['silence', 'routine'];
        return [];
      },
      // 对话主题
      dialogueThemes: (value) => {
        if (value < 30) return ['安静', '不说', '小心'];
        if (value > 70) return ['展览', '表演', '新想法'];
        return [];
      },
    },
  },
};

// =========================================================================
// 六、导出
// =========================================================================

module.exports = {
  ELEMENTS,
  ELEMENT_LABELS,
  SHENG_MATRIX,
  KE_MATRIX,
  valueLabel,
  yinyangLabel,
  ElementState,
  WuxingEngine,
  WUXING_NPC_EFFECTS,
};
