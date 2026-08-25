const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 找"免疫"
let idx = 0, cnt = 0;
while ((idx = s.indexOf('免疫', idx)) >= 0 && cnt < 10) {
  console.log('位置 ' + idx + ': ' + s.substring(idx - 80, idx + 80).replace(/\n/g, ' '));
  idx += 2; cnt++;
}
// 找状态窗（已注册/未注册）
const j = s.indexOf('已注册');
console.log('\n=== 状态窗 ===');
console.log(s.substring(j - 300, j + 200).replace(/\n/g, ' '));
