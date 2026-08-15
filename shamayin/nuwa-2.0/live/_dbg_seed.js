const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// seedRelics 调用点
let i = 0;
while ((i = s.indexOf('seedRelics()', i)) >= 0) {
  const pre = s.substring(Math.max(0, i - 150), i);
  console.log('调用 @', i, '| ...' + pre.replace(/\n/g, ' ').substring(pre.length - 90));
  i += 12;
}
// time.pulse 结构
const tp = s.indexOf("p.channel === 'time.pulse'");
console.log('--- time.pulse @', tp);
console.log(s.substring(tp, tp + 620));
