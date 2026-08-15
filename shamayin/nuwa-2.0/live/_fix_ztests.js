const fs = require('fs');
// contract_test：暗光文字断言更新（显示区模式）
let t = fs.readFileSync('_contract_test.js', 'utf8');
t = t.replace("ok('暗光文字（矩阵呼吸 alpha 范围）', s.includes('0.22 + 0.53 * (Math.sin(now / 1500 + phase)'));",
  "ok('暗光文字（显示区模式 alpha）', s.includes('alpha = 0.28 + 0.5 * (Math.sin(now / 1600 + phase)'));");
fs.writeFileSync('_contract_test.js', t);

// matrix_test：更新为显示区断言（旧昆虫版断言全部替换）
let m = fs.readFileSync('_matrix_test.js', 'utf8');
m = m.replace("ok('数量 3~10 随机（clamp 实际条数）', s.includes('Math.min(contracts.length, 3 + Math.floor(((hsh(daySeed, 0, 33) % 1000) / 1000) * Math.min(8, contracts.length)))'));",
  "ok('最多显示 3 条', s.includes('contracts.slice(0, Math.min(3, contracts.length))'));");
m = m.replace("ok('位置确定性随机（hsh）', s.includes('hsh(ct.id.length, i, 41)') && s.includes('hsh(i, ct.id.length, 42)'));",
  "ok('显示区位置场景内固定', s.includes('if (contractZones) return;'));");
fs.writeFileSync('_matrix_test.js', m);

// matrixbug_test：count 断言更新
let b = fs.readFileSync('_matrixbug_test.js', 'utf8');
b = b.replace("ok('count clamp 到实际条数', s.includes('Math.min(contracts.length, 3 + Math.floor(((hsh(daySeed, 0, 33) % 1000) / 1000) * Math.min(8, contracts.length)))'));",
  "ok('显示 3 条 clamp（不足 3 全显）', s.includes('Math.min(3, contracts.length)'));");
fs.writeFileSync('_matrixbug_test.js', b);
console.log('tests updated');
