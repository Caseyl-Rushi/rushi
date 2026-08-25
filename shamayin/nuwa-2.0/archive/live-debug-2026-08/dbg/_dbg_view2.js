const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// streetLastViewX 赋值处
let i = 0;
while ((i = s.indexOf('streetLastViewX', i)) >= 0) {
  const pre = s.substring(Math.max(0, i - 90), i + 40);
  console.log('@' + i + ':', pre.replace(/\n/g, ' ').substring(0, 110));
  i += 20;
}
// checkSceneSwitch 阳台退回分支
const j = s.indexOf("if (sceneMode === 'balcony' && prev === 'street')");
console.log('--- 阳台退回:', s.substring(j - 120, j + 120));
// render 初始化块
const k = s.indexOf('if (!viewInitialized) {');
console.log('--- 初始化块:', s.substring(k - 150, k + 200));
