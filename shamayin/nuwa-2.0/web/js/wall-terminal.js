/* ═══════════════════════════════════════════════════════════
   wall-terminal.js — 全息终端 v1(v0.15)
   点击案台终端 → 月白面板展开(墙固定层: 不随内容平移缩放——9-22 评审修订):
     日记 = 写/落款/回看(上限100, 存 RSStore)
     檐下·集市 = 留位(尚未来临, 不着色不响应)
   手势: 单击(延迟330ms)/点面板外收/Esc收/方向键收并转盒
   依赖: RSContract.wallXY(屏→墙坐标), RSStore(存档)
   ═══════════════════════════════════════════════════════════ */
(function () {
  const DESK = 1;                             // 工作面
  // 终端命中区(墙坐标, 含余量): SVG 矩形 1535..1716 x 2086..2626
  const HIT = { x0: 1500, x1: 1755, y0: 2040, y1: 2670 };

  const panel = document.getElementById('termPanel');
  const input = document.getElementById('diaryInput');
  const saveBtn = document.getElementById('diarySave');
  const listEl = document.getElementById('diaryList');
  const closeBtn = document.getElementById('termClose');
  let open = false;

  function renderList() {
    const items = RSStore.loadDiary();
    listEl.innerHTML = '';
    items.slice().reverse().forEach(function (it) {
      const el = document.createElement('div');
      el.className = 'titem';
      el.textContent = it.text;
      listEl.appendChild(el);
    });
  }

  function openPanel() {
    if (open) return;
    open = true;
    renderList();
    RS.reveal(panel, 'open');   // 显隐纪律: hidden→落定→加类(RS.reveal, 9-22 凝练)
  }

  function close() {
    if (!open) return;
    open = false;
    panel.classList.remove('open');
    input.blur();
    setTimeout(function () { if (!open) panel.hidden = true; }, 320);
  }

  function save() {
    const t = input.value.trim();
    if (!t) return;
    RSStore.saveDiary(t);
    input.value = '';
    renderList();
    listEl.scrollTop = 0;
  }

  saveBtn.addEventListener('click', function (e) { e.stopPropagation(); save(); });
  closeBtn.addEventListener('click', function (e) { e.stopPropagation(); close(); });

  window.RSTerminal = {
    /* 单击路由: 仅工作面; 面板开时点面板外=收; 面板关时点终端=开 */
    tap: function (i, sx, sy) {
      if (i !== DESK) return;
      if (open) { close(); return; }   // 面板内的点到不了这里(引擎 onPanel 已拦截); 剩余=面内空点: 收
      const pt = RSContract.wallXY(sx, sy, DESK);
      if (pt.x >= HIT.x0 && pt.x <= HIT.x1 && pt.y >= HIT.y0 && pt.y <= HIT.y1) openPanel();
    },
    /* 悬停监测(9-24 ①C): 屏幕点是否在终端命中区(计入 pan/zoom) —— engine-box 的 mousemove 调用,
       命中时给 html 挂 .termhover(线亮一档+光标 pointer); 不用 CSS hover: preserve-viewport 下不可靠 */
    hitTest: function (sx, sy) {
      if (open || (window.RSBox && RSBox.mode !== 'wall')) return false;
      const pt = RSContract.wallXY(sx, sy, DESK);
      return pt.x >= HIT.x0 && pt.x <= HIT.x1 && pt.y >= HIT.y0 && pt.y <= HIT.y1;
    },
    isOpen: function () { return open; },
    open: openPanel,        // 测试锚用
    close: close
  };
})();
