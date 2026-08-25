const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 0.15 下限 → 0.05（街道 minVisual 可精确填满：36 行 = 屏幕，全景可及）
const oldText = `    const minVisual = Math.max(0.15, (() => {`;
const newText = `    // 下限 0.05（防极端）：minVisual 必须能精确填满（街道 CELL 大时 vh/(36*STEP) 可能 < 0.15）
    const minVisual = Math.max(0.05, (() => {`;
if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('0.15→0.05 OK');
} else {
  console.log('NOT FOUND');
}
