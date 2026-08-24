// 黑屏修复：STREET_ROWS 顶层定义（S 内 36 残留导致 FG 引用 ReferenceError）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// 1. 顶层定义（STREET_END_COL 旁）
const old1 = `const STREET_END_COL = 216;  // 萤火巷限长：第二段结束（2 × 108）——卷终收尾（暂时，Casey 决定）`;
const new1 = `const STREET_END_COL = 216;  // 萤火巷限长：第二段结束（2 × 108）——卷终收尾（暂时，Casey 决定）
const STREET_ROWS = 20;  // 街道纵向定宽 20 行（-10~9）——正式版标准（适配 20:9·Casey 定调）——顶层定义：阵元与浮光共用`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1);

// 2. 删除 S 模块内残留定义（36）
const old2 = `  const STREET_ROWS = 36;  // 萤火巷纵向定宽 36 行
`;
if (!s.includes(old2)) {
  // 尝试无缩进变体
  const old2b = `const STREET_ROWS = 36;  // 萤火巷纵向定宽 36 行\n`;
  if (!s.includes(old2b)) { console.log('FAIL 2'); process.exit(1); }
  s = s.replace(old2b, '');
} else {
  s = s.replace(old2, '');
}

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('黑屏修复 OK');
