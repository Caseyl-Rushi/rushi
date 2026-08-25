/**
 * 女娲 · 造血 — NPC生成器
 * 验收标准见: docs/论证-女娲-造血.md
 * 
 * 从人性光谱的基因池中组合生成 NPC。
 * 输出通过通衢挂载到阵元。不控制 NPC 生成后的行为。
 */

const nuwa = (() => {
  // ═══ 基因池 ═══
  const namePool = ['傅养正', '符丽', '符学诗', '魏灵秀', '曹学礼', '齐踏雪',
    '贾清风', '路安歌', '辛采采', '蓝守道', '尹灵均', '孙晓霁', '赵晓明',
    '姜磐', '齐玲', '孟善修', '房系昌', '张晰', '岳藏之', '郝太岳'];

  const rolePool = ['退休老人', '卖花姑娘', '麻将馆老板', '面包店老板', '茶馆老板',
    '茶馆主人', '图书管理员', '修理工', '护士', '花贩', '退休工人', '店主',
    '小老板', '管理员', '维修师傅', '医护', '裁缝', '理发师', '快递员'];

  const quotePool = [
    { quote: '人啊，活着就好。', tag: '清醒的' },
    { quote: '今天的花，刚从城外运来。', tag: '豁达的' },
    { quote: '厂子关了，人就散了。', tag: '在路上' },
    { quote: '今天生意还行。', tag: '清醒的' },
    { quote: '好的茶叶会说话。', tag: '温柔的' },
    { quote: '来喝茶的人，不是为了解渴。', tag: '话少的' },
    { quote: '钥匙只有一把，丢了就麻烦了。', tag: '慢热的' },
    { quote: '修不好不收钱——但大部分能修好。', tag: '太认真的' },
    { quote: '病房里的人笑一下，比什么药都管用。', tag: '清醒的' },
    { quote: '这条街上来来去去的人，有一半我不认识。', tag: '心软的' },
    { quote: '厂子关了，人也散了，就剩这把老骨头。', tag: '在路上' },
    { quote: '蹲下来，就能看到不一样的东西。', tag: '好奇的' },
    { quote: '今天的日头不错，晒晒吧。', tag: '知足的' },
    { quote: '有些东西不需要说。', tag: '沉默的力' },
  ];

  // ═══ 确定性伪随机（基于世界种子）═══
  const WORLD_SEED = 0x72757368;  // "rush" 的 hex 表示
  function deterministicRandom(col, row, seed) {
    const h = ((col * 0x45d9f3b + row * 0x9e3779b9 + seed) >>> 0);
    return (h % 1000) / 1000;
  }

  /**
   * 生成一个 NPC
   * @param {number} col - 格位坐标 col（用于确定性随机）
   * @param {number} row - 格位坐标 row
   * @param {number} seq - 全局序列号
   * @returns {Object} NPC 数据
   */
  function spawnNPC(col, row, seq) {
    const rnd = (s) => deterministicRandom(col, row, s);

    const nameIdx = Math.floor(rnd(WORLD_SEED + 1) * namePool.length);
    const roleIdx = Math.floor(rnd(WORLD_SEED + 2) * rolePool.length);
    const quoteIdx = Math.floor(rnd(WORLD_SEED + 3) * quotePool.length);

    const t = quotePool[quoteIdx];

    return {
      id: `npc_${seq}`,
      name: namePool[nameIdx],
      role: rolePool[roleIdx],
      quote: t.quote,
      tag: t.tag,
      dx: 0.15 + rnd(WORLD_SEED + 4) * 0.7,
      dy: 0.15 + rnd(WORLD_SEED + 5) * 0.7,
      energy: 60 + Math.floor(rnd(WORLD_SEED + 6) * 40),
      personality: {
        openness: rnd(WORLD_SEED + 7),
        conscientiousness: rnd(WORLD_SEED + 8),
        extraversion: rnd(WORLD_SEED + 9),
        agreeableness: rnd(WORLD_SEED + 10),
        neuroticism: rnd(WORLD_SEED + 11),
      },
      createdAt: Date.now(),
      seasonCreated: 1,
      connections: {}
    };
  }

  /**
   * 批量生成 NPC
   * @param {number} count - 生成数量
   * @param {Array} cells - 目标格位列表 [{id, space:{col,row}}]
   * @param {number} startSeq - 起始序列号
   * @returns {Array} NPC + 格位绑定
   */
  function spawn(count, cells, startSeq = 1) {
    const results = [];
    const usedNames = new Set();

    for (let i = 0; i < Math.min(count, cells.length); i++) {
      const seq = startSeq + i;
      const cell = cells[i];
      const npc = spawnNPC(cell.space.col, cell.space.row, seq);

      // 避免重名
      let nameRetry = 0;
      const sc = cell.space.col, sr = cell.space.row;
      while (usedNames.has(npc.name) && nameRetry < namePool.length) {
        const altIdx = (nameRetry + Math.floor(deterministicRandom(sc, sr, WORLD_SEED + 100 + nameRetry) * namePool.length)) % namePool.length;
        npc.name = namePool[altIdx];
        nameRetry++;
      }
      usedNames.add(npc.name);

      results.push({ cellId: cell.id, npc });
    }

    return results;
  }

  /**
   * 查询 NPC 对话——返回口头禅
   */
  function dialogue(npc) {
    if (!npc) return { npc: {}, quote: '……' };
    return { npc, quote: npc.quote || '……' };
  }

  return { spawn, dialogue, namePool, rolePool, quotePool };
})();

// ═══ 导出 ═══
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { nuwa };
} else if (typeof window !== 'undefined') {
  window.nuwa = nuwa;
}
