// 把自检探针挂进 regress.py（插在 card-rackN 那条后面·按文本处理·保持原文件行尾）。写完回读校验。
const fs = require('fs');
const f = 'A:/如是AI/shamayin/nuwa-2.0/web/tools/regress.py';
let s = fs.readFileSync(f, 'utf8');
if (s.indexOf('"card-rack3"') >= 0) { console.log('已有 card-rack3·不加'); process.exit(0); }
const at = s.indexOf('"card-rackN"');
const eolAt = s.indexOf('\n', at);                                   // card-rackN 那行的行尾（可能是 \r\n）
if (at < 0 || eolAt < 0) { console.log('找不到锚点·未写盘'); process.exit(1); }
const eol = s[eolAt - 1] === '\r' ? '\r\n' : '\n';
const line = '    ("card-rack3",    "probe/probe-rack3-1214.html?w=390&h=844&fz=40", "PASS", 60000),   # 12-14 自检: 空卷·一张卡·28/29/30 张的循环分界·抖动不吃掉摁住·手势孤儿·系统取消·捕获丢失·横移中途被抓住·来新信时掉出的卡·改窗口·一千张卡·40 步随机操作';
s = s.slice(0, eolAt) + eol + line + s.slice(eolAt);
fs.writeFileSync(f, s);
const back = fs.readFileSync(f, 'utf8').split(/\r?\n/);
const a = back.findIndex(l => l.indexOf('"card-rackN"') >= 0), b = back.findIndex(l => l.indexOf('("card-rack3",') >= 0), close = back.findIndex((l, i) => i > a && l.trim() === ']');
console.log('card-rackN 行 ' + (a + 1) + ' · card-rack3 行 ' + (b + 1) + ' · 列表 ] 行 ' + (close + 1) + ' · 顺序对: ' + (a < b && b < close));
