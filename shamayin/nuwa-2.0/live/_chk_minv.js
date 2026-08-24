const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const i = s.indexOf('return vh / (36 * STEP)');
console.log(JSON.stringify(s.substring(i - 120, i + 60)));
