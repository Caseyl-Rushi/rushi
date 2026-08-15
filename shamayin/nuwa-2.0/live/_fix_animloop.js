const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const oldText = `  // 契约壁三通道信息流：3 条贯通通道（横/竖随机）·场景进入时生成·场景内固定不变
  // 每条通道：type 'h'(横贯左右) / 'v'(纵贯上下)，pos = 通道位置（0~1），speed 流动速度
  let contractZones = null, contractEnter = 0;
  function ensureContractZones() {
    if (sceneMode !== 'balcony') { contractZones = null; return; }
    if (contractZones) return;
    contractEnter = Date.now();`;
const newText = `  // 契约壁三通道信息流：3 条贯通通道（横/竖随机）·场景进入时生成·场景内固定不变
  // 每条通道：type 'h'(横贯左右) / 'v'(纵贯上下)，pos = 通道位置（0~1），speed 流动速度
  let contractZones = null, contractEnter = 0, contractAnimId = null;
  function ensureContractZones() {
    if (sceneMode !== 'balcony') {
      contractZones = null;
      if (contractAnimId) { cancelAnimationFrame(contractAnimId); contractAnimId = null; }  // 离开场景停循环
      return;
    }
    if (contractZones) return;
    contractEnter = Date.now();
    // 持续渲染循环：停止交互后契约壁流动仍流畅（以及檐下亮点等呼吸动画）
    if (!contractAnimId) {
      const loop = () => { render(); contractAnimId = requestAnimationFrame(loop); };
      contractAnimId = requestAnimationFrame(loop);
    }`;
if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('持续渲染循环 OK');
} else {
  console.log('NOT FOUND');
}
