// 第一批修复 自检：渲染可达性 + 缩放 + 对比度
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. 终端渲染在 label 分支内（wall 分支之前）
const labelAt = s.indexOf("if (sceneMode === 'balcony' && cell.attached.label)");
const wallAt = s.indexOf("if (t === 'wall')");
const termRender = s.indexOf("isTerminalCell(cell.space.col, cell.space.row)");
const displayRender = s.indexOf('isDisplaySlot(cell.space.col, cell.space.row)');
ok('label 分支在 wall 分支前（可达）', labelAt > 0 && wallAt > labelAt);
ok('终端渲染在 label 分支内', termRender > labelAt && termRender < wallAt);
ok('展示位渲染在 label 分支内', displayRender > labelAt && displayRender < wallAt);
// 终端渲染不再出现在 wall 分支
const wallSeg = s.substring(wallAt, wallAt + 1500);
ok('wall 分支不再含终端渲染', !wallSeg.includes('isTerminalCell'));
// 契约壁渲染在 label 分支的契约壁特殊分支（wallIdx 0）
ok('契约壁渲染仍在（暗底）', s.includes("ctx.fillStyle = '#3a2e22'"));

// 2. 契约壁暗字随缩放
ok('契约壁暗字用 sCELL 比例', s.includes('const fsz = Math.max(6, sCELL * 0.13);') && s.includes("ctx.font = fsz + 'px sans-serif'"));
ok('不再用固定 8px 暗字', !s.includes("ctx.font = '8px sans-serif'; ctx.textAlign = 'center';\n            ctx.fillText(c.text"));

// 3. 展示位对比度
ok('空位深色衬底', s.includes("ctx.fillStyle = 'rgba(30,25,20,0.3)'"));
ok('空位亮虚线（0.6）', s.includes("ctx.strokeStyle = 'rgba(230,210,170,0.6)'"));
ok('空位亮＋（0.65）', s.includes("ctx.fillStyle = 'rgba(240,225,190,0.65)'"));
ok('占用位衬底+提亮', s.includes("ctx.fillStyle = 'rgba(30,25,20,0.35)'") && s.includes("ctx.strokeStyle = 'rgba(230,210,170,0.9)'"));
ok('终端屏幕提亮（0.3 底 + 0.7 框）', s.includes("ctx.fillStyle = 'rgba(120,200,190,0.3)'") && s.includes("ctx.strokeStyle = 'rgba(140,220,210,0.7)'"));
ok('终端字号随缩放', s.includes("ctx.font = Math.max(6, sCELL * 0.12) + 'px sans-serif'; ctx.textAlign = 'center';\n          ctx.fillText('终端'"));

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
