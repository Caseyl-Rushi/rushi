const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// pan 里 balcony clamp
const i = s.indexOf('pan: function');
const seg = s.substring(i, i + 900);
const j = seg.indexOf('gridH');
console.log(JSON.stringify(seg.substring(Math.max(0, j - 200), j + 200)));
