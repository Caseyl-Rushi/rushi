const fs = require('fs');
const path = require('path');
const fp = path.resolve('integrated.html');
let s = fs.readFileSync(fp, 'utf8');

// Fix #2: Add bubble rendering inside render(), right before updateSidebar()
// Find the last updateSidebar() call inside the render() function
const filterEnd = s.indexOf("ctx.fillRect(0, 0, vw, vh);");
const updatePos = s.indexOf("updateSidebar();", filterEnd);

if (updatePos > 0) {
    const bubbleCode = `
    // Canvas 对话气泡
    if (bubble && sceneMode !== 'planet') {
      const elapsed = Date.now() - bubble.tm;
      if (elapsed > bubble.duration) { bubble = null; }
      else {
        const alpha = elapsed < 200 ? elapsed/200 : elapsed > bubble.duration-500 ? (bubble.duration-elapsed)/500 : 1;
        ctx.globalAlpha = alpha;
        const bw = Math.min(vw * 0.85, 500), bx = vw/2 - bw/2, by = vh * 0.74;
        if (bubble.npc) {
          const boxH = 96;
          ctx.fillStyle = 'rgba(20,18,10,0.92)'; round(ctx, bx, by, bw, boxH, 14); ctx.fill();
          ctx.strokeStyle = '#4a4a2a'; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.fillStyle = '#d4a574'; ctx.font = 'bold 12px sans-serif';
          ctx.fillText(bubble.npc.name, bx+20, by+24, bw-40);
          ctx.fillStyle = '#5a5a4a'; ctx.font = '10px sans-serif';
          ctx.fillText(bubble.npc.role||'', bx+20, by+42, bw-40);
          ctx.fillStyle = '#c4c0b2'; ctx.font = '13px sans-serif';
          ctx.fillText(bubble.quote||'……', bx+20, by+64, bw-40);
          if (bubble.tag) { ctx.fillStyle = '#5a8a3a'; ctx.font = '9px sans-serif'; ctx.fillText(bubble.tag, bx+20, by+84); }
        } else if (bubble.text) {
          const boxH = 52;
          ctx.fillStyle = 'rgba(20,18,10,0.9)'; round(ctx, bx, by, bw, boxH, 12); ctx.fill();
          ctx.strokeStyle = '#4a4a2a'; ctx.lineWidth = 1; ctx.stroke();
          ctx.fillStyle = bubble.isRumor ? '#8a8a6a' : '#c4c0b2';
          ctx.font = (bubble.isRumor ? '11px' : '13px') + ' sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText((bubble.isRumor ? '💬 ' : '') + bubble.text, vw/2, by + boxH/2, bw-30);
        }
        ctx.globalAlpha = 1;
      }
    }
`;
    s = s.slice(0, updatePos) + bubbleCode + s.slice(updatePos);
    console.log('Bubble code inserted in render()');
} else {
    console.log('updateSidebar not found in render()');
}

// Fix #1: Remove everything after </html>
const htmlEnd = s.lastIndexOf('</html>') + 7;
if (htmlEnd > 7 && htmlEnd < s.length) {
    s = s.slice(0, htmlEnd) + '\n';
    console.log('Removed extra content after </html>');
}

// Fix #4: Change pan visualScale back to currentScale
s = s.replace(/viewX -= dx \/ visualScale;/g, 'viewX -= dx / currentScale;');
s = s.replace(/viewY -= dy \/ visualScale;/g, 'viewY -= dy / currentScale;');
s = s.replace(/统一用 visualScale/,'');  // remove misleading comment

fs.writeFileSync(fp, s, 'utf8');
console.log('All fixes applied');
