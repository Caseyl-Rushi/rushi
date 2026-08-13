const fs = require('fs');

// diary_test 修正
let d = fs.readFileSync('_diary_test.js', 'utf8');
d = d.replace("ok('契约 tab 占位可读', s.includes('契约内容接入中'));",
  "ok('契约 tab 真实渲染（空态）', s.includes('还没有承诺。写下的字会出现在契约壁的微光墙上。'));");
d = d.replace("ok('BR 导出 addDiary', s.includes('addDiary };'));",
  "ok('BR 导出 addDiary/addContract', s.includes('addDiary, addContract };'));");
fs.writeFileSync('_diary_test.js', d);

// terminal_test 修正
let t = fs.readFileSync('_terminal_test.js', 'utf8');
t = t.replace("s.includes('契约内容接入中')",
  "s.includes('还没有承诺。写下的字会出现在契约壁的微光墙上。')");
fs.writeFileSync('_terminal_test.js', t);
console.log('updated');
