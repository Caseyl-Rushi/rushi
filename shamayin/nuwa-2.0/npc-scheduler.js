/**
 * npc-scheduler.js — NPC 行为调度器（女娲 2.0 P2 核心）
 * 
 * 让 NPC "活起来"。
 * 不再是数据库里的静态记录——而是有节律的、按天循环的生活。
 *
 * 三层时间循环：
 *   1. 日循环 — 起床→工作→休息→睡眠。每 15 分钟一个 tick
 *   2. 周循环 — 工作日的"慢"和周末的"闲"
 *   3. 赛季循环 — 除夕/初一/季节变化触发全局事件
 *
 * 调度机制：
 *   - 时间推进 → 检查每个 NPC 的当前时间段
 *   - 到活动切换点 → NPC 状态更新（位置 + 行为 + 可交互性）
 *   - 多个 NPC 同时在同位置 → 事件碰撞检测
 *   - 玩家在该位置附近 → NPC 可见性状态切换
 */

const { TimeSlot } = require('./npc-gene-model.js');

// =========================================================================
// 一、游戏时间系统
// =========================================================================

/**
 * 如是世界的游戏时间
 * 可配置时间流速——默认 1 游戏日 = 24 现实分钟（1 小时 = 1 分钟）
 * 这样一周约 2.8 现实小时，一季（农历年）约 6 天
 */
class GameClock {
  constructor(options = {}) {
    this.minutesPerGameHour = options.minutesPerGameHour || 1; // 默认：1 游戏小时 = 1 现实分钟
    this.startTime = options.startTime || Date.now();

    // 游戏时间初始值
    this.gameYear = options.gameYear || 1;
    this.gameMonth = options.gameMonth || 1;    // 1-12
    this.gameDay = options.gameDay || 1;        // 1-30（简化月）
    this.gameHour = options.gameHour || 6;      // 0-23
    this.gameMinute = options.gameMinute || 0;  // 0-59
    this.gameDayOfWeek = options.gameDayOfWeek || 1; // 1-7（1=周一）

    this.paused = false;
    this.speed = 1; // 时间倍速

    this._tickInterval = null;
    this._tickMs = 1000; // 每秒 tick 一次
    this._lastRealTick = Date.now();
  }

  /** 获取当前时间的标准表示 */
  now() {
    return {
      year: this.gameYear,
      month: this.gameMonth,
      day: this.gameDay,
      hour: this.gameHour,
      minute: this.gameMinute,
      dayOfWeek: this.gameDayOfWeek,
    };
  }

  /** 获取当前时间的小时数（带小数，用于调度判断） */
  hourDecimal() {
    return this.gameHour + this.gameMinute / 60;
  }

  /** 获取当前星期标签 */
  weekdayLabel() {
    const labels = ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日'];
    return labels[this.gameDayOfWeek];
  }

  /** 是否为周末 */
  isWeekend() {
    return this.gameDayOfWeek >= 6;
  }

  /** 时间快照（用于比较） */
  snapshot() {
    return `${this.gameYear}-${String(this.gameMonth).padStart(2, '0')}-${String(this.gameDay).padStart(2, '0')} ${String(this.gameHour).padStart(2, '0')}:${String(this.gameMinute).padStart(2, '0')} ${this.weekdayLabel()}`;
  }

  /**
   * 时间推进一个 tick
   * 每 tick 推进 1 现实秒 → 映射到 x 游戏分钟
   */
  tick() {
    if (this.paused) return null;

    const gameMinutesPerTick = (this._tickMs / (60 * this.minutesPerGameHour)) * 60 * this.speed;
    this.gameMinute += gameMinutesPerTick;

    // 进位
    while (this.gameMinute >= 60) { this.gameMinute -= 60; this.gameHour++; }
    while (this.gameHour >= 24) { this.gameHour -= 24; this.gameDay++; this.gameDayOfWeek = (this.gameDayOfWeek % 7) + 1; }
    while (this.gameDay > 30) { this.gameDay -= 30; this.gameMonth++; }
    while (this.gameMonth > 12) { this.gameMonth -= 12; this.gameYear++; }

    this._lastRealTick = Date.now();
    return this.now();
  }

  /** 启动时间推进 */
  start() {
    if (this._tickInterval) return;
    this._tickInterval = setInterval(() => this.tick(), this._tickMs);
  }

