// 语义骨架图生成器构建脚本：world.json + M4配置 注入模板 → live/语义骨架图生成器.html
// 用法: node training/_scripts/骨架图生成器构建.js
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../../');
const WS = path.resolve(__dirname, '../../../../');

const world = JSON.parse(fs.readFileSync(path.join(ROOT, 'live/assets/world.json'), 'utf8'));

// M4 内容配置(与 M4 页同源——改这里同步改 M4 页)
const M4CONF = {
  CELL_KM: 0.32,
  densities: { shopZone: 42, treeZone: 58, roadLamp: 14, wildTree: 8, wildScene: 3, nodeScene: 30, nodeChar: 16 },
  roads: { eastCross: 0.30, westCross: -0.68, halfW: 0.035 },
  zones: {
    '府城': { rS: 2.1, rC: 1.5, kind: 'shop' }, '迎泽核心': { rS: 2.3, rC: 1.7, kind: 'shop' },
    '小店新区': { rS: 2.4, rC: 1.5, kind: 'shop' }, '河西': { rS: 2.3, rC: 1.5, kind: 'shop' },
    '东山': { rS: 2.8, rC: 1.8, kind: 'tree' }, '西山': { rS: 3.0, rC: 1.8, kind: 'tree' }
  }
};

const tpl = `<!DOCTYPE html>
<html lang="zh">
<head>
<meta charset="UTF-8">
<title>如是 · 语义骨架图生成器</title>
<style>
* { margin:0; padding:0; box-sizing:border-box; }
body { background:#17150f; color:#c9b98a; font-family:"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif; padding:16px; }
h1 { font-size:15px; font-weight:600; letter-spacing:1px; margin-bottom:4px; }
p.sub { font-size:11px; color:#7a6f55; margin-bottom:12px; letter-spacing:1px; }
.bar { display:flex; gap:10px; align-items:center; margin-bottom:12px; flex-wrap:wrap; }
button { background:#3a3220; color:#e8c66a; border:1px solid #5a4c30; border-radius:6px; padding:7px 16px; font-size:12px; cursor:pointer; letter-spacing:1px; }
button.on { background:#5a4c30; }
#wrap { background:#0d0c09; border:1px solid #2c2618; border-radius:8px; padding:10px; width:max-content; max-width:100%; overflow:auto; }
canvas { display:block; border-radius:4px; }
</style>
</head>
<body>
<h1>如是 · 语义骨架图生成器（长卷英雄段 s 0.40–0.75）</h1>
<p class="sub">构图来自 world.json 实测数据 · 拿去喂 liblibAI 图生图 · 色块模式配低重绘 / 线稿模式配 ControlNet</p>
<div class="bar">
  <button id="mColor" class="on">色块模式</button>
  <button id="mLine">线稿模式</button>
  <button id="tLabel">标注: 关</button>
  <button id="exp">导出 PNG</button>
  <span id="dim" style="font-size:11px;color:#7a6f55"></span>
</div>
<div id="wrap"><canvas id="c"></canvas></div>
<script type="application/json" id="world-json">/*__WORLD__*/</script>
<script>
const WORLD = JSON.parse(document.getElementById('world-json').textContent);
const M4 = /*__M4CONF__*/;
const cv = document.getElementById('c'), ctx = cv.getContext('2d');

// ── 画面窗口: 英雄段(迎泽-茶馆-主市集一带) ──
const S0 = 0.40, S1 = 0.75;                 // 河站窗口(6.7km)
const C0 = -2.6, C1 = 3.4;                  // 离轴窗口(km): 河西工坊到府城迎泽腹地
const KM = WORLD.river.lengthKm;
const W = 2432, H = 2112;                   // 输出尺寸(~1.15:1)
cv.width = W; cv.height = H;
document.getElementById('dim').textContent = W + ' × ' + H;

const DY = WORLD.river.dyProfile;
function dyAt(s) {
  if (s <= DY[0][0]) return DY[0][1];
  for (let i = 1; i < DY.length; i++) if (s <= DY[i][0]) {
    const t = (s - DY[i-1][0]) / (DY[i][0] - DY[i-1][0] || 1e-9);
    return DY[i-1][1] + (DY[i][1] - DY[i-1][1]) * t;
  }
  return DY[DY.length-1][1];
}
const DY_MAX = Math.max(...DY.map(d => Math.abs(d[1]))) || 1;
function XY(s, cross) {                      // 世界 → 画布(东在上, 同长卷投影)
  const x = (s - S0) / (S1 - S0) * W;
  const dy = dyAt(s) / DY_MAX * H * 0.06;
  const yMid = H * ((0 - C0) / (C1 - C0));   // cross=0 的基线(河中线)
  const y = yMid + dy - cross / (C1 - C0) * H;
  return [x, y];
}
function hsh2(a, b) { let h = (Math.imul(a,374761393) + Math.imul(b,668265263))|0; h = Math.imul(h^(h>>>13),1274126177); return (h^(h>>>16))>>>0; }
function zoneField(s, cross) {
  for (const z of WORLD.zones) { const c = M4.zones[z.name]; if (!c) continue;
    const dx = (s - z.s) * KM / c.rS, dy = (cross - z.cross) / c.rC;
    if (dx*dx + dy*dy < 1) return { zone: z, cfg: c }; }
  return null;
}
function nearNode(s, cross) {
  for (const n of WORLD.nodes) { const dx = (s-n.s)*KM, dy = cross-n.cross; if (dx*dx+dy*dy < 0.42*0.42) return n; }
  return null;
}

let mode = 'color', labels = false;
const ZONE_WASH = { '府城':'#8a7050','迎泽核心':'#96704c','小店新区':'#6f8a5c','河西':'#5c6f8a','东山':'#4f7a64','西山':'#7a7a4f' };

function render() {
  ctx.clearRect(0, 0, W, H);
  const line = mode === 'line';
  // 0) 底
  ctx.fillStyle = line ? '#ffffff' : '#3a4432'; ctx.fillRect(0, 0, W, H);

  // 1) 旷野肌理(色块模式: 微噪点让绿地不死板; 线稿: 无)
  if (!line) { ctx.save(); for (let i = 0; i < 2600; i++) { const h = hsh2(i, 77); ctx.fillStyle = (h % 2) ? 'rgba(255,255,255,.02)' : 'rgba(0,0,0,.03)'; ctx.fillRect((h % W), ((h >>> 12) % H), 22, 22); } ctx.restore(); }

  // 2) 六区块气场(色块=平涂色斑 / 线稿=虚线边界)
  for (const z of WORLD.zones) {
    const c = M4.zones[z.name]; if (!c) continue;
    const [zx, zy] = XY(z.s, z.cross);
    const rX = c.rS / (S1 - S0) * W, rY = c.rC / (C1 - C0) * H;
    ctx.save(); ctx.translate(zx, zy); ctx.scale(1, rY / rX);
    ctx.beginPath(); ctx.arc(0, 0, rX, 0, Math.PI * 2);
    if (line) { ctx.setLineDash([14, 10]); ctx.strokeStyle = '#222'; ctx.lineWidth = 2; ctx.stroke(); }
    else { ctx.fillStyle = ZONE_WASH[z.name] + 'cc'; ctx.fill(); }
    ctx.restore();
  }

  // 3) 河道(实测中心线两侧各 0.18km)
  ctx.beginPath();
  for (let i = 0; i <= 90; i++) { const s = S0 + (S1 - S0) * i / 90; const [x, y] = XY(s, 0.18); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  for (let i = 90; i >= 0; i--) { const s = S0 + (S1 - S0) * i / 90; const [x, y] = XY(s, -0.18); ctx.lineTo(x, y); }
  ctx.closePath();
  if (line) { ctx.strokeStyle = '#111'; ctx.lineWidth = 3; ctx.stroke(); }
  else { ctx.fillStyle = '#4a6a74'; ctx.fill(); ctx.strokeStyle = '#7aa4ae'; ctx.lineWidth = 2; ctx.stroke(); }

  // 4) 滨河路 + 金点引路(路面窄带)
  function road(cross) { ctx.beginPath(); for (let i = 0; i <= 90; i++) { const s = S0 + (S1 - S0) * i / 90; const [x, y] = XY(s, cross); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    if (line) { ctx.strokeStyle = '#333'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]); ctx.stroke(); ctx.setLineDash([]); }
    else { ctx.strokeStyle = '#57493a'; ctx.lineWidth = Math.max(3, M4.roads.halfW * 2 / (C1 - C0) * H); ctx.stroke(); } }
  road(M4.roads.eastCross); road(M4.roads.westCross);
  for (const n of WORLD.nodes) {
    if (n.s < S0 - 0.05 || n.s > S1 + 0.05) continue;
    const rc = n.cross >= 0 ? M4.roads.eastCross : M4.roads.westCross;
    const stop = n.cross - Math.sign(n.cross) * 0.42;
    const [x1, y1] = XY(n.s, rc), [x2, y2] = XY(n.s, stop);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    if (line) { ctx.strokeStyle = '#333'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]); ctx.stroke(); ctx.setLineDash([]); }
    else { ctx.strokeStyle = '#57493a'; ctx.lineWidth = Math.max(2.5, M4.roads.halfW * 2 / (C1 - C0) * H); ctx.stroke(); }
  }

  // 5) 散布内容(店=矩形 / 树=圆 / 灯=点)——与 M4 页同一套确定性散布
  const step = M4.CELL_KM;
  for (let j = Math.ceil(C1 / step); j >= Math.floor(C0 / step); j--) {
    for (let i = Math.floor(S0 * KM / step); i <= Math.ceil(S1 * KM / step); i++) {
      const h0 = hsh2(i, j);
      const s = ((i + 0.5) * step + ((h0 % 1000) / 1000 - 0.5) * 0.7 * step) / KM;
      const cross = (j + 0.5) * step + (((h0 >>> 10) % 1000) / 1000 - 0.5) * 0.7 * step;
      if (s < S0 || s > S1 || cross < C0 || cross > C1) continue;
      if (cross > -0.45 && cross < 0.12) continue;
      const [x, y] = XY(s, cross); const px = step / (S1 - S0) * W;
      const h = h0 % 100;
      const onRoad = Math.abs(cross - M4.roads.eastCross) < step * 0.75 || Math.abs(cross - M4.roads.westCross) < step * 0.75;
      const nn = nearNode(s, cross); const f = zoneField(s, cross);
      let kind = null;
      if (nn) { if (h < 30) kind = 'scene'; else if (h < 46) kind = 'char'; }
      else if (onRoad && h < 14) kind = 'lamp';
      else if (f && f.cfg.kind === 'shop' && h < 42) kind = 'shop';
      else if (f && f.cfg.kind === 'tree' && h < 58) kind = 'tree';
      else if (!f) { if (h < 8) kind = 'tree'; else if (h < 11) kind = 'scene'; }
      if (!kind) continue;
      if (kind === 'shop') { const w2 = px * 1.5, h2 = px * 1.15;
        if (line) { ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.strokeRect(x - w2/2, y - h2, w2, h2); }
        else { ctx.fillStyle = '#9c8468'; ctx.fillRect(x - w2/2, y - h2, w2, h2); ctx.strokeStyle = '#6b563e'; ctx.lineWidth = 1; ctx.strokeRect(x - w2/2, y - h2, w2, h2); } }
      else if (kind === 'tree') { const r2 = px * 0.55;
        if (line) { ctx.strokeStyle = '#333'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y - r2, r2, 0, Math.PI*2); ctx.stroke(); }
        else { ctx.fillStyle = '#5a7a4a'; ctx.beginPath(); ctx.arc(x, y - r2, r2, 0, Math.PI*2); ctx.fill(); } }
      else if (kind === 'lamp') { const r2 = px * 0.22;
        if (line) { ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x, y - r2*2, r2, 0, Math.PI*2); ctx.fill(); }
        else { ctx.fillStyle = '#d8b46a'; ctx.beginPath(); ctx.arc(x, y - r2*2, r2, 0, Math.PI*2); ctx.fill(); } }
      else { const r2 = px * 0.3;
        if (line) { ctx.strokeStyle = '#555'; ctx.lineWidth = 1; ctx.strokeRect(x - r2, y - r2*2, r2*2, r2*2); }
        else { ctx.fillStyle = '#8a8070'; ctx.fillRect(x - r2, y - r2*2, r2*2, r2*2); } }
    }
  }

  // 6) 金点建筑群基底(大号矩形组) + 名称
  for (const n of WORLD.nodes) {
    if (n.s < S0 || n.s > S1) continue;
    const [x, y] = XY(n.s, n.cross); const px = step / (S1 - S0) * W;
    const bw = px * 3.2, bh = px * 2.3;
    if (line) { ctx.strokeStyle = '#000'; ctx.lineWidth = 3.5; ctx.strokeRect(x - bw/2, y - bh, bw, bh);
      ctx.beginPath(); ctx.moveTo(x - bw/2, y - bh); ctx.lineTo(x - bw/2 + bw*0.35, y - bh - px*0.5); ctx.lineTo(x - bw/2 + bw*0.65, y - bh - px*0.5); ctx.lineTo(x + bw/2, y - bh); ctx.stroke(); }
    else { ctx.fillStyle = '#b09468'; ctx.fillRect(x - bw/2, y - bh, bw, bh);
      ctx.fillStyle = '#c9a878'; ctx.beginPath(); ctx.moveTo(x - bw/2, y - bh); ctx.lineTo(x - bw/2 + bw*0.35, y - bh - px*0.5); ctx.lineTo(x - bw/2 + bw*0.65, y - bh - px*0.5); ctx.lineTo(x + bw/2, y - bh); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#7a5f3e'; ctx.lineWidth = 2; ctx.strokeRect(x - bw/2, y - bh, bw, bh); }
    if (labels) { ctx.fillStyle = line ? '#000' : '#ffe9ad'; ctx.font = 'bold ' + Math.round(px*0.8) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(n.name, x, y - bh - px*0.9); }
  }
  if (labels) { ctx.fillStyle = line ? '#666' : 'rgba(220,205,170,.6)'; ctx.font = Math.round(px0()*0.7) + 'px sans-serif'; ctx.textAlign = 'left';
    for (const z of WORLD.zones) { const [zx, zy] = XY(z.s, z.cross); ctx.fillText(z.name, zx + 20, zy); } }
  function px0() { return step / (S1 - S0) * W; }
}
document.getElementById('mColor').onclick = e => { mode = 'color'; e.target.classList.add('on'); document.getElementById('mLine').classList.remove('on'); render(); };
document.getElementById('mLine').onclick = e => { mode = 'line'; e.target.classList.add('on'); document.getElementById('mColor').classList.remove('on'); render(); };
document.getElementById('tLabel').onclick = e => { labels = !labels; e.target.textContent = '标注: ' + (labels ? '开' : '关'); render(); };
document.getElementById('exp').onclick = () => { const a = document.createElement('a'); a.download = '如是骨架-' + mode + (labels ? '-标注' : '') + '.png'; a.href = cv.toDataURL('image/png'); a.click(); };
render();
console.log('[骨架] 就绪 ' + W + 'x' + H + ' 窗口 s[' + S0 + ',' + S1 + '] cross[' + C0 + ',' + C1 + ']');
</script>
</body>
</html>`;

let out = tpl.replace('/*__WORLD__*/', () => JSON.stringify(world))
             .replace('/*__M4CONF__*/', () => JSON.stringify(M4CONF));
if (out.includes('/*__WORLD__*/') || out.includes('/*__M4CONF__*/')) { console.error('[FAIL] 占位符残留'); process.exit(1); }
const outPath = path.join(ROOT, 'live/语义骨架图生成器.html');
fs.writeFileSync(outPath, out);
// 语法校验
const scripts = [...out.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
new Function(scripts[scripts.length - 1]);
console.log('[OK] 已生成', outPath, (out.length / 1024).toFixed(1) + 'KB, 语法通过');
