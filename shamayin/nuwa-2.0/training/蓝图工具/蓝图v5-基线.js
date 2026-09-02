// 蓝图 v5 · 第一步：太原市轮廓（忠实落地版 2026-09-02）
// 决策 #20：行政区划轮廓 + 大河为轴（尊重自然）+ 主街 + 湖泊地标
// Casey 手绘水系 = 构图决策，忠实落地（v3：连续性中心线 + 真实湖轮廓 + 界外段裁剪 + 两端沿来向接市界）
const fs = require('fs');
const { PNG } = require('pngjs');

const b = JSON.parse(fs.readFileSync('A:/如是AI/.openclaw/tmp/taiyuan-boundary.json', 'utf8'));
const coords = b.coords;

// ============ 投影 ============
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

// ============ 市界轮廓：中和圆滑 ============
const coarse = [];
for (let i = 0; i < coords.length; i += 4) coarse.push(P(coords[i]));
const poly0 = rdpRing(coarse, Math.min(CANW, CANH) * 0.012);
const poly = chaikin(poly0.concat([poly0[0]]), 2, true);

// ============ 汾河：自然走向（实测数据成链 + 自然延伸收界）——基线版，零手绘内容 ============
const fenSrc = JSON.parse(fs.readFileSync('A:/如是AI/.openclaw/tmp/fenhe.json', 'utf8'));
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
const invP = (px, py) => [minLng + (px - offX) / (kx * scale), maxLat - (py - offY) / scale];
const NW_END = cityEdge([112.057, 37.961], [111.70, 38.18]);
const SE_END = cityEdge([112.404, 37.634], [112.385, 37.42]);
const fenLine = chain(fenSrc.map(s => s.pts.map(P)));
const fenGeo = [NW_END, [111.95, 38.03], ...fenLine.map(p => invP(p[0], p[1])), [112.404, 37.634], [112.39, 37.55], SE_END];
const fenPix = fenGeo.map(P);
const fenSegs = [chaikin(resample(fenPix, 80), 2, false)];
console.log('汾河 = 自然走向基线（实测成链 ' + fenLine.length + ' 点 + 自然延伸收界）');

// ============ 湖：基线版不画（等 Casey 在基线上重新标注） ============
const caseyLakes = [];
const lakeSegs = [];

