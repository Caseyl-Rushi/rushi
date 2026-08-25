const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const m = s.match(/<script>([\s\S]*?)<\/script>/);
try {
  new Function(m[1]);
  console.log('语法 OK');
} catch (e) {
  console.log('ERR:', e.message);
  // 从堆栈提取行号
  const mm = e.stack.match(/<anonymous>:(\d+):(\d+)/);
  if (mm) {
    const line = parseInt(mm[1]);
    console.log('错误行:', line);
    const lines = m[1].split('\n');
    for (let i = Math.max(0, line - 3); i < Math.min(lines.length, line + 2); i++) {
      console.log((i + 1) + ': ' + lines[i].substring(0, 150));
    }
  }
}
