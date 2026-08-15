const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const oldText = `    if (sceneMode === 'balcony' && prev === 'street') {
      // 离开街道前保存位置（再进萤火巷时视线停留原地，不回中心）
      streetLastViewX = viewX; streetLastViewY = viewY;
      // 退回房间：视线对准契约壁（跳过 render 的工作面覆盖）
      viewX = 8 * STEP; viewY = (24-1)*STEP/2;
      viewInitialized = true;
    }`;
const newText = `    if (sceneMode === 'balcony' && prev === 'street') {
      // 离开街道前保存位置（再进萤火巷时视线停留原地，不回中心）
      streetLastViewX = viewX; streetLastViewY = viewY;
      // 退回房间：视线对准契约壁（跳过 render 的工作面覆盖）
      viewX = 8 * STEP; viewY = (24-1)*STEP/2;
      viewInitialized = true;
    }
    // 从时间海退回房间：视线对准阳台面（窗台）——与契约壁设定一致的"每个入口对应一面墙"
    if (sceneMode === 'balcony' && prev === 'planet') {
      viewX = 40 * STEP; viewY = (24-1)*STEP/2;  // 墙 2 阳台面中心（32+8）
      viewInitialized = true;
    }`;
if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('时间海退回阳台面 OK');
} else {
  console.log('NOT FOUND');
}
