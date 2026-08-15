const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// FG 模块内 COLS/ROWS 定义
const fgStart = s.indexOf('const FG =');
const fgEnd = s.indexOf('const P =');
const fg = s.substring(fgStart, fgEnd);
const m1 = fg.match(/COLS\s*=\s*\d+/g);
const m2 = fg.match(/ROWS\s*=\s*\d+/g);
console.log('FG 内 COLS:', m1 ? m1.join(',') : '无');
console.log('FG 内 ROWS:', m2 ? m2.join(',') : '无');
// calcCellSize 完整（前后 200）
const i = s.indexOf('function calcCellSize');
console.log('--- calcCellSize 前 ---');
console.log(s.substring(i - 200, i + 30));
