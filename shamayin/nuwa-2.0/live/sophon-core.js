/**
 * 阵元 · 智子 — 无状态展开函数
 * 验收标准见: docs/论证-阵元-智子.md
 * 
 * 核心原则:
 * 1. 无状态——不持有 registry, 不缓存格位
 * 2. 确定性——同一组参数永远返回同样的格位几何数据
 * 3. 纯函数——expand() 不依赖任何外部状态
 * 4. 不内置任何"这是什么"的语义——地形/NPC/全息均由上层注入
 */

// ═══ cellId — 确定性格位标识 ═══
function cellId(col, row, grain) {
  return `s${grain}_${col}_${row}`;
}

// ═══ expand — 在视口上展开格位织物 ═══
function expand(space = {}, viewport = {}) {
  const { scale = 1, x = 0, y = 0 } = space;
  const { width = 6, height = 4 } = viewport;
  const grain = Math.max(1, Math.floor(scale));

  const startCol = Math.floor(x / grain) - Math.floor(width / 2);
  const startRow = Math.floor(y / grain) - Math.floor(height / 2);
  const cells = [];

  for (let dc = 0; dc < width; dc++) {
    for (let dr = 0; dr < height; dr++) {
      const col = startCol + dc;
      const row = startRow + dr;
      const id = cellId(col, row, grain);

      cells.push({
        id,
        space: {
          x: col * grain,
          y: row * grain,
          scale,
          grain,
          col,  // 格坐标 col——供浮光定位
          row   // 格坐标 row——供浮光定位
        },
        attached: {} // 初始为空——上层注入是下一步的事
      });
    }
  }

  return cells;
}

// ═══ 导出 ═══
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { cellId, expand };
} else if (typeof window !== 'undefined') {
  window.SophonCore = { cellId, expand };
}
