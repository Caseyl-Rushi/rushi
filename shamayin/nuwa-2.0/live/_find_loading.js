const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 找渲染文本"阵元展开中"（fillText）
const hits = [];
let idx = 0;
while ((idx = s.indexOf('阵元展开中', idx)) >= 0) {
  hits.push(s.substring(idx - 80, idx + 60));
  idx += 5;
}
hits.forEach((h, i) => console.log('--- ' + i + ' ---\n' + h));