  /** 停止时间推进 */
  stop() {
    if (this._tickInterval) {
      clearInterval(this._tickInterval);
      this._tickInterval = null;
    }
  }

  /** 跳到指定时间（用于测试） */
  skipTo(hour, minute = 0) {
    this.gameHour = hour;
    this.gameMinute = minute;
  }
}

// =========================================================================
// 二、调度状态
// =========================================================================

/**
 * NPC 的当前运行时状态（在基因模型之外）
 */
class RuntimeState {
  constructor(npcId) {
    this.npcId = npcId;
    this.currentSlot = null;        // 当前所在的时间槽
    this.previousSlot = null;       // 上一个时间槽
    this.atLocation = '';           // 当前位置
    this.doing = '';                // 当前活动
    this.isVisible = false;         // 玩家是否能看到
    this.isInteractable = false;    // 是否可以交互
    this.nearbyPlayers = [];        // 附近玩家列表
    this.lastSlotSwitch = 0;        // 上次切换时间
  }
}

// =========================================================================
// 三、调度器核心
// =========================================================================

class NPCScheduler {
  constructor(clock) {
    this.clock = clock;                      // 游戏时钟
    this.npcs = new Map();                   // npcId → { soul: NPCSoul, state: RuntimeState }
    this.locationIndex = new Map();          // 位置 → [npcId, ...]
    this.eventQueue = [];                    // 待处理的事件
    this.tickCounter = 0;
    this.onEventGenerated = null;            // 回调：事件生成时触发
    this.onLocationChanged = null;           // 回调：NPC 位置变化
  }

  /**
   * 注册 NPC 到调度器
   */
  register(npc, initialActivity = null) {
    const state = new RuntimeState(npc.id);
    state.atLocation = npc.spatial.homeLocation;
    state.doing = initialActivity || '自由活动';

    this.npcs.set(npc.id, { soul: npc, state });
    this._updateLocationIndex(npc.id, '', state.atLocation);
  }

  /**
   * 注销 NPC
   */
  unregister(npcId) {
    const entry = this.npcs.get(npcId);
    if (entry) {
      this._removeFromLocationIndex(npcId, entry.state.atLocation);
    }
    this.npcs.delete(npcId);
  }

  /**
   * 批量注册
   */
  registerAll(npcs) {
    npcs.forEach(npc => this.register(npc));
  }

  // ---- 位置索引 ----

  _updateLocationIndex(npcId, oldLocation, newLocation) {
    if (oldLocation) {
      this._removeFromLocationIndex(npcId, oldLocation);
    }
    if (!this.locationIndex.has(newLocation)) {
      this.locationIndex.set(newLocation, []);
    }
    this.locationIndex.get(newLocation).push(npcId);
  }

  _removeFromLocationIndex(npcId, location) {
    const list = this.locationIndex.get(location);
    if (list) {
      const idx = list.indexOf(npcId);
      if (idx >= 0) list.splice(idx, 1);
    }
  }

  /** 获取某个位置的所有 NPC */
  npcsAt(location) {
    return this.locationIndex.get(location) || [];
  }

  /**
   * 找到 NPC 在当前时间应该使用的时间槽
   * 优先查周循环覆盖，其次日循环
   */
  _findCurrentSlot(schedule, now) {
    const hour = now.hour + now.minute / 60;

    // 1. 检查赛季事件（最高优先级）
    for (const seasonal of schedule.seasonal) {
      // 简化：检查是否匹配当前月
      if (seasonal.month === now.month) {
        for (const slot of seasonal.slots) {
          if (hour >= slot.startHour && hour < slot.endHour) {
            return slot;
          }
        }
      }
    }

    // 2. 检查周循环覆盖
    for (const override of schedule.weekly) {
      if (override.dayOfWeek === now.dayOfWeek) {
        for (const slot of override.slots) {
          if (hour >= slot.startHour && hour < slot.endHour) {
            return slot;
          }
        }
      }
    }

    // 3. 默认日循环
    for (const slot of schedule.daily) {
      if (hour >= slot.startHour && hour < slot.endHour) {
        return slot;
      }
    }

    // 兜底：如果全都不匹配（如凌晨无覆盖），返回睡眠
    return new TimeSlot(23, 6, '睡眠', '家');
  }

  /**
   * 检查 NPC 是否处于可交互状态
   */
  _isInteractable(activity) {
    const nonInteractable = ['睡眠', '洗澡', '厕所'];
    return !nonInteractable.includes(activity);
  }

