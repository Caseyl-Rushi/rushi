// 撞墙修复验证
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };
ok('mousedown 打断归位', s.includes('FG.cancelScaleAnim();  // 用户拖动 = 放弃归位'));
ok('touchstart 打断归位', (s.match(/FG\.cancelScaleAnim\(\);/g) || []).length >= 2);
ok('cancelScaleAnim 导出', s.includes('function cancelScaleAnim()') && s.includes('cancelScaleAnim,'));
ok('settle 超时保护（函数属性 5s）', s.includes('Date.now() - settleAnchor._t0 > 5000'));
console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
