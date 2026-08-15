const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const oldText = `    if (zoomAnchor) pullAnchor();  // 聚焦：指向点内容向屏幕中心匀速移动
    // 门面吸附：只在缩放过程中缓慢辅助——拖拽可以轻易克服，不会困住
    if (sceneMode === 'balcony') {
      const colWidth = BALCONY_COLS / 4;
      const wallIdx = Math.floor(viewX / (colWidth * STEP));
      if (wallIdx === 0 || wallIdx === 2) {
        const wallCenterX = (wallIdx * colWidth + colWidth / 2) * STEP;
        const wallCenterY = (BALCONY_ROWS / 2) * STEP;
        const pull = Math.abs(diff) * 0.5;  // 缩放速度越快吸力越强，停止时吸力为 0
        viewX += (wallCenterX - viewX) * Math.min(pull, 0.08);  // 封顶 8%/帧
        viewY += (wallCenterY - viewY) * Math.min(pull, 0.08);
      }
    }
    render();
    scaleAnimId = requestAnimationFrame(smoothZoom);`;
const newText = `    if (zoomAnchor) pullAnchor();  // 聚焦：指向点内容向屏幕中心匀速移动
    render();
    scaleAnimId = requestAnimationFrame(smoothZoom);`;
if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  console.log('✅ 吸附块删除');
} else {
  console.log('❌ NOT FOUND');
  const i = s.indexOf('门面吸附');
  console.log(JSON.stringify(s.substring(i - 60, i + 400)));
  process.exit(1);
}
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
