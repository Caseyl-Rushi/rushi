const fs = require('fs');
// cases_test：CL 补 getTick
let c = fs.readFileSync('_cases_test.js', 'utf8');
c = c.replace("const CL = { tick: 100 };", "const CL = { tick: 100, getTick: () => CL.tick };");
fs.writeFileSync('_cases_test.js', c);
// diary_test：文案断言更新
let d = fs.readFileSync('_diary_test.js', 'utf8');
d = d.replace("ok('列表空态可读', s.includes('还没有日记。写第一篇？'));",
  "ok('列表空态可读（陈述·不催促）', s.includes('还没有日记。') && !s.includes('写第一篇？'));");
fs.writeFileSync('_diary_test.js', d);
console.log('tests updated');
