const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
console.log('=== startInertia 2823-2860 ===');
for (let i = 2822; i < 2860; i++) console.log((i + 1) + ': ' + lines[i].trim().substring(0, 120));
