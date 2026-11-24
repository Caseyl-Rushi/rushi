/* ═══════════════════════════════════════════════════════════
   content-lint.js — 文案清单与字数/禁词检查（2026-10-25）
   用途：扫 box.html 里的中文 UI 文案，输出字数、行号、禁词；
        先做「清单模式」，让所有文案可见，再逐类定阈值。
   用法：
     node web/tools/content-lint.js            // 前 40 条
     node web/tools/content-lint.js --all      // 全部
     node web/tools/content-lint.js --strict   // 禁词或 >140 字即退出 1
   说明：正则只抓引号里的字符串；注释里的引号也可能被抓到，输出会标「可能注释」。
   ═══════════════════════════════════════════════════════════ */
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'box.html');
const src = fs.readFileSync(file, 'utf8');
const showAll = process.argv.includes('--all');
const strict = process.argv.includes('--strict');

/* 禁词：语言纪律的施工版；「私域」是面名，不禁，禁「私域流量」 */
const BANNED = [
  '价值', '性价比', '情绪价值', '流量', '变现', '转化', '拉新', '留存',
  '私域流量', '限时', '秒杀', '福利', '必买', '最后机会', '倒计时', '马上', '速来'
];

/* 注释区间：跳过注释里的引号，避免把说明当文案 */
const commentRanges = [];
for (const cre of [/\/\*[\s\S]*?\*\//g, /\/\/[^\n]*/g]) {
  let cm;
  while ((cm = cre.exec(src)) !== null) commentRanges.push([cm.index, cm.index + cm[0].length]);
}
function inComment(i) { return commentRanges.some(r => i >= r[0] && i < r[1]); }

/* 抓单引号 / 双引号 / 反引号字符串（支持转义） */
const re = /(['"`])((?:\\.|(?!\1)[\s\S])*?)\1/g;
const hits = [];
let m;
while ((m = re.exec(src)) !== null) {
  const raw = m[2];
  if (!/[\u4e00-\u9fff]/.test(raw)) continue;          /* 只收中文文案 */
  if (inComment(m.index)) continue;                     /* 注释里的引号不算文案 */
  const text = raw
    .replace(/\\n/g, ' ')
    .replace(/\\'/g, "'")
    .replace(/\\"/g, '"')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) continue;
  if (/\d+px|KaiTi|Songti|SimSun|Consolas|serif|monospace/i.test(text)) continue;   /* 字体串不是文案 */
  if (/\\d+px|KaiTi|Songti|SimSun|Consolas|serif|monospace/i.test(text)) continue;   /* 字体串不是文案 */
  const line = src.slice(0, m.index).split('\n').length;
  const cn = (text.match(/[\u4e00-\u9fff]/g) || []).length;
  const banned = BANNED.filter(w => text.includes(w));
  hits.push({ text, cn, line, banned, comment: /\/\*|\/\//.test(src.slice(Math.max(0, m.index - 2), m.index)) });
}

/* 去重：同文只留第一条，累计出现次数 */
const map = new Map();
for (const h of hits) {
  if (!map.has(h.text)) map.set(h.text, Object.assign({ count: 0 }, h));
  map.get(h.text).count++;
}
const rows = [...map.values()].sort((a, b) => b.cn - a.cn);
const over140 = rows.filter(r => r.cn > 140);
const over80 = rows.filter(r => r.cn > 80 && r.cn <= 140);
const bannedRows = rows.filter(r => r.banned.length);

console.log('文案清单（' + path.relative(path.join(__dirname, '..'), file) + '）');
console.log('中文文案 ' + rows.length + ' 条（去重后）· 原始 ' + hits.length + ' 处');
console.log('最长 ' + (rows[0] ? rows[0].cn : 0) + ' 字 · >140 字 ' + over140.length + ' 条 · 80–140 字 ' + over80.length + ' 条 · 禁词命中 ' + bannedRows.length + ' 条');
console.log('');

const list = showAll ? rows : rows.slice(0, 40);
for (const r of list) {
  const flag = [];
  if (r.cn > 140) flag.push('超140');
  else if (r.cn > 80) flag.push('80+');
  if (r.banned.length) flag.push('禁:' + r.banned.join('/'));
  if (r.comment) flag.push('可能注释');
  console.log(String(r.cn).padStart(4) + '字  L' + String(r.line).padEnd(5) + '  ' + (flag.length ? '[' + flag.join(' ') + '] ' : '') + r.text.slice(0, 42));
}
if (!showAll && rows.length > list.length) console.log('… 还有 ' + (rows.length - list.length) + ' 条，用 --all 看全部。');

console.log('');
console.log('阈值：契约壁 42 / 灯语墙 140 / 物候架 6·40 / 萤火巷 80 / 时间海 60 / 底面 30+坐标；禁词表见《工程度量总表》P0 段。');
if (strict && (over140.length || bannedRows.length)) process.exit(1);
