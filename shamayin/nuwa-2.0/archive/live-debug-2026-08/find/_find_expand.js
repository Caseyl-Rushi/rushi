const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 1. S 模块的 grid.expand handler
const i = s.indexOf("channel: 'grid.expand'");
// 找 S 侧的注册
const lines = s.split('\n');
lines.forEach((l, idx) => {
  if (l.includes("grid.expand") || l.includes('scene.changed')) {
    console.log((idx + 1) + ': ' + l.trim().substring(0, 130));
  }
});
