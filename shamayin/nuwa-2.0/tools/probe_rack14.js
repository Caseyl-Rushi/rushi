// 物候架转轮可拨 v14·探针：在 v13 的基础上加「摁住打开」四项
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
    await page.goto('file:///' + path.resolve('docs/设计决策/样张/物候架-转轮-可拨-v14.html').replace(/\\/g, '/'));
    await page.waitForTimeout(500);
    const st = () => page.evaluate(() => {
      const N = __rack.N, vis = [];
      for (let k = 0; k < N; k++){ let a = __rack.angleOf(k); const an = ((a % 360) + 540) % 360 - 180; if (an < 40 && an > -100) vis.push([k, +an.toFixed(1)]); }
      return { rot: __rack.rot, pulled: __rack.pulled, pulledK: __rack.pulledK, snap: !!__rack.snap, k: __rack.mainK(), c: __rack.tapMain(), opened: __rack.opened, STEP: __rack.STEP, N: N, vis: vis };
    });
    const snapOk = s => Math.abs((s.rot + 50) / s.STEP - Math.round((s.rot + 50) / s.STEP)) < 0.01 && !s.snap;
    const drag = async (x, y, dx, dy, n) => { await page.mouse.move(x, y); await page.mouse.down();
      for (let i = 1; i <= n; i++){ await page.mouse.move(x + dx * i / n, y + dy * i / n); await page.waitForTimeout(16); }
      await page.mouse.up(); };
    const pull = async c => { await page.mouse.click(c.x, c.y); await page.waitForTimeout(650); };
    let s = await st();
    ok(tag + ' 卡均匀布满整圈(29 张·间距相等)', s.N === 29 && s.vis.slice(0, 10).every((v, i, arr) => i === 0 || Math.abs((arr[i-1][1] - v[1]) - +s.STEP.toFixed(1)) < 0.15), '可见 ' + s.vis.length + ' 张');
    ok(tag + ' 初始主卡=#4', s.k === 4, 'k=' + s.k + ' rot=' + s.rot);
    // A) 轻触主卡掉出
    await pull(s.c); let p1 = await st();
    ok(tag + ' 轻触主卡掉出', p1.pulled > 0.99 && p1.pulledK === 4 && !p1.opened, 'pulled=' + p1.pulled.toFixed(2) + ' k=' + p1.pulledK);
    // B) 在掉出的卡上快速点一下(150ms) = 回位(不是打开)
    let pc = await page.evaluate(() => __rack.pullCenter());
    await page.mouse.move(pc.x, pc.y); await page.mouse.down(); await page.waitForTimeout(150); await page.mouse.up(); await page.waitForTimeout(650);
    let p2 = await st();
    ok(tag + ' 掉出的卡上快速点一下=回位·不打开', p2.pulled === 0 && p2.pulledK === -1 && !p2.opened, 'pulled=' + p2.pulled + ' opened=' + p2.opened);
    // C) 再掉出 → 摁住 450ms → 打开(手指还按着) → 松手不关
    await pull(s.c);
    pc = await page.evaluate(() => __rack.pullCenter());
    await page.mouse.move(pc.x, pc.y); await page.mouse.down(); await page.waitForTimeout(200);
    let mid = await page.evaluate(() => __rack.opened);
    await page.waitForTimeout(300);
    let h1 = await page.evaluate(() => ({opened: __rack.opened, pulled: __rack.pulled}));
    await page.mouse.up(); await page.waitForTimeout(400);
    let h2 = await st();
    ok(tag + ' 摁住 200ms 还没开·350ms 后打开', mid === false && h1.opened === true && h1.pulled > 0.99, '200ms=' + mid + ' 后=' + JSON.stringify(h1));
    ok(tag + ' 摁住打开后松手不关·轮没转', h2.opened === true && h2.pulled > 0.99 && !h2.snap && h2.k === 4, 'opened=' + h2.opened + ' rot=' + h2.rot.toFixed(2));
    await page.screenshot({ path: path.join(out, 'rack-v14-' + tag + '-opened.png') });
    // D) 打开后轻点空白处 = 放回轮上
    await page.mouse.click(200, 120); await page.waitForTimeout(750);
    let h3 = await st();
    ok(tag + ' 打开后轻点空白=放回', h3.opened === false && h3.pulled === 0 && h3.pulledK === -1, 'opened=' + h3.opened + ' pulled=' + h3.pulled);
    // E) 掉出时直接拖动 = 先回位再转轮(摁住计时作废)
    await pull(s.c);
    await drag(s.c.x, s.c.y, 0, -240, 8); await page.waitForTimeout(900);
    let p3 = await st();
    ok(tag + ' 掉出时拨轮先回位·不误开', p3.pulled === 0 && p3.pulledK === -1 && !p3.opened && p3.rot > 1 && snapOk(p3), 'pulled=' + p3.pulled + ' opened=' + p3.opened + ' rot=' + p3.rot.toFixed(2));
    // F) 循环：转一整圈回到同一画面
    await page.evaluate(() => __rack.setRot(0)); await page.waitForTimeout(120); s = await st();
    const a0 = s.vis.map(v => v[1]);
    await page.evaluate(() => __rack.setRot(360)); await page.waitForTimeout(120);
    let p4 = await st();
    ok(tag + ' 循环：转一整圈回到同一画面', p4.k === s.k && JSON.stringify(a0) === JSON.stringify(p4.vis.map(v => v[1])), 'k=' + p4.k + ' rot=' + p4.rot);
    // G) 掉出后用滚轮转轮 → 卡必须先缩回·不能一直盖在上面跟着轮子走
    await page.evaluate(() => __rack.setRot(0)); await page.waitForTimeout(120);
    await pull(s.c);
    await page.mouse.move(200, 400); await page.mouse.wheel(0, 300); await page.waitForTimeout(1000);
    let g1 = await st();
    ok(tag + ' 掉出后滚轮转轮→卡缩回·不再盖在上面', g1.pulled === 0 && g1.pulledK === -1 && !g1.opened, 'pulled=' + g1.pulled + ' k=' + g1.pulledK + ' rot=' + g1.rot.toFixed(2));
    // H) 猛拨后立刻轻点主卡(轮子还在惯性滑动) → 掉出的卡必须停在主卡位
    await page.mouse.move(200, 300); await page.mouse.down();
    for (let j = 1; j <= 6; j++){ await page.mouse.move(200, 300 - 40*j); await page.waitForTimeout(12); }
    await page.mouse.up(); await page.waitForTimeout(60);
    const c2 = await page.evaluate(() => __rack.tapMain());
    await page.mouse.click(c2.x, c2.y); await page.waitForTimeout(700);
    let h = await page.evaluate(() => ({pulled: __rack.pulled, k: __rack.pulledK, snap: !!__rack.snap, a: __rack.angleOf(__rack.pulledK)}));
    let an = ((h.a % 360) + 540) % 360 - 180;
    ok(tag + ' 惯性滑动中轻点→掉出的卡停在主卡位', h.pulled > 0.99 && !h.snap && Math.abs(an + 30) < 0.5, 'pulled=' + h.pulled.toFixed(2) + ' 角=' + an.toFixed(1));
    // I) 叠放顺序：把轮子扫一圈多·每个转角都应该是「轮上靠下的卡盖住靠上的卡」(绕一圈回来的卡不能浮到最上面)
    await page.mouse.click(200, 120); await page.waitForTimeout(600);          // 先把 H 步掉出的卡放回
    const z = await page.evaluate(async () => {
      const norm = a => ((a % 360) + 540) % 360 - 180;
      const inside = (c, x, y) => { const P = [c.TL, c.TR, c.BR, c.BL]; let s = 0;
        for (let i = 0; i < 4; i++){ const A = P[i], B = P[(i+1)%4], cr = (B.x-A.x)*(y-A.y) - (B.y-A.y)*(x-A.x); if (cr) s += cr > 0 ? 1 : -1; }
        return Math.abs(s) === 4; };
      const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      let bad = 0, rots = 0, ex = null;
      for (let rot = -200; rot <= 200; rot += 6.2){
        __rack.setRot(rot); await frame(); rots++;
        const ord = __rack.order(), cs = ord.map(k => ({ k, a: norm(__rack.angleOf(k)), q: __rack.quad(k) }));
        for (let i = 0; i < ord.length; i++) for (let j = i + 1; j < ord.length; j++){
          const A = cs[i], B = cs[j];                                 // A 先画(在下层)·B 后画(在上层)
          if (Math.abs(A.a - B.a) < 0.5) continue;
          const lo = A.a < B.a ? A : B, hi = A.a < B.a ? B : A;        // lo=轮上靠下(应在最上层)·hi=靠上
          const xs = [lo.q.TL.x, lo.q.TR.x, lo.q.BR.x, lo.q.BL.x], ys = [lo.q.TL.y, lo.q.TR.y, lo.q.BR.y, lo.q.BL.y];
          let ov = false;
          for (let gx = 0; gx < 8 && !ov; gx++) for (let gy = 0; gy < 8 && !ov; gy++){
            const x = Math.min(...xs) + (Math.max(...xs) - Math.min(...xs))*(gx + 0.5)/8, y = Math.min(...ys) + (Math.max(...ys) - Math.min(...ys))*(gy + 0.5)/8;
            if (x >= 0 && x <= innerWidth && y >= 0 && y <= innerHeight && inside(lo.q, x, y) && inside(hi.q, x, y)) ov = true; }
          if (ov && lo === A){ bad++; if (!ex) ex = { rot: +rot.toFixed(1), 被压住的: lo.k, 浮在上面的: hi.k }; }   // 靠下的先画=被压住=错
        }
      }
      return { rots: rots, bad: bad, ex: ex }; });
    ok(tag + ' 叠放顺序：扫一圈多·没有靠下的卡被压住', z.bad === 0 && z.rots > 60, JSON.stringify(z));
    await ctx.close();
  }
  console.log(R.join('\n'));
  console.log('ERRORS:', JSON.stringify(errs));
  await browser.close();
})();
