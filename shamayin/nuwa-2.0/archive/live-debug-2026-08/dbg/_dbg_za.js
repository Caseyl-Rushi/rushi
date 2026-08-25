const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const i = s.indexOf('zoomAnchor = (dir > 0');
console.log(JSON.stringify(s.substring(i, i + 300)));
