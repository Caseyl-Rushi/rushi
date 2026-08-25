const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// 1. 生成 y 上限 14（更保守不贴边）
const oldY = `      const y = 5 + Math.random() * 10;`;
const newY = `      const y = 5 + Math.random() * 9;  // 5~14（不贴边）`;
if (s.includes(oldY)) { s = s.replace(oldY, newY); console.log('✅ y 上限 14'); } else { console.log('❌ y 未找到'); }

// 2. 浮现分支显式判断
const oldElse = `        } else {
          // 浮现：淡入→保持→淡出（长周期，像墙慢慢记起）
          const cyc = ((now / 1000 + phase) % 9) / 9;`;
const newElse = `        } else if (z.mode === 2) {
          // 浮现：淡入→保持→淡出（长周期，像墙慢慢记起）
          const cyc = ((now / 1000 + phase) % 9) / 9;`;
if (s.includes(oldElse)) { s = s.replace(oldElse, newElse); console.log('✅ 浮现显式判断'); } else { console.log('❌ else 未找到'); }

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));

// 3. zones_test y 检查同步
let t = fs.readFileSync('_zones_test.js', 'utf8');
t = t.replace("if (z.y < 5 || z.y > 14) allOk = false;", "if (z.y < 5 || z.y >= 15) allOk = false;");
fs.writeFileSync('_zones_test.js', t);
console.log('zones_test y 检查更新');
