// 批量更新过时测试断言 → 当前设计（clampCamera v2 + 横向自由 + CELL 解耦 + 无 lift）
const fs = require('fs');

// 1. _batch1_test：契约壁暗字号（内联写法）
let b = fs.readFileSync('_batch1_test.js', 'utf8');
b = b.replace("ok('契约壁暗字用 sCELL 比例', s.includes('const fsz = Math.max(6, sCELL * 0.13);') && s.includes(\"ctx.font = fsz + 'px sans-serif'\"));",
  "ok('契约壁暗字用 sCELL 比例（内联）', s.includes(\"ctx.font = Math.max(7, sCELL * 0.13) + 'px sans-serif'\"));");
fs.writeFileSync('_batch1_test.js', b);

// 2. _casey_test：横向自由 + 居中
let c = fs.readFileSync('_casey_test.js', 'utf8');
c = c.replace("ok('横向范围 [minX, minX+一屏]', s.includes('viewX = Math.max(minX, Math.min(minX + halfScreenW * 2, viewX));'));",
  "ok('街道横向完全自由', !s.includes('viewX = Math.max(minX, viewX);'));");
c = c.replace("ok('初始 viewX = 0.5STEP + halfW*0.3', s.includes('viewX = streetLastViewX !== null ? streetLastViewX : (0.5 * STEP + halfW * 0.3);'));",
  "ok('初始 viewX = 0.5STEP + halfW*0.0（居中）', s.includes('0.5 * STEP + halfW * 0.0'));");
fs.writeFileSync('_casey_test.js', c);

// 3. _lift_test：lift 机制已删除 → 断言无 lift + clampCamera 保证对称
let l = fs.readFileSync('_lift_test.js', 'utf8');
l = l.replace("ok('最小缩放 lift=30（上下各留 30 对称）', liftY(vh, STEP, minScale) === 30);", "");
l = l.replace("ok('放大时 lift 封顶 40', liftY(vh, STEP, 2) === 40);", "");
l = l.replace("ok('超出时 lift=0', liftY(vh, STEP, 3) === 0);", "");
l = l.replace("ok('渲染与点击用同一公式', renderSeg.includes('(vh - 24 * STEP * visualScale) * 0.5') && gcSeg.includes('(vh - 24 * STEP * visualS", 
  "ok('无 lift（垂直对称由 clampCamera 中心行保证）', !s.includes('liftY'));");
fs.writeFileSync('_lift_test.js', l);

// 4. _tristate_test：minVisual 新结构
let t = fs.readFileSync('_tristate_test.js', 'utf8');
t = t.replace("ok('getMinVisual 三态（细长屏判断）', s.includes(\"const ultra = vw / vh > 2;\"));",
  "ok('minVisual 三态（细长屏判断）', s.includes('const ultra = vw / vh > 2 || vw / vh < 0.5;'));");
t = t.replace("ok('常规全覆盖（max+溢出）', s.includes('return Math.max((vw + 2 * STEP) / worldW, (vh + 2 * STEP) / worldH);'));",
  "ok('常规全覆盖（max 精确无溢出）', s.includes('return Math.max(vw / worldW, vh / worldH);'));");
t = t.replace("ok('街道纵向填满', s.includes('return (vh + 2 * STEP) / (44 * STEP);'));",
  "ok('街道纵向填满', s.includes('return vh / (36 * STEP);'));");
fs.writeFileSync('_tristate_test.js', t);

// 5. _unifyv2_test：pullAnchor 新结构
let u = fs.readFileSync('_unifyv2_test.js', 'utf8');
u = u.replace("ok('pullAnchor 全场景 + wrap + viewY clamp', s.includes('if (!zoomAnchor) return;') && s.includes('横向回绕 + 纵向 clamp'));",
  "ok('pullAnchor 柔和 + 即时 clamp', s.includes('const pull = rate || 0.15;') && s.includes('clampCamera();'));");
fs.writeFileSync('_unifyv2_test.js', u);

// 6. _focuszoom_test：仅放大设锚（全场景）+ pull 0.15
let f = fs.readFileSync('_focuszoom_test.js', 'utf8');
f = f.replace("ok('仅街道设锚', s.includes(\"sceneMode === 'street' && ax !== null\"));",
  "ok('仅放大设锚（全场景）', s.includes('zoomAnchor = (dir > 0 && ax !== null && ax !== undefined)'));");
f = f.replace("ok('pullAnchor 增量拉近', s.includes('viewX += (wx - viewX) * pull'));",
  "ok('pullAnchor 增量拉近', s.includes('viewX += (zoomAnchor.x - viewX) * pull'));");
f = f.replace("ok('pull 与缩放速度同步', s.includes('Math.abs(targetScale - currentScale) * 0.6 + 0.06'));",
  "ok('pull 恒定 0.15 柔和', s.includes('const pull = rate || 0.15;'));");
f = f.replace("ok('房间不锚定（pull 里 sceneMode 检查）', s.includes(\"if (!zoomAnchor || sceneMode !== 'street') return;\"));",
  "ok('房间也锚定（阳台环视锚点回绕）', s.includes(\"if (sceneMode === 'balcony') {  // 房间环视：锚点回绕到有效范围\"));");
fs.writeFileSync('_focuszoom_test.js', f);
console.log('6 tests updated');
