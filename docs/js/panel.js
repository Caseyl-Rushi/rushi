/* ═══════════════════════════════════════════════════════════
   panel.js — 可打断面板状态机(v0.16d 交互统一层 · 9-28)
   机构照 iOS 交互式转场: closed → opening → open → closing → closed,
   任意状态可被反向打断(展开中可收, 收拢中可再展)——从不夺走控制权。
   Esc 统一收合; 面板内事件不外泄(hittest 层配合)。
   依赖: transitions.js(RSTrans.run 提供曲线), RSHit
   ═══════════════════════════════════════════════════════════ */
(function () {
  function Panel(el, opts) {
    this.el = el;                       // 面板 DOM(须有 .term-panel 类或等价 CSS: 默认 hidden + 过渡)
    this.opts = opts || {};
    this.state = 'closed';              // closed | opening | open | closing
    this.anim = null;                   // 当前动画句柄(transitions)
    this.onOpen = opts.onOpen || null;  // 全开时回调
    this.onClose = opts.onClose || null;
    var self = this;
    if (opts.esc !== false) {
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && self.state !== 'closed') self.close();
      });
    }
  }

  Panel.prototype.isOpen = function () { return this.state === 'open' || this.state === 'opening'; };

  Panel.prototype.open = function (instant) {
    if (this.state === 'open') return;
    if (this.anim) this.anim.cancel();          // 反向打断: closing 中可再展
    var self = this;
    try { if (window.__panelDbg) window.__panelDbg.push('open:st=' + this.state + '→opening hidden=' + this.el.hidden); } catch (err) {}
    this.state = 'opening';
    this.el.classList.remove('closing');   // 打断清理: 收合类不残留(防影响下一轮开合曲线; 9-28 评审)
    if (this.el.hidden) { this.el.hidden = false; }
    void this.el.offsetWidth;
    this.el.classList.add('open');
    try { if (window.__panelDbg) window.__panelDbg.push('open:class+ hidden=' + this.el.hidden + ' cls=' + this.el.className); } catch (err) {}
    if (instant) { this._setOpen(); return; }
    var dur = this.opts.openDur || 520;
    this.anim = RSTrans.track(function (t) {
      if (t >= 1) self._setOpen();
    }, dur);
  };

  Panel.prototype._setOpen = function () {
    this.state = 'open';
    this.anim = null;
    if (this.onOpen) this.onOpen();
  };

  Panel.prototype.close = function (instant) {
    if (this.state === 'closed' || this.state === 'closing') return;
    if (this.anim) this.anim.cancel();
    var self = this;
    this.state = 'closing';
    this.el.classList.add('closing');    // 收合曲线由 CSS .closing 类持有(单一事实源; 9-28 Casey 评审方案 2)
    this.el.classList.remove('open');
    if (instant) { this._setClosed(); return; }
    var dur = this.opts.closeDur || 750;
    this.anim = RSTrans.track(function (t) {
      if (t >= 1) self._setClosed();
    }, dur);
  };

  Panel.prototype._setClosed = function () {
    this.state = 'closed';
    this.anim = null;
    this.el.hidden = true;
    this.el.classList.remove('closing');   // 清收合类(下轮开合从干净状态起)
    if (this.onClose) this.onClose();
  };

  /* 点落在面板上?(供手势层问: 面板内不转盒不滑卷) */
  Panel.prototype.hit = function (x, y) {
    if (this.state === 'closed') return false;
    var r = this.el.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  };

  window.RSPanel = { Panel: Panel };
})();
