const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 6b. getMinVisual 街道（实际文本无注释）
const old6 = `      return vh / (36 * STEP);`;
const new6 = `      return vh / (STREET_ROWS * STEP);  // 20 行恰好纵向填满（适配 20:9·Casey 定调）`;
if (!s.includes(old6)) { console.log('FAIL 6b'); process.exit(1); }
s = s.replace(old6, new6);
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('getMinVisual OK');
