// 同步 g4v4 审查的格子架参数(5×10)
const fs = require('fs');
const path = require('path');
const p = path.resolve(__dirname, 'g4v4审查.js');
const lines = fs.readFileSync(p, 'utf8').split('\n');
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('格子架扩为')) {
    lines[i] = "chk('格子架 5x10(总高2.6在墙内, 格0.9x0.45展示比例)', gd.includes('cols := 10') && gd.includes('rows := 5') && gd.includes('cw := 0.9') && gd.includes('ch := 0.45'));";
  }
}
fs.writeFileSync(p, lines.join('\n'));
console.log('[OK] 审查同步 5x10');
