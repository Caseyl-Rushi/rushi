// 矩阵 hsh 替换 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. 矩阵函数内无 dr，用 hsh
const m = s.indexOf('function drawContractMatrix');
const body = s.substring(m, s.indexOf('function getCell', m));
ok('矩阵内无 dr（FG 闭包可运行）', !body.includes('dr('));
ok('矩阵内 5 处 hsh', (body.match(/\bhsh\(/g) || []).length === 5);

// 2. hsh 在 FG 内（作用域可用）
const fgStart = s.indexOf('const FG ='), fgEnd = s.indexOf('const P =');
const hshDef = s.indexOf('function hsh(');
ok('hsh 定义在 FG 内', hshDef > fgStart && hshDef < fgEnd);

// 3. 模拟矩阵逻辑（0/1/2/20 条不抛错 + 分布）
function hsh(col, row, salt) { return ((col * 0x45d9f3b + row * 0x9e3779b9 + salt) >>> 0); }
function r01(a, b, salt) { return (hsh(a, b, salt) % 1000) / 1000; }
function countFor(len, day) {
  return Math.min(len, 3 + Math.floor(r01(day, 0, 33) * Math.min(8, len)));
}
ok('2 条契约 count = 2（clamp 生效）', countFor(2, 5) === 2);
ok('1 条契约 count = 1', countFor(1, 5) === 1);
ok('20 条 3~10', (() => { for (let d = 0; d < 30; d++) { const c = countFor(20, d); if (c < 3 || c > 10) return false; } return true; })());
// 位置分布
const px = r01(5, 0, 41);
ok('位置 0~1 分布', px >= 0 && px <= 1);

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
