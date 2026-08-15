const fs = require('fs');
const t = fs.readFileSync('_focuszoom_test.js', 'utf8');
const i = t.indexOf('function simFrames');
console.log(t.substring(i, i + 1400));
