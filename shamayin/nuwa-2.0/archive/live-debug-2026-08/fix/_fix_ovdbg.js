// 覆盖层触发诊断日志（debug=1）：放大到 4 时输出触发检查细节
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const old1 = `    if (sceneMode === 'street' && !overlayMode && currentScale >= 4 && targetScale >= 4) {
      const cc = getCellAtView();
      if (cc && cc.attached?.npc) {`;
const new1 = `    if (sceneMode === 'street' && !overlayMode && currentScale >= 4 && targetScale >= 4) {
      const cc = getCellAtView();
      if (window.location.search.includes('debug=1')) console.log('[覆盖层] 触发检查: scale=' + currentScale.toFixed(2) + '/' + targetScale.toFixed(2) + ' 中心格=' + (cc ? cc.space.col + ',' + cc.space.row + ' npc=' + (cc.attached?.npc ? cc.attached.npc.name : '无') : 'null') + ' cells=' + cells.length);
      if (cc && cc.attached?.npc) {`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1);
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('诊断日志 OK');
