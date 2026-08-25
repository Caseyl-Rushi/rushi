const fs = require('fs');
let t = fs.readFileSync('_click_test.js', 'utf8');
t = t.replace("ok('丹元无 eaves response 发皮肤', !dSeg.includes(\"channel: 'eaves.interact', payload\"), true);",
  "ok('丹元无 eaves response 发皮肤', !dSeg.includes(\"to: p.from, channel: 'eaves.interact'\"), true);");
t = t.replace("ok('丹元无 issue response 发皮肤', !dSeg.includes(\"channel: 'issue.interact', payload\"), true);",
  "ok('丹元无 issue response 发皮肤', !dSeg.includes(\"to: p.from, channel: 'issue.interact'\"), true);");
fs.writeFileSync('_click_test.js', t);
console.log('assert tightened');
