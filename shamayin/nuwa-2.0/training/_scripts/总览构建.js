// 如是总览 · 打印版构建: Markdown → 书的质感 HTML(打印优化)
// 用法: node training/_scripts/总览构建.js
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../../');
const mdPath = path.join(ROOT, 'docs/报告/如是总览-一册在手-2026-09-14.md');
const outPath = path.join(ROOT, 'docs/报告/如是总览-一册在手-2026-09-14.html');

const md = fs.readFileSync(mdPath, 'utf8').replace(/\r\n/g, '\n');
const lines = md.split('\n');

// ── 行内解析: **bold** / `code` ──
function inline(s) {
  s = s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  return s;
}

// ── 块解析 ──
const html = [];
let listBuf = [], listType = null, bqBuf = [], tableBuf = [];
let stats = { h1: 0, h2: 0, h3: 0, tables: 0, lis: 0, bqs: 0 };

function flushList() {
  if (!listBuf.length) return;
  const tag = listType === 'ol' ? 'ol' : 'ul';
  html.push('<' + tag + '>' + listBuf.map(x => '<li>' + inline(x) + '</li>').join('') + '</' + tag + '>');
  stats.lis += listBuf.length;
  listBuf = []; listType = null;
}
function flushBq() {
  if (!bqBuf.length) return;
  html.push('<blockquote>' + bqBuf.map(x => '<p>' + inline(x) + '</p>').join('') + '</blockquote>');
  stats.bqs += bqBuf.length;
  bqBuf = [];
}
function flushTable() {
  if (!tableBuf.length) return;
  const rows = tableBuf.filter(r => !/^\|[\s\-:|]+\|$/.test(r.trim()));
  const cells = r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
  let t = '<table>';
  rows.forEach((r, i) => {
    if (i === 0) {
      t += '<thead><tr>' + cells(r).map(c => '<th>' + inline(c) + '</th>').join('') + '</tr></thead><tbody>';
    } else {
      t += '<tr>' + cells(r).map(c => '<td>' + inline(c) + '</td>').join('') + '</tr>';
    }
  });
  t += '</tbody></table>';
  html.push(t);
  stats.tables++;
  tableBuf = [];
}

let i = 0;
while (i < lines.length) {
  const raw = lines[i];
  const line = raw.trimEnd();
  const t = line.trim();

  if (t.startsWith('|')) { flushList(); flushBq(); tableBuf.push(t); i++; continue; }
  else if (tableBuf.length) flushTable();

  if (!t) { flushList(); flushBq(); i++; continue; }

  if (t === '---') { flushList(); flushBq(); html.push('<hr>'); i++; continue; }

  if (t.startsWith('#### ')) { flushList(); flushBq(); html.push('<h4>' + inline(t.slice(5)) + '</h4>'); i++; continue; }
  if (t.startsWith('### ')) { flushList(); flushBq(); html.push('<h3>' + inline(t.slice(4)) + '</h3>'); stats.h3++; i++; continue; }
  if (t.startsWith('## ')) { flushList(); flushBq(); html.push('<h2>' + inline(t.slice(3)) + '</h2>'); stats.h2++; i++; continue; }
  if (t.startsWith('# ')) { flushList(); flushBq(); html.push('<h1>' + inline(t.slice(2)) + '</h1>'); stats.h1++; i++; continue; }

  if (t.startsWith('>')) { flushList(); bqBuf.push(t.replace(/^>\s?/, '')); i++; continue; }

  if (/^-\s+/.test(t)) { flushBq(); if (listType && listType !== 'ul') flushList(); listType = 'ul'; listBuf.push(t.replace(/^-\s+/, '')); i++; continue; }
  if (/^\d+\.\s+/.test(t)) { flushBq(); if (listType && listType !== 'ol') flushList(); listType = 'ol'; listBuf.push(t.replace(/^\d+\.\s+/, '')); i++; continue; }

  flushList(); flushBq();
  html.push('<p>' + inline(t) + '</p>');
  i++;
}
flushList(); flushBq(); flushTable();

