const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// zoomAt 锚点：改用统一函数（场景自适应翻转——修复街道指向反方向）
const old1 = `      zoomAnchor = (dir > 0 && ax !== null && ax !== undefined) ? (() => {
        let wx = viewX + (ax - vw2 / 2) / visualScale;
        const wy = viewY + (ay - vh2 / 2) / visualScale;
        if (sceneMode === 'balcony') {  // 房间环视：锚点回绕到有效范围（防拉出世界）`;
const new1 = `      zoomAnchor = (dir > 0 && ax !== null && ax !== undefined) ? (() => {
        // 统一变换：screenToWorld 自动处理街道翻转（此前用阳台公式 → 街道指向反方向 → 卷尾放大被拖进留白）
        let wx = screenToWorldX(ax);
        let wy = screenToWorldY(ay);
        if (sceneMode === 'balcony') {  // 房间环视：锚点回绕到有效范围（防拉出世界）`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1);
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('锚点统一函数 OK');
