const fs = require('fs');
let t = fs.readFileSync('_matrix_test.js', 'utf8');
t = t.replace("ok('数量 3~10 随机', s.includes('3 + Math.floor(dr(daySeed, 0, 33) * Math.min(8, contracts.length))'));",
  "ok('数量 3~10 随机（clamp 实际条数）', s.includes('Math.min(contracts.length, 3 + Math.floor(((hsh(daySeed, 0, 33) % 1000) / 1000) * Math.min(8, contracts.length)))'));");
t = t.replace("ok('位置确定性随机', s.includes('dr(ct.id.length, i, 41)') && s.includes('dr(i, ct.id.length, 42)'));",
  "ok('位置确定性随机（hsh）', s.includes('hsh(ct.id.length, i, 41)') && s.includes('hsh(i, ct.id.length, 42)'));");
fs.writeFileSync('_matrix_test.js', t);

let b = fs.readFileSync('_matrixbug_test.js', 'utf8');
b = b.replace("ok('count clamp 到实际条数', s.includes('Math.min(contracts.length, 3 + Math.floor(dr(daySeed, 0, 33) * Math.min(8, contracts.length)))'));",
  "ok('count clamp 到实际条数', s.includes('Math.min(contracts.length, 3 + Math.floor(((hsh(daySeed, 0, 33) % 1000) / 1000) * Math.min(8, contracts.length)))'));");
fs.writeFileSync('_matrixbug_test.js', b);
console.log('asserts updated');
