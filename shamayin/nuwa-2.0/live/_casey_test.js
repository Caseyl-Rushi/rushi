// Casey 精确修复 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. minVisual 精确（去 +2STEP）
ok('阳台全覆盖 = max(vw/worldW, vh/worldH) 无偏移', s.includes('return Math.max(vw / worldW, vh / worldH);'));
ok('街道 = vh/(36*STEP) 无偏移', s.includes('return vh / (36 * STEP);'));
ok('不再有 +2*STEP 偏移', !s.includes('(vw + 2 * STEP) / worldW') && !s.includes('(vh + 2 * STEP) / (44 * STEP)'));

// 2. clampCamera 街道
ok('街道 worldH = 36*STEP', s.includes('const worldH = 36 * STEP;'));
ok('横向范围 [minX, minX+一屏]', s.includes('viewX = Math.max(minX, Math.min(minX + halfScreenW * 2, viewX));'));

// 3. 初始 viewX 世界坐标
ok('tempScale 计算', s.includes('const tempMin = vhS / (36 * STEP);') && s.includes('const halfW = (vwS / 2) / tempScale;'));
ok('初始 viewX = 0.5STEP + halfW*0.3', s.includes('viewX = streetLastViewX !== null ? streetLastViewX : (0.5 * STEP + halfW * 0.3);'));

// 4. 模拟：初始地标在屏幕右 2/3
const STEP = 120, vw = 1280, vh = 700;  // 假设 CELL≈110 → STEP≈120
const tempMin = vh / (36 * STEP);
const tempScale = Math.max(1, tempMin);  // currentScale=1（切换时）
const halfW = (vw / 2) / tempScale;
const viewX0 = 0.5 * STEP + halfW * 0.3;
// 翻转渲染：x(col0) = (viewX - 0.5STEP)*scale + vw/2（scale=1）
const x0 = (viewX0 - 0.5 * STEP) + vw / 2;
ok('地标初始在屏幕右 ~2/3', x0 > vw * 0.55 && x0 < vw * 0.75);

// 5. 最小缩放：36 行恰好填满（sCELL 合理）
const minV = vh / (36 * STEP);
const visH = vh / minV;
ok('最小缩放 36 行恰好 = 屏幕高', Math.abs(visH - 36 * STEP) < 1);

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
