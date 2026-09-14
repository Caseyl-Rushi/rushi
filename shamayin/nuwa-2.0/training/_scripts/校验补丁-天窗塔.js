// 修天窗塔检查
const fs = require('fs');
const path = require('path');
const p = path.resolve(__dirname, 'g4v6t审查.js');
const lines = fs.readFileSync(p, 'utf8').split('\n');
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('塔身四坡')) {
    lines[i] = "chk('塔身四坡(8三角=24顶点)', (gd.match(/st\\.add_vertex/g) || []).length === 24);";
  }
}
fs.writeFileSync(p, lines.join('\n'));
console.log('[OK]');
