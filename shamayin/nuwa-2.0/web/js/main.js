/* ═══════════════════════════════════════════════════════════
   main.js — 装配(R1 架构拆分 2026-09-21)
   自检锚路由 / 启动序。锚清单:
   #room #rot45 #rot90 #t?s=&r= | #drawdesk #stress #horizon #blank | #write #stamp | #terminal #diary
   后缀 -still = 冻结动画(截图自检); 时间钉定 time=HH:MM 可拼入任意锚(如 #terminal&time=21:30)
   ═══════════════════════════════════════════════════════════ */
(function () {
  const STILL = RS.STILL;
  if (STILL) document.documentElement.classList.add('noanim');

  RSPaint.buildRibbons();      // 变宽笔双轨 d 生成(元素存在才注册)

  const dbg = document.getElementById('dbg');
  function showDbg() {
    dbg.textContent = 'a=' + getComputedStyle(document.documentElement).getPropertyValue('--a');
    dbg.style.opacity = 0;   // 诊断出口保留, 平时隐藏(#t 扫描锚仍可用)
  }

  const hm = location.hash.match(/^#t\?s=([0-9.]+)&r=([0-9]+)$/);
  if (hm) {
    RSBox.mode = 'room'; document.body.classList.add('room'); RSBox.vp.style.transition = 'none';
    RSBox.applyWorld(); showDbg();
  } else if (location.hash.indexOf('#panelprobe') === 0) {
    window.__panelDbg = [];   // 状态机探针账本(9-28 下午: 面板迁移 FAIL 二次排查)
    // 9-24 面板交互自检(常驻): 开面板 → **按真实 target** 派发点击(面板内) → 断言不关 → 文本框可聚焦 → 落款入档
    // (学费: document.dispatchEvent 的 target 是 document, 与真实点击不同——探针必须按 elementFromPoint 派发)
    RSBox.rotY = 90; RSBox.applyWorld();
    setTimeout(function () {
      RSPaint.paintFace(1);
      setTimeout(function () {
        var a = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--a'));
        var k = a / 4250, Pp = RSBox.P_WALL(), projS = Pp / (Pp + a / 2);
        var cx = RS.TESTPIN ? RS.BASE_W / 2 : window.innerWidth / 2;
        var cy = RS.TESTPIN ? RS.BASE_H / 2 : window.innerHeight / 2;
        var sx = (1625.5 - 2125) * k * projS + cx, sy = (2356 - 2125) * k * projS + cy;
        function fire(x, y, type) {
          var t = document.elementFromPoint(x, y) || document;
          t.dispatchEvent(new MouseEvent(type, { clientX: x, clientY: y, bubbles: true, button: 0 }));
        }
        var log = [];
        RSTerminal.tap(1, sx, sy);
        var pl = document.getElementById('termPanel');
        setTimeout(function () {
          log.push('open1=' + !!pl.classList.contains('open'));
          // 面板内点击(真实 target)
          var r = pl.getBoundingClientRect();
          var pcx = r.left + r.width * 0.5, pcy = r.top + r.height * 0.2;   // 面板上部(非文本框)
          fire(pcx, pcy, 'mousedown'); fire(pcx, pcy, 'mouseup'); fire(pcx, pcy, 'click');
          setTimeout(function () {
            log.push('open2=' + !!pl.classList.contains('open'));
            // 文本框: 点击 → 聚焦 → 输入 → 落款
            var ta = document.getElementById('diaryInput');
            var tr = ta.getBoundingClientRect();
            var tcx = tr.left + tr.width / 2, tcy = tr.top + tr.height / 2;
            fire(tcx, tcy, 'mousedown'); fire(tcx, tcy, 'mouseup');
            ta.focus();
            log.push('focus=' + (document.activeElement === ta));
            ta.value = '自检一句，看它落款。';
            var before = RSStore.loadDiary().length;
            document.getElementById('diarySave').click();
            setTimeout(function () {
              var after = RSStore.loadDiary().length;
              log.push('saved=' + (after === before + 1) + '(' + before + '→' + after + ')');
              log.push('open3=' + !!pl.classList.contains('open'));
              var pass = pl.classList.contains('open') && document.activeElement === ta && after === before + 1;
              var A = pl.classList.contains('open'), B = document.activeElement === ta, C = after === before + 1;
              log.push('A_open=' + A + ' B_focus=' + B + ' C_saved=' + C + ' activeEl=' + (document.activeElement ? (document.activeElement.id || document.activeElement.tagName) : 'null') + ' before=' + before + ' after=' + after);
              log.push('machineDbg=' + JSON.stringify(window.__panelDbg || []));
              // 色块编码: 左=A_open 中=B_focus 右=C_saved 第四=D_状态机走到加类(绿=走到)
              var D = (window.__panelDbg || []).some(function (l) { return l.indexOf('open:class+') >= 0; });
              [['sqA', A, 0, 200], ['sqB', B, 200, 400], ['sqC', C, 400, 600], ['sqD', D, 600, 800]].forEach(function (q) {
                var sq = document.createElement('div');
                sq.id = q[0];
                sq.style.cssText = 'position:fixed;top:' + (pass ? 60 : 120) + 'px;left:' + q[2] + 'px;width:' + q[3] + 'px;height:160px;z-index:99998;background:' + (q[1] ? '#2e7d32' : '#b23a2e');
                document.body.appendChild(sq);
              });
              RSTest.report('panelprobe', log.join(' '), pass);
              var blk = document.createElement('div');
              blk.style.cssText = 'position:fixed;left:0;top:0;right:0;z-index:99999;background:' + (pass ? '#2e7d32' : '#b23a2e') + ';color:#fff;font:14px monospace;padding:10px';
              blk.textContent = (pass ? 'PASS ' : 'FAIL ') + log.join('  ');
              document.body.appendChild(blk);
              /* biglog-v1 */
              // 大字逐行版: 每条 log 一行, 颜色由 pass 决定
              var big = document.createElement('div');
              big.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99999;background:' + (pass ? '#2e7d32' : '#b23a2e') + ';color:#fff;font:bold 18px monospace;padding:14px;white-space:pre;line-height:1.6';
              big.textContent = (pass ? 'PASS ' : 'FAIL ') + log.join('\n');
              document.body.appendChild(big);
              document.title = (pass ? 'PASS ' : 'FAIL ') + log.join(' ');
              var dg0 = document.getElementById('dbg'); if (dg0) { dg0.textContent = document.title; dg0.style.opacity = 1; }
            }, 400);
          }, 500);
        }, 500);
      }, 2600);
    }, 150);
  } else if (location.hash.indexOf('#hitprobe') === 0) {
    // 9-24 终端链路自检(真机同源公式): 转工作面→运笔→用"SVG世界坐标×缩放k×投影projS"算
    // 终端真实屏幕位 → mousemove 断言 termhover → tap 断言面板。结果画大色块(绿=通/红=断)供截图判读
    RSBox.rotY = 90; RSBox.applyWorld();
    setTimeout(function () {
      RSPaint.paintFace(1);
      setTimeout(function () {
        var a = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--a'));
        var k = a / 4250, Pp = RSBox.P_WALL(), projS = Pp / (Pp + a / 2);
        var cx = RS.TESTPIN ? RS.BASE_W / 2 : window.innerWidth / 2;
        var cy = RS.TESTPIN ? RS.BASE_H / 2 : window.innerHeight / 2;
        var sx = (1625.5 - 2125) * k * projS + cx, sy = (2356 - 2125) * k * projS + cy;
        document.dispatchEvent(new MouseEvent('mousemove', { clientX: sx, clientY: sy, bubbles: true }));
        setTimeout(function () {
          var on = document.documentElement.classList.contains('termhover');
          var hit = window.RSTerminal ? RSTerminal.hitTest(sx, sy) : 'noFn';
          RSTerminal.tap(1, sx, sy);
          setTimeout(function () {
            var pl = document.getElementById('termPanel');
            var opened = !!(pl && !pl.hidden && pl.classList.contains('open'));
            var pass = on && hit === true && opened;
            RSTest.report('hitprobe', 'sx=' + sx.toFixed(0) + '.sy=' + sy.toFixed(0) + '.hover=' + on + '.hit=' + hit + '.panel=' + opened, pass);
            var blk = document.createElement('div');
            blk.style.cssText = 'position:fixed;left:0;top:0;width:240px;height:100px;z-index:99999;background:' + (pass ? '#2e7d32' : '#b23a2e');
            blk.textContent = pass ? 'PASS' : 'FAIL';
            blk.style.color = '#fff'; blk.style.font = 'bold 28px sans-serif'; blk.style.textAlign = 'center'; blk.style.lineHeight = '100px';
            document.body.appendChild(blk);
          }, 500);
        }, 150);
      }, 2600);
    }, 150);
  } else if (location.hash.indexOf('#perf') === 0) {
    // 9-23 性能实测锚: room + 真实视口 + **自动旋转** + 键 1-4 实时切 aF —— 同屏同窗连续对比,
    // 消除"换窗口/换显示器"的混淆变量( Casey 首轮实测: 3 vs 4 同窗对比有效, 1-2 对比被窗口尺寸干扰 )
    RSBox.mode = 'room'; document.body.classList.add('room');
    RSBox.vp.style.transition = 'none'; RSBox.applyWorld();
    var pdbg = document.getElementById('dbg');
    var pvals = [3.32, 2.4, 2.0, 1.6];
    var pspin = true, pspd = 0.4;
    function pupd() {
      if (!pdbg) return;
      pdbg.textContent = 'aF=' + RS.GEO.aF + '  a=' + getComputedStyle(document.documentElement).getPropertyValue('--a') +
        '  dpr=' + (window.devicePixelRatio || 1) + '  ' + (pspin ? '旋转中' : '已停') + '   [1-4]切aF [空格]暂停';
      pdbg.style.opacity = 1;
    }
    pupd();
    (function ploop() {
      if (pspin) { RSBox.rotY = RSBox.rotY + pspd; RSBox.applyWorld(); }
      requestAnimationFrame(ploop);
    })();
    document.addEventListener('keydown', function (e) {
      var i = '1234'.indexOf(e.key);
      if (i >= 0) { RS.GEO.aF = pvals[i]; if (RSBox.resize) RSBox.resize(); pupd(); }
      else if (e.key === ' ') { pspin = !pspin; pupd(); e.preventDefault(); }
    });
  }
  else if (location.hash === '#room') { RSBox.mode = 'room'; document.body.classList.add('room'); RSBox.vp.style.transition = 'none'; RSBox.applyWorld(); showDbg(); }
  else if (location.hash === '#rot45') { RSBox.mode = 'room'; RSBox.vp.style.transition = 'none'; document.body.classList.add('room'); RSBox.rotY = 45; RSBox.applyWorld(); }
  else if (location.hash === '#rot90') { RSBox.mode = 'room'; RSBox.vp.style.transition = 'none'; document.body.classList.add('room'); RSBox.rotY = 90; RSBox.applyWorld(); }
  else if (location.hash.indexOf('#drawdesk') === 0) {
    RSBox.rotY = 90; RSBox.applyWorld();
    setTimeout(() => RSPaint.paintFace(1), 150);
  }
  else if (location.hash.indexOf('#stress') === 0) {
    RSBox.rotY = 90; RSBox.applyWorld();
    setTimeout(() => RSPaint.paintFace(1), 200);
    setTimeout(() => RSPaint.paintFace(1), 750);
    setTimeout(() => RSPaint.paintFace(1), 1600);
  }
  else if (location.hash.indexOf('#horizon') === 0) {
    RSBox.rotY = 180; RSBox.applyWorld();
    setTimeout(() => RSFaces.respond(2, 0, 0), 150);
  }
  else if (location.hash.indexOf('#blank') === 0) {
    RSBox.rotY = -90; RSBox.applyWorld();
    setTimeout(() => RSFaces.respond(3, 0, 0), 150);
  }
  // #terminal[-still] / #diary[-still]: 全息终端自检锚(#diary 带两则种子日记)
  else if (location.hash.indexOf('#terminal') === 0 || location.hash.indexOf('#diary') === 0) {
    RSBox.rotY = 90; RSBox.applyWorld();
    setTimeout(function () {
      if (location.hash.indexOf('#diary') === 0) {
        RSStore.saveDiary('今早的风很轻，像谁在慢慢说话。');
        RSStore.saveDiary('把一件小事做完了，心定了一点。');
      }
      // 走真实点击链路(与 engine-box 单击等价): 终端中心【世界坐标→面坐标(×k)→屏幕坐标】→RSTerminal.tap
      // 9-24 修: 世界坐标(4250)与面坐标存在缩放 k=a/4250——原式直接拿世界坐标当屏幕反推, 仅 a=4250 时成立
      var aNow = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--a'));
      var pNow = RSBox.P_WALL();
      var s2 = pNow / (pNow + aNow / 2);
      var k2 = aNow / 4250;
      var cx2 = RS.TESTPIN ? RS.BASE_W / 2 : window.innerWidth / 2;
      var cy2 = RS.TESTPIN ? RS.BASE_H / 2 : window.innerHeight / 2;
      RSTerminal.tap(1, cx2 + (1625.5 - 2125) * k2 * s2, cy2 + (2356 - 2125) * k2 * s2);
      var n = RSTerminal.isOpen() ? 1 : 0;
      RSTest.report('terminal', n, n > 0);
      // 落款全链路自检(仅 #diary): 填字→点落款→验存档; 任何一环断则面板红脸
      if (location.hash.indexOf('#diary') === 0) {
        setTimeout(function () {
          var panel = document.getElementById('termPanel');
          document.getElementById('diaryInput').value = '试写一句，看它落款。';
          document.getElementById('diarySave').click();
          var n3 = RSStore.loadDiary().length;
          if (n3 !== 3) panel.style.background = '#b23a2e';
        }, 500);
      }
    }, 150);
  }
  // #street[-still][&s=..][&dock]: 街道长卷自检锚(s: 0=入口端..1=卷首; dock=吸附终态)
  else if (location.hash.indexOf('#street-tap') === 0) {
    var br = document.querySelector('.breath').getBoundingClientRect();
    RSStreet.breathTap(br.left + br.width / 2, br.top + br.height / 2);
    RSTest.report('street-tap', 1, RSStreet.isOpen());
  }
  // #street-cycle[-still]: 进出循环自检(进→出→二次进——验状态复位; 终态应与 s=0 相同)
  else if (location.hash.indexOf('#street-cycle') === 0) {
    RSStreet.enter();
    setTimeout(function () { RSStreet.exit(); }, 400);
    setTimeout(function () {
      RSStreet.enter();
      RSStreet.testSet(0, false);
      RSTest.report('street-cycle', 1, RSStreet.isOpen());
    }, 1400);
  }
  else if (location.hash.indexOf('#street') === 0) {
    RSStreet.enter();
    var sm = location.hash.match(/s=([0-9.]+)/);
    var dm = location.hash.match(/dock(?:=(\d+))?/);
    RSStreet.testSet(sm ? parseFloat(sm[1]) : 0, dm ? (dm[1] !== undefined ? parseInt(dm[1], 10) : true) : false);
    RSTest.report('street', 1, RSStreet.isOpen());
  }
  else if (location.hash.indexOf('#write') === 0) {
    RSBox.applyWorld();
    setTimeout(() => RSContract.knockWall(window.innerWidth * 0.62, window.innerHeight * 0.58), 150);
  }
  else if (location.hash.indexOf('#stamp') === 0) {
    RSBox.applyWorld();
    setTimeout(() => {
      RSContract.knockWall(window.innerWidth * 0.62, window.innerHeight * 0.58);
      setTimeout(() => { RSContract.slipInput.value = '叩壁第一墨'; RSContract.commitSlip(); }, 800);
    }, 150);
  }
  // #channels[-still]: 灌三条测试留痕 + 立即启动三通道(自检锚; -still 冻结在轨道可见+文字中段)
  else if (location.hash.indexOf('#channels') === 0) {
    RSBox.applyWorld();
    ['山静似太古', '日长如小年', '慢慢来讲心意'].forEach(function (t) { RSStore.saveMark(t); });
    setTimeout(function () { RSContract.runChannels(); }, 400);
  }
  else RSBox.applyWorld();
})();
