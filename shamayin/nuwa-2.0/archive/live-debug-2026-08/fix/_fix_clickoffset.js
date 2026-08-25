// 修复：阳台点击错位（getCell 未处理渲染的 40px 上移偏移）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

const oldText = `  function getCell(ex, ey) {
    if (overlayMode) return null;
    const dpr = window.devicePixelRatio || 1; const vw = cv.width / dpr, vh = cv.height / dpr;
    // 屏幕坐标 → 世界像素坐标 → 世界格坐标
    const worldPX = viewX + (ex - vw / 2) / visualScale;
    const worldPY = viewY + (ey - vh / 2) / visualScale;`;
const newText = `  function getCell(ex, ey) {
    if (overlayMode) return null;
    const dpr = window.devicePixelRatio || 1; const vw = cv.width / dpr, vh = cv.height / dpr;
    // 屏幕坐标 → 世界像素坐标 → 世界格坐标
    // 阳台渲染时画面整体上移 40px（视觉居中），点击换算必须同步补偿，否则整墙点击错位
    const liftY = sceneMode === 'balcony' ? Math.min(40, vh * 0.05) : 0;
    const worldPX = viewX + (ex - vw / 2) / visualScale;
    const worldPY = viewY + (ey - vh / 2 + liftY) / visualScale;`;
if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('getCell 阳台偏移修复 OK');
} else {
  console.log('NOT FOUND');
}
