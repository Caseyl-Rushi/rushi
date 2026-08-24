const fs = require('fs');
let v = fs.readFileSync('_camv2_test.js', 'utf8');
v = v.replace("const expectMin = (-18 * STEP) + 0.5 * STEP + visH / 2;",
  "const expectMin = (-20 / 2 * STEP) + 0.5 * STEP + visH / 2;");
v = v.replace("const expectMax = (17 * STEP) + 0.5 * STEP - visH / 2;",
  "const expectMax = (20 / 2 - 1) * STEP + 0.5 * STEP - visH / 2;");
fs.writeFileSync('_camv2_test.js', v);
console.log('expect 更新 OK');
