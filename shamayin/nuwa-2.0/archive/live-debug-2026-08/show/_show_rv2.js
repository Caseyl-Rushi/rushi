const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
console.log('=== 1515-1535（render 内 requestViewport(true) 上下文）===');
for (let i = 1514; i < 1536; i++) console.log((i + 1) + ': ' + lines[i].substring(0, 130));
console.log('\n=== 2470-2485（requestViewport 调用上下文）===');
for (let i = 2469; i < 2486; i++) console.log((i + 1) + ': ' + lines[i].substring(0, 130));
