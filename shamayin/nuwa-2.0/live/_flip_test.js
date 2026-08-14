// 街道翻转 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. 结构
ok('渲染翻转（完整三元）', s.includes("const x = sceneMode === 'street'\n        ? (viewX - worldPX) * visualScale + vw / 2\n        : (worldPX - viewX) * visualScale + vw / 2;"));
ok('getCell 翻转', s.includes('viewX - (ex - vw / 2) / visualScale'));
ok('首进公式翻转（+vw*0.25）', s.includes('0.5 * STEP + (cv.width / (window.devicePixelRatio || 1)) * 0.25'));
ok('地标锚定 clamp（右 0.6~0.9）', s.includes('const lo = c0 + (vw * 0.6 - vw / 2) / visualScale;') && s.includes('const hi = c0 + (vw * 0.9 - vw / 2) / visualScale;'));

// 2. 模拟：翻转后屏幕布局
const STEP = 40, vw = 1280;
// 首进 viewX
const viewX0 = 0.5 * STEP + vw * 0.25;  // 20 + 320 = 340
// 翻转渲染：x(col) = (viewX - worldPX)*scale + vw/2（scale=1）
const xOf = (col) => (viewX0 - (col * STEP + STEP / 2)) + vw / 2;
const xLandmark = xOf(0);   // 地标
const xEdge = xOf(-4);      // 呼吸边
const xStreet = xOf(10);    // 街道
ok('地标在屏幕右侧', xLandmark > vw * 0.6);
ok('呼吸边更右（地标右侧）', xEdge > xLandmark);
ok('街道在屏幕左侧（往左展开）', xStreet < xLandmark);
ok('首进地标中心在右 1/4', Math.abs(xLandmark - vw * 0.75) < 1);

// 3. getCell 与渲染互逆（点击命中正确）
const ex = xLandmark;  // 点击地标屏幕位置
const worldPX = viewX0 - (ex - vw / 2);  // 翻转 getCell
const col = Math.floor(worldPX / STEP);
ok('点击地标命中 col 0', col === 0);

// 4. clamp：右端不露白
const scale = 1;
const rightLimit = -4 * STEP + vw / (2 * scale);  // -160 + 640 = 480
ok('clamp 下限正确（480）', rightLimit === 480);
// viewX=480 时右边缘 col = (480 - 640)/40 = -4 → 呼吸边右端在屏幕右缘
ok('clamp 后右边缘 = 呼吸边右端', (480 - vw / 2) / STEP === -4);

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
