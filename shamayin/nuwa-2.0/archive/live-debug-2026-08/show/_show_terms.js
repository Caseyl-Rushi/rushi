const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// TERRAINS / hash 定义
const i = s.indexOf('const TERRAINS');
console.log('=== TERRAINS ===');
console.log(s.substring(i, i + 400));
const j = s.indexOf('function hash(');
console.log('\n=== hash ===');
console.log(s.substring(j, j + 300));
