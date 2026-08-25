const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 找 velX 赋值点（mouseup 前的手速计算）
const lines = s.split('\n');
lines.forEach((l, i) => {
  if (l.includes('velX') || l.includes('velY')) console.log((i + 1) + ': ' + l.trim().substring(0, 120));
});
