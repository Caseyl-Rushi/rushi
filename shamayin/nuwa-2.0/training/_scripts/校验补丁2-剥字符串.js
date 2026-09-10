// 真正修复: 给校验脚本的两处 codeOnly 加剥字符串处理
const fs = require('fs');
const path = require('path');
const p = path.resolve(__dirname, 'godot正式项目校验.js');
let s = fs.readFileSync(p, 'utf8');
s = s.replace(
  "const codeOnly = lines.map(l => l.split('#')[0]).join('\\n');",
  "const codeOnly = lines.map(l => l.split('#')[0]).join('\\n').replace(/\"[^\"]*\"/g, '\"\"');"
);
s = s.replace(
  "const codeOnly = src.split('\\n').map(l => l.split('#')[0]).join('\\n');",
  "const codeOnly = src.split('\\n').map(l => l.split('#')[0]).join('\\n').replace(/\"[^\"]*\"/g, '\"\"');"
);
fs.writeFileSync(p, s);
// 验证两处都改上了
const m = [...s.matchAll(/const codeOnly[^\n]+/g)];
m.forEach(x => console.log(x[0].slice(0, 110)));
