const fs = require('fs');
// 1. _lift_test.js：直接重写干净版本
const cleanLift = `const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\\r\\n/g, '\\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };
// lift（40px 上移）机制已删除：垂直对称由 clampCamera 中心行偏移保证
ok('无 lift 机制', !s.includes('liftY') && !s.includes('function lift'));
ok('垂直对称由 clampCamera 中心行保证（阳台 11.5）', s.includes('const centerY = 11.5 * STEP;'));
ok('街道中心行 0（0.5STEP）', s.includes('const centerY = 0.5 * STEP;'));
console.log('\\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
`;
fs.writeFileSync('_lift_test.js', cleanLift);

// 2. _tristate_test.js：竖屏手机断言——看模拟逻辑后修正
let t = fs.readFileSync('_tristate_test.js', 'utf8');
// 找到竖屏手机模拟段
const i = t.indexOf('竖屏手机');
console.log('--- tristate 竖屏段 ---');
console.log(t.substring(i - 500, i + 200));
