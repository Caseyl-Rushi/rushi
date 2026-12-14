// 物候架转轮可拨 v10·探针：拖动转轮/停位/到头回弹/轻触掉出与回位/掉出时拨轮先回位/不压领地/零报错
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
    await page.goto('file:///' + path.resolve('docs/设计决策/样张/物候架-转轮-可拨-v10.html').replace(/\\/g, '/'));
    await page.waitForTimeout(500);
    const st = () => page.evaluate(() => ({ rot: __rack.rot, pulled: __rack.pulled, pulledK: __rack.pulledK, snap: !!__rack.snap, k: __rack.mainK(), c: __rack.tapMain(), bottom: __rack.mainQuad().BL.y, STEP: __rack.STEP, max: __rack.ROT_MAX, min: __rack.ROT_MIN }));
    const snapOk = s => Math.abs((s.rot + 50) / s.STEP - Math.round((s.rot + 50) / s.STEP)) < 0.01 && !s.snap;
    const drag = async (x, y, dx, dy, n) => { await page.mouse.move(x, y); await page.mouse.down();
      for (let i = 1; i <= n; i++){ await page.mouse.move(x + dx * i / n, y + dy * i / n); await page.waitForTimeout(16); }
      await page.mouse.up(); };
    let s = await st();
    ok(tag + ' 初始 rot=0·主卡=#4', Math.abs(s.rot) < 0.01 && s.k === 4, 'k=' + s.k);
    ok(tag + ' 转动范围 = [第一张到主卡位, 最后一张到主卡位]', s.min === -50 && s.max > 61 && s.max < 62, 'min=' + s.min + ' max=' + s.max.toFixed(1));
    // 1) 往下拖 160px → 轮转动 → 松手停在卡槽上·主卡换成上一张
    await drag(s.c.x, s.c.y, 0, 160, 8); await page.waitForTimeout(900);
    s = await st();
    ok(tag + ' 拖动后转轮且停在卡槽', s.rot < -3 && snapOk(s), 'rot=' + s.rot.toFixed(2));
    ok(tag + ' 拖后主卡换成上一张', s.k === 3, 'mainK=' + s.k);
    await page.screenshot({ path: path.join(out, 'rack-v10-' + tag + '-dragged.png') });
    // 2) 轻触主卡 → 掉出；再触 → 回位
    await page.mouse.click(s.c.x, s.c.y); await page.waitForTimeout(700);
    let p1 = await st();
    ok(tag + ' 轻触主卡掉出', p1.pulled > 0.99 && p1.pulledK === 3, 'pulled=' + p1.pulled.toFixed(2) + ' k=' + p1.pulledK);
    await page.screenshot({ path: path.join(out, 'rack-v10-' + tag + '-pulled.png') });
    await page.mouse.click(s.c.x, s.c.y); await page.waitForTimeout(700);
    let p2 = await st();
    ok(tag + ' 再触回位', p2.pulled === 0 && p2.pulledK === -1, 'pulled=' + p2.pulled + ' k=' + p2.pulledK);
    // 3) 掉出状态下拨轮 → 先回位再转
    await page.mouse.click(s.c.x, s.c.y); await page.waitForTimeout(600);
    await drag(s.c.x, s.c.y, 0, -240, 8); await page.waitForTimeout(900);
    let p3 = await st();
    ok(tag + ' 掉出时拨轮先回位', p3.pulled === 0 && p3.pulledK === -1 && p3.rot > p1.rot + 5 && snapOk(p3), 'pulled=' + p3.pulled + ' rot=' + p3.rot.toFixed(2));
    // 4) 到头：第一张已在主卡位时继续往下拖 → 回弹
    await page.evaluate(() => __rack.setRot(__rack.ROT_MIN)); await page.waitForTimeout(100);
    await drag(200, 300, 0, 200, 8);
    const mid = await page.evaluate(() => __rack.rot);
    await page.mouse.up().catch(() => {}); await page.waitForTimeout(900);
    let p4 = await st();
    ok(tag + ' 上头不硬停·松手回弹', mid < p4.min && p4.rot === p4.min, '拖到头 rot=' + mid.toFixed(2) + ' 松手后=' + p4.rot.toFixed(3));
    // 5) 下头：最后一张到主卡位·卡底在领地线上方(领地线 ≈ 屏高 88.5%)
    await page.evaluate(() => __rack.setRot(__rack.ROT_MAX)); await page.waitForTimeout(150);
    let p5 = await st();
    ok(tag + ' 最后一张到主卡位·卡底不压领地', p5.k === 9 && p5.bottom < 747, 'k=' + p5.k + ' 卡底=' + p5.bottom.toFixed(0));
    await page.screenshot({ path: path.join(out, 'rack-v10-' + tag + '-last.png') });
    // 6) 滚轮
    await page.mouse.move(200, 400); await page.mouse.wheel(0, 300); await page.waitForTimeout(900);
    let p6 = await st();
    ok(tag + ' 滚轮转轮', p6.rot < p5.rot - 5 && snapOk(p6), 'rot=' + p6.rot.toFixed(2));
    await ctx.close();
  }
  console.log(R.join('\n'));
  console.log('ERRORS:', JSON.stringify(errs));
  await browser.close();
})();

