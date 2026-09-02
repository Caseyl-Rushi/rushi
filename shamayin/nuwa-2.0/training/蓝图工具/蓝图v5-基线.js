// 蓝图 v5 · 基线（可变河宽版 2026-09-02 13:30）
// Casey 语义：两个水库（上游）+ 山区河道细 + 市区河道宽 + 变宽渐变（不做任何演绎，宽度全部来自剖面数据）
const fs = require('fs');
const { PNG } = require('pngjs');

const b = JSON.parse(fs.readFileSync('A:/如是AI/.openclaw/tmp/taiyuan-boundary.json', 'utf8'));
const coords = b.coords;

let minLng = 999, maxLng = -999, minLat = 999, maxLat = -999;
for (const [lng, lat] of coords) { if (lng < minLng) minLng = lng; if (lng > maxLng) maxLng = lng; if (lat < minLat) minLat = lat; if (lat > maxLat) maxLat = lat; }
const midLat = (minLat + maxLat) / 2, kx = Math.cos(midLat * Math.PI / 180);
const spanX = (maxLng - minLng) * kx, spanY = (maxLat - minLat);
const CANW = 3600, CANH = 2400, mapW = CANW * 0.60, mapH = CANH * 0.88;
const scale = Math.min(mapW / spanX, mapH / spanY);
const offX = 140, offY = (CANH - spanY * scale) / 2;
const P = ([lng, lat]) => [offX + (lng - minLng) * kx * scale, offY + (maxLat - lat) * scale];

function inCity(pt) {
  let inside = false;
  for (let i = 0, j = coords.length - 1; i < coords.length; j = i++) {
    const xi = coords[i][0], yi = coords[i][1], xj = coords[j][0], yj = coords[j][1];
    if (((yi > pt[1]) !== (yj > pt[1])) && (pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}
function cityEdge(from, toward) {
  const L = Math.hypot(toward[0] - from[0], toward[1] - from[1]);
  const dx = (toward[0] - from[0]) / L, dy = (toward[1] - from[1]) / L;
  let last = from.slice();
  for (let t = 0.004; t < 0.6; t += 0.004) {
    const q = [from[0] + dx * t, from[1] + dy * t];
    if (!inCity(q)) break;
    last = q;
  }
  return last;
}
function rdp(pts, eps) {
  if (pts.length < 3) return pts.slice();
  let dmax = 0, idx = 0;
  const a = pts[0], e = pts[pts.length - 1];
  for (let i = 1; i < pts.length - 1; i++) {
    const dx = e[0] - a[0], dy = e[1] - a[1], L = Math.hypot(dx, dy) || 1e-9;
    const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + e[0] * a[1] - e[1] * a[0]) / L;
    if (d > dmax) { dmax = d; idx = i; }
  }
  if (dmax > eps) return rdp(pts.slice(0, idx + 1), eps).slice(0, -1).concat(rdp(pts.slice(idx), eps));
  return [a, e];
}
function rdpRing(pts, eps) {
  let k = 1, dmax = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]); if (d > dmax) { dmax = d; k = i; } }
  return rdp(pts.slice(0, k + 1), eps).slice(0, -1).concat(rdp(pts.slice(k).concat([pts[0]]), eps).slice(0, -1));
}
function chaikin(pts, it, closed) {
  for (let t = 0; t < it; t++) {
    const out = [], n = pts.length;
    if (closed) {
      for (let i = 0; i < n; i++) {
        const a = pts[i], c = pts[(i + 1) % n];
        out.push([a[0] * 0.75 + c[0] * 0.25, a[1] * 0.75 + c[1] * 0.25], [a[0] * 0.25 + c[0] * 0.75, a[1] * 0.25 + c[1] * 0.75]);
      }
    } else {
      out.push(pts[0]);
      for (let i = 0; i < n - 1; i++) {
        const a = pts[i], c = pts[i + 1];
        out.push([a[0] * 0.75 + c[0] * 0.25, a[1] * 0.75 + c[1] * 0.25], [a[0] * 0.25 + c[0] * 0.75, a[1] * 0.25 + c[1] * 0.75]);
      }
      out.push(pts[n - 1]);
    }
    pts = out;
  }
  return pts;
}
function resample(pts, n) {
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = L[L.length - 1], out = [];
  for (let k = 0; k < n; k++) {
    const target = total * k / (n - 1);
    let i = L.findIndex(v => v >= target); if (i < 1) i = 1;
    const t = (target - L[i - 1]) / ((L[i] - L[i - 1]) || 1e-9);
    out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]);
  }
  return out;
}
function chain(segs) {
  const pool = segs.slice();
  pool.sort((a, c) => c.length - a.length);
  const line = pool.shift().map(p => p.slice());
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 30;
  let grew = true;
  while (grew && pool.length) {
    grew = false;
    for (let i = 0; i < pool.length; i++) {
      const s = pool[i], h = s[0], t = s[s.length - 1], head = line[0], tail = line[line.length - 1];
      if (near(tail, h)) { line.push(...s.slice(1)); pool.splice(i, 1); grew = true; break; }
      if (near(tail, t)) { line.push(...s.slice().reverse().slice(1)); pool.splice(i, 1); grew = true; break; }
      if (near(head, t)) { line.unshift(...s.slice(0, -1)); pool.splice(i, 1); grew = true; break; }
      if (near(head, h)) { line.unshift(...s.slice().reverse().slice(0, -1)); pool.splice(i, 1); grew = true; break; }
    }
  }
  return line;
}

