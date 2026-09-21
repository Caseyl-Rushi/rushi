/* ═══════════════════════════════════════════════════════════
   main.js — 装配(R1 架构拆分 2026-09-21)
   自检锚路由 / 启动序。锚清单:
   #room #rot45 #rot90 #t?s=&r= | #drawdesk #stress #horizon #blank | #write #stamp
   后缀 -still = 冻结动画(截图自检)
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
  } else if (location.hash === '#room') { RSBox.mode = 'room'; document.body.classList.add('room'); RSBox.vp.style.transition = 'none'; RSBox.applyWorld(); showDbg(); }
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
    setTimeout(() => {
      RSFaces.respond(2, 0, 0);
      var n = RSTest.settle('#horizon', 'transform', 'scaleX(1)');
      RSTest.report('hz', n, n > 0);
    }, 150);
  }
  else if (location.hash.indexOf('#blank') === 0) {
    RSBox.rotY = -90; RSBox.applyWorld();
    setTimeout(() => RSFaces.respond(3, 0, 0), 150);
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
