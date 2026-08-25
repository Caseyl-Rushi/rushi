// Casey 修复 v2：clampCamera 中心行偏移正确化 + 街道横向无限（仅保地标右侧）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. clampCamera 重写（中心行偏移 + 横向无限）──
step('clampCamera v2',
  `  // 相机自适应锁边：世界 ≤ 视口 → 居中（全景，拖拽无效）；世界 > 视口 → 锁边界（防漂移）
  // 统一在 render/pan/pullAnchor 调用——缩放动画只管拉近拉远，边界限制全部收口在此
  function clampCamera() {
    const dprC = window.devicePixelRatio || 1;
    const vwC = cv.width / dprC, vhC = cv.height / dprC;
    if (sceneMode === 'balcony') {
      const worldW = BALCONY_COLS * STEP, worldH = BALCONY_ROWS * STEP;
      const visW = vwC / visualScale, visH = vhC / visualScale;
      if (worldW <= visW) viewX = worldW / 2;  // 全景可见 → 水平居中
      else viewX = Math.max(visW / 2, Math.min(worldW - visW / 2, viewX));  // 锁边界
      if (worldH <= visH) viewY = worldH / 2;  // 全可见 → 垂直居中
      else viewY = Math.max(visH / 2, Math.min(worldH - visH / 2, viewY));  // 锁边界
    } else if (sceneMode === 'street') {
      const worldH = 36 * STEP;  // 仅实际街道行数（呼吸边是视觉延伸，不参与世界边界）
      const visH = vhC / visualScale;
      if (worldH <= visH) viewY = worldH / 2;  // 全可见 → 居中
      else viewY = Math.max(visH / 2, Math.min(worldH - visH / 2, viewY));  // 锁边界
      // 横向：地标（col 0）不消失，滑动范围 = 一屏世界宽
      const minX = 0.5 * STEP;  // 地标中心
      const halfScreenW = (vwC / 2) / visualScale;
      viewX = Math.max(minX, Math.min(minX + halfScreenW * 2, viewX));
    }
  }`,
  `  // 相机自适应锁边：中心行偏移正确（行中心 = row×STEP + 0.5×STEP）
  // 世界 ≤ 视口 → 居中；世界 > 视口 → 锁边界（按行中心计算）
  function clampCamera() {
    const dprC = window.devicePixelRatio || 1;
    const vwC = cv.width / dprC, vhC = cv.height / dprC;
    if (sceneMode === 'balcony') {
      // 阳台：行 0~23，中心行 = 11.5（中心 Y = 11.5×STEP）
      const centerY = 11.5 * STEP;
      const worldH = 24 * STEP;
      const visH = vhC / visualScale;
      if (worldH <= visH) viewY = centerY;
      else {
        const minY = 0.5 * STEP + visH / 2;    // 首行中心 + 半视口
        const maxY = 23.5 * STEP - visH / 2;   // 末行中心 - 半视口
        viewY = Math.max(minY, Math.min(maxY, viewY));
      }
      // 阳台横向由环视（wrap）处理，无需额外限制
    } else if (sceneMode === 'street') {
      // 街道：行 -18~17，中心行 = 0（中心 Y = 0.5×STEP）
      const centerY = 0.5 * STEP;
      const worldH = 36 * STEP;
      const visH = vhC / visualScale;
      if (worldH <= visH) viewY = centerY;
      else {
        const minY = (-18 * STEP) + 0.5 * STEP + visH / 2;
        const maxY = (17 * STEP) + 0.5 * STEP - visH / 2;
        viewY = Math.max(minY, Math.min(maxY, viewY));
      }
      // 横向：地标（col 0）不能超出屏幕右侧（viewX ≥ 地标中心），向左无限
      const minX = 0.5 * STEP;
      viewX = Math.max(minX, viewX);
    }
  }`);

// ── 2. 街道初始视角：地标右 1/4（halfW*0.25）──
step('初始视角',
  `      viewX = streetLastViewX !== null ? streetLastViewX : (0.5 * STEP + halfW * 0.3);`,
  `      viewX = streetLastViewX !== null ? streetLastViewX : (0.5 * STEP + halfW * 0.25);  // 地标在屏幕右 1/4 处`);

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
console.log('CAM V2 OK (' + done.length + ')');
