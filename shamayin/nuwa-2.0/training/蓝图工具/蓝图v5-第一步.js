// 蓝图 v5 · 第一步：太原市轮廓（2026-09-02 12:00 忠实落地版）
// 决策 #20：行政区划轮廓+大河为轴（尊重自然）+主街+湖泊地标。Casey 手绘水系=构图决策，忠实落地（v3 提取：连续性中心线+真实湖轮廓+最小位移修正）
const fs = require('fs');
const { PNG } = require('pngjs');

const b = JSON.parse(fs.readFileSync('A:/如是AI/.openclaw/tmp/taiyuan-boundary.json', 'utf8'));
const fen = JSON.parse(fs.readFileSync('A:/如是AI/.openclaw/tmp/fenhe.json', 'utf8'));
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
function rdpRing(pts, eps) {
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
  let k = 1, dmax = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]); if (d > dmax) { dmax = d; k = i; } }
  return rdp(pts.slice(0, k + 1), eps).slice(0, -1).concat(rdp(pts.slice(k).concat([pts[0]]), eps).slice(0, -1));
}
function chaikin(pts, it, closed) {
  for (let t = 0; t < it; t++) {
    const out = [], n = pts.length;
    if (closed) {
      for (let i = 0; i < n; i++) {
        const a = pts[i], b2 = pts[(i + 1) % n];
        out.push([a[0] * 0.75 + b2[0] * 0.25, a[1] * 0.75 + b2[1] * 0.25], [a[0] * 0.25 + b2[0] * 0.75, a[1] * 0.25 + b2[1] * 0.75]);
      }
    } else {
      out.push(pts[0]);
      for (let i = 0; i < n - 1; i++) {
        const a = pts[i], b2 = pts[i + 1];
        out.push([a[0] * 0.75 + b2[0] * 0.25, a[1] * 0.75 + b2[1] * 0.25], [a[0] * 0.25 + b2[0] * 0.75, a[1] * 0.25 + b2[1] * 0.75]);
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

// ============ 轮廓：中和圆滑 ============
const coarse = [];
for (let i = 0; i < coords.length; i += 4) coarse.push(P(coords[i]));
const poly0 = rdpRing(coarse, Math.min(CANW, CANH) * 0.012);
const poly = chaikin(poly0.concat([poly0[0]]), 2, true);

// ============ 汾河：Casey 手绘 v3（忠实落地） ============
const caseyRiver = JSON.parse(fs.readFileSync('A:/如是AI/.openclaw/tmp/casey-river-v3.json', 'utf8')); // 经纬度 273 点
const bodyPix = caseyRiver.map(P);
// 两端沿来向接市界
const head = bodyPix[0], tail = bodyPix[bodyPix.length - 1];
const p2 = bodyPix[2] || bodyPix[bodyPix.length - 1], pN2 = bodyPix[bodyPix.length - 3] || bodyPix[0];
const L2 = Math.hypot(head[0] - p2[0], head[1] - p2[1]) || 1e-9;
const L3 = Math.hypot(tail[0] - pN2[0], tail[1] - pN2[1]) || 1e-9;
const endH = cityEdge(caseyRiver[0], [caseyRiver[0][0] + (caseyRiver[0][0] - caseyRiver[2][0]) / L2 * 0.3, caseyRiver[0][1] + (caseyRiver[0][1] - caseyRiver[2][1]) / L2 * 0.3]);
const endT = cityEdge(caseyRiver[caseyRiver.length - 1], [caseyRiver[caseyRiver.length - 1][0] + (caseyRiver[caseyRiver.length - 1][0] - caseyRiver[caseyRiver.length - 3][0]) / L3 * 0.3, caseyRiver[caseyRiver.length - 1][1] + (caseyRiver[caseyRiver.length - 1][1] - caseyRiver[caseyRiver.length - 3][1]) / L3 * 0.3]);
const fenFullGeo = [endH, ...caseyRiver, endT]; // 全经纬度域组装（严禁与像素坐标混排）
const fenSegs = [chaikin(resample(fenFullGeo.map(P), 60), 2, false)];
console.log('汾河 = Casey 手绘忠实版（273 点中心线 + 两端接界）');

// ============ 四湖：Casey 真实轮廓（环形点列，Chaikin 圆滑） ============
const caseyLakes = JSON.parse(fs.readFileSync('A:/如是AI/.openclaw/tmp/casey-lakes-v3.json', 'utf8'));
const lakeSegs = caseyLakes.map(l => chaikin(l.ring.map(P), 2, true));
console.log('湖 = Casey 四湖真实轮廓');

// ============ HTML ============
const html = `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8"><title>萤火巷蓝图 v5 · 第一步：太原市轮廓</title>
<style>
body{margin:0;background:#14120e;color:#e8e4d8;font-family:"Microsoft YaHei",sans-serif}
#bar{position:fixed;top:0;left:0;right:0;padding:10px 18px;background:rgba(20,18,14,.94);border-bottom:1px solid #3a352c;font-size:14px;z-index:9}
#bar b{color:#d8b878}
#wrap{padding:56px 0 24px;overflow:auto}
canvas{display:block;cursor:zoom-in}
#zoom{display:none;position:fixed;inset:0;background:rgba(0,0,0,.94);z-index:99;overflow:auto;cursor:zoom-out}
#zoom canvas{margin:20px auto;cursor:zoom-out}
</style></head><body>
<div id="bar"><b>萤火巷蓝图 v5 · 第一步</b>：太原市轮廓 —— 金线=市界 · 青线=汾河 · 青斑=湖泊（Casey 构图版）｜ 点击图放大</div>
<div id="wrap"><canvas id="cv" width="${CANW}" height="${CANH}"></canvas></div>
<div id="zoom"><canvas id="big"></canvas></div>
<script>
const poly = ${JSON.stringify(poly)};
const fenSegs = ${JSON.stringify(fenSegs)};
const lakeSegs = ${JSON.stringify(lakeSegs)};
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
  // 四湖（Casey 真实轮廓）
  for (const ring of lakeSegs) {
    smoothPath(c, ring, true);
    c.fillStyle = 'rgba(96,156,176,.28)'; c.fill();
    c.strokeStyle = 'rgba(130,186,205,.9)'; c.lineWidth = 3; c.stroke();
  }
  // 太原轮廓
  smoothPath(c, poly, true);
  c.fillStyle='rgba(190,150,90,.10)'; c.fill();
  c.lineJoin='round';
  c.strokeStyle='rgba(216,184,120,.18)'; c.lineWidth=16; c.stroke();
  c.strokeStyle='#d8b878'; c.lineWidth=5; c.stroke();
  // 汾河
  for (const seg of fenSegs) { smoothPath(c, seg, false); c.strokeStyle='rgba(96,156,176,.75)'; c.lineWidth=7; c.lineCap='round'; c.lineJoin='round'; c.stroke(); }
  // 标注
  const fm = fenSegs[0][3];
  c.fillStyle='rgba(140,190,205,.9)'; c.font = Math.round(34*sf)+'px "Microsoft YaHei"';
  c.fillText('汾河', fm[0]-40, fm[1]-16);
  c.fillStyle='#e8e4d8'; c.font='bold '+Math.round(52*sf)+'px "Microsoft YaHei"';
  c.fillText('太原市', poly.reduce((s,p)=>s+p[0],0)/poly.length-70, poly.reduce((s,p)=>s+p[1],0)/poly.length+20);
  // 右侧步骤板
  const bx = CANW*0.70, by = CANH*0.14, bw = CANW*0.27;
  c.fillStyle='rgba(232,228,216,.04)'; c.fillRect(bx,by,bw,CANH*0.62);
  c.strokeStyle='rgba(216,184,120,.35)'; c.lineWidth=2; c.strokeRect(bx,by,bw,CANH*0.62);
  c.fillStyle='#d8b878'; c.font='bold '+Math.round(40*sf)+'px "Microsoft YaHei"';
  c.fillText('构建步骤', bx+30, by+70);
  const lines = [
    ['#8a8577','第一步 ✅ 轮廓+汾河+湖泊'],
    ['#8a8577','   （你的手绘构图已落地）'],
    ['#8a8577',''],
    ['#e8e4d8','第二步 → 你来选主干街道'],
    ['#8a8577',''],
    ['#8a8577','第三步 → 一起规划区域'],
    ['#8a8577',''],
    ['#8a8577','第四步 → 放内容节点'],
    ['#8a8577',''],
    ['#8a8577','第五步 → 摆组件（密度）'],
  ];
  c.textBaseline='top';
  lines.forEach((L,i)=>{ c.fillStyle=L[0]; c.font=(L[1].startsWith('第二步')?'bold ':'')+Math.round(30*sf)+'px "Microsoft YaHei"'; c.fillText(L[1], bx+30, by+110+i*52); });
  c.textBaseline='alphabetic';
  c.strokeStyle='#d8b878'; c.lineWidth=5; c.beginPath(); c.moveTo(bx+30,by+CANH*0.62-90); c.lineTo(bx+100,by+CANH*0.62-90); c.stroke();
  c.fillStyle='#e8e4d8'; c.font=Math.round(26*sf)+'px "Microsoft YaHei"'; c.fillText('市界', bx+115, by+CANH*0.62-82);
  c.strokeStyle='rgba(96,156,176,.8)'; c.lineWidth=4; c.beginPath(); c.moveTo(bx+30,by+CANH*0.62-50); c.lineTo(bx+100,by+CANH*0.62-50); c.stroke();
  c.fillText('汾河', bx+115, by+CANH*0.62-42);
}
const cv = document.getElementById('cv'); draw(cv, 1);
const zoom = document.getElementById('zoom'), big = document.getElementById('big');
cv.addEventListener('click', ()=>{ big.width=CANW*2; big.height=CANH*2; draw(big, 2); zoom.style.display='block'; });
zoom.addEventListener('click', ()=> zoom.style.display='none');
</script></body></html>`;

fs.writeFileSync('A:/如是AI/shamayin/nuwa-2.0/docs/规划/萤火巷蓝图v5-第一步-太原轮廓.html', html, 'utf8');
console.log('HTML 已生成', (html.length / 1024).toFixed(0) + 'KB');

// ============ PNG ============
const HIRES = process.argv[2] === 'hires';
const W = HIRES ? 2400 : 1200, H = HIRES ? 1600 : 800, S = W / CANW;
const png = new PNG({ width: W, height: H });
for (let i = 0; i < W * H; i++) { png.data[i*4] = 0x14; png.data[i*4+1] = 0x12; png.data[i*4+2] = 0x0e; png.data[i*4+3] = 255; }
const sp = p => [p[0] * S, p[1] * S];
const polyS = poly.map(sp);
const ys = polyS.map(p => p[1]);
for (let y = Math.floor(Math.min(...ys)); y < Math.max(...ys); y++) {
  const xs = [];
  for (let i = 0; i < polyS.length; i++) {
    const a = polyS[i], b2 = polyS[(i + 1) % polyS.length];
    if ((a[1] <= y && b2[1] > y) || (b2[1] <= y && a[1] > y)) xs.push(a[0] + (y - a[1]) / (b2[1] - a[1]) * (b2[0] - a[0]));
  }
  xs.sort((m, n) => m - n);
  for (let k = 0; k + 1 < xs.length; k += 2)
    for (let x = Math.ceil(xs[k]); x < xs[k+1]; x++) {
      if (x < 0 || x >= W || y < 0 || y >= H) continue;
      const idx = (y * W + x) * 4;
      png.data[idx] = 0x2a; png.data[idx+1] = 0x24; png.data[idx+2] = 0x19;
    }
}
function stroke(pts, w, r, g, b3) {
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b4 = pts[(i + 1) % pts.length];
    const dx = b4[0] - a[0], dy = b4[1] - a[1], len = Math.hypot(dx, dy) || 1;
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
function polyline(pts, w, r, g, b3) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b4 = pts[i + 1];
    const dx = b4[0] - a[0], dy = b4[1] - a[1], len = Math.hypot(dx, dy) || 1;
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
// 自检：全部关键元素界内 + 渲染数据包围盒在画布合理范围
let outRiver = 0, outLake = 0;
for (const p of caseyRiver) if (!inCity(p)) outRiver++;
for (const l of caseyLakes) for (const p of l.ring) if (!inCity(p)) outLake++;
console.log('自检：河界外点', outRiver, '· 湖轮廓界外点', outLake, '（应为 0）');
const allPix = [...fenSegs[0], ...lakeSegs.flat()];
const bx = allPix.map(p => p[0]), by = allPix.map(p => p[1]);
const bboxOk = Math.min(...bx) > 100 && Math.max(...bx) < 2400 && Math.min(...by) > 100 && Math.max(...by) < 1500;
console.log('自检：渲染包围盒 x', Math.round(Math.min(...bx)), '-', Math.round(Math.max(...bx)), ' y', Math.round(Math.min(...by)), '-', Math.round(Math.max(...by)), bboxOk ? '✓ 在画布合理范围' : '✗ 异常！坐标可能混用');
if (!bboxOk) { console.error('坐标混用 bug，中止生成'); process.exit(1); }

stroke(polyS, 2, 216, 184, 120);
for (const seg of fenSegs) polyline(seg.map(sp), 1, 96, 156, 176);
for (const ring of lakeSegs) {
  const ringS = ring.map(sp);
  // 填充（扫描线）
  const ys2 = ringS.map(p => p[1]);
  for (let y = Math.floor(Math.min(...ys2)); y < Math.max(...ys2); y++) {
    const xs = [];
    for (let i = 0; i < ringS.length; i++) {
      const a = ringS[i], b2 = ringS[(i + 1) % ringS.length];
      if ((a[1] <= y && b2[1] > y) || (b2[1] <= y && a[1] > y)) xs.push(a[0] + (y - a[1]) / (b2[1] - a[1]) * (b2[0] - a[0]));
    }
    xs.sort((m, n) => m - n);
    for (let k = 0; k + 1 < xs.length; k += 2)
      for (let x = Math.ceil(xs[k]); x < xs[k+1]; x++) {
        if (x < 0 || x >= W || y < 0 || y >= H) continue;
        const idx = (y * W + x) * 4;
        png.data[idx] = 41; png.data[idx+1] = 57; png.data[idx+2] = 59;
      }
  }
  stroke(ringS, 1, 130, 186, 205);
}
fs.writeFileSync(HIRES
  ? 'A:/如是AI/shamayin/nuwa-2.0/docs/规划/蓝图v5-第一步-标注专用.png'
  : 'A:/如是AI/shamayin/nuwa-2.0/docs/规划/蓝图v5-第一步预览.png', PNG.sync.write(png));
console.log(HIRES ? 'PNG 标注专用版已生成' : 'PNG 预览已生成');
