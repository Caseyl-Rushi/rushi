// 出图：横卡小样 v15（手机 390×844·dpr2）。三张：横卡在主卡位 ／ 默认（横卡在下方）／ 全横卡。同时核数。
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const file = 'file:///' + path.resolve('docs/设计决策/样张/物候架-转轮-横卡-小样-v15.html').replace(/\\/g, '/');
  const out = path.resolve('docs/设计决策/样张');
  const errs = [];
  const shots = [['landmain', '?rot=-25.17'], ['mixed', ''], ['allland', '?all=land&rot=-25.17']];
  for (const [name, qs] of shots) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage(); page.on('pageerror', e => errs.push(name + ' ' + e.message));
    await page.goto(file + qs); await page.waitForTimeout(400);
    const info = await page.evaluate(() => {
      const S = window.__sample, mk = S.mainK(); const rows = [];
      for (let k = 0; k < 29; k++) { const q = S.quad(k); const yb = Math.max(q.BL.y, q.BR.y), yt = Math.min(q.TL.y, q.TR.y); if (yb < 0 || yt > 731) continue;
        const x0 = Math.min(q.TL.x, q.BL.x), x1 = Math.max(q.TR.x, q.BR.x); rows.push({ k: k, 形: S.shape(k) === 'L' ? '横' : '竖', 左: Math.round(x0), 右: Math.round(x1), 上: Math.round(yt), 下: Math.round(yb) }); }
      return { 主卡: mk, 主卡的形: S.shape(mk) === 'L' ? '横' : '竖', 主卡尺寸: S.size(mk), 可见的卡: rows };
    });
    await page.screenshot({ path: path.join(out, 'rack-v15-' + name + '.png') });
    console.log(name + '  主卡#' + info.主卡 + ' ' + info.主卡的形 + ' ' + JSON.stringify(info.主卡尺寸) + '  可见: ' + info.可见的卡.map(r => '#' + r.k + r.形 + '[' + r.左 + '..' + r.右 + ' y' + r.上 + '..' + r.下 + ']').join(' '));
    await ctx.close();
  }
  console.log('errors:', JSON.stringify(errs));
  await browser.close();
})();
