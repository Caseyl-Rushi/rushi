const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const oldText = "    playerData.lastLogin = Date.now();\n    saveGameData();\n";
const newText = "    playerData.lastLogin = Date.now();\n    saveGameData();\n\n    // 信（失信扫描）：持有他人信物超过 24 游戏小时未安置\n    try { scanBreach(); } catch(e) {}\n";
if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('scanBreach inserted');
} else {
  console.log('NOT FOUND');
}
