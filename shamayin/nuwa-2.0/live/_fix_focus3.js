const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const oldText = `      currentScale = targetScale;
      if (zoomAnchor) { pullAnchor(); zoomAnchor = null; }
      scaleAnimId = null;`;
const newText = `      currentScale = targetScale;
      if (zoomAnchor) { viewX = zoomAnchor.x; viewY = zoomAnchor.y; zoomAnchor = null; }  // 完成帧精确归位：指向点内容在屏幕中心
      scaleAnimId = null;`;
if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('完成帧归位 OK');
} else {
  console.log('NOT FOUND');
}
