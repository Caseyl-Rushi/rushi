// 点击修复自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. 丹元内不再有 to: p.from 的 eaves/issue response
const dSeg = s.substring(s.indexOf('const D ='), s.indexOf('const N ='));
ok('丹元无 eaves response 发皮肤', !dSeg.includes("to: p.from, channel: 'eaves.interact'"), true);
ok('丹元无 issue response 发皮肤', !dSeg.includes("to: p.from, channel: 'issue.interact'"), true);
// 2. 响应都发浮光
ok('eaves response → 浮光', dSeg.includes("to: '浮光', channel: 'eaves.interact', payload"));
ok('issue response → 浮光', dSeg.includes("to: '浮光', channel: 'issue.interact', payload"));
// 3. FG 注册齐全
const fgReg = s.match(/T\.register\('浮光', \[([\s\S]*?)\],/)[1];
ok('FG 注册 eaves.interact', fgReg.includes("'eaves.interact'"));
ok('FG 注册 issue.interact', fgReg.includes("'issue.interact'"));
// 4. FG 有对应 response 处理
ok('FG 处理 eaves response', s.includes("if (p.channel === 'eaves.interact' && p.type === 'response')"));
ok('FG 处理 issue response', s.includes("if (p.channel === 'issue.interact' && p.type === 'response')"));
// 5. 皮肤查询仍正常（查询 from 皮肤 → 丹元）
ok('皮肤查询 eaves.interact', s.includes("channel: 'eaves.interact', payload: { cell }"));
ok('皮肤查询 issue.interact', s.includes("channel: 'issue.interact', payload: { cell }"));

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
