const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 找 +1 热量调整
const lines = s.split('\n');
lines.forEach((l, i) => {
  if ((l.includes('adjustHeat') || l.includes('delta')) && (l.includes('1') || l.includes('+1') || l.includes('welcome') || l.includes('首次') || l.includes('new'))) {
    console.log((i + 1) + ': ' + l.trim().substring(0, 140));
  }
});
// echo.observe 的上报点（谁发 +1）
console.log('--- echo.observe 发送 ---');
lines.forEach((l, i) => {
  if (l.includes("echo.observe")) console.log((i + 1) + ': ' + l.trim().substring(0, 140));
});
