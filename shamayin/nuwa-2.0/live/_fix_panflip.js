const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. 街道 pan 翻转：跟手（向左拖 → 内容左移 → 看更左的街道）──
step('pan翻转',
  `      viewX -= dx / visualScale;
      viewY -= dy / visualScale;
      viewY = Math.max((-18 * STEP), Math.min(17 * STEP, viewY));  // 萤火巷 -18~+17
      requestViewport();
      render();
    },`,
  `      // 街道卷轴：方向翻转后 pan 反号（向左拖 → 内容左移 → 卷轴往左展开）
      viewX += dx / visualScale;
      viewY -= dy / visualScale;
      viewY = Math.max((-18 * STEP), Math.min(17 * STEP, viewY));  // 萤火巷 -18~+17
      requestViewport();
      render();
    },`);

// ── 2. clamp：地标锚定屏幕右 0.6~0.9（卷轴轴在右，纸往左拉）──
step('锚定clamp',
  `    // 萤火巷卷轴锁：右端不越过呼吸边右端（col -4 右边缘在屏幕最右）；左端无限（卷轴往左拉开）
    if (sceneMode === 'street') {
      const rightLimit = -4 * STEP + (vw / (2 * visualScale));  // 翻转后：viewX 越大 col 0 越靠右，限制下限
      if (viewX < rightLimit) viewX = rightLimit;
    }`,
  `    // 萤火巷卷轴锚：地标（col 0）始终在屏幕右 0.6~0.9 区间（轴在右，纸往左拉，地标永不丢）
    if (sceneMode === 'street') {
      const c0 = 0.5 * STEP;  // 地标中心世界坐标
      const lo = c0 + (vw * 0.6 - vw / 2) / visualScale;
      const hi = c0 + (vw * 0.9 - vw / 2) / visualScale;
      if (viewX < lo) viewX = lo;
      if (viewX > hi) viewX = hi;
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
console.log('PAN FIX OK (' + done.length + ')');
