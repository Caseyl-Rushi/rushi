const fs = require('fs');
const p = 'shamayin/nuwa-2.0/live/integrated.html';
let s = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

// 1) drawStreetBackground 开头加渐变天空兜底 + 末尾加 ?bg=1 诊断
const oldFn = `  // 街道场景背景绘制：天空铺满（视差 0.15x 循环平铺）+ 远景带（0.3x 循环平铺）
  function drawStreetBackground() {
    if (sceneMode !== 'street') return;
    const dpr2 = window.devicePixelRatio || 1;
    const vw2 = cv.width / dpr2, vh2 = cv.height / dpr2;
    const bg = bgForHour(gameHour || 12);`;

const newFn = `  // 街道场景背景绘制：渐变天空兜底（任何情况都有天空）+ 贴图铺满（视差 0.15x 循环平铺）+ 远景带（0.3x 循环平铺）
  function drawStreetBackground() {
    if (sceneMode !== 'street') return;
    const dpr2 = window.devicePixelRatio || 1;
    const vw2 = cv.width / dpr2, vh2 = cv.height / dpr2;
    // ===== 天空渐变兜底：贴图未加载/失败时也有天空（根治"看不到变化"）=====
    const g = ctx.createLinearGradient(0, 0, 0, vh2);
    const hh = gameHour || 12;
    if (hh >= 6 && hh < 9) { g.addColorStop(0, '#7fb2d9'); g.addColorStop(1, '#cfe0ec'); }   // 清晨
    else if (hh >= 9 && hh < 17) { g.addColorStop(0, '#5aa8d8'); g.addColorStop(1, '#b8dcec'); } // 白天
    else if (hh >= 17 && hh < 20) { g.addColorStop(0, '#e8864a'); g.addColorStop(1, '#f0c8a0'); } // 黄昏
    else { g.addColorStop(0, '#0d1030'); g.addColorStop(1, '#232a55'); }                      // 夜晚
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, vw2, vh2);
    const bg = bgForHour(hh);`;

if (!s.includes(oldFn)) { console.log('FN NOT FOUND'); process.exit(1); }
s = s.replace(oldFn, newFn);

// 2) drawStreetBackground 末尾（远景绘制后）加 ?bg=1 诊断
const oldEnd = `      ctx.drawImage(BG_ASSETS.far.img, -foff, fy, fw, fh);
      ctx.drawImage(BG_ASSETS.far.img, -foff + fw, fy, fw, fh);
    }
  }`;

const newEnd = `      ctx.drawImage(BG_ASSETS.far.img, -foff, fy, fw, fh);
      ctx.drawImage(BG_ASSETS.far.img, -foff + fw, fy, fw, fh);
    }
    // ===== ?bg=1 诊断：显示四张背景图加载状态 =====
    if (location.search.indexOf('bg=1') >= 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(8, vh2 - 30, 300, 22);
      ctx.fillStyle = '#fff'; ctx.font = '12px monospace'; ctx.textAlign = 'left';
      const st = k => (BG_ASSETS[k].img ? 'OK' : '--');
      ctx.fillText('BG day:' + st('day') + ' dusk:' + st('dusk') + ' night:' + st('night') + ' far:' + st('far'), 14, vh2 - 14);
    }
  }`;

if (!s.includes(oldEnd)) { console.log('END NOT FOUND'); process.exit(1); }
s = s.replace(oldEnd, newEnd);

fs.writeFileSync(p, s.replace(/\n/g, '\r\n'));
console.log('PATCH2 OK');
