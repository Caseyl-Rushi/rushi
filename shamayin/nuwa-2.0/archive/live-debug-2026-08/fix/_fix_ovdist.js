// 修复：覆盖层触发距离限制（视口内 NPC 才弹——空地放大不弹）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const old1 = `      let target = (cc && cc.attached?.npc) ? cc : null;
      if (!target) {
        const cx = viewX / STEP, cy = viewY / STEP;
        let best = null, bestD = Infinity;
        for (const c of cells) {
          if (c.attached?.npc) {
            const d = (c.space.col - cx) * (c.space.col - cx) + (c.space.row - cy) * (c.space.row - cy);
            if (d < bestD) { bestD = d; best = c; }
          }
        }
        target = best;
      }`;
const new1 = `      let target = (cc && cc.attached?.npc) ? cc : null;
      if (!target) {
        // 视口内最近 NPC 格（距离限制：放大 4 倍视口约 ±2 列 ±1 行——只在视口内找，空地放大不弹）
        const cx = viewX / STEP, cy = viewY / STEP;
        const maxD = 2.5;  // 中心 ±2.5 格内（视口范围内）
        let best = null, bestD = Infinity;
        for (const c of cells) {
          if (c.attached?.npc) {
            const d = (c.space.col - cx) * (c.space.col - cx) + (c.space.row - cy) * (c.space.row - cy);
            if (d <= maxD * maxD && d < bestD) { bestD = d; best = c; }
          }
        }
        target = best;
      }`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1);
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('距离限制 OK');
