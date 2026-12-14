// 05-清单.md：「正在做」里卡012 那段补一句自检。按文本替换·写完回读校验。
const fs = require('fs');
const f = 'A:/如是AI/shamayin/nuwa-2.0/docs/册/05-清单.md';
let s = fs.readFileSync(f, 'utf8');
const a = '探针 29 项在手机与电脑两种窗口、两种屏幕密度下全过；**等 Casey 真机**。';
const b = '探针在手机与电脑两种窗口、两种屏幕密度下全过；同日自检一轮（读码＋独立审查＋边界与随机操作探针），修了 13 处，记在《并入正式复述稿》第十二节；**等 Casey 真机**。';
if (s.indexOf(b) >= 0) { console.log('已改过·不加'); process.exit(0); }
if (s.indexOf(a) < 0) { console.log('找不到原句·未写盘'); process.exit(1); }
s = s.replace(a, b);
fs.writeFileSync(f, s);
console.log('written:', fs.readFileSync(f, 'utf8').indexOf(b) >= 0);
