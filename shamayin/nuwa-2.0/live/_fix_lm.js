const fs = require('fs');
const p = 'A:/如是AI/shamayin/nuwa-2.0/live/integrated.html';
let s = fs.readFileSync(p, 'utf8');

// Add landmark rendering before the road/path pattern check
const marker = "if (t === 'road' || t === 'crossroad') {";
const lmCode = `if (t === 'landmark') { ctx.fillStyle = 'rgba(250,220,140,0.3)'; ctx.beginPath(); ctx.moveTo(x, y - sCELL*0.35); ctx.lineTo(x + sCELL*0.25, y); ctx.lineTo(x, y + sCELL*0.35); ctx.lineTo(x - sCELL*0.25, y); ctx.closePath(); ctx.fill(); ctx.strokeStyle = accentClrs['landmark']; ctx.lineWidth = 1.5; ctx.stroke(); ctx.fillStyle = '#d4a574'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('萤火巷', x, y - sCELL*0.45); }
      ${marker}`;

s = s.replace(marker, lmCode);
fs.writeFileSync(p, s, 'utf8');
console.log(fs.readFileSync(p,'utf8').includes('萤火巷')?'OK':'FAIL');
