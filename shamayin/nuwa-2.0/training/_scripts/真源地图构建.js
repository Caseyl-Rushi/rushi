// 真源地图构建脚本: OSM 实测数据 → 紧凑结构注入模板 → live/真源地图.html
// 数据: training/_data/osm-raw.json (Overpass, ODbL) — 自然属性+用途地块+主次干道, 全部真实
// 用法: node training/_scripts/真源地图构建.js
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../../');

const osm = JSON.parse(fs.readFileSync(path.join(ROOT, 'training/_data/osm-raw.json'), 'utf8'));
const world = JSON.parse(fs.readFileSync(path.join(ROOT, 'live/assets/world.json'), 'utf8'));

// ── 1. 解析: node id → 坐标; 分类 tagged ways ──
const nodeById = new Map();
for (const el of osm.elements) if (el.type === 'node') nodeById.set(el.id, [el.lon, el.lat]);

function kindOf(t) {
  if (t.natural === 'water' || t.waterway === 'riverbank') return 'water';
  if (t.leisure === 'park') return 'park';
  if (t.natural === 'wood' || t.landuse === 'forest') return 'forest';
  if (t.landuse === 'farmland') return 'farmland';
  if (t.landuse === 'orchard') return 'orchard';
  if (t.landuse === 'grass' || t.landuse === 'green') return 'grass';
  if (t.landuse === 'cemetery') return 'cemetery';
  if (t.landuse === 'residential') return 'residential';
  if (t.landuse === 'commercial' || t.landuse === 'retail') return 'commercial';
  if (t.landuse === 'industrial') return 'industrial';
  return null;
}
const polys = [], roads = [];
for (const el of osm.elements) {
  if (el.type !== 'way' || !el.tags) continue;
  const pts = (el.nodes || []).map(id => nodeById.get(id)).filter(Boolean).map(p => [Math.round(p[0] * 1e5) / 1e5, Math.round(p[1] * 1e5) / 1e5]);
  if (pts.length < 2) continue;
  const t = el.tags;
  if (t.highway) {
    if (pts.length >= 2) roads.push({ k: t.highway, pts });
    continue;
  }
  const k = kindOf(t);
  if (k && pts.length >= 3) polys.push({ k, pts });
}
console.log('[OK] 解析: 地块 ' + polys.length + ' 个, 道路 ' + roads.length + ' 条');
const cnt = {}; polys.forEach(p => cnt[p.k] = (cnt[p.k] || 0) + 1);
console.log('[OK] 地块分类:', JSON.stringify(cnt));