// ============ 市界轮廓 ============
const coarse = [];
for (let i = 0; i < coords.length; i += 4) coarse.push(P(coords[i]));
const poly0 = rdpRing(coarse, Math.min(CANW, CANH) * 0.012);
const poly = chaikin(poly0.concat([poly0[0]]), 2, true);

// ============ 汾河中心线（自然走向） ============
const fenSrc = JSON.parse(fs.readFileSync('A:/如是AI/.openclaw/tmp/fenhe.json', 'utf8'));
const invP = (px, py) => [minLng + (px - offX) / (kx * scale), maxLat - (py - offY) / scale];
const NW_END = cityEdge([112.057, 37.961], [111.70, 38.18]);
const SE_END = cityEdge([112.404, 37.634], [112.385, 37.42]);
const fenLine = chain(fenSrc.map(s => s.pts.map(P)));
const fenGeo = [NW_END, [111.95, 38.03], ...fenLine.map(p => invP(p[0], p[1])), [112.404, 37.634], [112.39, 37.55], SE_END];
const fenPix = fenGeo.map(P);

// ============ Casey 宽度方案：两个水库 + 变宽河道 ============
const plan = JSON.parse(fs.readFileSync('A:/如是AI/.openclaw/tmp/河宽方案.json', 'utf8'));
const { reservoirs, widthMap } = plan;

// 河道变宽渲染：沿中心线取细密点，每点按 y 查宽度（渐变插值），生成左右轮廓 → 填充
const dense = resample(fenPix, 240);
const wAt = y => {
  const ys = Object.keys(widthMap).map(Number).sort((a, b) => a - b);
  if (y <= ys[0]) return widthMap[ys[0]];
  if (y >= ys[ys.length - 1]) return widthMap[ys[ys.length - 1]];
  for (let i = 1; i < ys.length; i++) {
    if (y <= ys[i]) {
      const t = (y - ys[i - 1]) / (ys[i] - ys[i - 1]);
      return widthMap[ys[i - 1]] + (widthMap[ys[i]] - widthMap[ys[i - 1]]) * t;
    }
  }
  return widthMap[ys[ys.length - 1]];
};
const leftEdge = [], rightEdge = [];
for (const [x, y] of dense) {
  const w = wAt(y);
  // 法向（用相邻点方向）
  const idx = dense.findIndex(p => p[0] === x && p[1] === y);
  const nxt = dense[Math.min(idx + 1, dense.length - 1)], prv = dense[Math.max(idx - 1, 0)];
  const dx = nxt[0] - prv[0], dy = nxt[1] - prv[1], L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L, ny = dx / L;
  leftEdge.push([x + nx * w / 2, y + ny * w / 2]);
  rightEdge.push([x - nx * w / 2, y - ny * w / 2]);
}
const riverRing = chaikin(leftEdge.concat(rightEdge.reverse()), 2, true);
console.log('河道 = 变宽河带（宽度剖面驱动） + 水库', reservoirs.length, '个');

