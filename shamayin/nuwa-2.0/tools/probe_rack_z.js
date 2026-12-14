// 物候架转轮·叠放顺序探针(独立)：把轮子扫过一圈多·每个转角核对「轮上靠下的卡必须盖住靠上的卡」
// 并用像素核对：上卡的红印若落在下卡范围内·下卡在上=纸色·上卡在上=红印透出
// 用法：node tools\probe_rack_z.js [html路径]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const file = process.argv[2] || 'docs/设计决策/样张/物候架-转轮-可拨-v14.html';
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const errs = [];
  for (const dpr of [1, 2]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: dpr });
    const page = await ctx.newPage(); page.on('pageerror', e => errs.push('dpr' + dpr + ' ' + e.message));
    // 先停在 Casey 截图的状态(往上转 5 格·燕子在主卡位)留一张图
    await page.goto('file:///' + path.resolve(file).replace(/\\/g, '/') + '?rot=-62.41');
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.resolve('docs/设计决策/样张/rack-z-dpr' + dpr + '-rot-62.png') });
    const res = await page.evaluate(async (dpr) => {
      const norm = a => ((a % 360) + 540) % 360 - 180;                 // 角度折算到一圈以内
      const inside = (c, x, y) => { const P = [c.TL, c.TR, c.BR, c.BL]; let s = 0;
        for (let i = 0; i < 4; i++){ const A = P[i], B = P[(i+1)%4], cr = (B.x-A.x)*(y-A.y) - (B.y-A.y)*(x-A.x); if (cr) s += cr > 0 ? 1 : -1; }
        return Math.abs(s) === 4; };
      // 上卡的红印在卡内坐标 (33,226)·按画卡时用的同一套变换换到屏幕
      const seal = c => ({ x: c.TL.x + (c.TR.x - c.TL.x)*33/170 + (c.BL.x - c.TL.x)*226/255,
                           y: c.TL.y + (c.TR.y - c.TL.y)*33/170 + (c.BL.y - c.TL.y)*226/255 });
      const g = document.getElementById('cv').getContext('2d');
      const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const o = { rots: 0, badRots: 0, badPairs: 0, wrongSeen: 0, wrongRed: 0, rightSeen: 0, rightRed: 0, ex: null };
      for (let rot = -400; rot <= 400; rot += 3.1){
        __rack.setRot(rot); await frame(); o.rots++;
        const ord = __rack.order(), cs = ord.map(k => ({ k, a: norm(__rack.angleOf(k)), q: __rack.quad(k) }));
        let bad = 0;
        for (let i = 0; i < ord.length; i++) for (let j = i + 1; j < ord.length; j++){
          const A = cs[i], B = cs[j];                                 // A 先画(在下层)·B 后画(在上层)
          if (Math.abs(A.a - B.a) < 0.5) continue;
          const lo = A.a < B.a ? A : B, hi = A.a < B.a ? B : A;        // lo=轮上靠下(应在最上层)·hi=靠上
          const xs = [lo.q.TL.x, lo.q.TR.x, lo.q.BR.x, lo.q.BL.x], ys = [lo.q.TL.y, lo.q.TR.y, lo.q.BR.y, lo.q.BL.y];
          let ov = false;                                             // 两张卡在屏幕内有没有重叠
          for (let gx = 0; gx < 8 && !ov; gx++) for (let gy = 0; gy < 8 && !ov; gy++){
            const x = Math.min(...xs) + (Math.max(...xs) - Math.min(...xs))*(gx + 0.5)/8, y = Math.min(...ys) + (Math.max(...ys) - Math.min(...ys))*(gy + 0.5)/8;
            if (x >= 0 && x <= innerWidth && y >= 0 && y <= innerHeight && inside(lo.q, x, y) && inside(hi.q, x, y)) ov = true; }
          if (!ov) continue;
          const wrong = (lo === A);                                    // 靠下的卡反而先画=被压住=错
          if (wrong){ bad++; o.badPairs++; if (!o.ex) o.ex = { rot: +rot.toFixed(1), 被压住的: lo.k, 浮在上面的: hi.k }; }
          const sp = seal(hi.q);                                        // 上卡的红印位置
          if (sp.x < 0 || sp.x > innerWidth || sp.y < 0 || sp.y > innerHeight || !inside(lo.q, sp.x, sp.y)) continue;
          const p = g.getImageData(Math.round(sp.x*dpr), Math.round(sp.y*dpr), 1, 1).data, red = p[0] - p[1] > 40;
          if (wrong){ o.wrongSeen++; if (red) o.wrongRed++; } else { o.rightSeen++; if (red) o.rightRed++; }
        }
        if (bad) o.badRots++;
      }
      return o;
    }, dpr);
    console.log('dpr' + dpr + ' ' + JSON.stringify(res));
    await ctx.close();
  }
  console.log('ERRORS:', JSON.stringify(errs));
  await browser.close();
})();
