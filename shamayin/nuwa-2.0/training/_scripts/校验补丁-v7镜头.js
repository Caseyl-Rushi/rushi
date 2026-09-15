// 审查同步: 开局镜头检查项更新
const fs = require('fs');
const path = require('path');
const p = path.resolve(__dirname, 'g4v7审查.js');
const lines = fs.readFileSync(p, 'utf8').split('\n');
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('开局镜头')) {
    lines[i] = "chk('开局镜头(海上远观 42m)', gd.includes('Vector3(0, 9.0, 42.0)'));";
  }
  // 出檐检查更新
  if (lines[i].includes('脊末探出')) {
    // 保留
  }
}
// 补: 出檐窄版检查(在关键参数区)
if (!fs.readFileSync(p, 'utf8').includes('HALF_W - 0.8')) {
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('海(SEA 60m')) {
      lines.splice(i + 1, 0, "chk('出檐收窄(roof_w=6.2 不做翼状)', gd.includes('HALF_W - 0.8'));");
      break;
    }
  }
}
fs.writeFileSync(p, lines.join('\n'));
console.log('[OK] 审查同步');
