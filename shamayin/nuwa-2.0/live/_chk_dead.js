const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
// 确认疑似死代码的实际使用
const names = ['STREET_ROWS', 'SHIFTS', 'tabW2', 'contentY2', 'gridRows', 'vw2', 'vwC'];
for (const n of names) {
  const hits = [];
  lines.forEach((l, i) => {
    if (l.includes(n)) hits.push((i + 1) + ': ' + l.trim().substring(0, 90));
  });
  console.log('=== ' + n + '（' + hits.length + ' 处）===');
  hits.slice(0, 5).forEach(h => console.log('  ' + h));
  console.log('');
}