// ============ HTML ============
const html = `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8"><title>萤火巷蓝图 v5 · 基线：行政区划+汾河（变宽）</title>
<style>
body{margin:0;background:#14120e;color:#e8e4d8;font-family:"Microsoft YaHei",sans-serif}
#bar{position:fixed;top:0;left:0;right:0;padding:10px 18px;background:rgba(20,18,14,.94);border-bottom:1px solid #3a352c;font-size:14px;z-index:9}
#bar b{color:#d8b878}
#wrap{padding:56px 0 24px;overflow:auto}
canvas{display:block;cursor:zoom-in}
#zoom{display:none;position:fixed;inset:0;background:rgba(0,0,0,.94);z-index:99;overflow:auto;cursor:zoom-out}
#zoom canvas{margin:20px auto;cursor:zoom-out}
</style></head><body>
<div id="bar"><b>萤火巷蓝图 v5 · 基线</b>：行政区划 + 汾河（两个水库 + 山区细 + 市区宽·你的宽度剖面）｜ 点击图放大</div>
<div id="wrap"><canvas id="cv" width="${CANW}" height="${CANH}"></canvas></div>
<div id="zoom"><canvas id="big"></canvas></div>
<script>
const poly = ${JSON.stringify(poly)};
const riverRing = ${JSON.stringify(riverRing)};
const fenPix = ${JSON.stringify(resample(fenPix, 80))};
const reservoirs = ${JSON.stringify(reservoirs)};
const CANW=${CANW}, CANH=${CANH};
function smoothPath(c, pts, closed){
  if (closed){
    const n = pts.length;
    c.beginPath();
    c.moveTo((pts[0][0]+pts[n-1][0])/2, (pts[0][1]+pts[n-1][1])/2);
    for (let i=0;i<n;i++){ const p=pts[i], q=pts[(i+1)%n]; c.quadraticCurveTo(p[0],p[1],(p[0]+q[0])/2,(p[1]+q[1])/2); }
    c.closePath();
  } else {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i=1;i<pts.length-1;i++){ const p=pts[i], q=pts[i+1]; c.quadraticCurveTo(p[0],p[1],(p[0]+q[0])/2,(p[1]+q[1])/2); }
    c.lineTo(pts[pts.length-1][0], pts[pts.length-1][1]);
  }
}
function draw(cv, sf){
  const c = cv.getContext('2d');
  c.fillStyle = '#14120e'; c.fillRect(0,0,cv.width,cv.height);
  c.strokeStyle='rgba(232,228,216,.022)'; c.lineWidth=1;
  for(let x=0;x<cv.width;x+=90){c.beginPath();c.moveTo(x,0);c.lineTo(x,cv.height);c.stroke();}
  for(let y=0;y<cv.height;y+=90){c.beginPath();c.moveTo(0,y);c.lineTo(cv.width,y);c.stroke();}
  smoothPath(c, poly, true);
  c.fillStyle='rgba(190,150,90,.10)'; c.fill();
  c.lineJoin='round';
  c.strokeStyle='rgba(216,184,120,.18)'; c.lineWidth=16; c.stroke();
  c.strokeStyle='#d8b878'; c.lineWidth=5; c.stroke();
  // 变宽河带
  smoothPath(c, riverRing, true);
  c.fillStyle='rgba(96,156,176,.55)'; c.fill();
  c.strokeStyle='rgba(130,186,205,.9)'; c.lineWidth=3; c.stroke();
  // 水库
  for (const r of reservoirs) {
    c.beginPath(); c.ellipse(r.cx, r.cy, Math.max(r.rx,14), Math.max(r.ry,14), 0, 0, Math.PI*2);
    c.fillStyle = 'rgba(96,156,176,.55)'; c.fill();
    c.strokeStyle = 'rgba(130,186,205,.9)'; c.lineWidth = 3; c.stroke();
  }
  c.fillStyle='rgba(140,190,205,.9)'; c.font = Math.round(34*sf)+'px "Microsoft YaHei"';
  c.fillText('汾河', fenPix[2][0]-40, fenPix[2][1]-16);
  c.fillStyle='#e8e4d8'; c.font='bold '+Math.round(52*sf)+'px "Microsoft YaHei"';
  c.fillText('太原市', poly.reduce((s,p)=>s+p[0],0)/poly.length-70, poly.reduce((s,p)=>s+p[1],0)/poly.length+20);
}
const cv = document.getElementById('cv'); draw(cv, 1);
const zoom = document.getElementById('zoom'), big = document.getElementById('big');
cv.addEventListener('click', ()=>{ big.width=CANW*2; big.height=CANH*2; draw(big, 2); zoom.style.display='block'; });
zoom.addEventListener('click', ()=> zoom.style.display='none');
</script></body></html>`;

