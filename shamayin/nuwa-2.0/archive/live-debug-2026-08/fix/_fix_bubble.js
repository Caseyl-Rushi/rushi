const fs = require('fs');
const path = require('path');
const fp = path.resolve('integrated.html');
let s = fs.readFileSync(fp, 'utf8');

// Remove bubble code that's inside the planet branch (never executes)
s = s.replace(
  "if (bubble && sceneMode !== 'planet') {\n      const elapsed = Date.now() - bubble.tm;\n      if (elapsed > bubble.duration) { bubble = null; }\n      else {\n        const alpha = elapsed < 200 ? elapsed/200 : elapsed > bubble.duration-500 ? (bubble.duration-elapsed)/500 : 1;\n        ctx.globalAlpha = alpha;",
  "if (bubble && sceneMode !== 'planet') {} // removed dead code"
);

// Remove the rest of the dead bubble code block
let planetBubbleEnd = s.indexOf("// removed dead code");
if (planetBubbleEnd > 0) {
  let searchFrom = planetBubbleEnd + 30;
  // Find the closing brace of the dead code block
  let depth = 0, endPos = -1;
  for (let i = searchFrom; i < s.length - 20; i++) {
    if (s[i] === '{') depth++;
    if (s[i] === '}') { depth--; if (depth < 0) { endPos = i; break; } }
  }
  // Delete from the dead code marker to the closing brace
  if (endPos > 0) {
    s = s.slice(0, searchFrom - 30) + s.slice(endPos + 1);
    console.log('Removed dead planet bubble code');
  }
}

// Remove everything after </html>
const htmlEnd = s.lastIndexOf('</html>');
if (htmlEnd > 0) {
  s = s.slice(0, htmlEnd + 7) + '\n';
  console.log('Cleaned after </html>');
}

// Now insert bubble code in the right place: after filter loop, before updateSidebar
// Find the filter loop end and updateSidebar in the render function
const filterMarker = "ctx.fillRect(0, 0, vw, vh);";
const filterPos = s.lastIndexOf(filterMarker);
if (filterPos > 0) {
  const afterFilter = s.indexOf('\n', filterPos) + 1;
  const nextUpdate = s.indexOf('updateSidebar', afterFilter);
  if (nextUpdate > afterFilter) {
    const bubbleCode = `    // Canvas 对话气泡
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
    s = s.slice(0, nextUpdate) + bubbleCode + s.slice(nextUpdate);
    console.log('Bubble code inserted correctly after filter, before updateSidebar');
  } else {
    console.log('updateSidebar not found after filter');
  }
}

fs.writeFileSync(fp, s, 'utf8');
console.log('Done');
