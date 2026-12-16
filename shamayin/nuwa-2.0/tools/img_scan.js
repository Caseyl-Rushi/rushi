// 在 Casey 的三张截图上直接扫像素：横扫几行、竖扫几列，列出颜色分段（起止 px·占宽/高的百分比·rgb）
// 用法：node tools/img_scan.js
const { chromium } = require('playwright');
const path = require('path');
const FILES = [
  ['电脑', 'C:/Users/casey/Pictures/Screenshots/屏幕截图 2026-12-15 113429.png'],
  ['手机', 'C:/Users/casey/Pictures/Screenshots/微信图片_20261215113534_30_81.jpg'],
  ['折叠屏', 'C:/Users/casey/Pictures/Screenshots/微信图片_20261215113639_3_614.jpg']
];
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const page = await (await browser.newContext({ viewport: { width: 800, height: 600 } })).newPage();
  for (const [name, f] of FILES) {
    const dataUrl = 'data:image/' + (/\.png$/i.test(f) ? 'png' : 'jpeg') + ';base64,' + require('fs').readFileSync(f).toString('base64');   /* 图片内容直接读进来（空白页不让读本地文件） */
    const r = await page.evaluate(async (src) => {
      const img = new Image(); img.src = src; await img.decode();
      const cv = document.createElement('canvas'); cv.width = img.naturalWidth; cv.height = img.naturalHeight;
      const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
      const W = cv.width, H = cv.height;
      function scan(x0, y0, x1, y1, n, tol) {             // 沿一条线采样，输出颜色分段
        const out = []; let prev = null, start = 0;
        for (let i = 0; i < n; i++) {
          const x = Math.round(x0 + (x1 - x0) * i / (n - 1)), y = Math.round(y0 + (y1 - y0) * i / (n - 1));
          const d = g.getImageData(x, y, 1, 1).data, c = [d[0], d[1], d[2]];
          if (prev && Math.abs(c[0] - prev[0]) + Math.abs(c[1] - prev[1]) + Math.abs(c[2] - prev[2]) <= tol) continue;
          if (prev) out.push({ s: start, e: i, c: prev }); prev = c; start = i;
        }
        out.push({ s: start, e: n - 1, c: prev });
        return out.filter(s => (s.e - s.s) / (n - 1) >= 0.012).map(s => [Math.round(s.s / (n - 1) * 1000) / 10, Math.round(s.e / (n - 1) * 1000) / 10, s.c.join(',')]);
      }
      const rows = [12, 30, 50, 70, 88].map(p => ['横 ' + p + '%: ' + scan(0, Math.round(H * p / 100), W - 1, Math.round(H * p / 100), W, 14).map(x => x[0] + '–' + x[1] + '% ' + x[2]).join(' | ')]);
      const cols = [6, 25, 50, 75, 94].map(p => ['竖 ' + p + '%: ' + scan(Math.round(W * p / 100), 0, Math.round(W * p / 100), H - 1, H, 14).map(x => x[0] + '–' + x[1] + '% ' + x[2]).join(' | ')]);
      // 边带：最左 12% 与最右 12% 各列的平均色，对比正中一列
      const avg = x => { const d = g.getImageData(x, Math.round(H * .3), 1, Math.round(H * .4)).data; let a = [0, 0, 0], n = 0; for (let i = 0; i < d.length; i += 4) { a[0] += d[i]; a[1] += d[i + 1]; a[2] += d[i + 2]; n++; } return a.map(v => Math.round(v / n)).join(','); };
      const edges = [1, 2, 3, 4, 5, 6, 8, 10].map(p => '左' + p + '%=' + avg(Math.round(W * p / 100))).join(' ') + '  ｜  ' + [10, 8, 6, 5, 4, 3, 2, 1].map(p => '右' + p + '%=' + avg(Math.round(W * (100 - p) / 100))).join(' ') + '  中=' + avg(Math.round(W / 2));
      return { W, H, rows, cols, edges };
    }, dataUrl);
    console.log('=== ' + name + '  ' + r.W + '×' + r.H);
    r.rows.forEach(x => console.log('  ' + x));
    r.cols.forEach(x => console.log('  ' + x));
    console.log('  各列平均色（30%–70% 高）: ' + r.edges);
  }
  await browser.close();
})();
