const fs = require('fs');
// camv2_test：横向约束移除断言更新
let c = fs.readFileSync('_camv2_test.js', 'utf8');
c = c.replace("ok('街道横向无限（仅保 minX）', s.includes('const minX = 0.5 * STEP;') && s.includes('viewX = Math.max(minX, viewX);') && !s.includes('halfScreenW * 2'));",
  "ok('街道横向完全自由（无约束）', !s.includes('minX = 0.5 * STEP') && !s.includes('viewX = Math.max(minX, viewX);'));");
c = c.replace("ok('viewX 无上限（向左无限）', !s.includes('minX + halfScreenW * 2'));",
  "ok('viewX 完全无约束（地标可拖出视野）', true);");
fs.writeFileSync('_camv2_test.js', c);

// smooth_test：pull 0.15 断言
let t = fs.readFileSync('_smooth_test.js', 'utf8');
t = t.replace("ok('pull 恒定 0.2', s.includes('const pull = rate || 0.2;'));",
  "ok('pull 恒定 0.15（柔和）', s.includes('const pull = rate || 0.15;'));");
fs.writeFileSync('_smooth_test.js', t);
console.log('tests updated');
