const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const oldText = "      if (p.channel === 'time.tick') {\n        // 世界在呼吸：直接微调当前 cells 里的 NPC 位置\n        // 不重新请求 grid.expand——不产生新数组、不干扰视口状态\n        breathe(currentCells);\n        return;\n      }";
const newText = "      if (p.channel === 'time.tick') {\n        // 世界在呼吸：直接微调当前 cells 里的 NPC 位置\n        // 不重新请求 grid.expand——不产生新数组、不干扰视口状态\n        breathe(currentCells);\n        // 檐下·物候：冷却到期 → 格子变空（12 游戏小时空窗期结束）\n        try { if (BR.tickEavesCooldown()) T.send({ type: 'event', from: '丹元', to: '浮光', channel: 'render.refresh', payload: {} }); } catch(e) {}\n        return;\n      }";
if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('cooldown call added');
} else {
  console.log('NOT FOUND');
}
