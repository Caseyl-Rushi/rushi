// 提取 v3：Casey 手绘水系 → 忠实落地数据
// 河：连续性约束的中心线（修横向段错位）；湖：块面真实轮廓（逐行端点法）；界外点：最小位移推进
const fs = require('fs');
const { execSync } = require('child_process');
const { PNG } = require('pngjs');
const repo = 'A:/如是AI/shamayin';
// Casey 手绘版在 git 007eac5（后来被我重新生成覆盖，从 git 取回）
const cur = PNG.sync.read(execSync('git show "007eac5:shamayin/nuwa-2.0/docs/规划/蓝图v5-第一步-标注专用.png"', { cwd: repo, maxBuffer: 50 * 1024 * 1024 }));
const W = cur.width, H = cur.height;
const isCyan = (x, y) => {
  const i = (y * W + x) * 4;
  return cur.data[i + 1] > 100 && cur.data[i + 2] > 120 && cur.data[i + 2] > cur.data[i] + 15 && cur.data[i + 1] > cur.data[i];
};
// 投影参数（与生成器一致）
const b = JSON.parse(fs.readFileSync('A:/如是AI/.openclaw/tmp/taiyuan-boundary.json', 'utf8'));
const coords = b.coords;
let minLng = 999, maxLng = -999, minLat = 999, maxLat = -999;
for (const [lng, lat] of coords) { if (lng < minLng) minLng = lng; if (lng > maxLng) maxLng = lng; if (lat < minLat) minLat = lat; if (lat > maxLat) maxLat = lat; }
const midLat = (minLat + maxLat) / 2, kx = Math.cos(midLat * Math.PI / 180);
const CANW = 3600, CANH = 2400, mapW = CANW * 0.60, mapH = CANH * 0.88;
const scale = Math.min(mapW / ((maxLng - minLng) * kx), mapH / (maxLat - minLat));
const offX = 140, offY = (CANH - (maxLat - minLat) * scale) / 2;
const invP = (px, py) => [minLng + (px * CANW / W - offX) / (kx * scale), maxLat - (py * CANH / H - offY) / scale]; // 图片像素×(CANW/W=1.5)→画布坐标→经纬度
function inCity(pt) {
  let inside = false;
  for (let i = 0, j = coords.length - 1; i < coords.length; j = i++) {
    const xi = coords[i][0], yi = coords[i][1], xj = coords[j][0], yj = coords[j][1];
    if (((yi > pt[1]) !== (yj > pt[1])) && (pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}
// 界外点最小位移：推到市界内最近位置（不向质心拉，保形状）
function pushInside(p) {
  if (inCity(p)) return p;
  let bq = null, bd = 1e9;
  for (let i = 0; i < coords.length; i++) {
    const a = coords[i], b2 = coords[(i + 1) % coords.length];
    const abx = b2[0] - a[0], aby = b2[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * abx + (p[1] - a[1]) * aby) / (abx * abx + aby * aby || 1e-9)));
    const qx = a[0] + abx * t, qy = a[1] + aby * t;
    const d = Math.hypot(p[0] - qx, p[1] - qy);
    if (d < bd) { bd = d; bq = [qx, qy]; }
  }
  const dx = bq[0] - p[0], dy = bq[1] - p[1], L = Math.hypot(dx, dy) || 1e-9;
  return [bq[0] + dx / L * 0.006, bq[1] + dy / L * 0.006]; // 再向内偏 0.006° 留余量
}
// 连通域
const label = new Int32Array(W * H).fill(-1);
const comps = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (!isCyan(x, y) || label[y * W + x] !== -1) continue;
  const id = comps.length; const q = [[x, y]]; label[y * W + x] = id;
  let n = 0, minx = 1e9, maxx = -1, miny = 1e9, maxy = -1;
  while (q.length) {
    const [cx, cy] = q.pop(); n++;
    if (cx < minx) minx = cx; if (cx > maxx) maxx = cx; if (cy < miny) miny = cy; if (cy > maxy) maxy = cy;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = cx + dx, ny = cy + dy;
      if (nx >= 0 && nx < W && ny >= 0 && ny < H && isCyan(nx, ny) && label[ny * W + nx] === -1) { label[ny * W + nx] = id; q.push([nx, ny]); }
    }
  }
  comps.push({ id, n, minx, maxx, miny, maxy });
}
comps.sort((a, b2) => b2.n - a.n);
const river = comps[0]; // 最大域 = 河
const lakes = comps.slice(1).filter(c => c.n > 300); // 其余块面 = 湖
console.log('河域', river.n, 'px | 湖', lakes.length, '个:', lakes.map(c => c.n + 'px@(' + Math.round((c.minx + c.maxx) / 2) + ',' + Math.round((c.miny + c.maxy) / 2) + ')').join(' '));

// 河：连续性约束的中心线（一行多段取离上行中心最近的段，修横向段错位）
const riverPts = [];
let prevX = null;
for (let y = river.miny; y <= river.maxy; y += 3) {
  const segs = []; let start = null;
  for (let x = river.minx; x <= river.maxx; x++) {
    const inn = label[y * W + x] === river.id;
    if (inn && start === null) start = x;
    if (!inn && start !== null) { segs.push([start, x - 1]); start = null; }
  }
  if (start !== null) segs.push([start, river.maxx]);
  if (!segs.length) continue;
  let seg;
  if (prevX === null) seg = segs.reduce((a, b2) => (b2[1] - b2[0]) > (a[1] - a[0]) ? b2 : a);
  else seg = segs.reduce((a, b2) => Math.abs((a[0] + a[1]) / 2 - prevX) < Math.abs((b2[0] + b2[1]) / 2 - prevX) ? b2 : a);
  const mx = (seg[0] + seg[1]) / 2;
  riverPts.push([mx, y]); prevX = mx;
}
console.log('河中心线:', riverPts.length, '点');

// 湖轮廓：逐行端点法（左链上→下 + 右链下→上），忠实于画的形状
const lakeOut = lakes.map(c => {
  const lefts = [], rights = [];
  for (let y = c.miny; y <= c.maxy; y += 2) {
    let l = null, r = null;
    for (let x = c.minx; x <= c.maxx; x++) if (label[y * W + x] === c.id) { if (l === null) l = x; r = x; }
    if (l !== null) { lefts.push([l, y]); rights.push([r, y]); }
  }
  const ring = lefts.concat(rights.reverse());
  if (ring.length > 2) ring.push(ring[0]);
  return { n: c.n, ring };
});

// 反算经纬度：河只保留界内段（界外起点段丢弃，由生成器从市界沿来向接入）；湖轮廓界外点最小位移推回
const riverGeo = riverPts.map(p => invP(p[0], p[1])).filter(inCity);
let outCnt = 0; for (const p of riverGeo) if (!inCity(p)) outCnt++;
console.log('河中心线(界内):', riverGeo.length, '点（原', riverPts.length, '，裁界外', riverPts.length - riverGeo.length, '）');
const lakesGeo = lakeOut.map(l => ({ n: l.n, ring: l.ring.map(p => pushInside(invP(p[0], p[1]))) }));

fs.writeFileSync('A:/如是AI/.openclaw/tmp/casey-river-v3.json', JSON.stringify(riverGeo));
fs.writeFileSync('A:/如是AI/.openclaw/tmp/casey-lakes-v3.json', JSON.stringify(lakesGeo));
console.log('已存 casey-river-v3.json / casey-lakes-v3.json');
