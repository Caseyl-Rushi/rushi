const fs = require('fs');
let d = fs.readFileSync('_diary_test.js', 'utf8');
d = d.replace("ok('IME 中文支持', s.includes('FG.diaryType(e.data)'));",
  "ok('IME 中文支持（中转框转发）', s.includes('FG.diaryType(txt)'));");
fs.writeFileSync('_diary_test.js', d);
let c = fs.readFileSync('_contract_test.js', 'utf8');
c = c.replace("ok('IME 中文', s.includes('FG.contractType(e.data)'));",
  "ok('IME 中文（中转框转发）', s.includes('FG.contractType(txt)'));");
fs.writeFileSync('_contract_test.js', c);
console.log('断言更新');
