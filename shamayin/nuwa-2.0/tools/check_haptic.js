// 震动开关检查：默认应当开（?haptic=0 才关）；不支持的档位仍返回 false；并报告这个浏览器有没有 navigator.vibrate
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  for (const q of ['', '?haptic=0', '?haptic=1']) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto('http://localhost:8001/box.html' + q + (q ? '&' : '?') + 'spin=0&idb=0&cb=' + Date.now());
    await page.waitForTimeout(2500);
    const r = await page.evaluate(() => ({
      hasVibrate: typeof navigator.vibrate === 'function',
      seal: window.RSSPRING.haptic('seal'), snap: window.RSSPRING.haptic('snap'), post: window.RSSPRING.haptic('post'), soft: window.RSSPRING.haptic('soft')
    }));
    console.log((q || '(默认)') + '  ' + JSON.stringify(r));
    await ctx.close();
  }
  await browser.close();
})();
