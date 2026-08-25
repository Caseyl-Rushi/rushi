const fs = require('fs');
let t = fs.readFileSync('_zoomat_test.js', 'utf8');
t = t.replace("ok('pinch 传两指中点', s.includes('(e.touches[0].clientX + e.touches[1].clientX) / 2 - rc.left'));",
  "ok('pinch 传两指中点', s.includes('(e.touches[0].clientX+e.touches[1].clientX)/2-rc.left'));");
fs.writeFileSync('_zoomat_test.js', t);
console.log('assert fixed');
