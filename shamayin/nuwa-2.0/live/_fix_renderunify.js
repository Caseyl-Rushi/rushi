// 统一公式补全：render 内联 x/y 计算改为调用 worldToScreenX/Y（消除重复实现）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const old1 = `      // 街道卷轴：col 大 → 屏幕左（地标 col 0 在右，呼吸边更右，街道往左无限展开）
      const x = sceneMode === 'street'
        ? (viewX - worldPX) * visualScale + vw / 2
        : (worldPX - viewX) * visualScale + vw / 2;
      // 阳台场景：整个画面内容往上抬（矩阵上方留白少、下方留白多，视觉居中）
      // 垂直位置完全由 viewY 决定（最小缩放时 viewY=gridH/2 已居中，上下对称）
      const y = (worldPY - viewY) * visualScale + vh / 2;`;
const new1 = `      // 统一变换（唯一公式来源）：街道翻转 / 阳台环视由 worldToScreenX 自动处理
      const x = worldToScreenX(worldPX);
      const y = worldToScreenY(worldPY);`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1);
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('render 统一 OK');