const body = html.join('\n');

// ── 打印版 CSS(书的质感: 纸/衬线/赭石一套/章起新页) ──
const css = `
:root { --paper:#faf9f5; --ink:#1a1815; --muted:#6b655a; --hair:#ddd6c8; --accent:#955539; --wash:#f3efe6; }
* { margin:0; padding:0; box-sizing:border-box; }
html { font-size:11pt; }
body { background:var(--paper); color:var(--ink);
  font-family:"Source Han Serif SC","Noto Serif CJK SC","Noto Serif SC","Songti SC",SimSun,serif; line-height:1.75; }
.sheet { max-width:47em; margin:0 auto; padding:40px 34px 80px; }
h1 { font-size:26pt; font-weight:600; letter-spacing:0.04em; margin:20px 0 6px; text-align:center; }
h2 { font-size:16pt; font-weight:600; margin:44px 0 12px; padding-top:16px; border-top:2px solid var(--ink); }
h3 { font-size:12.5pt; font-weight:600; margin:24px 0 8px; color:var(--accent); }
h4 { font-size:11.5pt; font-weight:600; margin:16px 0 6px; }
p { margin:0 0 10px; }
ul, ol { margin:0 0 12px 1.6em; }
li { margin-bottom:4px; }
blockquote { border-left:3px solid var(--accent); padding:4px 0 4px 16px; margin:14px 0; color:var(--muted); }
blockquote p { margin-bottom:4px; }
strong { font-weight:600; }
code { font-family:Consolas,Menlo,monospace; font-size:0.9em; background:var(--wash); padding:0 4px; }
hr { border:none; border-top:1px solid var(--hair); margin:30px 0; }
table { width:100%; border-collapse:collapse; margin:12px 0 18px; font-size:10pt; }
th { text-align:left; font-weight:600; padding:5px 8px; border-bottom:1.5px solid var(--ink); }
td { padding:5px 8px; border-bottom:1px solid var(--hair); vertical-align:top; }
tr:last-child td { border-bottom:none; }
.sheet > h1 + p, .sheet > h1 + blockquote { text-align:center; color:var(--muted); }
.foot { margin-top:60px; padding-top:12px; border-top:1px solid var(--hair); text-align:center; color:var(--muted); font-size:9.5pt; }

@media print {
  @page { size:A4; margin:19mm 17mm 19mm 17mm; }
  body { background:#fff; }
  .sheet { max-width:none; padding:0; }
  h2 { break-before:page; }
  h2:first-of-type { break-before:auto; }
  h1 { break-after:avoid; }
  h2, h3 { break-after:avoid; }
  table, blockquote { break-inside:avoid; }
  .no-break { break-inside:avoid; }
}
`;

const out = `<!DOCTYPE html>
<html lang="zh">
<head>
<meta charset="UTF-8">
<title>如是 · 总览（一册在手）</title>
<style>${css}</style>
</head>
<body>
<div class="sheet">
${body}
<div class="foot">如是 · 总览（一册在手）· 2026-09-14 · 浏览器 Ctrl+P 打印 / 存 PDF</div>
</div>
</body>
</html>`;

fs.writeFileSync(outPath, out);
console.log('[OK] 打印版生成: ' + outPath + ' (' + (out.length / 1024).toFixed(1) + 'KB)');
console.log('[统计] h1=' + stats.h1 + ' h2=' + stats.h2 + ' h3=' + stats.h3 + ' 表=' + stats.tables + ' 列表项=' + stats.lis + ' 引用=' + stats.bqs);
// 自检: 源 md 的标题数与产出对应
const mdH2 = (md.match(/^## /gm) || []).length;
const mdTables = (md.match(/^\|/gm) || []).length > 0 ? stats.tables : 0;
if (stats.h2 !== mdH2) { console.error('[WARN] h2 数不符: md=' + mdH2 + ' html=' + stats.h2); process.exit(1); }
console.log('[自检] 章标题数一致(' + mdH2 + '), 全部渲染');
