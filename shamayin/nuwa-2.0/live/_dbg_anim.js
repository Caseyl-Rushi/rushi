const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const i = s.indexOf('contractZones = null, contractEnter');
console.log(JSON.stringify(s.substring(i - 60, i + 400)));
