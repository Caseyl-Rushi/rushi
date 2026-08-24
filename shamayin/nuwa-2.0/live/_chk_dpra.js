const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
// dprA 使用点
lines.forEach((l, i) => {
  if (l.includes('dprA')) console.log((i + 1) + ': ' + l.trim().substring(0, 110));
});
