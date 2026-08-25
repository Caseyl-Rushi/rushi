const fs = require('fs');
function fix(file, old, next) {
  let t = fs.readFileSync(file, 'utf8');
  if (t.includes(old)) { t = t.replace(old, next); fs.writeFileSync(file, t); console.log('✅ ' + file); }
  else console.log('⚠️ ' + file + ' 未匹配: ' + old.substring(0, 60));
}

// _camv2_test：街道边界按行中心
fix('_camv2_test.js',
  "ok('街道边界按行中心（-18+0.5）', s.includes('const minY = (-18 * STEP) + 0.5 * STEP + visH / 2;'));",
  "ok('街道边界按行中心（-10+0.5·20行）', s.includes('const minY = (-STREET_ROWS / 2 * STEP) + 0.5 * STEP + visH / 2;'));");
fix('_camv2_test.js',
  "ok('街道锁上界（首行中心+半视口）', Math.abs(y1 - expectMin) < 1);",
  "ok('街道锁上界（首行中心+半视口·20行）', Math.abs(y1 - expectMin) < 1);");

// _casey_test：36→20
fix('_casey_test.js',
  "ok('街道 = vh/(36*STEP) 无偏移', s.includes('return vh / (36 * STEP);'));",
  "ok('街道 = vh/(STREET_ROWS*STEP) 无偏移', s.includes('return vh / (STREET_ROWS * STEP);'));");
fix('_casey_test.js',
  "ok('街道 worldH = 36*STEP', s.includes('const worldH = 36 * STEP;'));",
  "ok('街道 worldH = STREET_ROWS*STEP（20）', s.includes('const worldH = STREET_ROWS * STEP;'));");
fix('_casey_test.js',
  "ok('tempScale 计算', s.includes('const tempMin = vhS / (36 * STEP);') && s.includes('const halfW = (vwS / 2) / tempScale;'));",
  "ok('tempScale 计算', s.includes('const tempMin = vhS / (STREET_ROWS * STEP);') && s.includes('const halfW = (vwS / 2) / tempScale;'));");

// _overflow_test：街道 36 行精确填满
fix('_overflow_test.js',
  "ok('街道 36 行精确填满', s.includes('return vh / (36 * STEP);'));",
  "ok('街道 20 行精确填满', s.includes('return vh / (STREET_ROWS * STEP);'));");

// _tristate_test：街道纵向填满
fix('_tristate_test.js',
  "ok('街道纵向填满', s.includes('return vh / (36 * STEP);'));",
  "ok('街道纵向填满（20行）', s.includes('return vh / (STREET_ROWS * STEP);'));");
