/**
 * 呼吸 · 玩家接口 — 核心
 * 验收标准见: docs/论证-呼吸-玩家接口.md
 *
 * 核心能力:
 * 1. 玩家身份 (localStorage UUID)
 * 2. 玩家记忆 (写入/查询/衰减)
 * 3. NPC 连接度 (五级)
 */

const breath = (() => {
  const STORAGE_KEY = 'rushi_player';
  const MEMORY_KEY = 'rushi_memories';

  // ═══ 连接度五级 ═══
  const CONNECTION_LEVELS = [
    { level: 0, name: '陌生人', min: 0 },
    { level: 1, name: '面熟', min: 1 },
    { level: 2, name: '熟人', min: 3 },
    { level: 3, name: '信任', min: 6 },
    { level: 4, name: '牵挂', min: 10 }
  ];

  // ═══ 玩家身份 ═══
  function getPlayerId() {
    // 仅在浏览器环境可用
    if (typeof localStorage === 'undefined') return 'p_local_dev';
    let data;
    try { data = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch (e) {}
    if (data?.playerId) return data.playerId;
    const id = 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 5);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ playerId: id })); } catch (e) {}
    return id;
  }

  // ═══ 玩家记忆（内存缓存，localStorage 仅浏览器可用）═══
  let memoryCache = [];

  function loadMemories() {
    if (memoryCache.length > 0) return memoryCache;
    try { const d = JSON.parse(localStorage.getItem(MEMORY_KEY)); if (d) memoryCache = d; } catch (e) {}
    return memoryCache;
  }

  function saveMemories(memories) {
    memoryCache = memories;
    try { localStorage.setItem(MEMORY_KEY, JSON.stringify(memories)); } catch (e) {}
  }

  /**
   * 写入一条记忆
   */
  function writeMemory(playerId, event) {
    const memories = loadMemories();
    const now = Date.now();
    const memory = {
      id: 'm_' + now.toString(36) + '_' + Math.random().toString(36).substr(2, 4),
      type: event.type || 'interact',
      npcId: event.npcId || null,
      npcName: event.npcName || '',
      summary: event.summary || '',
      connectionDelta: event.connectionDelta || 1,
      createdAt: now,
      fadeAt: now + 7 * 86400000,    // 7 天后模糊
      residueAt: now + 30 * 86400000, // 30 天后残值
      state: 'fresh'
    };
    memories.push(memory);
    saveMemories(memories);
    return memory;
  }

  /**
   * 查询与某个 NPC 的连接度
   */
  function getConnection(playerId, npcId) {
    const memories = loadMemories();
    const relevant = memories.filter(m => m.npcId === npcId);
    const totalDelta = relevant.reduce((sum, m) => sum + m.connectionDelta, 0);
    for (let i = CONNECTION_LEVELS.length - 1; i >= 0; i--) {
      if (totalDelta >= CONNECTION_LEVELS[i].min) return CONNECTION_LEVELS[i];
    }
    return CONNECTION_LEVELS[0];
  }

  /**
   * 执行记忆衰减（tick 信号触发）
   */
  function decayMemories() {
    const memories = loadMemories();
    const now = Date.now();
    let changed = false;
    for (const m of memories) {
      if (m.state === 'fresh' && now >= m.fadeAt) { m.state = 'faded'; changed = true; }
      else if (m.state === 'faded' && now >= m.residueAt) { m.state = 'residue'; changed = true; }
    }
    if (changed) saveMemories(memories);
    return memories;
  }

  return { getPlayerId, writeMemory, getConnection, decayMemories, CONNECTION_LEVELS };
})();

// ═══ 导出 ═══
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { breath };
} else if (typeof window !== 'undefined') {
  window.breath = breath;
}
