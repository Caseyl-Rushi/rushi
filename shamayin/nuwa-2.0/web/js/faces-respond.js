/* ═══════════════════════════════════════════════════════════
   faces-respond.js — 四面回应路由(R1 架构拆分 2026-09-21)
   叩壁手势四面共用, 回应各自是身份的表达。
   ═══════════════════════════════════════════════════════════ */
(function () {
  const RESPOND = [
    // 契约壁: 签→落墨→注入(wall-contract 闭环)
    function () {},
    // 工作面: 已迁 SVG 运笔(转身自动画); 叩壁待终端阶段接入
    function () {},
    // 阳台面: 地平线展开/收起(内联驱动 transform——类切换 transition 在 headless
    // 虚拟时钟下不被驱动, 学费33 的正向应用: 与运笔引擎同模式, 两环境皆可靠)
    function (x, y, wallEl) {
      const hz = wallEl.querySelector('.horizon');
      if (!hz) return;
      const on = hz.classList.toggle('on');       // 状态标记(::before 空气层/呼吸动画用)
      hz.style.transition = 'transform .6s ease-out';
      hz.style.transform = on ? 'scaleX(1)' : 'scaleX(0)';
      const nm = wallEl.querySelector('.inner .name');
      if (nm) nm.style.opacity = on ? '0.25' : '';
    },
    // 留白角落: 慢涟漪→微亮→归零(接纳后归还; 不留状态)
    function (x, y, wallEl) {
      const pt = RSContract.wallXY(x, y, 3);
      slowRipple(wallEl.querySelector('.inner'), pt.x, pt.y);
      const flash = wallEl.querySelector('.blankflash');
      if (flash) {
        flash.classList.remove('on');
        void flash.offsetWidth;
        flash.classList.add('on');
      }
    }
  ];

  function slowRipple(inner, x, y) {   // 慢涟漪: 0.5/0.8/1.3s 续 φ 序
    if (RS.STILL || !inner) return;
    const unit = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--a')) / 3;
    const box = document.createElement('div');
    box.className = 'ripple';
    box.style.left = x + 'px'; box.style.top = y + 'px';
    [0.146, 0.236, 0.382].forEach(function (k, i) {
      const el = document.createElement('i');
      el.style.width = el.style.height = (unit * k * 2) + 'px';
      el.style.animationDelay = [0.5, 0.8, 1.3][i] + 's';
      box.appendChild(el);
    });
    inner.appendChild(box);
    setTimeout(function () { box.remove(); }, 3400);
  }

  window.RSFaces = {
    respond: function (idx, x, y) {
      if (idx === RS.FRONT) { RSContract.knockWall(x, y); return; }
      RESPOND[idx](x, y, document.querySelectorAll('.face')[idx]);
    }
  };
})();
