// 底层改造：街道行数 36→20（STREET_ROWS 顶层化 + 全引用）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const done = [];

// 1. 顶层定义 STREET_ROWS = 20
const old1 = `const STREET_END_COL = 216;  // 萤火巷限长：第二段结束（2 × 108）——卷终收尾（暂时，Casey 决定）`;
const new1 = `const STREET_END_COL = 216;  // 萤火巷限长：第二段结束（2 × 108）——卷终收尾（暂时，Casey 决定）
const STREET_ROWS = 20;  // 街道纵向定宽 20 行（-10~9）——正式版标准（适配手机 20:9 宽屏·Casey 定调）——顶层定义：阵元与浮光共用`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1); done.push('顶层STREET_ROWS');

// 2. S 模块删除本地定义
const old2 = `  const STREET_ROWS = 36;  // 萤火巷纵向定宽 36 行
`;
if (!s.includes(old2)) { console.log('FAIL 2'); process.exit(1); }
s = s.replace(old2, ''); done.push('删S本地定义');

// 3. terrainFor 行边界
const old3 = `    if (row < -18 || row >= 18) return 'edge';  // 上下呼吸边：街道带外 4 行（暗色，不生成随机地形）`;
const new3 = `    if (row < -STREET_ROWS / 2 || row >= STREET_ROWS / 2) return 'edge';  // 上下呼吸边：街道带外（暗色，不生成随机地形）`;
if (!s.includes(old3)) { console.log('FAIL 3'); process.exit(1); }
s = s.replace(old3, new3); done.push('terrainFor');

// 4. isEavesCell 行范围
const old4 = `      const erow = ((seed * 11 + i * 17) % 36) - 18;`;
const new4 = `      const erow = ((seed * 11 + i * 17) % STREET_ROWS) - STREET_ROWS / 2;`;
if (!s.includes(old4)) { console.log('FAIL 4'); process.exit(1); }
s = s.replace(old4, new4); done.push('isEavesCell');

// 5. checkSceneSwitch tempMin
const old5 = `      const tempMin = vhS / (36 * STEP);`;
const new5 = `      const tempMin = vhS / (STREET_ROWS * STEP);`;
if (!s.includes(old5)) { console.log('FAIL 5'); process.exit(1); }
s = s.replace(old5, new5); done.push('tempMin');

// 6. getMinVisual 街道
const old6 = `      return vh / (36 * STEP);  // 街道：36 行恰好纵向填满（呼吸边是视觉延伸，不占世界尺寸）`;
const new6 = `      return vh / (STREET_ROWS * STEP);  // 街道：20 行恰好纵向填满（适配 20:9 宽屏·呼吸边是视觉延伸，不占世界尺寸）`;
if (!s.includes(old6)) { console.log('FAIL 6'); process.exit(1); }
s = s.replace(old6, new6); done.push('getMinVisual');

// 7. clampCamera 街道
const old7 = `      // 街道：行 -18~17，中心行 = 0（中心 Y = 0.5×STEP）
      const centerY = 0.5 * STEP;
      const worldH = 36 * STEP;
      const visH = vhC / visualScale;
      if (worldH <= visH) viewY = centerY;
      else {
        const minY = (-18 * STEP) + 0.5 * STEP + visH / 2;
        const maxY = (17 * STEP) + 0.5 * STEP - visH / 2;`;
const new7 = `      // 街道：行 -10~9（20 行），中心行 = 0（中心 Y = 0.5×STEP）
      const centerY = 0.5 * STEP;
      const worldH = STREET_ROWS * STEP;
      const visH = vhC / visualScale;
      if (worldH <= visH) viewY = centerY;
      else {
        const minY = (-STREET_ROWS / 2 * STEP) + 0.5 * STEP + visH / 2;
        const maxY = (STREET_ROWS / 2 - 1) * STEP + 0.5 * STEP - visH / 2;`;
if (!s.includes(old7)) { console.log('FAIL 7'); process.exit(1); }
s = s.replace(old7, new7); done.push('clampCamera');

// 8. 种子信物 row
const old8 = `      const row = ((seedBase * 11) % 36) - 18;`;
const new8 = `      const row = ((seedBase * 11) % STREET_ROWS) - STREET_ROWS / 2;`;
if (!s.includes(old8)) { console.log('FAIL 8'); process.exit(1); }
s = s.replace(old8, new8); done.push('种子信物');

// 9. 兜底地形 fbTerrainFor 行边界
const old9 = `    if (row < -18 || row >= 18) return 'edge';           // 上下呼吸边`;
const new9 = `    if (row < -STREET_ROWS / 2 || row >= STREET_ROWS / 2) return 'edge';  // 上下呼吸边`;
if (!s.includes(old9)) { console.log('FAIL 9'); process.exit(1); }
s = s.replace(old9, new9); done.push('fbTerrainFor');

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('底层改造 OK: ' + done.join(', '));
