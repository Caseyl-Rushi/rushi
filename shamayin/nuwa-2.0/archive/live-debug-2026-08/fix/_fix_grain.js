// 修复覆盖层不弹：expand 的 grain 错误压缩展开中心（floor(x/grain) → 世界格中心偏移）——展开中心按世界格计算
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const old1 = `    const grain = Math.max(1, Math.floor(scale));
    const startCol = Math.floor(x / grain) - Math.floor(width / 2);
    const startRow = Math.floor(y / grain) - Math.floor(height / 2);  // -18 行起，地标列居中`;
const new1 = `    const grain = Math.max(1, Math.floor(scale));
    // 展开中心按世界格计算（grain 不再压缩中心——否则放大 4 倍时中心格落在展开范围外，覆盖层/getCellAtView 找不到）
    const startCol = Math.floor(x) - Math.floor(width / 2);
    const startRow = Math.floor(y) - Math.floor(height / 2);  // -18 行起，地标列居中`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1);
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('展开中心修复 OK');
