const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const i = s.indexOf('cells.forEach');
// 打印 forEach 后的 6000 字符找插入点
const seg = s.substring(i, i + 6000);
const lines = seg.split('\n');
lines.forEach((l, idx) => {
  if (idx < 130 && (l.includes('});') || l.includes('sceneMode') || l.includes('ctx.fillText') || l.includes('显示区') || l.includes('bubble') || l.includes('contract'))) {
    console.log((idx + 1) + ': ' + l.trim().substring(0, 100));
  }
});
