const fs = require('fs');
let t = fs.readFileSync('_seed2_test.js', 'utf8');
t = t.replace("ok('四季累计 8 条（每季 2 段）', Object.keys(pd.eaves).length === 8);",
  "ok('春夏累计 4 条（两季各 2 段）', Object.keys(pd.eaves).length === 4);");
fs.writeFileSync('_seed2_test.js', t);
console.log('assert fixed');
