const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. getMinVisual 三态尺寸适配（细长屏全可见 / 常规全覆盖）──
step('getMinVisual',
  `    // 呼吸边宁可溢出不能留白：任何缩放屏幕都被格子覆盖
    // 街道：44 行（36 带 + 上下 8 呼吸边）+ 溢出 2 格；房间：24 行 + 溢出 2 格
    const minVisual = Math.max(0.15, sceneMode === 'balcony'
      ? (vh + 2 * STEP) / (24 * STEP)
      : (vh + 2 * STEP) / (44 * STEP));`,
  `    // 三态尺寸适配：任何屏幕比例下世界都不露白（细长屏全可见·常规全覆盖）
    const minVisual = Math.max(0.15, (() => {
      if (sceneMode === 'balcony') {
        const worldW = BALCONY_COLS * STEP, worldH = BALCONY_ROWS * STEP;
        const ultra = vw / vh > 2;  // 细长屏（手机 20:9 类）
        if (ultra) return Math.min(vw / worldW, vh / worldH);  // 全可见：四面墙完整（留艺术窄边）
        return Math.max((vw + 2 * STEP) / worldW, (vh + 2 * STEP) / worldH);  // 全覆盖：呼吸边承接裁剪
      }
      return (vh + 2 * STEP) / (44 * STEP);  // 街道：纵向填满（36 带 + 8 呼吸边 + 溢出）
    })());`);

// ── 2. canvas touch-action: none（触屏不触发浏览器默认滚动）──
step('touchAction',
  `  <div id="view"><canvas id="c"></canvas><div id="popup"></div><input id="ime-helper" style="position:fixed;opacity:0;width:1px;height:1px;left:0;top:0;border:0;padding:0;pointer-events:none" autocomplete="off"></div>`,
  `  <div id="view"><canvas id="c" style="touch-action:none"></canvas><div id="popup"></div><input id="ime-helper" style="position:fixed;opacity:0;width:1px;height:1px;left:0;top:0;border:0;padding:0;pointer-events:none" autocomplete="off"></div>`);

// ── 3. 惯性按设备（触屏更跟手 0.92 / 鼠标 0.97）──
step('inertia',
  `function startInertia(){if(Math.abs(velX)<1&&Math.abs(velY)<1)return;function step(){FG.pan(velX,velY);velX*=0.95;velY*=0.95;if(Math.abs(velX)<0.3&&Math.abs(velY)<0.3){FG.pan(-velX*0.3,-velY*0.3);inertiaId=null;return}inertiaId=requestAnimationFrame(step)}inertiaId=requestAnimationFrame(step)}`,
  `function startInertia(){if(Math.abs(velX)<1&&Math.abs(velY)<1)return;const damp=('ontouchstart'in window)?0.92:0.97;function step(){FG.pan(velX,velY);velX*=damp;velY*=damp;if(Math.abs(velX)<0.3&&Math.abs(velY)<0.3){FG.pan(-velX*0.3,-velY*0.3);inertiaId=null;return}inertiaId=requestAnimationFrame(step)}inertiaId=requestAnimationFrame(step)}`);

for (const st of steps) {
  if (s.includes(st.oldText)) {
    s = s.replace(st.oldText, st.newText);
    done.push('✅ ' + st.name);
  } else {
    console.log('❌ FAIL: ' + st.name);
    const idx = s.indexOf(st.oldText.substring(0, 50));
    console.log('   prefix at:', idx);
    process.exit(1);
  }
}
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
done.forEach(d => console.log(d));
console.log('TRI-STATE OK (' + done.length + ')');
