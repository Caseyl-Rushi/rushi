const fs = require('fs');
const p = 'A:/如是AI/shamayin/nuwa-2.0/live/integrated.html';
let s = fs.readFileSync(p, 'utf8');
s = s.replace("Math.max(0, Math.min(35 * STEP, viewY))", "Math.max((-18 * STEP), Math.min(17 * STEP, viewY))");
fs.writeFileSync(p, s, 'utf8');
console.log(fs.readFileSync(p,'utf8').includes('-18 * STEP') ? 'OK' : 'FAIL');
