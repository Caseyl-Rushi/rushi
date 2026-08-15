const fs = require('fs');
let t = fs.readFileSync('_focuszoom2_test.js', 'utf8');
// 模拟加完成帧精确归位
t = t.replace(`  for (let f = 0; f < 60; f++) {
    const diff = targetScale - currentScale;
    if (Math.abs(diff) < 0.005) { currentScale = targetScale; break; }
    currentScale += diff * 0.25;
    const pull = Math.min(0.3, Math.abs(targetScale - currentScale) * 0.6 + 0.06);
    viewX += (anchor.x - viewX) * pull;
    viewY += (anchor.y - viewY) * pull;
    trace.push({ f, viewX, viewY });
  }`,
`  for (let f = 0; f < 60; f++) {
    const diff = targetScale - currentScale;
    if (Math.abs(diff) < 0.005) { currentScale = targetScale; viewX = anchor.x; viewY = anchor.y; break; }
    currentScale += diff * 0.25;
    const pull = Math.min(0.3, Math.abs(targetScale - currentScale) * 0.6 + 0.06);
    viewX += (anchor.x - viewX) * pull;
    viewY += (anchor.y - viewY) * pull;
    trace.push({ f, viewX, viewY });
  }`);
fs.writeFileSync('_focuszoom2_test.js', t);
console.log('sim updated');
