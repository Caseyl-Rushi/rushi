const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 1. 皮肤注册
const pReg = s.match(/T\.register\('皮肤', \[([\s\S]*?)\],/);
console.log('皮肤注册:', pReg ? pReg[1].replace(/\n/g, ' ') : 'NOT FOUND');
// 2. 9 处 to: p.from 上下文（前 260 字符找 channel 和 from）
let i = 0;
while ((i = s.indexOf('to: p.from', i)) >= 0) {
  const seg = s.substring(Math.max(0, i - 320), i + 30);
  const chM = seg.match(/channel: '([\w.]+)'/g);
  const fM = seg.match(/from: '([^']+)'/g);
  console.log('@' + i, '|', fM ? fM.join(' ') : '', '|', chM ? chM.join(' ') : 'NO-CHANNEL');
  i += 12;
}
