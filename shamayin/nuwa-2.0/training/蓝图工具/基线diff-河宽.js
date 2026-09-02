// 基线 diff 分析：Casey 加宽的河——提取宽度剖面（中心线+每行宽度）
const fs = require('fs');
const { execSync } = require('child_process');
const { PNG } = require('pngjs');
const repo = 'A:/如是AI/shamayin';
const blob = 'shamayin/nuwa-2.0/docs/规划/蓝图v5-基线-标注专用.png';
const base = PNG.sync.read(execSync('git show "HEAD:' + blob + '"', { cwd: repo, maxBuffer: 50 * 1024 * 1024 })); // 我生成的基线
const cur = PNG.sync.read(fs.readFileSync('A:/如是AI/shamayin/nuwa-2.0/docs/规划/蓝图v5-基线-标注专用.png')); // Casey 改后
const W = cur.width, H = cur.height;

// 宽松青色系判定（覆盖取色偏差：蓝绿色系都算水）
const isWater = (d, i) => d[i+1] > 80 && d[i+2] > 100 && d[i+2] > d[i] + 10 && d[i+1] > d[i] - 10;
// 基线青色（严格，我生成的原色）
const isBaseCyan = (d, i) => d[i+1] > 100 && d[i+2] > 120 && d[i+2] > d[i] + 15 && d[i+1] > d[i];

// Casey 版水系连通域（8邻接）
const label = new Int32Array(W * H).fill(-1);
const comps = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = (y * W + x) * 4;
  if (!isWater(cur.data, i) || label[y * W + x] !== -1) continue;
  const id = comps.length; const q = [[x, y]]; label[y * W + x] = id;
  let n = 0, minx = 1e9, maxx = -1, miny = 1e9, maxy = -1;
  while (q.length) {
    const [cx, cy] = q.pop(); n++;
    if (cx < minx) minx = cx; if (cx > maxx) maxx = cx; if (cy < miny) miny = cy; if (cy > maxy) maxy = cy;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = cx + dx, ny = cy + dy;
      if (nx >= 0 && nx < W && ny >= 0 && ny < H) {
        const ni = (ny * W + nx) * 4;
        if (isWater(cur.data, ni) && label[ny * W + nx] === -1) { label[ny * W + nx] = id; q.push([nx, ny]); }
      }
    }
  }
  comps.push({ id, n, minx, maxx, miny, maxy });
}
comps.sort((a, b) => b.n - a.n);
console.log('Casey 版水系连通域:', comps.length, '个，前5:');
comps.slice(0, 5).forEach(c => console.log('  #' + c.id, c.n + 'px', 'bbox(' + c.minx + ',' + c.miny + ')-(' + c.maxx + ',' + c.maxy + ')'));

// 主河带（最大域）逐行分析：中心 x + 宽度；对比基线同位置宽度
const river = comps[0];
const widths = [];
for (let y = river.miny; y <= river.maxy; y += 8) {
  let l = null, r = null;
  for (let x = river.minx; x <= river.maxx; x++) if (label[y * W + x] === river.id) { if (l === null) l = x; r = x; }
  if (l === null) continue;
  // 基线版同行青色宽度
  let bl = null, br = null;
  for (let x = 0; x < W; x++) {
    const bi = (y * W + x) * 4;
    if (isBaseCyan(base.data, bi)) { if (bl === null) bl = x; br = x; }
  }
  const cw = r - l + 1, bw = bl !== null ? br - bl + 1 : 0;
  widths.push({ y, cx: (l + r) / 2, w: cw, bw });
}
const wv = widths.map(w => w.w).sort((a, b) => a - b);
console.log('河带行数:', widths.length);
console.log('Casey 宽度分布(px@2400宽图): min', wv[0], '中位', wv[Math.floor(wv.length/2)], 'max', wv[wv.length-1]);
console.log('基线宽度参照: 约', widths[0].bw, 'px（细线）');
console.log('加宽倍数(中位):', (wv[Math.floor(wv.length/2)] / (widths[0].bw || 1)).toFixed(1), 'x');
// 每 10 行采样打印
console.log('剖面采样（y: 中心x 宽度 | 基线宽）:');
widths.forEach((w, i) => { if (i % 10 === 0) console.log('  y' + w.y + ': cx' + Math.round(w.cx) + ' w' + w.w + ' | bw' + w.bw); });
// 保存完整剖面
fs.writeFileSync('A:/如是AI/.openclaw/tmp/casey-河宽剖面.json', JSON.stringify(widths));
console.log('已存 casey-河宽剖面.json');
