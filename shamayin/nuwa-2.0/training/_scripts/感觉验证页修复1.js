// 感觉验证页 bug 修复：①地图态淡入参数反了(rot=1时alpha=0→黑屏) ②长卷纵向滑动 ③地图态平移生效 ④杂散变量
const fs = require('fs');
const f = 'live/双形态地图-感觉验证页.html';
let s = fs.readFileSync(f, 'utf8');
let n = 0;
const rep = (old, neu) => {
  if (!s.includes(old)) { console.error('未命中: ' + old.slice(0, 60)); process.exit(1); }
  s = s.replace(old, neu); n++;
};

// 1) 声明 panY
rep("let s0 = 0.30, pxPerKm = 260;",
    "let s0 = 0.30, pxPerKm = 260, panY = 0;  // panY: 长卷纵向平移(像素)——上下滑动看两岸");

// 2) scrollXY 用动态河线
rep("  const riverY = vh * 0.618;                              // 黄金分割",
    "  const riverY = vh * 0.618 + panY;                        // 黄金分割 + 纵向平移");

// 3) renderScroll 用动态河线
rep("  const riverY = vh * 0.618;\n  // 1) 两岸绿地带",
    "  const riverY = vh * 0.618 + panY;  // 黄金分割 + 纵向平移\n  // 1) 两岸绿地带");

// 4) render() 交叉溶解重写(修复黑屏)
rep(`  ctx.fillStyle = '#12100c'; ctx.fillRect(0, 0, vw, vh);
  if (rot < 0.5) renderScroll(rot);   // 长卷为主(带旋转倾斜)
  else renderMap(1 - rot);            // 地图为主
  // 双形态叠加交叉溶解由两个渲染器内部用 rot 控制 alpha
  if (rot > 0 && rot < 1) {
    // 过渡帧: 两态都画, 按 rot 交叉溶解
    ctx.globalAlpha = Math.min(1, rot * 2);
    renderMap(0);
    ctx.globalAlpha = 1;
  }`,
`  ctx.fillStyle = '#12100c'; ctx.fillRect(0, 0, vw, vh);
  // 交叉溶解: 长卷 alpha=1-rot / 地图 alpha=rot
  // (修复 9-3 Casey 反馈"区划图一闪而过再黑了": 旧代码 rot>=0.5 时 fade=1-rot, rot=1 处归零→黑屏)
  renderScroll(rot);
  renderMap(rot);`);

// 5) 地图平移生效 + 缩放联动
rep("  return [vw/2 + x, vh/2 + y];",
    "  return [vw/2 + x + mapPanX, vh/2 + y + mapPanY];  // 地图态平移生效(9-3 反馈)");
rep("  mapScale = 1;",
    "  mapScale = Math.max(0.25, pxPerKm / 260);  // 地图随缩放轴联动");

// 6) 拖动: 长卷纵横向都有 + 地图平移带限位
rep(`  if (rot < 0.5) {
    s0 -= dx / (KM_PER_S * pxPerKm);
    s0 = Math.max(-0.04, Math.min(1.04, s0));  // 两端呼吸边(滑到头)
  } else { mapPanX += dx; mapPanY += dy; }`,
`  if (rot < 0.5) {
    s0 -= dx / (KM_PER_S * pxPerKm);
    s0 = Math.max(-0.04, Math.min(1.04, s0));  // 两端呼吸边(滑到头)
    panY += dy;                                 // 上下滑动看两岸(9-3 Casey 反馈)
    const E_MAX = 7, W_MAX = 6;                 // 内容纵深 km: 东 7 西 6(区块 cross 5.3 + 边距)
    const lo = Math.max(vh * 0.05, vh - W_MAX * pxPerKm) - vh * 0.618;
    const hi = Math.min(vh * 0.98, E_MAX * pxPerKm) - vh * 0.618;
    panY = lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, panY));
  } else {
    mapPanX = Math.max(-vw * 0.6, Math.min(vw * 0.6, mapPanX + dx));
    mapPanY = Math.max(-vh * 0.6, Math.min(vh * 0.6, mapPanY + dy));
  }`);

// 7) 杂散变量
rep("else if (mode === 1 && scrollW > vw * 1.35) { pull = 0; mode = 0; triggerRotation(0); }",
    "else if (mode === 1 && scrollW > vw * 1.35) { mode = 0; triggerRotation(0); }");

fs.writeFileSync(f, s, 'utf8');
console.log('OK ' + n + ' 处修复落盘');
// 语法复验
const m = s.match(/<script>([\s\S]*?)<\/script>/);
try { new Function(m[1]); console.log('OK 语法通过'); } catch (e) { console.error('FAIL: ' + e.message); process.exit(1); }
