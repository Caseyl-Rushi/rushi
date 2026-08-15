const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const oldText = `        speed: 14 + Math.random() * 18,           // 流动速度（像素/秒，肉眼可读）`;
const newText = `        speed: 40 + Math.random() * 40,           // 流动速度（像素/秒，流畅可见）`;
if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('速度修正 OK');
} else {
  console.log('NOT FOUND');
}
