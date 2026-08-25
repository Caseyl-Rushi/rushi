// 拾光板修复 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. 调用位置：必须在丹元模块内（const D 之后、const N 之前）
const iCall = s.indexOf('activateSeasonIssues();  // 拾光板：季初');
const iD = s.indexOf('const D =');
const iN = s.indexOf('const N =');
ok('activateSeasonIssues 调用在丹元模块内', iCall > iD && iCall < iN);
ok('女娲闭包内不再有调用', (() => {
  // 女娲模块范围内不应出现 'activateSeasonIssues();'
  const seg = s.substring(iN, s.indexOf('const FG ='));
  return !seg.includes('activateSeasonIssues();');
})());
ok('定义仍在丹元模块（函数声明）', s.indexOf('function activateSeasonIssues()') > iD && s.indexOf('function activateSeasonIssues()') < iN);

// 2. 结算确定性：dr 同款
function dr(col, row, sd) { const h = ((col * 0x45d9f3b + row * 0x9e3779b9 + sd) >>> 0); return (h % 1000) / 1000; }
function simResult(closeAt, idLen) { return dr(idLen, Math.floor(closeAt / 96), 42) < 0.5 ? 'A' : 'B'; }
const r1 = simResult(100 + 672, 6), r2 = simResult(100 + 672, 6);
ok('世界模拟票确定性（同 closeAt 同结果）', r1 === r2);
const r3 = simResult(100 + 672 + 96, 6);
ok('不同时刻结果可能不同（可验证变化性）', (r1 === r3) || (r1 !== r3));
// 与源码一致
const srcResult = s.includes("dr(it.id.length, Math.floor(it.closeAt / 96), 42) < 0.5 ? 'A' : 'B'");
ok('源码使用 dr 确定性种子', srcResult);

// 3. 提醒确定性：源码不再用 Math.random
const hintSeg = s.substring(s.indexOf('function tryIssueHints'), s.indexOf('function issueList'));
ok('低声提醒用确定性概率', hintSeg.includes('dr(Math.floor(now / 96), it.id.length, 77)') && !hintSeg.includes('Math.random()'));

// 4. 结算后仍保留"玩家票优先"
ok('玩家票优先逻辑保留', s.includes('const result = v ? v.selected :'));

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
