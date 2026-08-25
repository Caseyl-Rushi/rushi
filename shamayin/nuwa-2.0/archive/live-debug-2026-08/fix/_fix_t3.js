const fs = require('fs');
let t = fs.readFileSync('_tristate_test.js', 'utf8');
// 更新模拟函数为当前公式（去 +2STEP，ultra 含 <0.5）
t = t.replace("  const ultra = vw / vh > 2;\n  if (ultra) return Math.min(vw / worldW, vh / worldH);\n  return Math.max((vw + 2 * STEP) / worldW, (vh + 2 * STEP) / worldH);\n}",
  "  const ultra = vw / vh > 2 || vw / vh < 0.5;\n  if (ultra) return Math.min(vw / worldW, vh / worldH);\n  return Math.max(vw / worldW, vh / worldH);\n}");
fs.writeFileSync('_tristate_test.js', t);

// _unifyv2：街道 pullAnchor 无 wrap 断言更新（现在无 wrap 无 clamp 横向——完全自由）
let u = fs.readFileSync('_unifyv2_test.js', 'utf8');
u = u.replace("ok('街道 pullAnchor 无 wrap（无限延伸）', s.includes(\"if (sceneMode === 'balcony') {  // 房间：横向回绕 + 纵向 clamp\"));",
  "ok('街道横向完全自由（clampCamera 无横向约束）', !s.includes('viewX = Math.max(minX, viewX);'));");
fs.writeFileSync('_unifyv2_test.js', u);

// _focuszoom：指向点收敛断言（viewX 增大→730）——检查模拟段
let f = fs.readFileSync('_focuszoom_test.js', 'utf8');
const i = f.indexOf('指向点内容向中心收敛');
console.log('--- focuszoom 收敛段 ---');
console.log(f.substring(i - 400, i + 400));
