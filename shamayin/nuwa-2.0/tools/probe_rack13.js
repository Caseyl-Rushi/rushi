// 物候架转轮可拨 v11·探针（循环版）：拖动转轮/停位/循环/轻触掉出与回位/掉出时拨轮先回位/卡不淡出·滑到出画面/零报错
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const out = path.resolve('docs/设计决策/样张');
  const R = [], errs = [];
  function ok(name, cond, info){ R.push((cond ? 'PASS ' : 'FAIL ') + name + '  ' + (info || '')); }
  for (const dpr of [1, 2]) {
    const tag = 'dpr' + dpr;
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: dpr });
    const page = await ctx.newPage();
    page.on('pageerror', e => errs.push(tag + ' ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errs.push(tag + ' console ' + m.text()); });
    await page.goto('file:///' + path.resolve('docs/设计决策/样张/物候架-转轮-可拨-v13.html').replace(/\\/g, '/'));
    await page.waitForTimeout(500);
    const st = () => page.evaluate(() => {
      const N = __rack.N, vis = [];
      for (let k = 0; k < N; k++){ const a = __rack.angleOf(k); const an = ((a % 360) + 540) % 360 - 180; if (an < 40 && an > -100) vis.push([k, +an.toFixed(1)]); }
      return { rot: __rack.rot, pulled: __rack.pulled, pulledK: __rack.pulledK, snap: !!__rack.snap, k: __rack.mainK(), c: __rack.tapMain(), STEP: __rack.STEP, N: N, vis: vis };
    });
    const snapOk = s => Math.abs((s.rot + 50) / s.STEP - Math.round((s.rot + 50) / s.STEP)) < 0.01 && !s.snap;
    const drag = async (x, y, dx, dy, n) => { await page.mouse.move(x, y); await page.mouse.down();
      for (let i = 1; i <= n; i++){ await page.mouse.move(x + dx * i / n, y + dy * i / n); await page.waitForTimeout(16); }
      await page.mouse.up(); };
    let s = await st();
    ok(tag + ' 卡均匀布满整圈(29 张·间距相等)', s.N === 29 && s.vis.slice(0, 10).every((v, i, arr) => i === 0 || Math.abs((arr[i-1][1] - v[1]) - +s.STEP.toFixed(1)) < 0.15), '可见 ' + s.vis.length + ' 张: ' + JSON.stringify(s.vis.map(v => v[1])));
    ok(tag + ' 初始主卡=#4', s.k === 4, 'k=' + s.k + ' rot=' + s.rot);
    // 1) 往下拖 160px → 转轮 → 停在卡槽·主卡换成上一张
    await drag(s.c.x, s.c.y, 0, 160, 8); await page.waitForTimeout(900);
    s = await st();
    ok(tag + ' 拖动后转轮且停在卡槽', s.rot < -3 && snapOk(s), 'rot=' + s.rot.toFixed(2));
    ok(tag + ' 拖后主卡换成上一张', s.k === 3, 'mainK=' + s.k);
    await page.screenshot({ path: path.join(out, 'rack-v11-' + tag + '-dragged.png') });
    // 2) 轻触主卡 → 掉出；再触 → 回位
    await page.mouse.click(s.c.x, s.c.y); await page.waitForTimeout(700);
    let p1 = await st();
    ok(tag + ' 轻触主卡掉出', p1.pulled > 0.99 && p1.pulledK === 3, 'pulled=' + p1.pulled.toFixed(2) + ' k=' + p1.pulledK);
    await page.mouse.click(s.c.x, s.c.y); await page.waitForTimeout(700);
    let p2 = await st();
    ok(tag + ' 再触回位', p2.pulled === 0 && p2.pulledK === -1, 'pulled=' + p2.pulled + ' k=' + p2.pulledK);
    // 3) 掉出状态下拨轮 → 先回位再转
    await page.mouse.click(s.c.x, s.c.y); await page.waitForTimeout(600);
    await drag(s.c.x, s.c.y, 0, -240, 8); await page.waitForTimeout(900);
    let p3 = await st();
    ok(tag + ' 掉出时拨轮先回位', p3.pulled === 0 && p3.pulledK === -1 && p3.rot > p1.rot + 5 && snapOk(p3), 'pulled=' + p3.pulled + ' rot=' + p3.rot.toFixed(2));
    // 4) 循环：转过一整圈后，画面与未转时一致(可见卡的角度序列相同·卡号整体偏移一圈=不变)
    await page.evaluate(() => __rack.setRot(0)); await page.waitForTimeout(120); s = await st();
    await page.evaluate(() => __rack.setRot(360)); await page.waitForTimeout(120);
    let p4 = await st();
    const a0 = s.vis.map(v => v[1]), a4 = p4.vis.map(v => v[1]);
    ok(tag + ' 循环：转一整圈回到同一画面', p4.k === s.k && JSON.stringify(a0) === JSON.stringify(a4), 'k=' + p4.k + ' rot=' + p4.rot);
    // 5) 大幅拨动不设限·不停在半路
    await page.evaluate(() => __rack.setRot(-900)); await page.waitForTimeout(120);
    let p5 = await st();
    ok(tag + ' 循环：可以一直往下转', p5.rot === -900 && p5.k >= 0 && p5.k < p5.N, 'k=' + p5.k);
    await ctx.close();
  }
  console.log(R.join('\n'));
  console.log('ERRORS:', JSON.stringify(errs));
  await browser.close();
})();






