// 替换架子函数(绝对路径读临时文件)
const fs = require('fs');
const ROOT = 'A:/如是AI/shamayin/nuwa-2.0';
const gd = fs.readFileSync(ROOT + '/godot/scripts/阳台.gd', 'utf8');
const newFn = fs.readFileSync('A:/如是AI/.openclaw/tmp/shelf_fn.gd', 'utf8').replace(/\r\n/g, '\n');
const i1 = gd.indexOf('# ═══════════ 通顶格子架');
const i2 = gd.indexOf('# ═══════════ 生活分区');
if (i1 < 0 || i2 < 0 || i1 >= i2) { console.error('定位失败', i1, i2); process.exit(1); }
fs.writeFileSync(ROOT + '/godot/scripts/阳台.gd', gd.slice(0, i1) + newFn + '\n' + gd.slice(i2));

// 复核
const gd2 = fs.readFileSync(ROOT + '/godot/scripts/阳台.gd', 'utf8');
console.log('_wall_h_at:', gd2.includes('_wall_h_at'));
console.log('逐列收形:', gd2.includes('rows_here'));
console.log('循环类型:', gd2.includes('for col: int in'));
const lines = gd2.split('\n');
let mixed = 0;
for (const l of lines) { if (/^\t* {1,4}\S/.test(l)) mixed++; }
const codeStripped = lines.map(l => l.split('#')[0]).join('\n').replace(/"[^"]*"/g, '""');
const cjk = /[\uFF0C\u3002\uFF1B\uFF1A\u201C\u201D\u2018\u2019\uFF08\uFF09\u3010\u3011\u3001\uFF01\uFF1F]/;
console.log('缩进:', mixed, '/ 标点:', cjk.test(codeStripped) ? '有!' : '无');
