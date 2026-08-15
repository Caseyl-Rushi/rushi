const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const i = s.indexOf('function calcCellSize');
console.log(s.substring(i, i + 500));
// STEP 定义
const j = s.indexOf('const STEP');
console.log('--- STEP ---');
console.log(s.substring(j, j + 120));
