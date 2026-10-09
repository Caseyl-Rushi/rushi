/* gen-index.js — 目录·全档案索引生成器（2026-10-09 建立）
   扫描 docs/ 下全部 .md/.html（排除 册/ 自身与 assets），按类分组、按日期倒序，
   注入 00-目录.md 的 <!-- INDEX:BEGIN -->...<!-- INDEX:END --> 之间。
   运行：node docs/册/tools/gen-index.js */
const fs = require('fs'), path = require('path');
const CE = path.resolve(__dirname, '..');     // docs/册
const DOCS = path.resolve(CE, '..');          // docs
const OUT = path.join(CE, '00-目录.md');
const EXCLUDE_DIRS = new Set(['册', 'assets']);

function walk(dir, acc) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (EXCLUDE_DIRS.has(e.name)) continue; walk(p, acc); }
    else if (/\.(md|html)$/i.test(e.name)) acc.push(p);
  }
}
function titleOf(p) {
  try {
    const c = fs.readFileSync(p, 'utf8');
    if (p.toLowerCase().endsWith('.md')) { const m = c.match(/^#\s+(.+)$/m); if (m) return m[1].trim(); }
    else { const m = c.match(/<title>([\s\S]*?)<\/title>/i) || c.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i); if (m) return m[1].replace(/<[^>]+>/g, '').trim(); }
  } catch (e) {}
  return path.basename(p).replace(/\.(md|html)$/i, '');
}
function dateOf(p) {
  const m = path.basename(p).match(/(20\d{2})-(\d{2})-(\d{2})/);
  if (m) return m[0];
  return new Date(fs.statSync(p).mtime).toISOString().slice(0, 10);
}
const files = []; walk(DOCS, files);
const groups = new Map();
for (const p of files) {
  const relOS = path.relative(DOCS, p);
  const top = relOS.includes(path.sep) ? relOS.split(path.sep)[0] : '（根）';
  if (!groups.has(top)) groups.set(top, []);
  groups.get(top).push({ rel: path.relative(CE, p).replace(/\\/g, '/'), date: dateOf(p), title: titleOf(p) });
}
const order = ['设计决策', '规划', '报告', 'gdd', '素材', '对外', '如是·公开日志', '周报', '（根）'];
const keys = [...groups.keys()].sort((a, b) => {
  const ia = order.indexOf(a), ib = order.indexOf(b);
  return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b, 'zh');
});
function now() { const d = new Date(); const p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); }
let out = '';
out += '## 全档案索引（自动生成 · ' + now() + ' 刷新 · 勿手改）\n\n';
out += '> 刷新命令：`node docs/册/tools/gen-index.js`。按类分组、按日期倒序；链接相对本目录。\n\n';
for (const k of keys) {
  const items = groups.get(k).sort((a, b) => (b.date > a.date ? 1 : -1) || a.title.localeCompare(b.title, 'zh'));
  out += '### ' + k + '\n\n';
  for (const it of items) out += '- [' + it.title + '](' + it.rel + ') — ' + it.date + '\n';
  out += '\n';
}
let c = fs.readFileSync(OUT, 'utf8');
const B = '<!-- INDEX:BEGIN -->', E = '<!-- INDEX:END -->';
const bi = c.indexOf(B), ei = c.indexOf(E);
if (bi >= 0 && ei > bi) {
  c = c.slice(0, bi + B.length) + '\n' + out + c.slice(ei);
  fs.writeFileSync(OUT, c, 'utf8');
  console.log('index injected: ' + files.length + ' files, ' + keys.length + ' groups');
} else {
  console.log('ERROR: markers missing in 00-目录.md');
}
