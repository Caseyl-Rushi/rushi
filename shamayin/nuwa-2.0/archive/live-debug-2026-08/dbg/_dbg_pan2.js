const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// pan 街道分支（FG）
const p = s.indexOf('pan: function');
console.log('=== pan ===');
console.log(s.substring(p, p + 700));
// 街道地形渲染（t === 'road' 前）
const r = s.indexOf("if (t === 'road' || t === 'crossroad')");
console.log('=== 渲染 road 前 600 ===');
console.log(s.substring(r - 600, r));
