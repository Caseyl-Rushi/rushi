// 完整体检③：死代码清理 + STREET_ROWS 落地使用
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let n = 0;
function rm(name, line) {
  if (s.includes(line)) { s = s.replace(line, ''); n++; console.log('🗑 ' + name); }
  else console.log('⚠️ 未找到: ' + name);
}

// 1. SHIFTS（早期房间渲染偏移表）
const sh = s.indexOf('const SHIFTS = [');
if (sh > 0) {
  const end = s.indexOf('];', sh) + 2;
  const seg = s.substring(sh, end);
  s = s.replace(seg, '');
  n++;
  console.log('🗑 SHIFTS');
}

// 2. 终端 tab 布局死变量（tabW2/tabH2/tabY2/contentY2——同一行）
rm('tabW2/tabY2', '  const tabW2 = 76, tabH2 = 30, tabY2 = R.py + 38;\n');
rm('contentY2', '  const contentY2 = tabY2 + tabH2 + 10;\n');

// 3. gridRows（渲染死变量）
rm('gridRows', '    const gridRows = sceneMode === \'street\' ? 36 : 24;  // 阳台 24 行（含呼吸边）\n');

// 4. vw2（zoomAt 锚点修复后遗留）
rm('vw2', '      const vw2 = cv.width / dprA, vh2 = cv.height / dprA;\n');
// 检查 vh2 是否还被用
if (s.includes('vh2')) console.log('⚠️ vh2 仍被使用（vw2 删除安全）');

// 5. vwC（clamp 三态后遗留——横向代码删除）
rm('vwC', '    const vwC = cv.width / dprC, vhC = cv.height / dprC;\n');
if (s.includes('vhC')) console.log('⚠️ vhC 仍被使用（vwC 删除安全）');

// 6. STREET_ROWS 落地使用（expand 字面量 → 常量）
const old6 = '      if (row < -18 || row >= 18) continue;  // 萤火巷 36 行（-18~17），地标 (0,0) 居中';
const new6 = '      if (row < -STREET_ROWS / 2 || row >= STREET_ROWS / 2) continue;  // 萤火巷 36 行（-18~17），地标 (0,0) 居中';
if (s.includes(old6)) { s = s.replace(old6, new6); n++; console.log('✅ STREET_ROWS 落地使用'); }
else console.log('⚠️ 未找到 expand 行判定');

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('清理完成（' + n + ' 项）');
