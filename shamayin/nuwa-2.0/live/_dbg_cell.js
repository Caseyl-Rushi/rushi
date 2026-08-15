const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// CELL 定义
const i = s.indexOf('const CELL');
console.log('CELL 定义:', s.substring(i, i + 120));
const j = s.indexOf('const STEP');
console.log('STEP 定义:', s.substring(j, j + 120));
// calcCellSize
const k = s.indexOf('function calcCellSize');
console.log('calcCellSize:', s.substring(k, k + 300));
// sSTEP/sCELL 使用
const m = s.indexOf('const sSTEP');
console.log('sSTEP 处:', s.substring(m - 100, m + 200));