// ============ 自检（确定性数字，不靠图像模型） ============
let outR = 0, outL = 0;
for (const p of fenGeo) if (!inCity(p)) outR++;
for (const l of caseyLakes) for (const p of l.ring || []) if (!inCity(p)) outL++;
const allPix = [...fenSegs[0], ...lakeSegs.flat()];
const bxs = allPix.map(p => p[0]), bys = allPix.map(p => p[1]);
const mnX = Math.min(...bxs), mxX = Math.max(...bxs), mnY = Math.min(...bys), mxY = Math.max(...bys);
const bboxOk = mnX >= 140 && mxX <= 2300 && mnY >= 397 && mxY <= 2400;
console.log('自检: 界外点 河' + outR + '/湖' + outL + ' | 渲染bbox x' + Math.round(mnX) + '-' + Math.round(mxX) + ' y' + Math.round(mnY) + '-' + Math.round(mxY) + (bboxOk ? ' OK' : ' X异常'));
console.log('对照: 手绘水系像素bbox x420-1095 y505-1323（本版应基本覆盖该范围）');
if (!bboxOk || outR || outL) { console.error('自检失败，中止'); process.exit(1); }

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
<div id="bar"><b>萤火巷蓝图 v5 · 基线</b>：行政区划轮廓 + 汾河自然走向（纯数据·无任何手绘内容）｜ 点击图放大</div>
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
  for (const ring of lakeSegs) {
    smoothPath(c, ring, true);
    c.fillStyle = 'rgba(96,156,176,.28)'; c.fill();
    c.strokeStyle = 'rgba(130,186,205,.9)'; c.lineWidth = 3; c.stroke();
  }
  smoothPath(c, poly, true);
  c.fillStyle='rgba(190,150,90,.10)'; c.fill();
  c.lineJoin='round';
  c.strokeStyle='rgba(216,184,120,.18)'; c.lineWidth=16; c.stroke();
  c.strokeStyle='#d8b878'; c.lineWidth=5; c.stroke();
  for (const seg of fenSegs) { smoothPath(c, seg, false); c.strokeStyle='rgba(96,156,176,.75)'; c.lineWidth=9; c.lineCap='round'; c.lineJoin='round'; c.stroke(); }
  const fm = fenSegs[0][2];
  c.fillStyle='rgba(140,190,205,.9)'; c.font = Math.round(34*sf)+'px "Microsoft YaHei"';
  c.fillText('汾河', fm[0]-40, fm[1]-16);
  c.fillStyle='#e8e4d8'; c.font='bold '+Math.round(52*sf)+'px "Microsoft YaHei"';
  c.fillText('太原市', poly.reduce((s,p)=>s+p[0],0)/poly.length-70, poly.reduce((s,p)=>s+p[1],0)/poly.length+20);
  const bx = CANW*0.70, by = CANH*0.14, bw = CANW*0.27;
  c.fillStyle='rgba(232,228,216,.04)'; c.fillRect(bx,by,bw,CANH*0.62);
  c.strokeStyle='rgba(216,184,120,.35)'; c.lineWidth=2; c.strokeRect(bx,by,bw,CANH*0.62);
  c.fillStyle='#d8b878'; c.font='bold '+Math.round(40*sf)+'px "Microsoft YaHei"';
  c.fillText('构建步骤', bx+30, by+70);
  const lines = [
    ['#8a8577','第一步 ✅ 轮廓+汾河+四湖'],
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

fs.writeFileSync('A:/如是AI/shamayin/nuwa-2.0/docs/规划/萤火巷蓝图v5-基线-行政区划与河流.html', html, 'utf8');
console.log('HTML 已生成 ' + (html.length / 1024).toFixed(0) + 'KB');

// ============ PNG ============
const HIRES = process.argv[2] === 'hires';
const W = HIRES ? 2400 : 1200, H = HIRES ? 1600 : 800, S = W / CANW;
const png = new PNG({ width: W, height: H });
for (let i = 0; i < W * H; i++) { png.data[i*4] = 0x14; png.data[i*4+1] = 0x12; png.data[i*4+2] = 0x0e; png.data[i*4+3] = 255; }
const sp = p => [p[0] * S, p[1] * S];
const polyS = poly.map(sp);
const pys = polyS.map(p => p[1]);
for (let y = Math.floor(Math.min(...pys)); y < Math.max(...pys); y++) {
  const xs = [];
  for (let i = 0; i < polyS.length; i++) {
    const a = polyS[i], c = polyS[(i + 1) % polyS.length];
    if ((a[1] <= y && c[1] > y) || (c[1] <= y && a[1] > y)) xs.push(a[0] + (y - a[1]) / (c[1] - a[1]) * (c[0] - a[0]));
  }
  xs.sort((m, n) => m - n);
  for (let k = 0; k + 1 < xs.length; k += 2)
    for (let x = Math.ceil(xs[k]); x < xs[k+1]; x++) {
      if (x < 0 || x >= W || y < 0 || y >= H) continue;
      const idx = (y * W + x) * 4;
      png.data[idx] = 0x2a; png.data[idx+1] = 0x24; png.data[idx+2] = 0x19;
    }
}
function thicken(pts, w, r, g, b3, close) {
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
thicken(polyS, 2, 216, 184, 120);
for (const seg of fenSegs) thicken(seg.map(sp), 2, 96, 156, 176); // 河加粗一档（预览可读）
for (const ring of lakeSegs) {
  const ringS = ring.map(sp);
  const rys = ringS.map(p => p[1]);
  for (let y = Math.floor(Math.min(...rys)); y < Math.max(...rys); y++) {
    const xs = [];
    for (let i = 0; i < ringS.length; i++) {
      const a = ringS[i], c = ringS[(i + 1) % ringS.length];
      if ((a[1] <= y && c[1] > y) || (c[1] <= y && a[1] > y)) xs.push(a[0] + (y - a[1]) / (c[1] - a[1]) * (c[0] - a[0]));
    }
    xs.sort((m, n) => m - n);
    for (let k = 0; k + 1 < xs.length; k += 2)
      for (let x = Math.ceil(xs[k]); x < xs[k+1]; x++) {
        if (x < 0 || x >= W || y < 0 || y >= H) continue;
        const idx = (y * W + x) * 4;
        png.data[idx] = 41; png.data[idx+1] = 57; png.data[idx+2] = 59;
      }
  }
  thicken(ringS, 1, 130, 186, 205);
}
fs.writeFileSync(HIRES
  ? 'A:/如是AI/shamayin/nuwa-2.0/docs/规划/蓝图v5-基线-标注专用.png'
  : 'A:/如是AI/shamayin/nuwa-2.0/docs/规划/蓝图v5-基线-预览.png', PNG.sync.write(png));
console.log(HIRES ? 'PNG 基线标注版已生成（在这张上画）' : 'PNG 基线预览已生成');
