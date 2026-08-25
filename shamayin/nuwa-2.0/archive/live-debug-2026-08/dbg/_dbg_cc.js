const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// clampBalconyViewY
const i = s.indexOf('function clampBalconyViewY');
console.log('=== clampBalconyViewY ===');
console.log(s.substring(i, i + 350));
// render 里调用处
const r = s.indexOf('if (sceneMode === ' + String.fromCharCode(39) + 'balcony' + String.fromCharCode(39) + ') clampBalconyViewY();');
console.log('=== render 调用 ===');
console.log(s.substring(r - 50, r + 80));
// pan 阳台调用
const p = s.indexOf('clampBalconyViewY();', s.indexOf('pan: function'));
console.log('=== pan 阳台调用 ===');
console.log(s.substring(p - 200, p + 30));
// render 街道 clamp 块
const st = s.indexOf('萤火巷：右端回卷锚定');
console.log('=== render 街道 clamp ===');
console.log(s.substring(st - 30, st + 450));
// pullAnchor
const pa = s.indexOf('function pullAnchor');
console.log('=== pullAnchor ===');
console.log(s.substring(pa, pa + 400));
