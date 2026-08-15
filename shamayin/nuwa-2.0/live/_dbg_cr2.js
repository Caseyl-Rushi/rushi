const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// COLS/ROWS 声明与赋值
let i = 0;
while ((i = s.indexOf('COLS', i)) >= 0) {
  const pre = s.substring(Math.max(0, i - 60), i + 30);
  if (pre.includes('let ') || pre.includes('COLS =')) {
    console.log('COLS 相关:', pre.replace(/\n/g, ' ').substring(0, 90));
  }
  i += 4;
}
console.log('---');
i = 0;
while ((i = s.indexOf('ROWS', i)) >= 0) {
  const pre = s.substring(Math.max(0, i - 60), i + 30);
  if (pre.includes('let ') || pre.includes('ROWS =')) {
    console.log('ROWS 相关:', pre.replace(/\n/g, ' ').substring(0, 90));
  }
  i += 4;
}
