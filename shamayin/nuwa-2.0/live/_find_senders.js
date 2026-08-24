const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 精确匹配 T.send 调用里的 from（T.send({ ... from: 'X' ...）
const regs = new Set();
let m;
const re1 = /T\.register\('([^']+)'/g;
while ((m = re1.exec(s))) regs.add(m[1]);
const senders = {};
const re2 = /T\.send\(\{[^}]*?from:\s*'([^']+)'/g;
while ((m = re2.exec(s))) senders[m[1]] = (senders[m[1]] || 0) + 1;
console.log('=== T.send 发送者统计 ===');
for (const [k, v] of Object.entries(senders)) {
  const reg = regs.has(k) ? '✅ 已注册' : '❌ 未注册';
  console.log('  ' + k + ' × ' + v + ' ' + reg);
}
