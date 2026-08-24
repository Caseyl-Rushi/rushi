const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 找渲染 NPC 的代码（画小人/名字）
const lines = s.split('\n');
lines.forEach((l, i) => {
  if ((l.includes('npc') && (l.includes('fillText') || l.includes('draw') || l.includes('arc') || l.includes('npcList') || l.includes('npc.') && l.includes('name')))) {
    console.log((i + 1) + ': ' + l.trim().substring(0, 140));
  }
});
