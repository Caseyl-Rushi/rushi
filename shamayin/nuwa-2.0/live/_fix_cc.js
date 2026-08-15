// 方案 A+B：clampCamera 统一相机约束（解耦缩放动画与边界限制）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. clampBalconyViewY → clampCamera（自适应锁边：世界≤视口居中，>视口锁边界）──
step('clampCamera',
  `  function clampBalconyViewY() {
    const dprB = window.devicePixelRatio || 1;
    const vhB = cv.height / dprB;
    const visHB = vhB / visualScale;
    const gridHB = BALCONY_ROWS * STEP;
    if (gridHB <= visHB) viewY = gridHB / 2;  // 全可见 → 居中
    else viewY = Math.max(visHB / 2, Math.min(gridHB - visHB / 2, viewY));  // 贴边
  }`,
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
      const worldH = 44 * STEP;  // 36 带 + 8 呼吸边
      const visH = vhC / visualScale;
      if (worldH <= visH) viewY = worldH / 2;  // 全带可见 → 居中
      else viewY = Math.max(visH / 2, Math.min(worldH - visH / 2, viewY));  // 锁边界
      // 横向：右端回卷锚定（地标不丢），左端无限（卷轴往左展开）
      const c0 = 0.5 * STEP;
      const lo = c0 + (vwC * 0.7 - vwC / 2) / visualScale;
      if (viewX < lo) viewX = lo;
    }
  }`);

// ── 2. render：阳台/街道调用统一为 clampCamera ──
step('render统一',
  `    // 房间 viewY 每帧 clamp（缩放/缩小后任何路径不越界——防上下留白飞出）
    if (sceneMode === 'balcony') clampBalconyViewY();
    // 萤火巷：右端回卷锚定（地标在屏幕右 0.7 处停住），左端无限自由（卷轴往左展开）
    if (sceneMode === 'street') {
      const c0 = 0.5 * STEP;  // 地标中心世界坐标
      const lo = c0 + (vw * 0.7 - vw / 2) / visualScale;  // 回卷最右：地标在右 0.7
      if (viewX < lo) viewX = lo;
      // 无上限：向左自由拖动
      // viewY 呼吸边带（-22~21 行，40 行）：任何缩放不露白
      const visRows = vh / visualScale / STEP;
      if (visRows >= 40) viewY = 0;  // 全带可见 → 居中
      else viewY = Math.max((-22 * STEP) + (vh / (2 * visualScale)) - STEP / 2, Math.min((21 * STEP) - (vh / (2 * visualScale)) + STEP / 2, viewY));
    }`,
  `    // 相机自适应锁边（每帧兜底：世界≤视口居中，>视口锁边界——白边与漂移的根治）
    if (sceneMode === 'balcony' || sceneMode === 'street') clampCamera();`);

// ── 3. pan 阳台：clampCamera ──
step('pan阳台',
  `        const totalPX = BALCONY_COLS * STEP;
        viewX = ((viewX % totalPX) + totalPX) % totalPX;
        // 呼吸边动态锁：网格够大→贴边；网格全屏可见→居中
        clampBalconyViewY();`,
  `        const totalPX = BALCONY_COLS * STEP;
        viewX = ((viewX % totalPX) + totalPX) % totalPX;
        clampCamera();  // 自适应锁边（世界>视口可环视，≤视口居中）`);

// ── 4. pan 街道：clampCamera ──
step('pan街道',
  `      // 街道卷轴：方向翻转后 pan 反号（向左拖 → 内容左移 → 卷轴往左展开）
      viewX += dx / visualScale;
      viewY -= dy / visualScale;
      viewY = Math.max((-22 * STEP), Math.min(21 * STEP, viewY));  // 街道带 + 上下 4 行呼吸边
      requestViewport();
      render();
    },`,
  `      // 街道卷轴：方向翻转后 pan 反号（向左拖 → 内容左移 → 卷轴往左展开）
      viewX += dx / visualScale;
      viewY -= dy / visualScale;
      clampCamera();
      requestViewport();
      render();
    },`);

// ── 5. pullAnchor：移除内嵌 clamp（render 每帧 clampCamera 兜底）──
step('pullAnchor净化',
  `    viewX += (zoomAnchor.x - viewX) * pull;  // 视口拉向指向点世界点（收敛到屏幕中心）
    viewY += (zoomAnchor.y - viewY) * pull;
    if (sceneMode === 'balcony') {  // 房间：横向回绕 + 纵向 clamp（防上下飞出空白）
      const totalPX = BALCONY_COLS * STEP;
      viewX = ((viewX % totalPX) + totalPX) % totalPX;
      clampBalconyViewY();
    }
  }`,
  `    viewX += (zoomAnchor.x - viewX) * pull;  // 视口拉向指向点世界点（收敛到屏幕中心）
    viewY += (zoomAnchor.y - viewY) * pull;
    // 边界限制交给 render 每帧的 clampCamera（缩放动画与边界约束解耦）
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
console.log('CLAMPCAM OK (' + done.length + ')');
