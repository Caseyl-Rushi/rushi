const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
console.log('=== 2930-2960（衰减逻辑）===');
for (let i = 2929; i < 2961; i++) console.log((i + 1) + ': ' + lines[i].substring(0, 140));
