/**
 * npc-player-memory.js — NPC-玩家连接记忆系统（女娲 2.0）
 * 
 * 核心理念：
 *   如果某个玩家和 NPC 产生了某种意义的连接，
 *   这个 NPC 要能基本接住玩家的后续行为。
 *   
 *   不是深度对话系统——是"记得"。
 *   记得你上次来过。记得你站在那里很久不说话。
 *   记得你帮他搬过一次东西。
 *   
 *   这些记忆决定了：
 *     - NPC 下次见你时的第一句话
 *     - 他对你的语气和态度
 *     - 什么事情他会主动跟你提
 *
 * 记忆结构：
 *   三层记忆 — 印象层 / 事件层 / 状态层
 */

// =========================================================================
// 一、记忆数据结构
// =========================================================================

/**
 * 玩家与 NPC 之间的单条记忆
 */
class PlayerMemory {
  constructor(playerId, timestamp, category, summary, importance, emotionalTone) {
    this.playerId = playerId;          // 玩家 ID
    this.timestamp = timestamp;        // 发生时间
    this.category = category;          // 类别
    this.summary = summary;            // 摘要（NPC 的内部视角）
    this.importance = importance;      // 重要性 [0, 1]：越高记得越久
    this.emotionalTone = emotionalTone; // 情感色调：'warm' | 'neutral' | 'cool' | 'touched' | 'curious'
    this.referenceCount = 0;           // 被引用的次数（越经常想起越不容易忘）
    this.lastRecalled = timestamp;     // 最后一次被回忆的时间
  }
}

/**
 * 记忆类别枚举
 */
const MEMORY_CATEGORIES = {
  FIRST_MEETING: 'first_meeting',       // 初次见面
  LONG_SILENCE: 'long_silence',         // 长时间沉默（玩家站了很久）
  KIND_DEED: 'kind_deed',               // 玩家做过善意行为
  SHARED_STORY: 'shared_story',         // 分享过故事/经历
  FREQUENT_VISITOR: 'frequent_visitor', // 经常来的熟客
  HELPFUL: 'helpful',                   // 帮过忙
  NOTABLE_MOMENT: 'notable_moment',     // 值得记住的瞬间
  GIFT_EXCHANGE: 'gift_exchange',       // 交换/赠与
  CONCERN: 'concern',                   // 表达过关心
};

// =========================================================================
// 二、连接度系统
// =========================================================================

/**
 * 连接度：NPC 对某个玩家的综合"在意程度"
 * [0, 10] 范围，由所有记忆的重要性累积而来
 * 
 * 级别：
 *   0-2   陌生人 — "来了啊"
 *   2-4   面熟   — "又来了？"
 *   4-6   熟人   — "上次你说的那事……"
 *   6-8   信任   — "有件事，我只跟你说"
 *   8-10  牵挂   — "你不在的时候，我还想着呢"
 */
class Connection {
  constructor(playerId) {
    this.playerId = playerId;
    this.score = 0;                    // 连接度分值 [0, 10]
    this.memories = [];                // 与该玩家的所有记忆
    this.mood = 'neutral';             // NPC 对此玩家的当前情绪基调
    this.lastInteraction = null;       // 最后交互时间
    this.interactionCount = 0;         // 交互总次数
    this.favoriteTopics = [];          // NPC 观察到的玩家偏好话题
    this.nickname = null;              // NPC 给玩家起的"私称"（高度连接时）
  }

  /** 添加记忆并更新连接度 */
  addMemory(memory) {
    this.memories.push(memory);
    this.interactionCount++;
    this.lastInteraction = Date.now();
    
    // 连接度由所有记忆的重要性加权累积
    let rawScore = 0;
    const now = Date.now();
    const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;
    const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;
    
    for (const mem of this.memories) {
      // 记忆衰减：超过 7 天开始衰减，30 天后趋于稳定残值
      const age = now - mem.timestamp;
      let decayFactor = 1.0;
      if (age > SEVEN_DAYS) {
        decayFactor = Math.max(0.3, 1 - (age - SEVEN_DAYS) / (THIRTY_DAYS - SEVEN_DAYS) * 0.7);
      }
      
      // 高重要性记忆 + 多次引用 → 衰减更慢
      const adjustedImportance = mem.importance * (1 + mem.referenceCount * 0.1);
      rawScore += adjustedImportance * decayFactor;
    }
    
    // 钳制到 [0, 10]
    this.score = Math.min(10, rawScore);
    
    // 连接度映射到情绪格调
    if (this.score >= 7) this.mood = 'warm';
    else if (this.score >= 4) this.mood = 'friendly';
    else if (this.score >= 1.5) this.mood = 'neutral';
    else this.mood = 'polite';
  }

