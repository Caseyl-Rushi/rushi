// 修复双向切换检查: 简化为一条干净正则
const fs = require('fs');
const path = require('path');
const p = path.resolve(__dirname, 'godot正式项目校验.js');
let s = fs.readFileSync(p, 'utf8');
const oldPat = /chk\('双向切换\(阳台→街道→阳台\)'.*?\);/s;
s = s.replace(oldPat, "chk('双向切换(阳台→街道→阳台)', /Game\\.goto_scene\\(\"街道\"\\)/.test(gdFiles['阳台.gd']) && /Game\\.goto_scene\\(\"阳台\"\\)/.test(gdFiles['街道.gd']));");
fs.writeFileSync(p, s);
console.log('[OK] 双向切换检查简化');
