// 修背板检查: col_z0 版
const fs = require('fs');
const path = require('path');
const p = path.resolve(__dirname, 'g4v6p审查.js');
const lines = fs.readFileSync(p, 'utf8').split('\n');
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('梯形背板')) {
    lines[i] = "chk('梯形背板(SurfaceTool 同形, 渐高段)', gd.includes('_wall_h_at(col_z0)') && gd.includes('_wall_h_at(HALF_D)'));";
  }
}
fs.writeFileSync(p, lines.join('\n'));
console.log('[OK]');
