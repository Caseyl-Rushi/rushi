// 惯性修复：初速限制（防最小缩放下飞出）+ 衰减加快（鼠标 4.4s→1.3s）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// 1. 手速限制（mouse + touch 两处）
const old1 = `        const deltaX = e.clientX - lastX, deltaY = e.clientY - lastY;
        lastX = e.clientX; lastY = e.clientY;
        velX = deltaX; velY = deltaY;
        FG.pan(deltaX, deltaY);`;
const new1 = `        const deltaX = e.clientX - lastX, deltaY = e.clientY - lastY;
        lastX = e.clientX; lastY = e.clientY;
        velX = Math.max(-40, Math.min(40, deltaX)); velY = Math.max(-40, Math.min(40, deltaY));  // 惯性初速限制（防最小缩放下飞出天际）
        FG.pan(deltaX, deltaY);`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1);

// touch 处同样限制
const old1b = `const dx=e.touches[0].clientX-lastX,`;
const i1b = s.indexOf(old1b);
if (i1b < 0) { console.log('FAIL 1b'); process.exit(1); }
const seg1b = s.substring(i1b, i1b + 400);
const seg1bNew = seg1b.replace(/velX\s*=\s*dx;\s*velY\s*=\s*dy;/, "velX = Math.max(-40, Math.min(40, dx)); velY = Math.max(-40, Math.min(40, dy));");
if (seg1b === seg1bNew) { console.log('FAIL 1b2'); process.exit(1); }
s = s.replace(seg1b, seg1bNew);

// 2. 衰减加快
const old2 = `  function startInertia(){if(Math.abs(velX)<1&&Math.abs(velY)<1)return;const damp=('ontouchstart'in window)?0.92:0.97;`;
const new2 = `  function startInertia(){if(Math.abs(velX)<1&&Math.abs(velY)<1)return;const damp=('ontouchstart'in window)?0.88:0.93;  // 衰减加快：鼠标惯性 4.4s→1.3s（不再"持续滑动很久"）`;
if (!s.includes(old2)) { console.log('FAIL 2'); process.exit(1); }
s = s.replace(old2, new2);

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('惯性修复 OK');
