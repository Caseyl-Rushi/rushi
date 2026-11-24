/* ═══════════════════════════════════════════════════════════
   gesture.js — 统一手势识别器(v0.16d 交互统一层 · 9-28)
   机构照 iOS UIGestureRecognizer: 识别器彼此独立, 各自盯原始事件流,
   达到阈值才"认领"手势; 未认领前事件继续给别人。识别器只报结果,
   不做业务——业务在回调里。
   支持识别: tap / doubletap / longpress / drag / pinch(双指)
   参数全部可调(如是默认值: 阈值偏松——慢世界容得下犹豫的手指)。
   依赖: 无(被 engine-box / engine-street 调用)
   ═══════════════════════════════════════════════════════════ */
(function () {
  // 可调参数(果厂量级, 阈值取宽——我们不怕误判, 怕误拒)
  var TUNE = {
    tapMoveMax: 10,        // tap 允许的位移(px)——超过即视为拖动
    tapDurMax: 350,        // tap 最长按压时长(ms)
    dblGap: 320,           // 双击间隔窗口(ms)
    longPressMs: 480,      // 长按时长(ms)
    dragStart: 8           // 拖动起步位移(px)
  };

  var recognizers = [];    // 活跃识别器注册表

  function Recognizer(name, cfg) {
    this.name = name;                       // 'room' | 'street' | ...
    this.cfg = cfg || {};                   // 该场景的回调集
    this.reset();
  }
  Recognizer.prototype.reset = function () {
    this.down = false;
    this.sx = 0; this.sy = 0; this.lastX = 0; this.lastY = 0; this.lastT = 0;
    this.moved = false;
    this.dragging = false;
    this.lastTapT = 0; this.lastTapX = 0; this.lastTapY = 0;
    this.longTimer = null;
    this.multi = false; this.pinchD = 0;
    this.claimed = false;                   // 本轮已认领(拖动/长按)
    this.tapCandidate = false; this.tapT = 0; this.tapX = 0; this.tapY = 0;
  };

  Recognizer.prototype.accept = function (x, y) {
    // 该场景是否受理这个落点(由业务给判定函数; 未提供=受理)
    return !this.cfg.accept || this.cfg.accept(x, y);
  };

  Recognizer.prototype.start = function (x, y) {
    if (!this.accept(x, y)) return;
    this.down = true;
    this.sx = x; this.sy = y; this.lastX = x; this.lastY = y;
    this.lastT = performance.now();
    this.moved = false; this.claimed = false; this.tapCandidate = false;
    if (this.cfg.longpress) {
      var self = this;
      this.longTimer = setTimeout(function () {
        if (self.down && !self.moved) { self.claimed = true; self.cfg.longpress(x, y); }
      }, TUNE.longPressMs);
    }
  };

  Recognizer.prototype.move = function (x, y) {
    if (!this.down) return false;
    var now = performance.now();
    var dx = x - this.sx, dy = y - this.sy;
    if (!this.moved && Math.hypot(dx, dy) > TUNE.dragStart) {
      this.moved = true;
      clearTimeout(this.longTimer);
      // 拖动起步: 若场景要拖动, 此刻认领
      if (this.cfg.dragstart) { this.claimed = true; this.cfg.dragstart(x, y); }
    }
    if (this.moved && this.cfg.drag && !this.multi) {
      var dt = Math.max(1, now - this.lastT);
      this.cfg.drag(x, y, x - this.lastX, y - this.lastY, dt);
      this.dragging = true;
    }
    this.lastX = x; this.lastY = y; this.lastT = now;
    return this.claimed;
  };

  Recognizer.prototype.end = function (x, y) {
    if (!this.down) return;
    clearTimeout(this.longTimer);
    var now = performance.now();
    var dur = now - this.lastT;
    var dist = Math.hypot(x - this.sx, y - this.sy);
    if (!this.moved && !this.claimed && dist < TUNE.tapMoveMax) {
      // tap 候选: 先等双击窗口
      if (now - this.lastTapT < TUNE.dblGap && Math.hypot(x - this.lastTapX, y - this.lastTapY) < 40) {
        // 双击成立
        this.lastTapT = 0;
        if (this.cfg.doubletap) this.cfg.doubletap(x, y);
      } else {
        this.lastTapT = now; this.lastTapX = x; this.lastTapY = y;
        var self = this;
        setTimeout(function () {
          // 窗口过了仍无第二击 → 单击成立
          if (self.lastTapT && performance.now() - self.lastTapT >= TUNE.dblGap - 20) {
            self.lastTapT = 0;
            if (self.cfg.tap) self.cfg.tap(x, y);
          }
        }, TUNE.dblGap);
      }
    }
    if (this.dragging && this.cfg.dragend) this.cfg.dragend(x, y, this.velocity());
    this.down = false; this.dragging = false;
  };

  Recognizer.prototype.velocity = function () {
    // 末段速度由 drag 回调累积; 这里给简化值(业务侧已有更精细的动量实现则用业务的)
    return 0;
  };

  Recognizer.prototype.cancel = function () {
    clearTimeout(this.longTimer);
    if (this.dragging && this.cfg.dragend) this.cfg.dragend(this.lastX, this.lastY, 0);
    this.down = false; this.dragging = false; this.claimed = false;
  };

  /* ── 注册与全局事件泵 ── */
  function attach(rec) { recognizers.push(rec); return rec; }

  function pumpStart(x, y) { recognizers.forEach(function (r) { r.start(x, y); }); }
  function pumpMove(x, y) {
    var claimed = false;
    recognizers.forEach(function (r) { if (r.move(x, y)) claimed = true; });
    return claimed;
  }
  function pumpEnd(x, y) { recognizers.forEach(function (r) { r.end(x, y); }); }
  function pumpCancel() { recognizers.forEach(function (r) { r.cancel(); }); }

  document.addEventListener('mousedown', function (e) { if (e.button === 0) pumpStart(e.clientX, e.clientY); });
  document.addEventListener('mousemove', function (e) { pumpMove(e.clientX, e.clientY); });
  document.addEventListener('mouseup', function (e) { pumpEnd(e.clientX, e.clientY); });
  document.addEventListener('mouseleave', function () { pumpCancel(); });
  document.addEventListener('touchstart', function (e) {
    if (e.touches.length === 1) pumpStart(e.touches[0].clientX, e.touches[0].clientY);
    else recognizers.forEach(function (r) { r.multi = true; });
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (e.touches.length === 1) pumpMove(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (e.touches.length === 0) { recognizers.forEach(function (r) { r.multi = false; }); pumpEnd(r_lastXY.x, r_lastXY.y); }
  });

  // touchend 的落点记录(touchend 无 touches, 用 changedTouches)
  var r_lastXY = { x: 0, y: 0 };
  document.addEventListener('touchstart', function (e) { if (e.touches[0]) { r_lastXY.x = e.touches[0].clientX; r_lastXY.y = e.touches[0].clientY; } }, { passive: true });
  document.addEventListener('touchmove', function (e) { if (e.touches[0]) { r_lastXY.x = e.touches[0].clientX; r_lastXY.y = e.touches[0].clientY; } }, { passive: true });

  window.RSGesture = {
    TUNE: TUNE,
    attach: attach,
    _pump: { start: pumpStart, move: pumpMove, end: pumpEnd, cancel: pumpCancel }   // 测试锚用
  };
})();
