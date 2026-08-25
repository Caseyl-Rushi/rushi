const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8');
const i = s.indexOf('_ldStart');
console.log(JSON.stringify(s.substring(i - 30, i + 40)));
