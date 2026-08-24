const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 找 T.send 里 from 不是字面量的（from: 变量）
const re = /T\.send\(\{[\s\S]*?from:\s*([^,'"}]+)/g;
let m;
const lines = s.split('\n');
lines.forEach((l, i) => {
  if (l.includes('T.send') && l.includes('from:')) {
    const fm = l.match(/from:\s*([^,'"}]+)/);
    if (fm && !fm[1].trim().startsWith("'")) {
      console.log((i + 1) + ': ' + l.trim().substring(0, 130) + '  ← 动态 from: ' + fm[1].trim());
    }
  }
});
