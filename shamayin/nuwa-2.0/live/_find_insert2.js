const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const i = s.indexOf('cells.forEach');
// 从 forEach 开始找第一个 '});' 闭合（回调结束）的位置
const seg = s.substring(i, i + 12000);
// 找渲染循环后的下一个结构：打印 130-260 行的内容找 cells.forEach 闭合
const lines = seg.split('\n');
for (let idx = 128; idx < Math.min(240, lines.length); idx++) {
  const l = lines[idx];
  if (l.includes('});') || l.includes('//') || l.includes('if (') || l.includes('for (')) {
    console.log((idx + 1) + ': ' + l.trim().substring(0, 110));
  }
}
