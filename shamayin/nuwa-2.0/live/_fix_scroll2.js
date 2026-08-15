const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

step('terrain.edge',
  `  function terrainFor(col, row) {
    if (col === 0 && row === 0) return 'landmark';  // 萤火巷地标`,
  `  function terrainFor(col, row) {
    if (col < 0) return 'edge';  // 卷轴右端呼吸边：地标（col 0）右侧 4 格起
    if (col === 0 && row === 0) return 'landmark';  // 萤火巷地标（卷轴第一列·最右）`);

step('render.edge',
  `      if (t === 'eaves') {
        ctx.fillStyle = 'rgba(138,186,138,0.12)'; round(ctx, x - sCELL/2 + 3, y - sCELL/2 + 3, sCELL - 6, sCELL - 6, 8); ctx.fill(); ctx.setLineDash([4, 3]); ctx.strokeStyle = 'rgba(138,186,138,0.7)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.setLineDash([]);`,
  `      if (t === 'edge') {
        // 卷轴右端呼吸边：地标右侧的暗色边缘，任何缩放不露白
        ctx.fillStyle = 'rgba(32,30,26,0.92)'; round(ctx, x - sCELL/2 + 2, y - sCELL/2 + 2, sCELL - 4, sCELL - 4, 5); ctx.fill();
        ctx.strokeStyle = 'rgba(20,18,14,0.55)'; ctx.lineWidth = 0.8; ctx.stroke();
        return;
      }
      if (t === 'eaves') {
        ctx.fillStyle = 'rgba(138,186,138,0.12)'; round(ctx, x - sCELL/2 + 3, y - sCELL/2 + 3, sCELL - 6, sCELL - 6, 8); ctx.fill(); ctx.setLineDash([4, 3]); ctx.strokeStyle = 'rgba(138,186,138,0.7)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.setLineDash([]);`);

step('首进视角',
  `    if (sceneMode === 'street') { viewX = streetLastViewX !== null ? streetLastViewX : 0.5 * STEP; viewY = streetLastViewY !== null ? streetLastViewY : 0.5 * STEP; }`,
  `    if (sceneMode === 'street') {
      // 首次进入：地标（卷轴第一列）在屏幕右 1/4 处——从右往左拉开的第一幕
      viewX = streetLastViewX !== null ? streetLastViewX : (0.5 * STEP - (cv.width / (window.devicePixelRatio || 1)) * 0.25);
      viewY = streetLastViewY !== null ? streetLastViewY : 0.5 * STEP;
    }`);

step('右端clamp',
  `    // 房间 viewY 每帧 clamp（缩放/缩小后任何路径不越界——防上下留白飞出）
    if (sceneMode === 'balcony') clampBalconyViewY();`,
  `    // 房间 viewY 每帧 clamp（缩放/缩小后任何路径不越界——防上下留白飞出）
    if (sceneMode === 'balcony') clampBalconyViewY();
    // 萤火巷卷轴锁：视口右边缘不越过呼吸边右端（col -4）；左端无限（卷轴往左拉开）
    if (sceneMode === 'street') {
      const rightLimit = -3 * STEP + (vw / (2 * visualScale));
      if (viewX > rightLimit) viewX = rightLimit;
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
console.log('SCROLL OK (' + done.length + ')');
