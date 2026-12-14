// 查一个 html 里内联脚本的语法错：报出文件里的真实行号（探针页面起不来时先跑它）
// 用法：node tools/syntax_check.js web/probe/xxx.html
const fs = require('fs'), vm = require('vm');
const f = process.argv[2];
const src = fs.readFileSync(f, 'utf8');
const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
let m, bad = 0, n = 0;
while ((m = re.exec(src))) {
  n++;
  const line0 = src.slice(0, m.index + m[0].indexOf('>') + 1).split('\n').length;   // 这段脚本第一行在文件里的行号
  try { new vm.Script(m[1], { filename: f + '#' + n }); }
  catch (e) {
    bad++;
    const ln = +(String(e.stack).match(/:(\d+)\n/) || [0, 1])[1];
    const lines = m[1].split('\n');
    console.log('脚本 #' + n + ' 语法错: ' + e.message + '   文件第 ' + (line0 + ln - 1) + ' 行');
    for (let i = Math.max(0, ln - 3); i < Math.min(lines.length, ln + 2); i++) console.log((i === ln - 1 ? '>> ' : '   ') + (line0 + i) + ': ' + lines[i].slice(0, 200));
  }
}
console.log(n + ' 段内联脚本, ' + bad + ' 段有错');
