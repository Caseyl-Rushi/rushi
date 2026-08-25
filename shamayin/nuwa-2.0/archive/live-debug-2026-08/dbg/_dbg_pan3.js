const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// pan 街道分支
const i = s.indexOf('pan: function');
const seg = s.substring(i, i + 500);
const j = seg.indexOf('if (sceneMode === \'street\')');
console.log('--- pan 街道 ---');
console.log(seg.substring(j, j + 150));
// 惯性
const k = s.indexOf('startInertia');
console.log('--- 惯性 ---');
console.log(s.substring(k, k + 400));
