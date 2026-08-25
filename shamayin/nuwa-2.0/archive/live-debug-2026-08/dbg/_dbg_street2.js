const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 找街道相关常量与 expand 街道段
const lines = s.split('\n');
for (let i = 0; i < lines.length; i++) {
  const l = lines[i];
  if (l.includes('STREET_ROWS') || l.includes('STREET_SEGMENT') || (l.includes('expand') && l.includes('street'))) {
    console.log((i + 1) + ': ' + l.trim().substring(0, 100));
  }
}
// 街道 expand 段（在 balcony 分支后）
const b = s.indexOf("if (space.scene === 'balcony')");
const afterBalcony = s.indexOf('return cells;', b);
console.log('--- balcony 分支后 500 字符 ---');
console.log(s.substring(afterBalcony, afterBalcony + 500));
