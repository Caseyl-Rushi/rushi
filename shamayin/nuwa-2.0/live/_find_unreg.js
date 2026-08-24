const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 提取所有注册的模块名
const regs = new Set();
let m;
const re1 = /T\.register\('([^']+)'/g;
while ((m = re1.exec(s))) regs.add(m[1]);
// 提取所有 from: 'XXX'
const froms = new Set();
const re2 = /from:\s*'([^']+)'/g;
while ((m = re2.exec(s))) froms.add(m[1]);
console.log('=== 已注册模块 ===');
console.log([...regs].join(', '));
console.log('\n=== 发送者但未注册 ===');
const unreg = [...froms].filter(f => !regs.has(f) && f !== '通衢');
console.log(unreg.length ? unreg.join(', ') : '无（全部已注册）');
console.log('\n=== 未注册发送者的使用点 ===');
if (unreg.length) {
  unreg.forEach(u => {
    let idx = 0, c = 0;
    while ((idx = s.indexOf("from: '" + u + "'", idx)) >= 0 && c < 3) {
      console.log('  ' + s.substring(idx - 60, idx + 40).replace(/\n/g, ' '));
      idx += 5; c++;
    }
  });
}
