// 校验规则修正: 中文标点检查剥除字符串字面量(""内的中文标点是文案, 合法)
const fs = require('fs');
const path = require('path');
const p = path.resolve(__dirname, 'godot正式项目校验.js');
let s = fs.readFileSync(p, 'utf8');
// 找到所有 gd 文件的标点检查, 换成剥字符串版
if (s.includes('codeOnly')) {
  s = s.replace(/const codeOnly = lines\.map\(l => l\.split\('#'\)\[0\]\)\.join\('\\\\n'\);/g, "const codeOnly = lines.map(l => l.split('#')[0]).join('\\n').replace(/\"[^\"]*\"/g, '\"\"');");
}
fs.writeFileSync(p, s);
console.log('[OK] 标点检查改为剥字符串字面量');
