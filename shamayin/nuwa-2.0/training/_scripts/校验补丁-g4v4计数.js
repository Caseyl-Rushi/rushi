// 修正 g4v4 审查的两处面板计数(按行首缩进数调用, 排除函数定义)
const fs = require('fs');
const path = require('path');
const p = path.resolve(__dirname, 'g4v4审查.js');
const lines = fs.readFileSync(p, 'utf8').split('\n');
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes("南面敞开")) {
    lines[i] = "chk('南面敞开(侧柱+顶梁而非整墙)', /^\\t_add_glow_panel/gm.test(gd) && (gd.match(/^\\t_add_glow_panel/gm) || []).length === 8);";
  }
  if (lines[i].includes("微发光壳")) {
    lines[i] = "chk('微发光壳(8面板: 顶/地/北/东/西/柱x2/梁)', (gd.match(/^\\t_add_glow_panel/gm) || []).length === 8);";
  }
}
fs.writeFileSync(p, lines.join('\n'));
console.log('[OK] 两处计数修正');
