const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };
// lift（40px 上移）机制已删除：垂直对称由 clampCamera 中心行偏移保证
ok('无 lift 机制', !s.includes('liftY') && !s.includes('function lift'));
ok('垂直对称由 clampCamera 中心行保证（阳台 11.5）', s.includes('const centerY = 11.5 * STEP;'));
ok('街道全可见 → 世界中心 0（20 格对称）', s.includes('if (worldH <= visH) viewY = 0;'));
console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
