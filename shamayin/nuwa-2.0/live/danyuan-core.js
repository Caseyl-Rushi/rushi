/**
 * 丹元 · 大脑 — 地形生成 + 交互路由
 * 验收标准见: docs/论证-丹元-大脑.md
 * 
 * 核心能力:
 * 1. terrainFor(col, row, layerType) → 确定性地形生成
 * 2. 不直连任何模块数据——所有输入来自通衢，所有输出通过通衢
 */

const danyuan = (() => {
  const WORLD_SEED = 0x72757368; // "rush"

  // ═══ 地形类型 ═══
  const TERRAIN_TYPES = [
    'road', 'road', 'road', 'building', 'building', 'shop', 'empty',
    'crossroad', 'park', 'teahouse', 'library'
  ];

  // ═══ 地形颜色（传给浮光）═══
  const TERRAIN_COLORS = {
    'road': '#3A3220', 'building': '#222018', 'crossroad': '#443A28',
    'shop': '#2A2218', 'teahouse': '#281E16', 'library': '#1E1A2A',
    'park': '#1E2A16', 'holo': '#1A2838', 'empty': '#1A1812'
  };

  // ═══ 地形描述（无NPC的格位点击反馈）═══
  const TERRAIN_DESCRIPTIONS = {
    'building': '一座建筑矗立在这里。',
    'road': '一条路通向远方。',
    'crossroad': '几条路在这里交汇。',
    'empty': '一片空白的空间。',
    'holo': '全息数据在此闪烁。',
    'shop': '一家小店，门半开着。',
    'teahouse': '茶馆里飘出淡淡的茶香。',
    'library': '书架从地面延伸到天花板。',
    'park': '几棵树静静地站在那里。'
  };

  /**
   * 确定性地形生成
   * 同一组 (col, row, layerType) 永远返回同样的地形
   */
  function terrainFor(col, row, layerType = 'street') {
    if (layerType === 'holo') return 'holo';
    if (layerType === 'contract') return 'empty'; // 契约壁的物理空间
    const hash = ((col * 0x45d9f3b + row * 0x9e3779b9 + WORLD_SEED) >>> 0);
    const idx = Math.abs(hash) % TERRAIN_TYPES.length;
    return TERRAIN_TYPES[idx];
  }

  /**
   * 地形颜色
   */
  function terrainColor(terrain) {
    return TERRAIN_COLORS[terrain] || TERRAIN_COLORS['empty'];
  }

  /**
   * 地形描述
   */
  function terrainDescription(terrain) {
    return TERRAIN_DESCRIPTIONS[terrain] || '一片空白的空间。';
  }

  return { terrainFor, terrainColor, terrainDescription };
})();

// ═══ 导出 ═══
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { danyuan };
} else if (typeof window !== 'undefined') {
  window.danyuan = danyuan;
}
