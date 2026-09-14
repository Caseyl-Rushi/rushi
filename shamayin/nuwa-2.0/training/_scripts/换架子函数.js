// 用临时文件替换架子函数段
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../../godot');
const gd = fs.readFileSync(path.join(ROOT, 'scripts/阳台.gd'), 'utf8');
const newFn = fs.readFileSync(path.resolve(process.env.USERPROFILE, '如是AI/.openclaw/tmp/shelf_fn.gd'), 'utf8').replace(/\r\n/g, '\n');
const i1 = gd.indexOf('# ═══════════ 通顶格子架');
const i2 = gd.indexOf('# ═══════════ 生活分区');
if (i1 < 0 || i2 < 0 || i1 >= i2) { console.error('段落定位失败', i1, i2); process.exit(1); }
fs.writeFileSync(path.join(ROOT, 'scripts/阳台.gd'), gd.slice(0, i1) + newFn + '\n' + gd.slice(i2));
console.log('[OK] 斜顶整墙架已替换');