fs.writeFileSync('A:/如是AI/shamayin/nuwa-2.0/docs/规划/萤火巷蓝图v5-基线-行政区划与河流.html', html, 'utf8');
console.log('HTML 已生成 ' + (html.length / 1024).toFixed(0) + 'KB');

// ============ PNG ============
const HIRES = process.argv[2] === 'hires';
const W = HIRES ? 2400 : 1200, H = HIRES ? 1600 : 800, S = W / CANW;
const png = new PNG({ width: W, height: H });
for (let i = 0; i < W * H; i++) { png.data[i*4] = 0x14; png.data[i*4+1] = 0x12; png.data[i*4+2] = 0x0e; png.data[i*4+3] = 255; }
const sp = p => [p[0] * S, p[1] * S];
function fillRing(ring, r, g, b3) {
  const rs = ring.map(sp);
  const ys = rs.map(p => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y < Math.max(...ys); y++) {
    const xs = [];
    for (let i = 0; i < rs.length; i++) {
      const a = rs[i], c = rs[(i + 1) % rs.length];
      if ((a[1] <= y && c[1] > y) || (c[1] <= y && a[1] > y)) xs.push(a[0] + (y - a[1]) / (c[1] - a[1]) * (c[0] - a[0]));
    }
    xs.sort((m, n) => m - n);
    for (let k = 0; k + 1 < xs.length; k += 2)
      for (let x = Math.ceil(xs[k]); x < xs[k+1]; x++) {
        if (x < 0 || x >= W || y < 0 || y >= H) continue;
        const idx = (y * W + x) * 4;
        png.data[idx] = r; png.data[idx+1] = g; png.data[idx+2] = b3;
      }
  }
}
function thicken(pts, w, r, g, b3) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], c = pts[i + 1];
    const dx = c[0] - a[0], dy = c[1] - a[1], len = Math.hypot(dx, dy) || 1;
    for (let t = 0; t < len; t += 0.7) {
      const x = a[0] + dx * t / len, y = a[1] + dy * t / len;
      for (let ox = -w; ox <= w; ox++) for (let oy = -w; oy <= w; oy++) {
        if (ox * ox + oy * oy > w * w) continue;
        const px = Math.round(x + ox), py = Math.round(y + oy);
        if (px < 0 || px >= W || py < 0 || py >= H) continue;
        const idx = (py * W + px) * 4; png.data[idx] = r; png.data[idx+1] = g; png.data[idx+2] = b3;
      }
    }
  }
}
// 先河带填充+描边，再水库
fillRing(riverRing, 55, 105, 120);
thicken(riverRing, 1, 130, 186, 205);
for (const r of reservoirs) {
  const ring = [];
  for (let a = 0; a <= 64; a++) { const th = a / 64 * Math.PI * 2; ring.push([r.cx + Math.max(r.rx,14) * Math.cos(th), r.cy + Math.max(r.ry,14) * Math.sin(th)]); }
  fillRing(ring, 55, 105, 120);
  thicken(ring, 1, 130, 186, 205);
}
// 市界最后画（金线压水上，边界清晰）
thicken(poly.map(sp), 2, 216, 184, 120);
fs.writeFileSync(HIRES
  ? 'A:/如是AI/shamayin/nuwa-2.0/docs/规划/蓝图v5-基线-标注专用.png'
  : 'A:/如是AI/shamayin/nuwa-2.0/docs/规划/蓝图v5-基线-预览.png', PNG.sync.write(png));
console.log(HIRES ? 'PNG 基线标注版已生成（在这张上画）' : 'PNG 基线预览已生成');
