const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let count = 0;

// 1. 丹元 response to: p.from → to: '浮光'（eaves/issue 面板响应）
const targets = [
  "T.send({ type: 'response', from: '丹元', to: p.from, channel: 'eaves.interact', payload",
  "T.send({ type: 'response', from: '丹元', to: p.from, channel: 'issue.interact', payload"
];
for (const t of targets) {
  while (s.includes(t)) {
    s = s.replace(t, t.replace("to: p.from", "to: '浮光'"));
    count++;
  }
}
console.log('响应改发浮光:', count, '处');

// 2. FG 注册补 issue.interact
const oldReg = "'filter.add', 'filter.remove', 'eaves.interact']";
const newReg = "'filter.add', 'filter.remove', 'eaves.interact', 'issue.interact']";
if (s.includes(oldReg)) {
  s = s.replace(oldReg, newReg);
  console.log('FG 注册补 issue.interact');
} else {
  console.log('❌ FG 注册模式未找到');
}

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('DONE');
