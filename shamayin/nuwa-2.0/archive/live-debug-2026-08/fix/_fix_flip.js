// 街道水平方向翻转：col 大 → 屏幕左（地标/呼吸边在右，街道往左无限展开）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. 渲染 x：街道翻转（col 大 → 屏幕左）──
step('渲染翻转',
  `      const worldPX = cell.space.col * STEP + STEP / 2;
      const worldPY = cell.space.row * STEP + STEP / 2;
      const x = (worldPX - viewX) * visualSc`,
  `      const worldPX = cell.space.col * STEP + STEP / 2;
      const worldPY = cell.space.row * STEP + STEP / 2;
      // 街道卷轴：col 大 → 屏幕左（地标 col 0 在右，呼吸边更右，街道往左无限展开）
      const x = sceneMode === 'street' ? (viewX - worldPX) * visualSc`);

// 找到翻转后剩下的后半句（保持原样：+ vw / 2 - liftY？街道无 lift）
// 检查当前行完整内容再定

// ── 2. getCell：街道翻转 ──
step('getCell翻转',
  `    // 屏幕坐标 → 世界像素坐标 → 世界格坐标
    const worldPX = viewX + (ex - vw / 2) / visualScale;
    const worldPY = viewY + (ey - vh / 2) / visualScale;
    const col = Math.floor(worldPX / STEP);`,
  `    // 屏幕坐标 → 世界像素坐标 → 世界格坐标
    // 街道卷轴翻转：col 大 → 屏幕左
    const worldPX = sceneMode === 'street'
      ? viewX - (ex - vw / 2) / visualScale
      : viewX + (ex - vw / 2) / visualScale;
    const worldPY = viewY + (ey - vh / 2) / visualScale;
    const col = Math.floor(worldPX / STEP);`);

// ── 3. 首进视角：地标在右 1/4（翻转后公式相反）──
step('首进翻转',
  `      // 首次进入：地标（卷轴第一列）在屏幕右 1/4 处——从右往左拉开的第一幕
      viewX = streetLastViewX !== null ? streetLastViewX : (0.5 * STEP - (cv.width / (window.devicePixelRatio || 1)) * 0.25);`,
  `      // 首次进入：地标（卷轴第一列·最右）在屏幕右 1/4 处——从右往左拉开的第一幕
      viewX = streetLastViewX !== null ? streetLastViewX : (0.5 * STEP + (cv.width / (window.devicePixelRatio || 1)) * 0.25);`);

// ── 4. 右端 clamp：翻转后是 viewX 下限 ──
step('clamp翻转',
  `    // 萤火巷卷轴锁：视口右边缘不越过呼吸边右端（col -4）；左端无限（卷轴往左拉开）
    if (sceneMode === 'street') {
      const rightLimit = -3 * STEP + (vw / (2 * visualScale));
      if (viewX > rightLimit) viewX = rightLimit;
    }`,
  `    // 萤火巷卷轴锁：右端不越过呼吸边右端（col -4 右边缘在屏幕最右）；左端无限（卷轴往左拉开）
    if (sceneMode === 'street') {
      const rightLimit = -4 * STEP + (vw / (2 * visualScale));  // 翻转后：viewX 越大 col 0 越靠右，限制下限
      if (viewX < rightLimit) viewX = rightLimit;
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
console.log('FLIP OK (' + done.length + ')');
