const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const oldText = `        const ultra = vw / vh > 2;  // 细长屏（手机 20:9 类）`;
const newText = `        const ultra = vw / vh > 2 || vw / vh < 0.5;  // 极端比例：超宽横屏（21:9）或超窄竖屏（手机竖持）→ 全可见`;
if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('ultra 判断补充 OK');
} else {
  console.log('NOT FOUND');
}
