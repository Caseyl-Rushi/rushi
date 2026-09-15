// 审查镜头项同步(西南望版)
const fs = require('fs');
const path = require('path');
const p = path.resolve(__dirname, 'g4v7审查.js');
const lines = fs.readFileSync(p, 'utf8').split('\n');
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('开局镜头')) {
    lines[i] = "chk('开局镜头(西南望: 房+海同框)', gd.includes('Vector3(-30.0, 10.0, 30.0)') && gd.includes('_yaw: float = 130.0'));";
  }
}
fs.writeFileSync(p, lines.join('\n'));
console.log('[OK]');
