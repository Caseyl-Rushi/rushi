const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 1. 皮肤模块是否 T.register
const pSeg = s.substring(s.indexOf('const P ='), s.indexOf('const BR ='));
console.log('皮肤模块含 T.register:', pSeg.includes('T.register'));
// 2. 所有 response to: p.from 的 send
let i = 0, n = 0;
while ((i = s.indexOf('to: p.from', i)) >= 0) {
  const pre = s.substring(Math.max(0, i - 120), i + 15);
  const chM = pre.match(/channel: '([\w.]+)'/);
  console.log('response to p.from @', i, '| channel:', chM ? chM[1] : '?');
  i += 12; n++;
}
console.log('共', n, '处 to: p.from');
// 3. 浮光注册的通道（确认 FG 能接收）
const fgReg = s.match(/T\.register\('浮光', \[([\s\S]*?)\],/);
console.log('FG 注册:', fgReg ? fgReg[1].replace(/\n/g, ' ') : 'NOT FOUND');
