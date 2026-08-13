// 契约壁矩阵崩溃修复 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. count clamp
ok('count clamp 到实际条数', s.includes('Math.min(contracts.length, 3 + Math.floor(((hsh(daySeed, 0, 33) % 1000) / 1000) * Math.min(8, contracts.length)))'));

// 2. 渲染保护（try/catch + restore 兜底）
ok('矩阵函数 try 包裹', s.includes('function drawContractMatrix(c, vw, vh) {\n    try {'));
ok('catch 里 restore 兜底', s.includes("catch(e) { try { c.restore(); } catch(e2) {}"));
ok('debug 输出错误', s.includes("console.error('[契约壁矩阵]'"));

// 3. 模拟：任意契约条数 count 不越界
function dr(a, b, sd) { const h = ((a * 0x45d9f3b + b * 0x9e3779b9 + sd) >>> 0); return (h % 1000) / 1000; }
function countFor(len, day) {
  return Math.min(len, 3 + Math.floor(dr(day, 0, 33) * Math.min(8, len)));
}
for (let len = 0; len <= 20; len++) {
  for (let day = 0; day < 30; day++) {
    const c = countFor(len, day);
    if (c > len) { ok('条数 ' + len + ' 天 ' + day + ' 越界', false); process.exit(1); }
    if (c < 0) { ok('负值', false); process.exit(1); }
  }
}
ok('0~20 条 × 30 天全部不越界', true);
ok('1 条时 count = 1', countFor(1, 5) === 1);
ok('0 条时 count = 0（空墙分支）', countFor(0, 5) === 0);
ok('20 条时 3~10', (() => { const vs = new Set(); for (let d = 0; d < 30; d++) vs.add(countFor(20, d)); return [...vs].every(v => v >= 3 && v <= 10); })());

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
