const fs = require('fs');
const p = 'A:/如是AI/shamayin/nuwa-2.0/live/integrated.html';
let s = fs.readFileSync(p, 'utf8');

// 1. BALCONY_ROWS 16→24
s = s.replace("BALCONY_ROWS = 16;", "BALCONY_ROWS = 24;  // 16 + 8 呼吸边");

// 2. requestViewport height 16→24
s = s.replace("viewport: { width: 64, height: 16 }", "viewport: { width: 64, height: 24 }");

// 3. pan clamp: (BALCONY_ROWS - 1) = 23
// Already using BALCONY_ROWS - 1, so it auto-updates to 23

// 4. Add edge cell rendering before the existing balcony wall render
s = s.replace(
  "if (sceneMode === 'balcony' && cell.attached.label) {",
  "if (sceneMode === 'balcony' && cell.attached.terrain === 'edge') { const wi={ '契约壁':0,'工作面':1,'阳台面':2,'留白角落':3 }[cell.attached.label]||0; const EC=['#5a3e2e','#4a3a2e','#3a4e4e','#3e3e3e']; ctx.fillStyle=EC[wi]; round(ctx,x-sCELL/2+2,y-sCELL/2+2,sCELL-4,sCELL-4,5); ctx.fill(); ctx.strokeStyle='rgba(30,20,10,0.2)'; ctx.lineWidth=0.6; ctx.stroke(); return; }\n      if (sceneMode === 'balcony' && cell.attached.label) {"
);

fs.writeFileSync(p, s, 'utf8');
console.log('OK');
