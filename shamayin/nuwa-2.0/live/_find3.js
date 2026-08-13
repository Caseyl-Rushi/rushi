const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
for (let i = 0; i < lines.length; i++) {
  const l = lines[i];
  if (l.includes('.then(aiText')) console.log('then at', (i + 1));
  if (l.includes("e.key === 'Escape'")) console.log('ESC at', (i + 1));
  if (l.includes("'檐下'")) console.log('檐下 label at', (i + 1), l.trim().substring(0, 80));
  if (l.includes("terrain === 'eaves'") || l.includes("t === 'eaves'")) console.log('eaves render at', (i + 1));
}
