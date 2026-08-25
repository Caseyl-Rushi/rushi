// 修正：lift 完全移除（viewY=gridH/2 已居中，lift 是历史遗留的双重操作）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// 1. 渲染：去掉 lift
const oldRender = `      // 视觉上移 = 未撑满空间的一半（封顶 40px）：最小缩放时剩余空间小 → 上移趋 0，上下对称不飞出
      const liftY = sceneMode === 'balcony' ? Math.max(0, Math.min(40, (vh - 24 * STEP * visualScale) * 0.5)) : 0;
      const y = (worldPY - viewY) * visualScale + vh / 2 - liftY;`;
const newRender = `      // 垂直位置完全由 viewY 决定（最小缩放时 viewY=gridH/2 已居中，上下对称）
      const y = (worldPY - viewY) * visualScale + vh / 2;`;
if (s.includes(oldRender)) { s = s.replace(oldRender, newRender); console.log('✅ 渲染去掉 lift'); } else { console.log('❌ 渲染未找到'); process.exit(1); }

// 2. getCell：去掉 lift 补偿
const oldGet = `    // 阳台渲染的画面上移 = 未撑满空间的一半（与渲染同一公式），点击换算同步补偿
    const liftY = sceneMode === 'balcony' ? Math.max(0, Math.min(40, (vh - 24 * STEP * visualScale) * 0.5)) : 0;
    const worldPX = viewX + (ex - vw / 2) / visualScale;
    const worldPY = viewY + (ey - vh / 2 + liftY) / visualScale;`;
const newGet = `    const worldPX = viewX + (ex - vw / 2) / visualScale;
    const worldPY = viewY + (ey - vh / 2) / visualScale;`;
if (s.includes(oldGet)) { s = s.replace(oldGet, newGet); console.log('✅ getCell 去掉 lift'); } else { console.log('❌ getCell 未找到'); process.exit(1); }

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('LIFT REMOVE OK');
