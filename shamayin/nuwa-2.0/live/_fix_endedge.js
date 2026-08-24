const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 修正：卷终留白区（col 217-220）本身应是 edge，不是 col > 220 才 edge
const old1 = `    if (col > STREET_END_COL + STREET_LEADING_MARGIN) return 'edge';  // 卷终呼吸边：第二段结束（col 216）后 4 格止——画卷有边界`;
const new1 = `    if (col > STREET_END_COL) return 'edge';  // 卷终呼吸边：第二段结束（col 216）后立即留白 4 格（217-220 全 edge）——画卷有边界`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1);

// 测试同步更新
let t = fs.readFileSync('_finite_test.js', 'utf8');
t = t.replace("ok('terrainFor 卷终呼吸边', s.includes('if (col > STREET_END_COL + STREET_LEADING_MARGIN) return \\'edge\\';'));",
  "ok('terrainFor 卷终呼吸边（217 起）', s.includes('if (col > STREET_END_COL) return \\'edge\\';'));");
fs.writeFileSync('_finite_test.js', t);

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('卷终呼吸边修正 OK');
