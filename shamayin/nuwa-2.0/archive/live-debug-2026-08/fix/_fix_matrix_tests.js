const fs = require('fs');
let t = fs.readFileSync('_contract_test.js', 'utf8');
t = t.replace("ok('暗光文字（0.5 透明度）', s.includes('rgba(210,190,140,0.5)'));",
  "ok('暗光文字（矩阵呼吸 alpha 范围）', s.includes('0.22 + 0.53 * (Math.sin(now / 1500 + phase)'));");
t = t.replace("ok('空墙提示', s.includes('——墙还空着——'));",
  "ok('空墙提示（呼吸）', s.includes('墙还空着'));");
t = t.replace("ok('墙面按行显示承诺', s.includes('const ci = cell.space.row - 4;'));",
  "ok('墙面矩阵漂浮（整体绘制）', s.includes('function drawContractMatrix'));");
fs.writeFileSync('_contract_test.js', t);
console.log('asserts updated');
