const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
// STREET_LEADING_MARGIN 定义行 + 它所在的 IIFE 边界
lines.forEach((l, i) => {
  if (l.includes('STREET_LEADING_MARGIN') || l.includes('STREET_ROWS = 36')) {
    console.log((i + 1) + ': ' + l.trim().substring(0, 100));
  }
});
// 找最近的 IIFE 边界（前后）
const idx = lines.findIndex(l => l.includes('STREET_LEADING_MARGIN = 4'));
if (idx >= 0) {
  console.log('--- 定义行附近模块边界 ---');
  for (let i = Math.max(0, idx - 20); i < idx + 20; i++) {
    if (lines[i].includes('const ') || lines[i].includes('(() =>') || lines[i].includes('})()') || lines[i].includes('const FG') || lines[i].includes('const 阵元')) {
      console.log((i + 1) + ': ' + lines[i].trim().substring(0, 90));
    }
  }
}
// FG 模块起点
const fg = s.indexOf('const FG');
console.log('--- FG 起点附近 ---');
console.log(lines.slice(fg - 3, fg + 3).map((l, i) => (fg - 2 + i) + ': ' + l.trim().substring(0, 80)).join('\n'));
