// 审查同步: 镜头=台地前缘朝南
const fs = require('fs');
const path = require('path');
const p = path.resolve(__dirname, 'g4v7审查.js');
const lines = fs.readFileSync(p, 'utf8').split('\n');
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('开局镜头')) {
    lines[i] = "chk('开局镜头(台地前缘朝南看海)', gd.includes('Vector3(0, 7.5, 14.0)') && gd.includes('_yaw: float = 0.0'));";
  }
}
fs.writeFileSync(p, lines.join('\n'));
console.log('[OK]');
