const fs = require('fs');
const p = 'A:/如是AI/shamayin/nuwa-2.0/live/integrated.html';
let s = fs.readFileSync(p, 'utf8');

// Add velocity tracking in mouse move
s = s.replace(
  "if (isDragging) {\n        FG.pan(dx, dy);",
  "if (isDragging) {\n        velX = dx; velY = dy;\n        FG.pan(dx, dy);"
);

// Add inertia function
s = s.replace(
  "  return { init };\n})();",
  "  function startInertia(){function step(){if(Math.abs(velX)<0.1&&Math.abs(velY)<0.1){inertiaId=null;return}FG.pan(velX,velY);velX*=0.95;velY*=0.95;inertiaId=requestAnimationFrame(step)}inertiaId=requestAnimationFrame(step)}\n  return { init };\n})();"
);

fs.writeFileSync(p, s, 'utf8');
console.log('OK');
