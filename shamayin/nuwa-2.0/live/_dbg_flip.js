const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 渲染 x 计算
const i = s.indexOf('const worldPX = cell.space.col * STEP');
console.log('渲染 x:', JSON.stringify(s.substring(i, i + 150)));
// getCell 世界坐标
const j = s.indexOf('const worldPX = viewX + (ex - vw / 2) / visualScale;');
console.log('getCell:', JSON.stringify(s.substring(j - 30, j + 150)));
