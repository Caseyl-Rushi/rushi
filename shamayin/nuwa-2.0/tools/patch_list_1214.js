// 05-清单.md：在「正在做」里补上当前状态（12-14）·更新页首「最后更新」。按文本插入·保持该文件自己的行尾。写完回读校验。
const fs = require('fs');
const f = 'A:/如是AI/shamayin/nuwa-2.0/docs/册/05-清单.md';
let s = fs.readFileSync(f, 'utf8');
if (s.indexOf('卡012 · 物候架转轮') >= 0) { console.log('已有 卡012 段·不加'); process.exit(0); }
const at = s.indexOf('**七条排队**');
if (at < 0) { console.log('找不到「七条排队」·未写盘'); process.exit(1); }
const eol = s[at - 2] === '\r' ? '\r\n' : '\n';                 // 这一行自己的行尾
const para = '卡012 · 物候架转轮 **第 3 步已落码（12-14）**——小样 v5–v14 由 Casey 逐条改定（只取摩天轮右下一段 · 整圈循环 · 卡放大 · 不淡出 · 卡滑到领地线沉到台面下面 · 上下滑是卡片 · 左右滑是换卷 · 风化 99 天封顶 · 掉出的卡上摁住即打开），已并进正式的物候架、替掉四个标签；探针 29 项在手机与电脑两种窗口、两种屏幕密度下全过；**等 Casey 真机**。同一段：女娲记忆库入档 20 封（Alienware 17R5 离开——Casey：没有放弃，等它回来）；全塔装机等配件到齐一起验。' + eol + eol;
s = s.slice(0, at) + para + s.slice(at);
const h = s.indexOf('> 最后更新：2026-12-02');
if (h >= 0) s = s.replace('> 最后更新：2026-12-02', '> 最后更新：2026-12-14');
fs.writeFileSync(f, s);
const back = fs.readFileSync(f, 'utf8');
console.log('written:', back.indexOf('卡012 · 物候架转轮 **第 3 步已落码（12-14）**') >= 0 && back.indexOf('> 最后更新：2026-12-14') >= 0, ' 行尾', JSON.stringify(eol), ' 卡012 段出现次数', (back.match(/卡012 · 物候架转轮/g) || []).length);
