const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const m = s.match(/<script>([\s\S]*?)<\/script>/);
const code = m[1];
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

ok('STREET_LEADING_MARGIN 顶层定义（_ldStart 前）', code.indexOf('const STREET_LEADING_MARGIN') < code.indexOf('var _ldStart'));
ok('S 模块无重复定义（全文件仅 1 处定义）', (code.split('const STREET_LEADING_MARGIN').length - 1) === 1);
ok('clampCamera 引用常量', code.includes('STREET_LEADING_MARGIN * STEP'));
ok('S 模块内无残留定义行', !code.includes('STREET_ROWS = 36;  // 萤火巷纵向定宽 36 行\n  const STREET_LEADING_MARGIN'));
// 关键验证：进入街道时 clampCamera 不抛 ReferenceError（常量在作用域）
ok('顶层 const 与 IIFE 同级可访问', code.indexOf('const STREET_LEADING_MARGIN') > -1 && code.indexOf('const S = (() =>') > code.indexOf('const STREET_LEADING_MARGIN'));
console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
