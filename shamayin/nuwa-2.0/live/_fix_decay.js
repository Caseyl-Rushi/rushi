// 热量衰减修复：温和化（0.8→0.95）+ 整数化（消灭长小数）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const old1 = `    // 热量自然衰减：每 30 现实分钟衰减 20%（测试用 30 分钟，正式为 30 游戏天）
    const now = Date.now();
    if (!playerData._lastDecay) playerData._lastDecay = now;
    const decayMs = 30 * 60 * 1000;
    if (now - playerData._lastDecay >= decayMs) {
      const periods = Math.floor((now - playerData._lastDecay) / decayMs);
      for (let di = 0; di < periods; di++) playerData.heat = Math.max(0, playerData.heat * 0.8);
      playerData._lastDecay = now - ((now - playerData._lastDecay) % decayMs);
      saveGameData();
    }`;
const new1 = `    // 热量自然衰减：每 30 现实分钟衰减 5%（测试参数——0.8/20% 太狠：隔夜 9 周期 60→8.05 寂灭，测试停摆）
    // 温和衰减：隔夜最多降到秋敛边缘，不寂灭；正式版再按设计调回（30 游戏天/周期）
    // 整数化：Math.round 消灭浮点长小数（8.0535... → 8）
    const now = Date.now();
    if (!playerData._lastDecay) playerData._lastDecay = now;
    const decayMs = 30 * 60 * 1000;
    if (now - playerData._lastDecay >= decayMs) {
      const periods = Math.floor((now - playerData._lastDecay) / decayMs);
      for (let di = 0; di < periods; di++) playerData.heat = Math.max(0, Math.round(playerData.heat * 0.95));
      playerData._lastDecay = now - ((now - playerData._lastDecay) % decayMs);
      saveGameData();
    }`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1);
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('衰减修复 OK');
