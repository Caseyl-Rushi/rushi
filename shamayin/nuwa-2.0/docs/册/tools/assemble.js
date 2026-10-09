/* assemble.js — 六册·装配脚本（2026-10-09 建立）
   1) 02-哲学：把 9-30 原稿全量承接（替换 %%SPLICE:PHILOSOPHY_ORIGINAL%%）
   2) 04-档案：自 docs/规划/ 迁入（含 10-09 最新状态条目），旧址留指针
   3) 总纲加"正本承接"指针行
   运行：node docs/册/tools/assemble.js（任意 cwd 均可，路径基于 __dirname） */
const fs = require('fs'), path = require('path');
const CE = path.resolve(__dirname, '..');            // docs/册
const DOCS = path.resolve(CE, '..');                 // docs
const read = p => fs.readFileSync(p, 'utf8');
const write = (p, s) => fs.writeFileSync(p, s, 'utf8');

// ---- 1) 02-哲学 splice ----
const philPath = path.join(CE, '02-哲学.md');
let phil = read(philPath);
const marker = '%%SPLICE:PHILOSOPHY_ORIGINAL%%';
if (phil.includes(marker)) {
  const src = read(path.join(DOCS, '设计决策', '哲学思想总纲.md'));
  const body = src.split(/\r?\n/).slice(1).join('\n').replace(/^\s*\n/, '');
  const insert = '## 附 · 哲学思想总纲（2026-09-30 原稿 · 全量承接，一字未动）\n\n' + body;
  phil = phil.replace(marker, insert);
  write(philPath, phil);
  console.log('02-哲学: 原稿承接 OK');
} else {
  console.log('02-哲学: 无占位符，跳过（已承接）');
}

// ---- 2) 04-档案 ----
const archiveOld = path.join(DOCS, '规划', '如是-项目状态与决策档案.md');
const archiveNew = path.join(CE, '04-档案.md');
let arc = read(archiveOld);
arc = arc.split(/\r?\n/).slice(1).join('\n').replace(/^\s*\n/, '');
const starOld = '## ★ 最新状态（2026-10-08 更新 · 每次大节点刷新本块）';
const starNew = '## ★ 最新状态（2026-10-09 更新 · 每次大节点刷新本块）';
const bullet = '- **文字体系与存在级修订（10-9）**：六册一目录建立于 docs/册/（本册同日迁入其中）；Casey「存在之信」——存在即意义／理想国／最高追求修订（对高尚人性、高级文明的向往）／变强与干净补正／哲学根＝道德经·顺天顺心／存在法则＝资本免疫·生存即止／价值＝存在。落点见《册/02 哲学》与 docs/设计决策/文字体系-论述-2026-10-09.html。';
if (arc.includes(starOld)) { arc = arc.replace(starOld, starNew + '\n\n' + bullet); }
else if (!arc.includes(starNew)) { console.log('WARN: ★ 锚点未找到，档案原样迁入'); }
const head04 = '# 04 · 档案（项目状态与决策档案）\n\n> 六册系统之四 · 本册＝决策与大事的唯一权威 ｜ 最后更新：2026-10-09（迁入册体系同日）｜ 维护：如是\n';
write(archiveNew, head04 + '\n' + arc);
console.log('04-档案: 迁入 OK');

// ---- 3) 旧址指针 ----
const stub = '# 如是·项目状态与决策档案（已迁入《册》体系）\n\n> 2026-10-09：本档案已迁入六册体系——新址：docs/册/04-档案.md（本处仅留指针；git 历史保留全部旧版）。\n> 请以新址为准；冲突亦以新址为准。同目录的 .html 为历史渲染版，不再更新。\n';
write(archiveOld, stub);
console.log('旧址 → 指针 OK');

// ---- 4) 总纲指针 ----
const zPath = path.join(DOCS, '设计决策', '哲学思想总纲.md');
let z = read(zPath);
if (!z.includes('正本承接至 docs/册/02-哲学.md')) {
  const zl = z.split(/\r?\n/);
  zl.splice(1, 0, '', '> 〔2026-10-09：正本承接至 docs/册/02-哲学.md（含 10-09 存在级修订）；本文件保留为 9-30 原稿〕');
  write(zPath, zl.join('\n'));
  console.log('总纲指针 OK');
} else {
  console.log('总纲指针：已存在');
}
console.log('assemble DONE');
