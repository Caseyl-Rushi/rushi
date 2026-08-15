const fs = require('fs');
let t = fs.readFileSync('_seed2_test.js', 'utf8');
t = t.replace("const eaves = pd.eaves || {};", "const eaves = pd.eaves = (pd.eaves || {});");
fs.writeFileSync('_seed2_test.js', t);
console.log('fixed');
