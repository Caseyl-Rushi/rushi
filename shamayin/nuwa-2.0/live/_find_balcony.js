const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
for (let i = 0; i < lines.length; i++) {
  const l = lines[i];
  if (l.includes("sceneMode === 'balcony'")) console.log((i + 1) + ' [balcony] ' + l.trim().substring(0, 90));
  if (l.includes('overlayMode')) console.log((i + 1) + ' [overlay] ' + l.trim().substring(0, 90));
  if (l.includes("subtype")) console.log((i + 1) + ' [subtype] ' + l.trim().substring(0, 90));
}
