const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const oldText = "    const me = getPlayerName();\n    if (e.relic.lastViewer !== me) {";
const newText = "    const me = getPlayerName();\n    if (e.relic.from === me) return 'own';  // 看自己的东西不算礼\n    if (e.relic.lastViewer !== me) {";
if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('markViewed excludes self');
} else {
  console.log('NOT FOUND');
}
