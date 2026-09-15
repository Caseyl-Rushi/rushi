// 修三棱柱检查期望(21=2端面×3+5纵面语句×3)
const fs = require('fs');
const path = require('path');
const p = path.resolve(__dirname, 'g4v3gem审查.js');
const lines = fs.readFileSync(p, 'utf8').split('\n');
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('皇冠明珠: 端面三角')) {
    lines[i] = "chk('三棱柱(皇冠明珠: 21顶点=2端面+5纵面)', (() => { const seg = gd.slice(gd.indexOf('皇冠明珠'), gd.indexOf('# 塔内发光带')); return (seg.match(/st2\\.add_vertex/g) || []).length === 21; })());";
  }
}
fs.writeFileSync(p, lines.join('\n'));
console.log('[OK]');
