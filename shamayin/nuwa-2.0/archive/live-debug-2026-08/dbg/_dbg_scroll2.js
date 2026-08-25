const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const i = s.indexOf('streetLastViewX = viewX; streetLastViewY = viewY;');
console.log('--- 保存街道位置 ---');
console.log(s.substring(i - 100, i + 100));
// 街道进入分支（streetLastViewX 读取）
const j = s.indexOf('streetLastViewX !== null');
console.log('--- 街道进入 ---');
console.log(s.substring(j - 200, j + 100));
