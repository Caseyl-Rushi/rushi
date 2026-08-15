const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const i = s.indexOf('const ci = cell.space.row - 4;');
console.log(s.substring(i - 400, i + 300));
