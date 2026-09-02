// 终验：生成图 vs Casey 手绘图——水系像素重合度量化（不靠图像模型）
const fs = require('fs');
const { execSync } = require('child_process');
const { PNG } = require('pngjs');
const repo = 'A:/如是AI/shamayin';
const casey = PNG.sync.read(execSync('git show "007eac5:shamayin/nuwa-2.0/docs/规划/蓝图v5-第一步-标注专用.png"', { cwd: repo, maxBuffer: 50 * 1024 * 1024 })); // Casey 手绘版
const gen = PNG.sync.read(fs.readFileSync('A:/如是AI/shamayin/nuwa-2.0/docs/规划/蓝图v5-第一步预览.png'));
// 统一尺寸：把手绘版缩到预览尺寸
const W = gen.width, H = gen.height;
const cy = (x, y) => { const i = (y * casey.width + x) * 4; return casey.data[i+1] > 100 && casey.data[i+2] > 120 && casey.data[i+2] > casey.data[i] + 15 && casey.data[i+1] > casey.data[i]; };
const gy = (x, y) => { const i = (y * W + x) * 4; return gen.data[i+1] > 100 && gen.data[i+2] > 120 && gen.data[i+2] > gen.data[i] + 15 && gen.data[i+1] > gen.data[i]; };
// 手绘版青色像素集合（缩放到 W×H）
const caseySet = new Set();
for (let y = 0; y < H; y++) {
  const sy = Math.floor(y * casey.height / H);
  for (let x = 0; x < W; x++) {
    const sx = Math.floor(x * casey.width / W);
    const i = (sy * casey.width + sx) * 4;
    if (casey.data[i+1] > 100 && casey.data[i+2] > 120 && casey.data[i+2] > casey.data[i] + 15 && casey.data[i+1] > casey.data[i]) caseySet.add(y * W + x);
  }
}
let genN = 0, hit = 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (!gy(x, y)) continue;
  genN++;
  // 3px 容差内命中手绘像素即算重合
  let ok = false;
  for (let dy = -3; dy <= 3 && !ok; dy++) for (let dx = -3; dx <= 3; dx++) { if (caseySet.has((y + dy) * W + x + dx)) { ok = true; break; } }
  if (ok) hit++;
}
console.log('生成图青色像素:', genN, '| 距手绘 ≤3px 的比例:', (hit / genN * 100).toFixed(1) + '%');
// 生成图水系包围盒
let minx=1e9,maxx=0,miny=1e9,maxy=0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (gy(x, y)) { if(x<minx)minx=x;if(x>maxx)maxx=x;if(y<miny)miny=y;if(y>maxy)maxy=y; }
console.log('生成图水系包围盒 x:', minx, '-', maxx, ' y:', miny, '-', maxy, '（手绘版应为 x≈140-547 y≈253-661 的缩放值）');
