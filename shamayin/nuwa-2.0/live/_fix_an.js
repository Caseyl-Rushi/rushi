const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const oldText = "      const i = playerData.heldRelics.findIndex(h => h.name === name && h.takenTime);";
const newText = "      const cleanName = String(name || '').replace(/^安置·/, '');\n      const i = playerData.heldRelics.findIndex(h => h.name === cleanName && h.takenTime);";
if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('placeRelic strips 安置· prefix');
} else {
  console.log('NOT FOUND');
}
