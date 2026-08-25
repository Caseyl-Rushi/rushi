const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const done = [];
// 304: isEavesCell 行边界
const old1 = `    if (row < -18 || row >= 18) return false;`;
const new1 = `    if (row < -STREET_ROWS / 2 || row >= STREET_ROWS / 2) return false;`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1); done.push('isEavesCell行边界');

// 310: isEavesCell erow（旧4 匹配了另一处？——此处 %36 仍在）
const old2 = `      const erow = ((seed * 11 + i * 17) % 36) - 18;`;
const new2 = `      const erow = ((seed * 11 + i * 17) % STREET_ROWS) - STREET_ROWS / 2;`;
if (!s.includes(old2)) { console.log('FAIL 2'); process.exit(1); }
s = s.replace(old2, new2); done.push('erow');

// 320: terrainFor（旧3 匹配了 320？——此处仍字面量——可能我改的是另一处——统一改）
const old3 = `    if (row < -18 || row >= 18) return 'edge';  // 上下呼吸边：街道带外 4 行（暗色，不生成随机地形）`;
const new3 = `    if (row < -STREET_ROWS / 2 || row >= STREET_ROWS / 2) return 'edge';  // 上下呼吸边：街道带外（暗色，不生成随机地形）`;
if (!s.includes(old3)) { console.log('FAIL 3'); process.exit(1); }
s = s.replace(old3, new3); done.push('terrainFor');

// 1501: tempMin（旧5 匹配了？——此处仍是 36——旧5 匹配的是另一处？——统一改）
const old4 = `      const tempMin = vhS / (36 * STEP);`;
const new4 = `      const tempMin = vhS / (STREET_ROWS * STEP);`;
if (!s.includes(old4)) { console.log('FAIL 4'); process.exit(1); }
s = s.replace(old4, new4); done.push('tempMin');

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('残留清理 OK: ' + done.join(', '));