  /**
   * 主 tick：推进所有 NPC 的状态
   * 每秒调用一次
   */
  tick() {
    this.tickCounter++;
    const now = this.clock.now();
    if (!now) return; // 暂停中

    const events = [];

    for (const [npcId, entry] of this.npcs) {
      const { soul, state } = entry;
      const npc = soul;
      const schedule = npc.schedule;

      // 1. 找到当前时间槽
      const slot = this._findCurrentSlot(schedule, now);
      if (!slot) continue;

      // 2. 检查是否切换了时间槽
      if (slot !== state.currentSlot) {
        state.previousSlot = state.currentSlot;
        state.currentSlot = slot;
        state.lastSlotSwitch = Date.now();

        // 位置变化
        const oldLocation = state.atLocation;
        state.atLocation = slot.location;
        state.doing = slot.activity;
        this._updateLocationIndex(npcId, oldLocation, slot.location);

        if (this.onLocationChanged) {
          this.onLocationChanged(npcId, oldLocation, slot.location, slot.activity);
        }

        // 新位置，检查碰撞
        const othersHere = this.npcsAt(slot.location).filter(id => id !== npcId);
        if (othersHere.length > 0) {
          const collided = othersHere.map(id => this.npcs.get(id)?.soul).filter(Boolean);
          events.push({
            type: 'encounter',
            timestamp: Date.now(),
            location: slot.location,
            actors: [npc, ...collided],
            activity: slot.activity,
          });
        }
      }

      // 3. 更新交互状态
      state.isInteractable = this._isInteractable(slot.activity);
    }

    // 4. 处理生成的事件
    for (const event of events) {
      this.eventQueue.push(event);
      if (this.onEventGenerated) {
        this.onEventGenerated(event);
      }
    }

    return {
      tick: this.tickCounter,
      time: now,
      eventsGenerated: events.length,
    };
  }

  /**
   * 获取所有 NPC 的当前快照
   */
  snapshot() {
    const result = [];
    for (const [id, entry] of this.npcs) {
      const { soul, state } = entry;
      result.push({
        id,
        name: soul.name,
        at: state.atLocation,
        doing: state.doing,
        interactable: state.isInteractable,
      });
    }
    return result;
  }

  /**
   * 获取特定 NPC 的状态
   */
  getNPCState(npcId) {
    const entry = this.npcs.get(npcId);
    if (!entry) return null;
    return {
      npc: entry.soul,
      state: entry.state,
      time: this.clock.now(),
    };
  }
}

// =========================================================================
// 四、事件生成器
// =========================================================================

/**
 * 事件模板库
 * 每个模板定义了：触发条件、参与者数量、叙事骨架
 */
const EVENT_TEMPLATES = {
  
  // --- 日常相遇 ---
  casualGreeting: {
    type: 'casual',
    weight: 5,
    requireActors: 2,
    description: '{a}在{location}碰到了{b}，打了个招呼。',
    condition: (actors, context) => {
      // 两个 NPC 在同一位置且非睡眠状态
      return actors.length >= 2;
    },
  },

  // --- 闲聊 ---
  smallTalk: {
    type: 'conversation',
    weight: 3,
    requireActors: 2,
    description: '{a}和{b}在{location}聊了起来。',
    condition: (actors, context) => {
      return actors.length >= 2 && !context.isWorkplace;
    },
  },

  // --- 偶发善意 ---
  randomKindness: {
    type: 'kindness',
    weight: 2,
    requireActors: 1,
    description: '{a}在{location}做了一件小事——{kindnessDescription}',
    condition: (actors, context) => {
      const npc = actors[0];
      const p = npc.personality;
      // 高宜人性 NPC 更可能触发偶发善意
      return p && p.agreeableness > 0.5 && Math.random() < p.agreeableness;
    },
    kindnessPool: [
      '从篮子里多拿了一个放在门口',
      '把长椅上的落叶扫掉了',
      '给野猫倒了一碗水',
      '把散落的书摆正了',
      '帮路人指了路，虽然自己也不太确定',
      '捡起掉在地上的帽子，挂在树枝上等失主',
      '扶了一把快要倒的花盆',
      '把昨天的剩饭装好放在了路边',
      '给街边卖花的姑娘多塞了一张票子',
      '下班时给隔壁店的阿婆带了一份饭',
    ],
  },

  // --- 工作相关 ---
  workChat: {
    type: 'work',
    weight: 2,
    requireActors: 2,
    description: '{a}和{b}在{location}讨论起了工作上的事。',
    condition: (actors, context) => {
      return context.isWorkplace && actors.length >= 2;
    },
  },

  // --- 熟人叙旧 ---
  oldFriend: {
    type: 'social',
    weight: 1,
    requireActors: 2,
    description: '{a}和{b}是熟人，在{location}停下来叙旧。',
    condition: (actors, context) => {
      if (actors.length < 2) return false;
      // 检查两个 NPC 是否在彼此的关系网中
      const a = actors[0], b = actors[1];
      if (!a.relationships || !b.relationships) return false;
      const aKnowsB = a.relationships.some(r => r.targetId === b.id);
      return aKnowsB;
    },
  },

  // --- 安静时刻 ---
  quietMoment: {
    type: 'atmosphere',
    weight: 3,
    requireActors: 1,
    description: '',
    condition: (actors, context) => {
      // 清晨或黄昏，独处的 NPC
      const hour = context.hour;
      const isQuietHour = (hour >= 5 && hour <= 7) || (hour >= 17 && hour <= 19);
      return isQuietHour && context.nearbyCount === 0;
    },
    atmosphereDescriptions: [
      '站在门口望着远处，不知道在想什么。',
      '一个人在{location}慢悠悠地做事。',
      '坐在{location}发呆，手里拿着一杯还冒着热气的茶。',
    ],
  },
};

