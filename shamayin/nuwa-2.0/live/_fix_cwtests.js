const fs = require('fs');
// channels_test：纵向分支是 else（无显式 'v' 判断）
let t = fs.readFileSync('_channels_test.js', 'utf8');
t = t.replace("ok('纵向流动（竖排回绕）', s.includes(\"z.type === 'v'\") && s.includes('ty + k * charH'));",
  "ok('纵向流动（竖排回绕）', s.includes('ty + k * charH') && s.includes('c.fillText(ct.text[k], cx, ty + k * charH)'));");
fs.writeFileSync('_channels_test.js', t);

// contract_test：横幅断言 → 通道流断言
let c = fs.readFileSync('_contract_test.js', 'utf8');
c = c.replace("ok('暗光文字（显示区模式 alpha）', s.includes('alpha = 0.28 + 0.5 * (Math.sin(now / 1600 + phase)'));",
  "ok('暗光文字（通道流 0.6 alpha）', s.includes(\"z.color + '0.6)'\"));");
c = c.replace("ok('空墙提示（呼吸）', s.includes('墙还空着'));",
  "ok('空墙提示（呼吸）', s.includes('墙还空着'));");
c = c.replace("ok('墙面矩阵漂浮（整体绘制）', s.includes('function drawContractMatrix'));",
  "ok('墙面通道流（整体绘制）', s.includes('function drawContractMatrix') && s.includes('三通道信息流'));");
fs.writeFileSync('_contract_test.js', c);
console.log('asserts updated');