  /** 回忆最近的 N 条记忆（用于决定对话内容） */
  recall(n = 3) {
    return [...this.memories]
      .sort((a, b) => b.importance - a.importance)
      .slice(0, n);
  }

  /** 回想某条记忆（增加引用计数） */
  reference(memoryIndex) {
    if (memoryIndex >= 0 && memoryIndex < this.memories.length) {
      this.memories[memoryIndex].referenceCount++;
      this.memories[memoryIndex].lastRecalled = Date.now();
    }
  }

  /** 获取连接度级别名称 */
  getLevelName() {
    if (this.score >= 8) return '牵挂';
    if (this.score >= 6) return '信任';
    if (this.score >= 4) return '熟人';
    if (this.score >= 2) return '面熟';
    return '陌生人';
  }
}

// =========================================================================
// 三、事件触发 → 记忆生成
// =========================================================================

/**
 * 根据玩家行为生成一条 NPC 侧的记忆
 * 
 * @param {string} playerId
 * @param {string} actionType 玩家行为类型
 * @param {Object} context 行为上下文
 * @returns {PlayerMemory|null}
 */
function createMemoryFromAction(playerId, actionType, context = {}) {
  const now = Date.now();
  
  switch (actionType) {
    
    // —— 初次见面 ——
    case 'first_meeting':
      return new PlayerMemory(
        playerId, now,
        MEMORY_CATEGORIES.FIRST_MEETING,
        `第一次见到这个人。${context.weather || ''}${context.timeOfDay || ''}，他站在${context.location || '门口'}。`,
        0.3,
        'neutral'
      );
    
    // —— 长时间沉默（玩家站了很久不动） ——
    case 'long_silence':
      return new PlayerMemory(
        playerId, now,
        MEMORY_CATEGORIES.LONG_SILENCE,
        `他站在${context.location || '那里'}好久没有说话。不像在等人——像在想事情。`,
        0.5,
        'curious'
      );
    
    // —— 善意行为 ——
    case 'kind_deed':
      return new PlayerMemory(
        playerId, now,
        MEMORY_CATEGORIES.KIND_DEED,
        context.summary || `他做了件小事。不是那种需要感谢的大事——就是顺手。`,
        0.7,
        'warm'
      );
    
    // —— 分享故事 ——
    case 'shared_story':
      return new PlayerMemory(
        playerId, now,
        MEMORY_CATEGORIES.SHARED_STORY,
        context.summary || `他和我说了一些事。不是全部，但够多了。`,
        0.8,
        'touched'
      );
    
    // —— 频繁来访 ——
    case 'frequent_visitor':
      return new PlayerMemory(
        playerId, now,
        MEMORY_CATEGORIES.FREQUENT_VISITOR,
        `最近经常来。不说话的时候也来。像街坊了。`,
        0.4,
        'warm'
      );
    
    // —— 帮过忙 ——
    case 'helpful':
      return new PlayerMemory(
        playerId, now,
        MEMORY_CATEGORIES.HELPFUL,
        context.summary || `他帮过我。不是什么大事——但有人帮忙的感觉已经很久没有了。`,
        0.7,
        'warm'
      );
    
    // —— 值得记住的瞬间 ——
    case 'notable_moment':
      return new PlayerMemory(
        playerId, now,
        MEMORY_CATEGORIES.NOTABLE_MOMENT,
        context.summary || `那一刻我记住了。不是什么了不起的事——但我记住了。`,
        0.6,
        context.tone || 'neutral'
      );
    
    // —— 交换/赠与 ——
    case 'gift_exchange':
      return new PlayerMemory(
        playerId, now,
        MEMORY_CATEGORIES.GIFT_EXCHANGE,
        context.summary || `他给了我一些东西。也许是交换。`,
        0.5,
        'warm'
      );
    
    // —— 表达关心 ——
    case 'concern':
      return new PlayerMemory(
        playerId, now,
        MEMORY_CATEGORIES.CONCERN,
        context.summary || `他问我还好吗。很少有人问。`,
        0.6,
        'touched'
      );
    
    default:
      return null;
  }
}

