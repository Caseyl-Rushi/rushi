const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const i = s.indexOf('function init() {', s.indexOf('T.register'));
console.log(s.substring(i, i + 600));
