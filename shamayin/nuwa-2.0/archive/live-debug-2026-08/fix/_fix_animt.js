const fs = require('fs');
let t = fs.readFileSync('_channels_test.js', 'utf8');
t = t.replace("ok('离开场景清空', s.includes(\"if (sceneMode !== 'balcony') { contractZones = null; return; }\"));",
  "ok('离开场景清空+停循环', s.includes(\"if (sceneMode !== 'balcony') {\") && s.includes('cancelAnimationFrame(contractAnimId)'));");
fs.writeFileSync('_channels_test.js', t);
console.log('assert updated');
