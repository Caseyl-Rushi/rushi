const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 找女娲模块 + 省略号 fallback
const lines = s.split('\n');
lines.forEach((l, i) => {
  if (l.includes('女娲') && (l.includes('const') || l.includes('function') || l.includes('register') || l.includes("'对话'"))) {
    console.log((i + 1) + ': ' + l.trim().substring(0, 130));
  }
});
console.log('--- 省略号 ---');
let idx = 0, cnt = 0;
while ((idx = s.indexOf('……', idx)) >= 0 && cnt < 10) {
  console.log('位置 ' + idx + ': ' + s.substring(idx - 60, idx + 40).replace(/\n/g, ' '));
  idx += 2; cnt++;
}
