// 把物候架 v2 的两条探针挂进 regress.py（插在 CASES 列表的 ] 之前·按文本处理·不按行切：那份文件行尾是混着的）
const fs = require('fs');
const f = 'A:/如是AI/shamayin/nuwa-2.0/web/tools/regress.py';
let s = fs.readFileSync(f, 'utf8');
if (s.indexOf('"card-rack"') >= 0) { console.log('已有 card-rack·不加'); process.exit(0); }
const at = s.indexOf('"card-signpad2"');
const p = s.indexOf('\n]', at);                                     // signpad2 那行的行尾（LF）·下一行只有 ]
if (at < 0 || p < 0) { console.log('找不到位置·未写盘'); process.exit(1); }
const l1 = '    ("card-rack",     "probe/probe-rack2-1214.html?w=390&h=844", "PASS", 60000),   # 12-14 物候架 v2 转轮并入正式: 进面·四卷·手势层不进领地·遮罩线以下是台面·叠放·转轮/轻点掉出/摁住打开/左右换卷·去门口(拨杆转面)·离面收干净(手机)';
const l2 = '    ("card-rackN",    "probe/probe-rack2-1214.html?w=1180&h=840", "PASS", 60000),   # 12-14 同上·电脑宽窗(Casey 真机尺寸): 画面等比贴右·主卡不清时整幅上移';
s = s.slice(0, p) + '\n' + l1 + '\n' + l2 + s.slice(p);
fs.writeFileSync(f, s);
const back = fs.readFileSync(f, 'utf8').split(/\r?\n/);
const a = back.findIndex(l => l.indexOf('"card-signpad2"') >= 0), r1 = back.findIndex(l => l.indexOf('("card-rack",') >= 0), r2 = back.findIndex(l => l.indexOf('("card-rackN",') >= 0), close = back.findIndex((l, i) => i > a && l.trim() === ']');
console.log('signpad2 行 ' + (a + 1) + ' · card-rack 行 ' + (r1 + 1) + ' · card-rackN 行 ' + (r2 + 1) + ' · 列表 ] 行 ' + (close + 1) + ' · 顺序对: ' + (a < r1 && r1 < r2 && r2 < close));
