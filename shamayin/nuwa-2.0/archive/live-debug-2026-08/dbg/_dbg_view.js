const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const dSeg = s.substring(s.indexOf('const D ='), s.indexOf('const N ='));
console.log('eavesPayload( 次数:', (dSeg.match(/eavesPayload\(/g) || []).length);
console.log('内联 payload { key, state, relic:', (dSeg.match(/payload: \{ key, state: e\.state, relic: e\.relic \}/g) || []).length);
// 打印所有 eaves.interact response 上下文
let i = 0;
while ((i = dSeg.indexOf("channel: 'eaves.interact', payload", i)) >= 0) {
  console.log('@', i, '|', dSeg.substring(i, i + 70).replace(/\n/g, ' '));
  i += 30;
}
