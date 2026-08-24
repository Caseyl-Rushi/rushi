const fs = require('fs');
function fix(file, old, next) {
  let t = fs.readFileSync(file, 'utf8');
  if (t.includes(old)) {
    t = t.replace(old, next);
    fs.writeFileSync(file, t);
    console.log('✅ ' + file);
  } else {
    console.log('⚠️ ' + file + ' 未匹配: ' + old.substring(0, 60));
  }
}

const sigOld = "ok('clampCamera 三态签名', s.includes('function clampCamera(elastic, xMode) {'));";
const sigNew = "ok('clampCamera 三态签名（默认 lock）', s.includes(\"function clampCamera(elastic, xMode = 'lock')\"));";
fix('_cc_test.js', sigOld, sigNew);
fix('_clamp3_test.js', sigOld, sigNew);
fix('_unify_test.js', sigOld, sigNew);

const mOld = "ok('街道横向：回看 clamp（留白 4 格）+ 展开无限', s.includes('const minX = 0.5 * STEP - 4 * STEP;'));";
const mNew = "ok('街道横向：回看 clamp（留白常量）+ 展开无限', s.includes('const minX = 0.5 * STEP - STREET_LEADING_MARGIN * STEP;'));";
fix('_camv2_test.js', mOld, mNew);

const dOld = "ok('横向回看 clamp（留白 4 格）', s.includes('const minX = 0.5 * STEP - 4 * STEP;'));";
const dNew = "ok('横向回看 clamp（留白常量）', s.includes('const minX = 0.5 * STEP - STREET_LEADING_MARGIN * STEP;'));";
fix('_dynamic_test.js', dOld, dNew);
