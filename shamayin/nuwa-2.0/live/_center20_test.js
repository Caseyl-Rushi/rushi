// 19 格修复验证：全可见时世界中心 0（20 格完全对称）
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };
ok('街道全可见 → 世界中心 0', s.includes('if (worldH <= visH) viewY = 0;'));
ok('街道全可见用世界中心（阳台保留 centerY 正常）', s.includes('if (worldH <= visH) viewY = 0;') && s.includes('const centerY = 11.5 * STEP;'));
console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
