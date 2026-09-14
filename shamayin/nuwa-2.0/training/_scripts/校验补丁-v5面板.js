// 修正 g4v5 审查: 面板数期望 8(顶4+墙3+地1)
const fs = require('fs');
const path = require('path');
const p = path.resolve(__dirname, 'g4v5审查.js');
const lines = fs.readFileSync(p, 'utf8').split('\n');
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('顶四块拼洞')) {
    lines[i] = "chk('面板数=8(顶4+墙3+地1)', (gd.match(/^\\t_add_glow_panel/gm) || []).length === 8);";
  }
}
fs.writeFileSync(p, lines.join('\n'));
console.log('[OK] 期望值 8');
