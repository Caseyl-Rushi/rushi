// 修复"阵元展开中"常驻：场景切换绕过节流 + 空 cells 自动重试兜底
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

// 2. render 兜底：cells 空时自动重试展开（节流防风暴）——"阵元展开中"不再可能常驻
const old2 = `    if (!cells.length) { ctx.fillStyle = '#363420'; ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('阵元展开中...', vw / 2, vh / 2); return; }`;
const new2 = `    if (!cells.length) {
      // 兜底自愈：空 cells 自动重试展开（节流防风暴）——场景切换/请求丢失都不会让"阵元展开中"常驻
      if (sceneMode === 'street' || sceneMode === 'balcony') requestViewport(true);
      ctx.fillStyle = '#363420'; ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('阵元展开中...', vw / 2, vh / 2); return;
    }`;
if (!s.includes(old2)) { console.log('FAIL 2'); process.exit(1); }
s = s.replace(old2, new2);

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('展开自愈 OK');
