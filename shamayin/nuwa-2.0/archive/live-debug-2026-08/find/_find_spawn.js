const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('function spawnPendingNPCs') || lines[i].includes('spawnPendingNPCs')) {
    console.log((i + 1) + ': ' + lines[i].trim().substring(0, 60));
    if (lines[i].includes('function spawnPendingNPCs')) {
      for (let j = i; j < Math.min(i + 25, lines.length); j++) {
        console.log('   ' + (j + 1) + ': ' + lines[j].trim().substring(0, 120));
        if (lines[j].includes('}') && j > i + 3) break;
      }
    }
  }
}
