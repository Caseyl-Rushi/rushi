// 同步 v6 审查: 架子 6列×9行适配
const fs = require('fs');
const path = require('path');
const p = path.resolve(__dirname, 'g4v6审查.js');
const lines = fs.readFileSync(p, 'utf8').split('\n');
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('通顶格子架')) {
    lines[i] = "chk('通顶格子架(9行x6列 5.7m 适配西墙南段)', gd.includes('rows := 9') && gd.includes('cols := 6') && gd.includes('z_center := 2.6'));";
  }
}
fs.writeFileSync(p, lines.join('\n'));
console.log('[OK]');
