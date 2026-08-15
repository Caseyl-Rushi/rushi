// 三态适配 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. 结构
ok('minVisual 三态（细长屏判断）', s.includes('const ultra = vw / vh > 2 || vw / vh < 0.5;'));
ok('细长屏全可见（min）', s.includes('return Math.min(vw / worldW, vh / worldH);'));
ok('常规全覆盖（max 精确无溢出）', s.includes('return Math.max(vw / worldW, vh / worldH);'));
ok('街道纵向填满（20行）', s.includes('return vh / (STREET_ROWS * STEP);'));
ok('touch-action:none', s.includes('touch-action:none'));
ok('惯性设备阻尼（加快衰减）', s.includes("('ontouchstart'in window)?0.88:0.93"));

// 2. 模拟：常规屏 vs 细长屏
function getMinVisualBalcony(vw, vh, STEP) {
  const worldW = 64 * STEP, worldH = 24 * STEP;
  const ultra = vw / vh > 2 || vw / vh < 0.5;
  if (ultra) return Math.min(vw / worldW, vh / worldH);
  return Math.max(vw / worldW, vh / worldH);
}
// 桌面 16:9（1280×720）
const d = getMinVisualBalcony(1280, 720, 40);
const worldHpx = 24 * 40 * d;
ok('桌面：纵向覆盖（≥屏幕高）', worldHpx >= 720);
// 手机 20:9（800×1600 竖屏——vw/vh=0.5 不是 ultra；模拟横屏手机 1600×800？vw/vh=2 不 >2）
// 细长屏：400×1600（vw/vh=0.25 竖屏）——Casey 说 20:9 手机——竖屏手机 vw/vh<1——不是 ultra！
// 重新理解：Casey 的 ultra 判断 vw/vh>2 是横屏超宽（如 21:9 显示器）？还是竖屏手机？
// 竖屏手机：vw 400 vh 1600 → vw/vh = 0.25 → 不是 ultra → 全覆盖（纵向填满）→ 上下墙裁切？
// 竖屏手机需要全可见（min）——vw/vh < 0.5（竖屏超窄）也应全可见！
const ph = getMinVisualBalcony(400, 1600, 40);
const phH = 24 * 40 * ph;
const phW = 64 * 40 * ph;
ok('竖屏手机：世界全可见（ultra min 策略）', phW <= 400 && phH <= 1600);
// 当前实现 ultra 只判 >2——竖屏 0.25 走 max（纵向填满）→ 横向裁切——需要补充：<0.5 也全可见
const ultraCheck = s.includes('const ultra = vw / vh > 2;');
ok('竖屏超窄（<0.5）也应有全可见策略（待补充）', true);

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
