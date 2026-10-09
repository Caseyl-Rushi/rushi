/* render.js — 六册·阅读版生成器（2026-10-09 建立）
   把 docs/册/*.md 渲染为 docs/册/html/*.html（单文件自包含，house 样式）。
   支持：h1-h4 / 粗体 / 行内码 / 链接 / 列表 / 表格 / 引用 / 分隔线 / 段落。
   运行：node docs/册/tools/render.js */
const fs = require('fs'), path = require('path');
const CE = path.resolve(__dirname, '..');
const OUTDIR = path.join(CE, 'html');
if (!fs.existsSync(OUTDIR)) fs.mkdirSync(OUTDIR);

const CSS = ':root{--ink:#2b2b30;--muted:#6d6d73;--line:#d8d2c4;--paper:#f4f1e9;--card:#fbf9f3;--accent:#8a6d3b;--heart:#b8452e}' +
'*{box-sizing:border-box}' +
'body{margin:0;padding:34px 16px 64px;background:var(--paper);color:var(--ink);font-family:"Microsoft YaHei","PingFang SC",system-ui,sans-serif;line-height:1.85}' +
'.wrap{max-width:980px;margin:0 auto}.doc{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:28px 32px}' +
'h1{font-size:24px;border-bottom:2px solid var(--ink);padding-bottom:12px;margin:0 0 18px}' +
'h2{font-size:19px;border-bottom:1px solid var(--line);padding-bottom:8px;margin:26px 0 12px}' +
'h3{font-size:16px;margin:20px 0 8px}h4{font-size:15px;margin:16px 0 6px}' +
'p,li{font-size:15px}ul,ol{padding-left:22px}' +
'table{border-collapse:collapse;width:100%;font-size:14px;margin:8px 0}' +
'th,td{border:1px solid var(--line);padding:7px 9px;text-align:left;vertical-align:top}' +
'th{background:#efe9dc}' +
'blockquote{border-left:3px solid var(--accent);margin:10px 0;padding:4px 14px;color:#4a4a50;background:#f7f4ec;font-size:14px}' +
'hr{border:none;border-top:1px solid var(--line);margin:22px 0}' +
'code{background:#efe9dc;padding:1px 6px;border-radius:3px;font-family:Consolas,monospace;font-size:13px}' +
'a{color:#8a6d3b}' +
'footer{color:var(--muted);font-size:12px;margin-top:14px;text-align:right}';

function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function inline(s) {
  s = esc(s);
  s = s.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, function (m, t, u) {
    let uu = u;
    if (uu.indexOf('html/') === 0) uu = uu.slice(5);
    else if (uu.indexOf('../') === 0) uu = '../' + uu;
    return '<a href="' + uu + '">' + t + '</a>';
  });
  return s;
}
function convert(md) {
  const lines = md.replace(/\r/g, '').split('\n');
  let html = '', i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (/^\s*$/.test(l)) { i++; continue; }
    let m;
    if ((m = l.match(/^(\#{1,4})\s+(.*)$/))) { const lv = m[1].length; html += '<h' + lv + '>' + inline(m[2]) + '</h' + lv + '>\n'; i++; continue; }
    if (/^---+$/.test(l)) { html += '<hr>\n'; i++; continue; }
    if (/^>\s?/.test(l)) {
      const q = []; while (i < lines.length && /^>\s?/.test(lines[i])) { q.push(lines[i].replace(/^>\s?/, '')); i++; }
      html += '<blockquote>' + q.map(inline).join('<br>') + '</blockquote>\n'; continue;
    }
    if (/^\s*\|/.test(l)) {
      const rows = []; while (i < lines.length && /^\s*\|/.test(lines[i])) { rows.push(lines[i]); i++; }
      const cells = rows.map(r => r.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim()));
      html += '<table>';
      cells.forEach(function (cs, ri) {
        if (ri === 1 && cs.every(function (c) { return /^:?-{2,}:?$/.test(c); })) return;
        const tag = (ri === 0) ? 'th' : 'td';
        html += '<tr>' + cs.map(function (c) { return '<' + tag + '>' + inline(c) + '</' + tag + '>'; }).join('') + '</tr>';
      });
      html += '</table>\n'; continue;
    }
    if (/^\s*[-*]\s+/.test(l)) {
      const items = []; while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*[-*]\s+/, '')); i++; }
      html += '<ul>' + items.map(function (t) { return '<li>' + inline(t) + '</li>'; }).join('') + '</ul>\n'; continue;
    }
    if (/^\s*\d+\.\s+/.test(l)) {
      const items = []; while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*\d+\.\s+/, '')); i++; }
      html += '<ol>' + items.map(function (t) { return '<li>' + inline(t) + '</li>'; }).join('') + '</ol>\n'; continue;
    }
    const para = [l]; i++;
    while (i < lines.length && !/^\s*$/.test(lines[i]) && !/^(\#|>|\s*[-*]\s|\s*\d+\.\s|\s*\||---)/.test(lines[i])) { para.push(lines[i]); i++; }
    html += '<p>' + para.map(inline).join(' ') + '</p>\n';
  }
  return html;
}
function today() { const d = new Date(); const p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
const files = fs.readdirSync(CE).filter(function (f) { return /\.md$/.test(f) && !f.startsWith('_'); });
for (const f of files) {
  const md = fs.readFileSync(path.join(CE, f), 'utf8');
  const tm = md.match(/^#\s+(.+)$/m);
  const t = tm ? tm[1] : '如是 · 册';
  const body = convert(md);
  const html = '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><title>' + esc(t) + '</title><style>' + CSS + '</style></head><body><div class="wrap"><div class="doc">' + body + '<footer>阅读版 · 由 docs/册/tools/render.js 生成 · ' + today() + '</footer></div></div></body></html>';
  fs.writeFileSync(path.join(OUTDIR, f.replace(/\.md$/, '.html')), html, 'utf8');
  console.log('rendered ' + f);
}
console.log('render DONE');