/**
 * 事件生成器
 * 扫描世界状态，匹配事件模板，生成事件
 */
class EventGenerator {
  constructor(scheduler) {
    this.scheduler = scheduler;
    this.lastCheckTime = 0;
    this.checkIntervalMs = 30000; // 每 30 现实秒检查一次
  }

  /**
   * 扫描并生成事件
   * @returns {Array} 生成的事件列表
   */
  scan() {
    const now = Date.now();
    if (now - this.lastCheckTime < this.checkIntervalMs) return [];
    this.lastCheckTime = now;

    const events = [];
    const clock = this.scheduler.clock;
    const gameTime = clock.now();
    if (!gameTime) return [];

    // 按位置分组，检查 NPC 碰撞
    const locations = this.scheduler.locationIndex;

    for (const [location, npcIds] of locations) {
      if (npcIds.length < 2) {
        // 单人位置 → 安静时刻
        if (npcIds.length === 1) {
          const npc = this.scheduler.getNPCState(npcIds[0])?.npc;
          if (npc && EVENT_TEMPLATES.quietMoment.condition([npc], {
            hour: gameTime.hour,
            nearbyCount: 0,
          })) {
            if (Math.random() < 0.1) { // 10% 概率触发
              const descs = EVENT_TEMPLATES.quietMoment.atmosphereDescriptions;
              const desc = descs[Math.floor(Math.random() * descs.length)]
                .replace('{location}', location);
              events.push({
                type: 'quietMoment',
                location,
                actors: [npc],
                description: desc,
                time: gameTime,
              });
            }
          }
        }
        continue;
      }

      // 多人位置 → 碰撞检测
      const npcs = npcIds
        .map(id => this.scheduler.getNPCState(id)?.npc)
        .filter(Boolean);

      if (npcs.length < 2) continue;

      // 尝试匹配事件模板（按权重）
      const templates = Object.values(EVENT_TEMPLATES)
        .filter(t => t.requireActors >= 2)
        .sort((a, b) => b.weight - a.weight);

      for (const template of templates) {
        // 随机决定是否触发
        if (Math.random() > template.weight / 10) continue;

        // 选两个 NPC 作为参与者
        const shuffled = [...npcs].sort(() => Math.random() - 0.5);
        const actors = shuffled.slice(0, template.requireActors);

        const context = {
          isWorkplace: location.includes('店') || location.includes('铺') || location.includes('馆'),
          hour: gameTime.hour,
          location,
        };

        if (template.condition(actors, context)) {
          let description = template.description
            .replace('{a}', actors[0].name)
            .replace('{b}', actors[1]?.name || '路过的人')
            .replace('{location}', location);

          // 偶发善意插入具体行为
          if (template.type === 'kindness' && template.kindnessPool) {
            const kindnessDesc = template.kindnessPool[Math.floor(Math.random() * template.kindnessPool.length)];
            description = description.replace('{kindnessDescription}', kindnessDesc);
          }

          events.push({
            type: template.type,
            location,
            actors,
            description,
            time: gameTime,
          });

          break; // 一个位置只触发一个多人事件
        }
      }
    }

    return events;
  }
}

