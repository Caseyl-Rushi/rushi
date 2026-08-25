// 惯性修复 v2（注释不插进单行函数体）：初速限制 + 衰减加快
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// 1. 手速限制（mouse）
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

// 2. 手速限制（touch）——精确匹配单行内的 velX=dx;velY=dy;
const old2 = `if(isDragging){velX=dx;velY=dy;lastX=e.touches[0].clientX;lastY=e.touches[0].clientY;FG.pan(dx,dy);}`;
const new2 = `if(isDragging){velX=Math.max(-40,Math.min(40,dx));velY=Math.max(-40,Math.min(40,dy));lastX=e.touches[0].clientX;lastY=e.touches[0].clientY;FG.pan(dx,dy);}`;
if (!s.includes(old2)) {
  // 尝试带空格变体
  const old2b = `if(isDragging){velX = dx;velY = dy;lastX=e.touches[0].clientX;lastY=e.touches[0].clientY;FG.pan(dx,dy);}`;
  if (!s.includes(old2b)) { console.log('FAIL 2'); process.exit(1); }
  s = s.replace(old2b, new2);
} else {
  s = s.replace(old2, new2);
}

// 3. 衰减加快（注释放行首，函数体保持单行无注释）
const old3 = `  function startInertia(){if(Math.abs(velX)<1&&Math.abs(velY)<1)return;const damp=('ontouchstart'in window)?0.92:0.97;`;
const new3 = `  // 衰减加快：鼠标惯性 4.4s→1.3s、触屏 2.7s→0.7s（不再"持续滑动很久"）
  function startInertia(){if(Math.abs(velX)<1&&Math.abs(velY)<1)return;const damp=('ontouchstart'in window)?0.88:0.93;`;
if (!s.includes(old3)) { console.log('FAIL 3'); process.exit(1); }
s = s.replace(old3, new3);

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('惯性修复 v2 OK');
