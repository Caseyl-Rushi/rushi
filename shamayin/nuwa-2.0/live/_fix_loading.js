// 修复"阵元展开中"常驻：场景切换请求绕过节流 + 空 cells 自动重试兜底
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// 1. checkSceneSwitch：场景切换的强制请求绕过节流
const old1 = `    cells = []; render();
    requestViewport(true);
  }`;
const new1 = `    cells = []; render();
    lastReqAt = 0;  // 场景切换：绕过展开节流——强制请求必发（防"阵元展开中"常驻）
    requestViewport(true);
  }`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1);

// 2. render 兜底：街道/阳台 cells 空时自动重试展开（节流防风暴）——任何情况下空 cells 都能自愈
const old2 = `    if (!cells.length) { ctx.fillStyle = '#363420'; ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('阵元展开中...';`;
// 先看实际文本
const i2 = s.indexOf('阵元展开中');
if (i2 < 0) { console.log('FAIL 2a'); process.exit(1); }
const seg2 = s.substring(i2 - 30, i2 + 80);
console.log('实际文本:', JSON.stringify(seg2));