// =========================================================================
// 四、连接度 → 对话行为
// =========================================================================

/**
 * 根据连接度决定 NPC 对玩家的开场说什么
 * 
 * @param {Connection} connection
 * @param {NPCSoul} npc
 * @param {Object} context 当前上下文（天气、时间等）
 * @returns {string} 开场白
 */
function generateGreeting(connection, npc, context = {}) {
  const level = connection.getLevelName();
  const recentMemories = connection.recall(2);
  const catchphrase = npc.speech.catchphrase;
  
  switch (level) {
    case '陌生人':
      // 标准的业务性招呼
      return catchphrase;
    
    case '面熟':
      // 有一点印象，但不具体
      return `又来了？${catchphrase}`;
    
    case '熟人': {
      // 可能提到上次的事
      if (recentMemories.length > 0 && Math.random() < 0.5) {
        const mem = recentMemories[0];
        return `上次${mem.summary.slice(0, 20)}……今天怎么样？`;
      }
      return catchphrase;
    }
    
    case '信任': {
      // NPC 会主动分享一些自己的事
      if (recentMemories.length > 0) {
        const mem = recentMemories[0];
        return `我跟你说个事——${mem.summary.slice(0, 30)}。你怎么看？`;
      }
      return `你来了。正好，我有事想跟你说。`;
    }
    
    case '牵挂': {
      // NPC 真正在意这个玩家
      if (recentMemories.length > 0) {
        return `你不在的时候，我还想着呢。${recentMemories[0].summary.slice(0, 30)}。`;
      }
      return `你来了。我就知道你会来的。`;
    }
    
    default:
      return catchphrase;
  }
}

/**
 * 根据连接度决定 NPC 对你的态度（语气调节）
 * 
 * @returns {{ warmth: number, openness: number, patience: number }}
 *   warmth: [0, 1] 温暖程度
 *   openness: [0, 1] 开放程度（愿不愿意说自己的事）
 *   patience: [0, 1] 耐心程度（愿不愿意等你慢慢说）
 */
function getAttitudeTowardPlayer(connection) {
  const s = Math.min(1, connection.score / 10);
  return {
    warmth: Math.min(1, s + 0.2),       // 连接度越高越温暖
    openness: Math.min(1, s * 1.2),     // 连接度越高越敞开
    patience: Math.min(1, s + 0.3),     // 连接度 = 更多耐心
  };
}

// =========================================================================
// 五、NPC 全局玩家记忆管理
// =========================================================================

/**
 * NPC 对所有玩家的记忆索引
 */
class NPCPlayerMemoryStore {
  constructor(npcId) {
    this.npcId = npcId;
    this.connections = {}; // { playerId: Connection }
  }

  /** 获取或创建与某玩家的连接 */
  getOrCreate(playerId) {
    if (!this.connections[playerId]) {
      this.connections[playerId] = new Connection(playerId);
    }
    return this.connections[playerId];
  }

  /** 记录一次玩家交互 */
  record(playerId, actionType, context = {}) {
    const conn = this.getOrCreate(playerId);
    const memory = createMemoryFromAction(playerId, actionType, context);
    if (memory) {
      conn.addMemory(memory);
      return { connection: conn, memory };
    }
    return { connection: conn, memory: null };
  }

  /** 获取连接度最高的 N 个玩家 */
  topPlayers(n = 5) {
    return Object.values(this.connections)
      .sort((a, b) => b.score - a.score)
      .slice(0, n);
  }

  /** 玩家多久没来了（毫秒） */
  daysSinceLastVisit(playerId) {
    const conn = this.connections[playerId];
    if (!conn || !conn.lastInteraction) return Infinity;
    return (Date.now() - conn.lastInteraction) / (24 * 60 * 60 * 1000);
  }
}

// =========================================================================
// 六、导出
// =========================================================================

module.exports = {
  PlayerMemory,
  Connection,
  NPCPlayerMemoryStore,
  MEMORY_CATEGORIES,
  createMemoryFromAction,
  generateGreeting,
  getAttitudeTowardPlayer,
};
