const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 矩阵函数内 dr → hsh（dr 在丹元闭包，FG 不可用；hsh 同分布 0~1）
const pairs = [
  ['dr(daySeed, 0, 33)', '((hsh(daySeed, 0, 33) % 1000) / 1000)'],
  ['dr(ct.id.length, i, 41)', '((hsh(ct.id.length, i, 41) % 1000) / 1000)'],
  ['dr(i, ct.id.length, 42)', '((hsh(i, ct.id.length, 42) % 1000) / 1000)'],
  ['dr(ct.id.length, i, 43)', '((hsh(ct.id.length, i, 43) % 1000) / 1000)'],
  ['dr(i, 5, 44)', '((hsh(i, 5, 44) % 1000) / 1000)']
];
let n = 0;
for (const [oldT, newT] of pairs) {
  if (s.includes(oldT)) { s = s.replaceAll(oldT, newT); n++; }
  else console.log('未找到:', oldT);
}
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('替换', n, '处');
