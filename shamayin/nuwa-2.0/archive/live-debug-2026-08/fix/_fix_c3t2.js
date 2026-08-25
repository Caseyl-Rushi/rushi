const fs = require('fs');
let c = fs.readFileSync('_cc_test.js', 'utf8');
c = c.replace("ok('render 统一调用', s.includes(\"if (sceneMode === 'balcony' || sceneMode === 'street') clampCamera();\"));",
  "ok('render 统一调用（横向自由）', s.includes(\"if (sceneMode === 'balcony' || sceneMode === 'street') clampCamera(false, 'free');\"));");
fs.writeFileSync('_cc_test.js', c);
console.log('cc fixed');
