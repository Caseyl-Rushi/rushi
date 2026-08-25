// Casey 优化：街道横向全自由·初始地标居中·pullAnchor 即时 clamp·柔和速度
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. clampCamera 街道：移除横向约束（横向自由探索）──
step('横向自由',
  `      // 横向：地标（col 0）不能超出屏幕右侧（viewX ≥ 地标中心），向左无限
      const minX = 0.5 * STEP;
      viewX = Math.max(minX, viewX);
    }`,
  `      // 横向：完全自由（街道无限延伸，地标只是参考点不是边界——用户有权拖出视野探索左侧）
    }`);

// ── 2. 初始 viewX：地标居中（halfW*0.0）──
step('初始居中',
  `      viewX = streetLastViewX !== null ? streetLastViewX : (0.5 * STEP + halfW * 0.25);  // 地标在屏幕右 1/4 处`,
  `      viewX = streetLastViewX !== null ? streetLastViewX : (0.5 * STEP + halfW * 0.0);  // 地标居中（更平衡的初始视角）`);

// ── 3. pullAnchor：末尾即时 clamp + 速度 0.15 ──
step('pullAnchor优化',
  `  function pullAnchor(rate) {
    if (!zoomAnchor) return;
    const pull = rate || 0.2;  // 恒定速度：每帧拉近 20% 剩余距离（均匀平滑，无衰减跳变）
    viewX += (zoomAnchor.x - viewX) * pull;  // 视口拉向指向点世界点（收敛到屏幕中心）
    viewY += (zoomAnchor.y - viewY) * pull;
    // 边界限制交给 render 每帧的 clampCamera（缩放动画与边界约束解耦）
  }`,
  `  function pullAnchor(rate) {
    if (!zoomAnchor) return;
    const pull = rate || 0.15;  // 恒定速度：每帧拉近 15%（更柔和，无突兀感）
    viewX += (zoomAnchor.x - viewX) * pull;  // 视口拉向指向点世界点（收敛到屏幕中心）
    viewY += (zoomAnchor.y - viewY) * pull;
    clampCamera();  // 立即应用边界约束（防中间帧越界；横向自由不受影响）
  }`);

// ── 4. settleAnchor：0.3 → 0.2 ──
step('settle柔和',
  `    pullAnchor(0.3);  // 归位阶段更快，几帧内收敛`,
  `    pullAnchor(0.2);  // 归位更柔和，不突兀`);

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
console.log('OPTIMIZE OK (' + done.length + ')');
