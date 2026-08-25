// 点击诊断：展示位/终端/檐下命中时输出日志（?debug=1 可见）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// 1. 展示位点击诊断
const oldSlot = `        // 房间展示位：摆一件 / 查看取回
        const dSlot = FG.isDisplaySlot && FG.isDisplaySlot(cell.space.col, cell.space.row);
        if (dSlot) {
          FG.openDisplayPanel(dSlot.id);
          return;
        }`;
const newSlot = `        // 房间展示位：摆一件 / 查看取回
        const dSlot = FG.isDisplaySlot && FG.isDisplaySlot(cell.space.col, cell.space.row);
        if (dSlot) {
          if (window.location.search.includes('debug=1')) console.log('[点击] 展示位命中', cell.space.col + ',' + cell.space.row, '→', dSlot.id);
          FG.openDisplayPanel(dSlot.id);
          return;
        }`;
if (s.includes(oldSlot)) { s = s.replace(oldSlot, newSlot); console.log('✅ 展示位诊断'); } else { console.log('❌ slot 未找到'); }

// 2. 檐下格点击诊断
const oldEaves = `        // 檐下格：进入物候交互（再次点击刷新/关闭）
        if (cell.attached && cell.attached.terrain === 'eaves') {`;
const newEaves = `        // 檐下格：进入物候交互（再次点击刷新/关闭）
        if (cell.attached && cell.attached.terrain === 'eaves') {
          if (window.location.search.includes('debug=1')) console.log('[点击] 檐下格命中', cell.space.col + ',' + cell.space.row);`;
if (s.includes(oldEaves)) { s = s.replace(oldEaves, newEaves); console.log('✅ 檐下诊断'); } else { console.log('❌ eaves 未找到'); }

// 3. getCell 命中诊断（debug 时输出所有点击命中）
const oldGet = `    const col = Math.floor(worldPX / STEP);
    const row = Math.floor(worldPY / STEP);
    return cells.find(c => c.space.`;
const newGet = `    const col = Math.floor(worldPX / STEP);
    const row = Math.floor(worldPY / STEP);
    if (window.location.search.includes('debug=1')) console.log('[点击] getCell', ex, ey, '→', col + ',' + row, '场景', sceneMode);
    return cells.find(c => c.space.`;
if (s.includes(oldGet)) { s = s.replace(oldGet, newGet); console.log('✅ getCell 诊断'); } else { console.log('❌ getCell 未找到'); }

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('DIAG OK');
