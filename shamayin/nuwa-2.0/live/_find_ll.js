const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 检查 lastLogin 所有使用点
const lines = s.split('\n');
lines.forEach((l, i) => {
  if (l.includes('lastLogin')) console.log((i + 1) + ': ' + l.trim().substring(0, 130));
});
