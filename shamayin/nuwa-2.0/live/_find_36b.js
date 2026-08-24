const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
lines.forEach((l, i) => {
  if (l.includes('row < -18') || l.includes('% 36) - 18') || l.includes('(36 * STEP)')) {
    console.log((i + 1) + ': ' + l.trim().substring(0, 130));
  }
});
