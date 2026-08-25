const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
// 所有 from: 非字面量
lines.forEach((l, i) => {
  if (l.includes('from:')) {
    const fm = l.match(/from:\s*([^,}]+)/);
    if (fm && !/^'[^']*'/.test(fm[1].trim())) {
      console.log((i + 1) + ': ' + l.trim().substring(0, 120));
    }
  }
});
// 特殊：响应转发 from: p.from
console.log('\n--- 响应类（to: p.from / replyTo）---');
lines.forEach((l, i) => {
  if (l.includes('to: p.from') || l.includes('replyTo: p.id')) console.log((i + 1) + ': ' + l.trim().substring(0, 100));
});
