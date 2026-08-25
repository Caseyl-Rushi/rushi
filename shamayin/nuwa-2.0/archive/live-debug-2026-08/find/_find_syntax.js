const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const m = s.match(/<script>([\s\S]*?)<\/script>/);
const code = m[1];
// 二分定位语法错误
function check(start, end) {
  try {
    new Function(code.substring(start, end));
    return true;
  } catch (e) { return false; }
}
let lo = 0, hi = code.length;
// 先找最小不可编译前缀
let bad = -1;
for (let i = 1000; i < code.length; i += 1000) {
  if (!check(0, i)) { bad = i; break; }
}
if (bad < 0) { console.log('未定位'); process.exit(0); }
let lo2 = bad - 1000, hi2 = bad;
while (hi2 - lo2 > 5) {
  const mid = Math.floor((lo2 + hi2) / 2);
  if (check(0, mid)) lo2 = mid; else hi2 = mid;
}
console.log('错误位置约在字符 ' + hi2);
// 行号
let line = 1;
for (let i = 0; i < hi2 && i < code.length; i++) if (code[i] === '\n') line++;
console.log('约第 ' + line + ' 行');
// 打印附近
const seg = code.substring(Math.max(0, hi2 - 200), Math.min(code.length, hi2 + 200));
console.log('--- 附近 ---');
console.log(seg);
