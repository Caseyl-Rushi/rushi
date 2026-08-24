const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// heat 相关：初始化/加载/adjustHeat/getHeat/寂灭判断
const hits = [];
let idx = 0;
while ((idx = s.indexOf('heat', idx)) >= 0) {
  const seg = s.substring(idx - 50, idx + 60);
  if (seg.includes('heat') && (seg.includes('60') || seg.includes('getHeat') || seg.includes('adjustHeat') || seg.includes('< 20') || seg.includes('寂灭') || seg.includes('load') || seg.includes('saved'))) {
    hits.push(seg.replace(/\n/g, ' '));
  }
  idx += 4;
}
hits.slice(0, 15).forEach((h, i) => console.log('--- ' + i + ' ---\n' + h));
