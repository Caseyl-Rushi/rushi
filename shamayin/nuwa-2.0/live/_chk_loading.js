const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const checks = [
  ['场景切换绕过节流', s.includes('lastReqAt = 0;  // 场景切换：绕过展开节流')],
  ['空 cells 自动重试', s.includes("if (sceneMode === 'street' || sceneMode === 'balcony') requestViewport(true);")],
];
let f = 0;
for (const [n, c] of checks) { console.log((c ? '✅ ' : '❌ ') + n); if (!c) f++; }
process.exit(f ? 1 : 0);
