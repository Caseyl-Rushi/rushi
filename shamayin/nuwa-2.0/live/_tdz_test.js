// TDZ 修复验证
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };
ok('无 let settleFrames', !s.includes('let settleFrames'));
ok('函数属性时间戳', s.includes('settleAnchor._t0') && s.includes('Date.now() - settleAnchor._t0 > 5000'));
ok('收敛条件保留', s.includes('dx < 1 && dy < 1'));
console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
