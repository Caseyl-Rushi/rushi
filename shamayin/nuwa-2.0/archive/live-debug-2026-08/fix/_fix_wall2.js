const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 修正：无条件调用 cancelScaleAnim（匹配实际文本）
const old1 = `      if (FG.scaleAnimId) { FG.cancelScaleAnim(); }\n    });`;
const new1 = `      FG.cancelScaleAnim();  // 打断归位（内部检查，无动画时无害）\n    });`;
let changed = 0;
if (s.includes(old1)) { s = s.replace(old1, new1); changed++; }
else {
  // 尝试不带缩进的变体
  const a = s.indexOf('if (FG.scaleAnimId)');
  if (a > 0) {
    const seg = s.substring(a, a + 50);
    s = s.replace(seg, 'FG.cancelScaleAnim();  // 打断归位（内部检查，无动画时无害）');
    changed++;
  } else { console.log('FAIL A'); process.exit(1); }
}
const old2 = `if (FG.scaleAnimId) { FG.cancelScaleAnim(); }`;
if (s.includes(old2)) { s = s.replace(old2, 'FG.cancelScaleAnim();'); changed++; }
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('修正 OK (' + changed + ')');
