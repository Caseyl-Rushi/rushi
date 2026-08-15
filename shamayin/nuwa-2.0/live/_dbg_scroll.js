const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// terrainFor 开头
const t = s.indexOf('function terrainFor');
console.log(s.substring(t, t + 400));
// checkSceneSwitch 街道分支
const c = s.indexOf("if (sceneMode === 'street')");
const seg = s.substring(c, c + 500);
console.log('--- 街道切换 ---');
console.log(seg);
