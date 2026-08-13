const fs = require('fs');
const p = 'A:/如是AI/shamayin/nuwa-2.0/live/integrated.html';
let s = fs.readFileSync(p, 'utf8');
s = s.replace(/viewX -= dx \/ currentScale;/g, 'viewX -= dx / visualScale;');
s = s.replace(/viewY -= dy \/ currentScale;/g, 'viewY -= dy / visualScale;');
fs.writeFileSync(p, s, 'utf8');
console.log(fs.readFileSync(p,'utf8').includes('viewX -= dx / currentScale') ? 'FAIL' : 'OK');
