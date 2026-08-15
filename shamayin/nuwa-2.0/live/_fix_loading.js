const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const oldText = `<div id="loading"><div style="font-size:28px;color:var(--accent);margin-bottom:10px">如是</div><div style="font-size:13px;color:var(--dim)">萤火巷 · 正在连接世界</div></div>`;
const newText = `<div id="loading"><div style="font-size:28px;color:var(--accent);margin-bottom:10px">如是</div><div style="font-size:13px;color:var(--dim)">阳台 · 萤火巷 · 时间海</div><div style="font-size:11px;color:var(--dim);margin-top:4px;opacity:.7">正在连接世界</div></div>`;
if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('加载页时间海 OK');
} else {
  console.log('NOT FOUND');
}
