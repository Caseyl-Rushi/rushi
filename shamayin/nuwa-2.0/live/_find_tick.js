const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes("'time.tick'")) console.log((i + 1) + ': ' + lines[i].trim().substring(0, 100));
}
