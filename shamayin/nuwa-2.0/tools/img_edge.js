// 在 Casey 手机截图上精确找边：对左 12%、右 12% 区域逐列算「这一列与相邻列的色差」，色差最大的列 = 边界；再量状态栏高度
// 用法：node tools/img_edge.js
const { chromium } = require('playwright');
const F = 'C:/Users/casey/Pictures/Screenshots/微信图片_20261215113534_30_81.jpg';
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const page = await (await browser.newContext({ viewport: { width: 800, height: 600 } })).newPage();
  const r = await page.evaluate(async (src) => {
    const img = new Image(); img.src = src; await img.decode();
    const cv = document.createElement('canvas'); cv.width = img.naturalWidth; cv.height = img.naturalHeight;
    const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
    const W = cv.width, H = cv.height;
    const col = x => { const y0 = Math.round(H * .10), h = Math.round(H * .75), d = g.getImageData(x, y0, 1, h).data; let a = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) { a[0] += d[i]; a[1] += d[i + 1]; a[2] += d[i + 2]; } const n = d.length / 4; return a.map(v => v / n); };
    let best = { L: [0, 0], Rr: [0, 0] };
    for (let x = 2; x < Math.round(W * .14); x++) { const d = Math.abs(col(x)[0] - col(x - 2)[0]) + Math.abs(col(x)[1] - col(x - 2)[1]) + Math.abs(col(x)[2] - col(x - 2)[2]); if (d > best.L[1]) best.L = [x, d]; }
    for (let x = W - 3; x > W - Math.round(W * .14); x--) { const d = Math.abs(col(x)[0] - col(x + 2)[0]) + Math.abs(col(x)[1] - col(x + 2)[1]) + Math.abs(col(x + 2)[2] - col(x)[2]); if (d > best.Rr[1]) best.Rr = [x, d]; }
    // 状态栏：从顶往下逐行找「这一行接近纯白」的最后一行
    const rowc = y => { const d = g.getImageData(Math.round(W * .2), y, Math.round(W * .6), 1).data; let a = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) { a[0] += d[i]; a[1] += d[i + 1]; a[2] += d[i + 2]; } const n = d.length / 4; return a.map(v => v / n); };
    let sb = 0; for (let y = 0; y < Math.round(H * .1); y++) { const c = rowc(y); if (c[0] > 246 && c[1] > 246 && c[2] > 240) sb = y; }
    // 页面区底色（边带内 vs 内容区）在几行上的颜色
    const px = (x, y) => Array.from(g.getImageData(x, y, 1, 1).data).slice(0, 3).join(',');
    return { W, H, leftEdge: best.L, rightEdge: best.Rr, statusBarEndRow: sb, statusBarPct: +(sb / H * 100).toFixed(2),
      samples: [12, 30, 50, 70, 88].map(p => { const y = Math.round(H * p / 100); return { row: p, band: px(Math.round(W * .02), y), content: px(Math.round(W * .5), y), rightBand: px(Math.round(W * .985), y) }; }) };
  }, 'data:image/jpeg;base64,' + require('fs').readFileSync(F).toString('base64'));
  console.log(JSON.stringify(r, null, 1));
  await browser.close();
})();
