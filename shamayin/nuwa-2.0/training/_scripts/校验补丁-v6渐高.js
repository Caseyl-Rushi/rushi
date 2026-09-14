// 同步审查: 只留渐高段
const fs = require('fs');
const path = require('path');
const p = path.resolve(__dirname, 'g4v6p审查.js');
const lines = fs.readFileSync(p, 'utf8').split('\n');
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('铺满整墙')) {
    lines[i] = "chk('只铺南半渐高区(6列 z 0~5.5, 床边平直段去)', gd.includes('cols := int(HALF_D / cw)') && gd.includes('col_z0 := 0.0'));";
  }
  if (lines[i].includes('北端≈4层')) {
    lines[i] = "chk('渐高段层数合理', Math.floor((wallH(0) - 0.55) / ch) >= 7);";
  }
  if (lines[i].includes('北端层数')) {
    lines[i] = "chk('阶梯收形(z=0起8层→南端12层)', Math.floor((wallH(5.1) - 0.55) / ch) >= 11);";
  }
  if (lines[i].includes('北端架顶')) {
    lines[i] = "chk('z=0处架顶<墙高', 0.3 + Math.floor((wallH(0) - 0.55) / ch) * ch < wallH(0));";
  }
}
fs.writeFileSync(p, lines.join('\n'));
console.log('[OK] 审查同步');
