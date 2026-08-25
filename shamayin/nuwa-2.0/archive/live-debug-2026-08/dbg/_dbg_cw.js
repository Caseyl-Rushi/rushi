const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
console.log('contractZones:', s.includes('contractZones'));
console.log('ensureContractZones:', s.includes('ensureContractZones'));
console.log('drawContractMatrix:', s.includes('drawContractMatrix'));
console.log('矩阵调用:', s.includes('drawContractMatrix(ctx, vw, vh)'));
// 找 drawContractMatrix 定义位置
const i = s.indexOf('function drawContractMatrix');
if (i >= 0) {
  console.log('--- drawContractMatrix @', i, '前 300 ---');
  console.log(s.substring(i - 300, i));
} else {
  console.log('无 drawContractMatrix');
}
