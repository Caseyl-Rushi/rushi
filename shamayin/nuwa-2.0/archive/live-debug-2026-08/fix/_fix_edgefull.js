// 萤火巷呼吸边完整：上下 4 行呼吸边 + 横向自由拖动（去上限）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. terrainFor：行超范围 → edge（上下呼吸边 4 行）──
step('行呼吸边',
  `  function terrainFor(col, row) {
    if (col < 0) return 'edge';  // 卷轴右端呼吸边：地标（col 0）右侧 4 格起
    if (col === 0 && row === 0) return 'landmark';  // 萤火巷地标（卷轴第一列·最右）`,
  `  function terrainFor(col, row) {
    if (col < 0) return 'edge';  // 卷轴右端呼吸边：地标（col 0）右侧 4 格起
    if (row < -18 || row >= 18) return 'edge';  // 上下呼吸边：街道带外 4 行（暗色，不生成随机地形）
    if (col === 0 && row === 0) return 'landmark';  // 萤火巷地标（卷轴第一列·最右）`);

// ── 2. pan viewY clamp：放宽到呼吸边带（-22~21）──
step('panY呼吸边',
  `      // 街道卷轴：方向翻转后 pan 反号（向左拖 → 内容左移 → 卷轴往左展开）
      viewX += dx / visualScale;
      viewY -= dy / visualScale;
      viewY = Math.max((-18 * STEP), Math.min(17 * STEP, viewY));  // 萤火巷 -18~+17
      requestViewport();
      render();
    },`,
  `      // 街道卷轴：方向翻转后 pan 反号（向左拖 → 内容左移 → 卷轴往左展开）
      viewX += dx / visualScale;
      viewY -= dy / visualScale;
      viewY = Math.max((-22 * STEP), Math.min(21 * STEP, viewY));  // 街道带 + 上下 4 行呼吸边
      requestViewport();
      render();
    },`);

// ── 3. render 每帧 clamp：viewX 只保右端锚定（去上限，左端无限）；viewY 呼吸边带 ──
step('renderClamp',
  `    // 萤火巷卷轴锚：地标（col 0）始终在屏幕右 0.6~0.9 区间（轴在右，纸往左拉，地标永不丢）
    if (sceneMode === 'street') {
      const c0 = 0.5 * STEP;  // 地标中心世界坐标
      const lo = c0 + (vw * 0.6 - vw / 2) / visualScale;
      const hi = c0 + (vw * 0.9 - vw / 2) / visualScale;
      if (viewX < lo) viewX = lo;
      if (viewX > hi) viewX = hi;
    }`,
  `    // 萤火巷：右端回卷锚定（地标在屏幕右 0.7 处停住），左端无限自由（卷轴往左展开）
    if (sceneMode === 'street') {
      const c0 = 0.5 * STEP;  // 地标中心世界坐标
      const lo = c0 + (vw * 0.7 - vw / 2) / visualScale;  // 回卷最右：地标在右 0.7
      if (viewX < lo) viewX = lo;
      // 无上限：向左自由拖动
      // viewY 呼吸边带（-22~21 行，40 行）：任何缩放不露白
      const visRows = vh / visualScale / STEP;
      if (visRows >= 40) viewY = 0;  // 全带可见 → 居中
      else viewY = Math.max((-22 * STEP) + (vh / (2 * visualScale)) - STEP / 2, Math.min((21 * STEP) - (vh / (2 * visualScale)) + STEP / 2, viewY));
    }`);

for (const st of steps) {
  if (s.includes(st.oldText)) {
    s = s.replace(st.oldText, st.newText);
    done.push('✅ ' + st.name);
  } else {
    console.log('❌ FAIL: ' + st.name);
    const idx = s.indexOf(st.oldText.substring(0, 50));
    console.log('   prefix at:', idx);
    process.exit(1);
  }
}
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
done.forEach(d => console.log(d));
console.log('EDGE FULL OK (' + done.length + ')');
