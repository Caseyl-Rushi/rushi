const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
for (let i = 0; i < lines.length; i++) {
  const l = lines[i];
  if (l.includes("'render.dialogue'")) console.log((i + 1) + ': ' + l.trim().substring(0, 110));
  if (l.includes('bubble =')) console.log((i + 1) + ': ' + l.trim().substring(0, 110));
}
