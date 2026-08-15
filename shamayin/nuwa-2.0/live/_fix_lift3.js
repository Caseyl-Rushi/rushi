const fs = require('fs');
// 修复 _lift_test.js 残留截断
let l = fs.readFileSync('_lift_test.js', 'utf8');
const bad = l.split('\n').filter(x => x.includes('cale) * 0.5'));
for (const line of bad) l = l.replace(line + '\n', '');
// 确保有"无 lift"断言
if (!l.includes('无 lift')) {
  l = l.replace("const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };",
    "const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };\nok('无 lift（垂直对称由 clampCamera 中心行保证）', !s.includes('liftY'));");
}
fs.writeFileSync('_lift_test.js', l);
console.log('lift fixed, lines:', l.split('\n').length);
