const fs = require('fs');
let d = fs.readFileSync('_deepcheck3.js', 'utf8');
d = d.replace("const endIdx = s.indexOf('};', startIdx);", "const endIdx = s.indexOf('};', startIdx) + 1;");
fs.writeFileSync('_deepcheck3.js', d);
console.log('endIdx 修复');
