const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
lines.forEach((l, i) => {
  if (l.includes('overlayBlocked') || l.includes('overlayMode =') || (l.includes('currentScale >= 4') && l.includes('street'))) {
    console.log((i + 1) + ': ' + l.trim().substring(0, 140));
  }
});