// ── 2. 模板 ──
const tpl = `<!DOCTYPE html>
<html lang="zh">
<head>
<meta charset="UTF-8">
<title>如是 · 真源地图</title>
<style>
* { margin:0; padding:0; box-sizing:border-box; }
body { background:#17150f; color:#c9b98a; font-family:"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif; padding:16px; }
h1 { font-size:15px; font-weight:600; letter-spacing:1px; margin-bottom:4px; }
p.sub { font-size:11px; color:#7a6f55; margin-bottom:12px; letter-spacing:1px; }
.bar { display:flex; gap:8px; align-items:center; margin-bottom:12px; flex-wrap:wrap; }
button { background:#3a3220; color:#e8c66a; border:1px solid #5a4c30; border-radius:6px; padding:7px 14px; font-size:12px; cursor:pointer; letter-spacing:1px; }
button.on { background:#5a4c30; }
#wrap { background:#0d0c09; border:1px solid #2c2618; border-radius:8px; padding:10px; width:max-content; max-width:100%; overflow:auto; }
canvas { display:block; border-radius:4px; }
span.dim { font-size:11px; color:#7a6f55; }
</style>
</head>
<body>
<h1>如是 · 真源地图（OSM 实测 · 自然属性 + 用途地块 + 主次干道）</h1>
<p class="sub">全部真实地理数据 · 给 liblibAI 图生图当骨架 · 滚轮缩放/拖动平移 · 随时导出当前视野</p>
<div class="bar">
  <button id="mColor" class="on">色块模式</button>
  <button id="mLine">线稿模式</button>
  <button id="tSem" class="on">如是语义层: 开</button>
  <button id="wAll">全域</button>
  <button id="wCity">城区</button>
  <button id="wHero">汾河英雄段</button>
  <button id="exp">导出 PNG</button>
  <span class="dim" id="dim"></span>
</div>
<div id="wrap"><canvas id="c"></canvas></div>
<script type="application/json" id="geodata">/*__GEODATA__*/</script>
<script type="application/json" id="world-json">/*__WORLD__*/</script>
<script>
const G = JSON.parse(document.getElementById('geodata').textContent);
const WORLD = JSON.parse(document.getElementById('world-json').textContent);
const cv = document.getElementById('c'), ctx = cv.getContext('2d');

// ── 视野(经纬度窗) + 自由缩放平移 ──
const WINDOWS = {
  all:  { name: '全域',       box: [112.40, 37.74, 112.67, 37.97] },
  city: { name: '城区',       box: [112.48, 37.80, 112.62, 37.92] },
  hero: { name: '汾河英雄段', box: [112.50, 37.825, 112.575, 37.875] }
};
let view = { x0: 112.40, y0: 37.74, x1: 112.67, y1: 37.97 };
let mode = 'color', sem = true;
const W = 2048;
function resize() {
  const ar = (view.x1 - view.x0) / (view.y1 - view.y0);
  cv.width = W; cv.height = Math.round(W / ar);
  document.getElementById('dim').textContent = '视野 ' + (view.x1-view.x0).toFixed(3) + '° × ' + (view.y1-view.y0).toFixed(3) + '° · ' + cv.width + '×' + cv.height;
}
function XY(lng, lat) {   // 经纬度 → 画布(上北下南)
  return [ (lng - view.x0) / (view.x1 - view.x0) * cv.width,
           (view.y1 - lat) / (view.y1 - view.y0) * cv.height ];
}
function inView(pts) {    // 粗裁: 任一点在视野内(放宽 10%)
  const mx = (view.x1 - view.x0) * 0.1, my = (view.y1 - view.y0) * 0.1;
  return pts.some(p => p[0] > view.x0 - mx && p[0] < view.x1 + mx && p[1] > view.y0 - my && p[1] < view.y1 + my);
}

// ── 配色: 制图风·哑光 ──
const POLY_C = {
  water: '#4a6a74', residential: '#8a7a62', commercial: '#96705c', industrial: '#6a6a72',
  forest: '#4f7050', wood: '#4f7050', park: '#567a5e', grass: '#5f7a58',
  farmland: '#7a8055', orchard: '#7a8055', cemetery: '#6a7060'
};
const ROAD_C = { primary: '#6b5f4a', secondary: '#5f5748', trunk: '#6b5f4a' };

function path(pts) {
  ctx.beginPath();
  pts.forEach((p, i) => { const [x, y] = XY(p[0], p[1]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
}
function render() {
  resize();
  const line = mode === 'line';
  ctx.fillStyle = line ? '#ffffff' : '#3f4a38'; ctx.fillRect(0, 0, cv.width, cv.height);

  // 1) 地块(面积降序画, 大块垫底)
  const order = ['farmland', 'orchard', 'grass', 'cemetery', 'forest', 'park', 'residential', 'industrial', 'commercial', 'water'];
  const byKind = {}; polys: for (const p of G.polys) { (byKind[p.k] || (byKind[p.k] = [])).push(p); }
  for (const k of order) {
    const list = (byKind[k] || []).sort((a, b) => polyArea(b) - polyArea(a));
    for (const p of list) {
      if (!inView(p.pts)) continue;
      path(p.pts); ctx.closePath();
      if (line) { if (k === 'water' || k === 'residential' || k === 'commercial') { ctx.strokeStyle = k === 'water' ? '#111' : '#555'; ctx.lineWidth = k === 'water' ? 2.5 : 1.2; ctx.stroke(); } }
      else { ctx.fillStyle = POLY_C[k] || '#777'; ctx.fill(); }
    }
  }
  // 2) 道路(先粗后细: primary 在上)
  for (const r of G.roads) {
    if (!inView(r.pts)) continue;
    path(r.pts);
    const wpx = Math.max(0.8, (view.x1 - view.x0) * (r.k === 'primary' ? 90000 : 140000) / 5400);
    if (line) { ctx.strokeStyle = r.k === 'primary' ? '#222' : '#999'; ctx.lineWidth = r.k === 'primary' ? 2 : 1; ctx.stroke(); }
    else { ctx.strokeStyle = ROAD_C[r.k] || '#5f5748'; ctx.lineWidth = wpx; ctx.stroke(); }
  }
  // 3) 汾河中心线强调(world.json 实测段)
  if (!line) { path(WORLD.river.centerline); ctx.strokeStyle = '#5d8894'; ctx.lineWidth = Math.max(1.5, (view.x1-view.x0)*70000/5400); ctx.stroke(); }

  // 4) 如是语义层(区块圈+金点+标注)——可关
  if (sem) {
    const s2g = s => { const i = Math.round(s * (WORLD.river.centerline.length - 1)); return WORLD.river.centerline[i]; };
    const kx = Math.cos(37.86 * Math.PI / 180);
    for (const z of WORLD.zones) {
      const rp = s2g(z.s); const [zx, zy] = XY(rp[0] + z.cross / 111 / kx, rp[1]);
      ctx.setLineDash([10, 8]); ctx.strokeStyle = line ? '#000' : 'rgba(232,198,106,.55)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(zx, zy, 30, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = line ? '#000' : 'rgba(232,198,106,.8)'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(z.name, zx, zy - 38);
    }
    for (const n of WORLD.nodes) {
      const rp = s2g(n.s); const [nx, ny] = XY(rp[0] + n.cross / 111 / kx, rp[1]);
      ctx.fillStyle = line ? '#000' : '#ffd76e';
      ctx.beginPath(); ctx.arc(nx, ny, 5, 0, Math.PI * 2); ctx.fill();
      if (line || true) { ctx.fillStyle = line ? '#000' : '#ffe9ad'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(n.name, nx, ny - 10); }
    }
  }
}
function polyArea(p) { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; } return Math.abs(a / 2); }

// ── 交互: 缩放(滚轮, 以鼠标为中心) + 平移(拖动) ──
let drag = null;
cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => {
  if (!drag) return;
  const kx = (view.x1 - view.x0) / cv.width, ky = (view.y1 - view.y0) / cv.height;
  view.x0 -= (e.clientX - drag.x) * kx; view.x1 -= (e.clientX - drag.x) * kx;
  view.y0 += (e.clientY - drag.y) * ky; view.y1 += (e.clientY - drag.y) * ky;
  drag = { x: e.clientX, y: e.clientY }; render();
});
cv.addEventListener('pointerup', () => drag = null);
cv.addEventListener('wheel', e => {
  e.preventDefault();
  const rc = cv.getBoundingClientRect();
  const mx = (e.clientX - rc.left) / rc.width, my = (e.clientY - rc.top) / rc.height;
  const cx = view.x0 + (view.x1 - view.x0) * mx, cy = view.y0 + (view.y1 - view.y0) * my;
  const k = e.deltaY < 0 ? 0.8 : 1.25;
  const wx = (view.x1 - view.x0) * k / 2, wy = (view.y1 - view.y0) * k / 2;
  view = { x0: cx - wx, y0: cy - wy, x1: cx + wx, y1: cy + wy };
  render();
}, { passive: false });

document.getElementById('mColor').onclick = e => { mode = 'color'; e.target.classList.add('on'); document.getElementById('mLine').classList.remove('on'); render(); };
document.getElementById('mLine').onclick = e => { mode = 'line'; e.target.classList.add('on'); document.getElementById('mColor').classList.remove('on'); render(); };
document.getElementById('tSem').onclick = e => { sem = !sem; e.target.textContent = '如是语义层: ' + (sem ? '开' : '关'); e.target.classList.toggle('on', sem); render(); };
for (const [id, w] of Object.entries(WINDOWS)) {
  document.getElementById('w' + id.charAt(0).toUpperCase() + id.slice(1)).onclick = () => { view = { x0: w.box[0], y0: w.box[1], x1: w.box[2], y1: w.box[3] }; render(); };
}
document.getElementById('exp').onclick = () => { const a = document.createElement('a'); a.download = '真源地图-' + mode + '.png'; a.href = cv.toDataURL('image/png'); a.click(); };
render();
console.log('[真源] 就绪: 地块 ' + G.polys.length + ' / 道路 ' + G.roads.length);
</script>
</body>
</html>`;

// ── 3. 注入 + 校验 ──
const geodata = { polys, roads };
let out = tpl.replace('/*__GEODATA__*/', () => JSON.stringify(geodata))
             .replace('/*__WORLD__*/', () => JSON.stringify(world));
if (out.includes('/*__GEODATA__*/') || out.includes('/*__WORLD__*/')) { console.error('[FAIL] 占位符残留'); process.exit(1); }
const scripts = [...out.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
new Function(scripts[scripts.length - 1]);   // 语法
const outPath = path.join(ROOT, 'live/真源地图.html');
fs.writeFileSync(outPath, out);
console.log('[OK] 已生成', outPath, (out.length / 1024 / 1024).toFixed(2) + 'MB, 语法通过');
