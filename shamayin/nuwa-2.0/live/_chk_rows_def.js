const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
// STREET_ROWS / STREET_END_COL / STREET_LEADING_MARGIN 定义位置
lines.forEach((l, i) => {
  if (l.includes('const STREET_LEADING_MARGIN') || l.includes('const STREET_END_COL') || l.includes('const STREET_ROWS')) {
    console.log((i + 1) + ': ' + l.trim().substring(0, 100));
  }
});
// script 起始行
const si = s.indexOf('<script>');
console.log('script 起始:', si, '(文件第', s.substring(0, si).split('\n').length, '行)');
// 检查 STREET_ROWS 是否在 _ldStart 之前（顶层）
const code = s.match(/<script>([\s\S]*?)<\/script>/)[1];
console.log('STREET_ROWS 在 _ldStart 前:', code.indexOf('const STREET_ROWS') < code.indexOf('var _ldStart'));
// expand 使用点确认
const lines2 = s.split('\n');
lines2.forEach((l, i) => {
  if (l.includes('STREET_ROWS / 2') || l.includes('STREET_ROWS * STEP')) console.log((i + 1) + ': ' + l.trim().substring(0, 110));
});
