// 街道呼吸边：地形限界 + 暗色边缘渲染 + viewY 呼吸边锁
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. terrainFor：街道带外（-18~17）→ 呼吸边 'edge'，不生成世界 ──
step('terrainFor.edge',
  `  function terrainFor(col, row) {
    if (col === 0 && row === 0) return 'landmark';  // 萤火巷地标`,
  `  function terrainFor(col, row) {
    if (row < -18 || row >= 18) return 'edge';  // 呼吸边：街道带外是暗色边缘，不生成世界（防飞出/世界外NPC）
    if (col === 0 && row === 0) return 'landmark';  // 萤火巷地标`);

// ── 2. 街道渲染：edge 暗色呼吸边（放在 eaves 分支前）──
step('render.edge',
  `      if (t === 'eaves') {
        ctx.fillStyle = 'rgba(138,186,138,0.12)'; round(ctx, x - sCELL/2 + 3, y - sCELL/2 + 3, sCELL - 6, sCELL - 6, 8); ctx.fill(); ctx.setLineDash([4, 3]); ctx.strokeStyle = 'rgba(138,186,138,0.7)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.setLineDash([]);`,
  `      if (t === 'edge') {
        // 呼吸边：街道带外的暗色边缘（上下两侧），任何缩放都不露底
        ctx.fillStyle = 'rgba(32,30,26,0.92)'; round(ctx, x - sCELL/2 + 2, y - sCELL/2 + 2, sCELL - 4, sCELL - 4, 5); ctx.fill();
        ctx.strokeStyle = 'rgba(20,18,14,0.55)'; ctx.lineWidth = 0.8; ctx.stroke();
        return;
      }
      if (t === 'eaves') {
        ctx.fillStyle = 'rgba(138,186,138,0.12)'; round(ctx, x - sCELL/2 + 3, y - sCELL/2 + 3, sCELL - 6, sCELL - 6, 8); ctx.fill(); ctx.setLineDash([4, 3]); ctx.strokeStyle = 'rgba(138,186,138,0.7)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.setLineDash([]);`);

// ── 3. render 里街道 viewY 呼吸边锁（每帧执行，拖拽/缩放都被锁）──
step('render.streetClamp',
  `    if (sceneMode === 'balcony') {
      ctx.fillStyle = '#f5f0e8'; ctx.fillRect(0, 0, vw, vh);`,
  `    // 街道呼吸边锁：视口中心永远落在街道带+呼吸边内（36 行 + 上下各 4 行 = 40 行）
    if (sceneMode === 'street') {
      const sGridH = 40 * STEP;
      const sVisH = (vh / visualScale);
      if (sGridH <= sVisH) viewY = sGridH / 2;  // 全可见 → 居中
      else viewY = Math.max(sVisH / 2, Math.min(sGridH - sVisH / 2, viewY));
    }
    if (sceneMode === 'balcony') {
      ctx.fillStyle = '#f5f0e8'; ctx.fillRect(0, 0, vw, vh);`);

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
console.log('STREET EDGE OK (' + done.length + ')');
