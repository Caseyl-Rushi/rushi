const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 过时注释：右 2/3 → 居中
const old = "      // 首次进入：地标在屏幕右 2/3 处（世界坐标，先算 tempScale 再换算）";
const next = "      // 首次进入：地标居中（世界坐标，先算 tempScale 再换算）";
if (s.includes(old)) {
  s = s.replace(old, next);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('注释修正 OK');
} else {
  console.log('NOT FOUND');
}
