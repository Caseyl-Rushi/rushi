const fs = require('fs');
const vm = require('vm');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const m = s.match(/<script>([\s\S]*?)<\/script>/);
try {
  new vm.Script(m[1], { filename: 'integrated.js' });
  console.log('语法 OK');
} catch (e) {
  console.log('ERR:', e.message);
  console.log('堆栈:', e.stack.split('\n').slice(0, 3).join('\n'));
}
