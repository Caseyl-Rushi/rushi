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
    // 阳台面: 地平线展开/收起 —— 全内联驱动(学费42: class 规则在 headless 真实时态
    // 不落画; top/背景/空气层全部 JS 内联, 与运笔引擎同模式)
    function (x, y, wallEl) {
      var hz = wallEl.querySelector('.horizon');
      if (!hz) return;
      var a = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--a'));
      var on = hz.classList.toggle('on');
      hz.style.top = (a * 0.618) + 'px';
      hz.style.height = (a * 0.0042) + 'px';
      hz.style.background = 'linear-gradient(90deg, transparent 0, rgba(58,59,62,.7) 38.2%, rgba(58,59,62,.7) 61.8%, transparent 100%)';
      hz.style.borderRadius = '999px';
      hz.style.transform = 'scaleX(' + (on ? '1' : '0') + ')';
      hz.style.transformOrigin = 'center';
      hz.style.transition = 'transform .6s ease-out';
      // 空气层(真 DOM): 贴线窄亮带, 随线同现
      var air = wallEl.querySelector('.airband');
      if (air) {
        air.style.top = (a * 0.618 - a * 0.05) + 'px';
        air.style.height = (a * 0.05) + 'px';
        air.style.background = 'linear-gradient(180deg, transparent 0, rgba(255,253,246,.22) 55%, rgba(255,253,246,.5) 100%)';
        air.style.opacity = on ? '1' : '0';
      }
      // 回响层位置也内联(同源问题)
      var echo = wallEl.querySelector('.horizon-echo');
      if (echo) echo.style.top = (a * 0.618) + 'px';
      var nm = wallEl.querySelector('.inner .name');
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
