// 诊断增强：blocked 日志显示发送者（定位"未注册"来源）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const old1 = `    if (!reg.has(raw.from) && raw.from !== '通衢') { addLog({ type: 'blocked', from: raw.from, to: raw.to, channel: raw.channel, reason: '未注册' }); return null; }`;
const new1 = `    if (!reg.has(raw.from) && raw.from !== '通衢') { addLog({ type: 'blocked', from: raw.from, to: raw.to, channel: raw.channel, reason: '未注册:' + raw.from + '→' + raw.channel }); return null; }`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1);
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('诊断增强 OK');
