// 修复翻书检查(剥字符串误伤场景: goto_scene 的字符串参数被剥掉了)
const fs = require('fs');
const path = require('path');
const p = path.resolve(__dirname, 'g4v3审查.js');
let s = fs.readFileSync(p, 'utf8');
// 定位该行, 整行替换
const lines = s.split('\n');
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes("chk('翻书入街保留'")) {
    lines[i] = "chk('翻书入街保留', /goto_scene/.test(gd) && /KEY_SPACE/.test(gd));   // 在原文(含字符串)上查——剥字符串会误伤带参数调用";
  }
}
fs.writeFileSync(p, lines.join('\n'));
console.log('[OK] 翻书检查修正');
