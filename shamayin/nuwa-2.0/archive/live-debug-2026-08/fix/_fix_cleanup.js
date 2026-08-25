const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. 抽 clampBalconyViewY 函数（pullAnchor 用）──
step('抽函数',
  `  function pullAnchor(rate) {
    if (!zoomAnchor) return;
    const pull = rate || 0.2;  // 恒定速度：每帧拉近 20% 剩余距离（均匀平滑，无衰减跳变）
    viewX += (zoomAnchor.x - viewX) * pull;  // 视口拉向指向点世界点（收敛到屏幕中心）
    viewY += (zoomAnchor.y - viewY) * pull;
    if (sceneMode === 'balcony') {  // 房间：横向回绕 + 纵向 clamp（防上下飞出空白）
      const totalPX = BALCONY_COLS * STEP;
      viewX = ((viewX % totalPX) + totalPX) % totalPX;
      const dprB = window.devicePixelRatio || 1;
      const vhB = cv.height / dprB;
      const visHB = vhB / visualScale;
      const gridHB = BALCONY_ROWS * STEP;
      if (gridHB <= visHB) viewY = gridHB / 2;  // 全可见 → 居中
      else viewY = Math.max(visHB / 2, Math.min(gridHB - visHB / 2, viewY));  // 贴边
    }
  }`,
  `  // 房间 viewY clamp（单一实现：pan / pullAnchor / render 共用，防未来改两处）
  function clampBalconyViewY() {
    const dprB = window.devicePixelRatio || 1;
    const vhB = cv.height / dprB;
    const visHB = vhB / visualScale;
    const gridHB = BALCONY_ROWS * STEP;
    if (gridHB <= visHB) viewY = gridHB / 2;  // 全可见 → 居中
    else viewY = Math.max(visHB / 2, Math.min(gridHB - visHB / 2, viewY));  // 贴边
  }
  function pullAnchor(rate) {
    if (!zoomAnchor) return;
    const pull = rate || 0.2;  // 恒定速度：每帧拉近 20% 剩余距离（均匀平滑，无衰减跳变）
    viewX += (zoomAnchor.x - viewX) * pull;  // 视口拉向指向点世界点（收敛到屏幕中心）
    viewY += (zoomAnchor.y - viewY) * pull;
    if (sceneMode === 'balcony') {  // 房间：横向回绕 + 纵向 clamp（防上下飞出空白）
      const totalPX = BALCONY_COLS * STEP;
      viewX = ((viewX % totalPX) + totalPX) % totalPX;
      clampBalconyViewY();
    }
  }`);

// ── 2. render 里的房间 clamp 也用统一函数 ──
step('render复用',
  `    // 房间 viewY 每帧 clamp（缩放/缩小后任何路径不越界——防上下留白飞出）
    if (sceneMode === 'balcony') {
      const dprB = window.devicePixelRatio || 1;
      const vhB = cv.height / dprB;
      const visHB = vhB / visualScale;
      const gridHB = BALCONY_ROWS * STEP;
      if (gridHB <= visHB) viewY = gridHB / 2;  // 全可见 → 居中
      else viewY = Math.max(visHB / 2, Math.min(gridHB - visHB / 2, viewY));  // 贴边
    }`,
  `    // 房间 viewY 每帧 clamp（缩放/缩小后任何路径不越界——防上下留白飞出）
    if (sceneMode === 'balcony') clampBalconyViewY();`);

// ── 3. pan 里的 balcony clamp 也复用（查是否存在）──
step('pan复用',
  `          const visH = vh / visualScale;
          const gridH = 24 * STEP;
          if (gridH < visH) { viewY = gridH / 2; }
          else { viewY = Math.max(visH / 2, Math.min(gridH - visH / 2, viewY)); }`,
  `          clampBalconyViewY();`);

// ── 4. checkSceneSwitch：离开阳台清理动画循环（防空转 CPU）──
step('切换清理',
  `    if (sceneMode === 'balcony' && prev === 'street') {
      // 离开街道前保存位置（再进萤火巷时视线停留原地，不回中心）
      streetLastViewX = viewX; streetLastViewY = viewY;`,
  `    // 离开阳台：停止契约壁持续渲染循环（防空转）+ 清通道（下次进入重新生成）
    if (sceneMode !== 'balcony' && prev === 'balcony') {
      if (contractAnimId) { cancelAnimationFrame(contractAnimId); contractAnimId = null; }
      contractZones = null;
    }
    if (sceneMode === 'balcony' && prev === 'street') {
      // 离开街道前保存位置（再进萤火巷时视线停留原地，不回中心）
      streetLastViewX = viewX; streetLastViewY = viewY;`);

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
console.log('CLEANUP OK (' + done.length + ')');
