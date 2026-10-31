/* ═══════════════════════════════════════════════════════════
   palette-audit.js — 裸 hex 审计（2026-10-23）
   用途：扫 box.html 与 web/js/*.js，统计裸 hex；
        能对上 palette token 的列出来，对不上的列成迁移清单。
   用法：node web/tools/palette-audit.js
   说明：当前是「报告模式」——迁移未完成也退出 0；
        等面 0/1/2 归化后，可改成「有裸 hex 即退出 1」。
   ═══════════════════════════════════════════════════════════ */
const fs = require('fs');
const path = require('path');
const P = require('../js/palette.js');

const webDir = path.join(__dirname, '..');
const scanAll = process.argv.includes('--all');   /* 默认只扫当前盒子；--all 才扫旧 js/ 原型 */
const files = [path.join(webDir, 'box.html')];
const jsDir = path.join(webDir, 'js');
if (scanAll) {
  for (const f of fs.readdirSync(jsDir)) {
    if (!f.endsWith('.js')) continue;
    if (f === 'palette.js' || f === 'layout-phi.js') continue;   /* 色源与版式模块本身不审计 */
    files.push(path.join(jsDir, f));
  }
}

const exact = new Map();
for (const [token, hex] of Object.entries(P.C)) exact.set(hex.toUpperCase(), token);

const byHex = new Map();
let total = 0;
for (const file of files) {
  const text = fs.readFileSync(file, 'utf8');
  const m = text.match(/#[0-9a-fA-F]{6}/g) || [];
  for (const h of m) {
    const key = h.toUpperCase();
    total++;
    if (!byHex.has(key)) byHex.set(key, { count: 0, files: new Set() });
    const rec = byHex.get(key);
    rec.count++;
    rec.files.add(path.relative(webDir, file));
  }
}

const rows = [...byHex.entries()].sort((a, b) => b[1].count - a[1].count);
const hit = rows.filter(([h]) => exact.has(h));
const miss = rows.filter(([h]) => !exact.has(h));

console.log('裸 hex 审计（含注释；单位：出现次数）');
console.log(scanAll ? '范围：box.html + web/js/*.js（含旧原型）' : '范围：box.html（当前盒子）· 加 --all 可扫旧 js/ 原型');
console.log('文件：' + files.map(f => path.relative(webDir, f)).join(' · '));
console.log('总计 ' + total + ' 次 / ' + rows.length + ' 个唯一值');
console.log('');
console.log('— 已对上 token（' + hit.length + '）—');
for (const [h, r] of hit) {
  console.log('  ' + h + ' ×' + r.count + '  → ' + exact.get(h));
}
console.log('');
console.log('— 未对上 token（' + miss.length + '）—');
for (const [h, r] of miss) {
  console.log('  ' + h + ' ×' + r.count + '  [' + [...r.files].join(', ') + ']');
}
console.log('');
console.log('迁移顺序：面 0/1/2 → 面 3/4/5 → 裸 hex 归零；夜色只留 night-0…3。');