// =========================================================================
// 五、梅阿姨：固定日程的特殊 NPC
// =========================================================================

/**
 * 特殊 NPC 的固定日程注册
 * 梅阿姨的下午 5 点包子（偶发善意原型）
 */
const SPECIAL_SCHEDULES = {
  // 梅阿姨：每天下午 5 点蒸包子，蒸汽溢出触发可见性
  meiAyisBaozi: {
    npcRole: '退休',
    triggerHour: 17,
    triggerMinute: 0,
    event: {
      type: 'kindness',
      description: '蒸汽从厨房涌出来。梅阿姨的包子出锅了——今天的比昨天多了一笼，放在了门口。',
      effect: '玩家在附近 → 自动可见。点击 → "遇到麻烦了？拿些包子吃吧。拿完就走。"',
    },
  },

  // 面包店：早上 8 点开门，阿琳把盲盒放门口
  alinsBlindBox: {
    npcRole: '店主',
    triggerHour: 8,
    triggerMinute: 30,
    event: {
      type: 'routine',
      description: '阿琳把今天的盲盒放在了门口——一个不透明的纸袋，上面用铅笔写着今天的日期。',
      effect: '走过的人会看到。玩家点击 → 查看盲盒是什么口味。',
    },
  },

  // 茶馆：下午 3 点，苏姐的蒸汽升起
  teahouseSteam: {
    npcRole: '茶馆主人',
    triggerHour: 15,
    triggerMinute: 0,
    event: {
      type: 'atmosphere',
      description: '茶馆的烟囱冒出了蒸汽。水开了。',
      effect: '声音诱饵：远处能听到水壶盖子轻轻碰撞的声音。',
    },
  },

  // 广场晚上：麻将馆灯光 + 声音
  mahjongNight: {
    triggerHour: 19,
    triggerMinute: 0,
    event: {
      type: 'atmosphere',
      description: '麻将馆亮起了暖黄色的灯。有洗牌的声音从窗户里飘出来。',
      effect: '不用走进去——光是声音就是个诱饵。',
    },
  },

  // 清晨清扫：环卫工人
  morningSweep: {
    npcRole: '环卫',
    triggerHour: 5,
    triggerMinute: 0,
    event: {
      type: 'atmosphere',
      description: '天还没完全亮。有扫帚划过地面的声音——沙，沙。',
      effect: '偶尔停下来，杵着扫帚看看天。',
    },
  },
};

/**
 * 检查是否有特殊日程在当前时间触发
 */
function checkSpecialSchedules(clock, scheduler) {
  const now = clock.now();
  if (!now) return [];

  const triggered = [];

  // 梅阿姨：下午 5 点
  if (now.hour === 17 && now.minute === 0) {
    // 找到所有角色为"退休"的 NPC（可能包括梅阿姨）
    for (const [id, entry] of scheduler.npcs) {
      if (entry.soul.socialRole === '退休' || entry.soul.name === '梅阿姨') {
        triggered.push({
          npcId: id,
          schedule: 'meiAyisBaozi',
          event: SPECIAL_SCHEDULES.meiAyisBaozi.event,
        });
      }
    }
  }

  // 面包店：早上 8:30
  if (now.hour === 8 && now.minute === 30) {
    for (const [id, entry] of scheduler.npcs) {
      if (entry.soul.occupation === '面包店老板') {
        triggered.push({
          npcId: id,
          schedule: 'alinsBlindBox',
          event: SPECIAL_SCHEDULES.alinsBlindBox.event,
        });
      }
    }
  }

  // 茶馆：下午 3 点
  if (now.hour === 15 && now.minute === 0) {
    for (const [id, entry] of scheduler.npcs) {
      if (entry.soul.occupation === '茶馆老板') {
        triggered.push({
          npcId: id,
          schedule: 'teahouseSteam',
          event: SPECIAL_SCHEDULES.teahouseSteam.event,
        });
      }
    }
  }

  return triggered;
}

// =========================================================================
// 六、导出
// =========================================================================

module.exports = {
  GameClock,
  RuntimeState,
  NPCScheduler,
  EventGenerator,
  EVENT_TEMPLATES,
  SPECIAL_SCHEDULES,
  checkSpecialSchedules,
};
