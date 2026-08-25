const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const oldText = `      // 街道卷轴：col 大 → 屏幕左（地标 col 0 在右，呼吸边更右，街道往左无限展开）
      const x = sceneMode === 'street' ? (viewX - worldPX) * visualScale + vw / 2;`;
const newText = `      // 街道卷轴：col 大 → 屏幕左（地标 col 0 在右，呼吸边更右，街道往左无限展开）
      const x = sceneMode === 'street'
        ? (viewX - worldPX) * visualScale + vw / 2
        : (worldPX - viewX) * visualScale + vw / 2;`;
if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('三元修复 OK');
} else {
  console.log('NOT FOUND');
  const i = s.indexOf("const x = sceneMode === 'street'");
  console.log(JSON.stringify(s.substring(i, i + 200)));
}
