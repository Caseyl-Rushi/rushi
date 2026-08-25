const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
console.log('=== 2760-2770（手速计算）===');
for (let i = 2759; i < 2771; i++) console.log((i + 1) + ': ' + lines[i].substring(0, 130));
console.log('\n=== 2845-2852（startInertia）===');
for (let i = 2844; i < 2853; i++) console.log((i + 1) + ': ' + lines[i].substring(0, 160));
