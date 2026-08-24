const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const i = s.indexOf('touchmove');
console.log(s.substring(i - 30, i + 400));
