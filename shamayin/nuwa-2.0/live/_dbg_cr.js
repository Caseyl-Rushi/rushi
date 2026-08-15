const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// COLS/ROWS
const i = s.indexOf('let COLS');
if (i < 0) { const j = s.indexOf('COLS ='); console.log('COLS = 定义:', s.substring(j - 30, j + 80)); }
else console.log('COLS:', s.substring(i, i + 80));
const k = s.indexOf('let ROWS');
if (k < 0) { const l = s.indexOf('ROWS ='); console.log('ROWS = 定义:', s.substring(l - 30, l + 80)); }
else console.log('ROWS:', s.substring(k, k + 80));
// minVisual 当前
const m = s.indexOf('const minVisual = Math.max');
console.log('minVisual:', s.substring(m, m + 250));
