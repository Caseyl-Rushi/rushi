const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const oldText = `          const e = BR.getEaves(key) || { state: 'empty', relic: null, cooldownUntil: null };
          T.send({ type: 'response', from: '丹元', to: '浮光', channel: 'eaves.interact', payload: { key, state: e.state, relic: e.relic } });`;
const newText = `          const e = BR.getEaves(key) || { state: 'empty', relic: null, cooldownUntil: null };
          T.send({ type: 'response', from: '丹元', to: '浮光', channel: 'eaves.interact', payload: eavesPayload(key) });`;
let n = 0;
while (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  n++;
}
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('替换剩余', n, '处');
