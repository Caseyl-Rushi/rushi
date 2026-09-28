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
  // 终端命中区——以 SVG 世界坐标(4250 系)定义: 矩形 1535..1716 x 2086..2626 含余量
  // 9-24 修(终端点不到真因): 面尺寸 a 与 SVG 世界(4250)存在等比缩放 k=a/4250(slice cover),
  //   wallXY 返回的是"面坐标", 需按 k 换算后比对——仅当 a=4250(旧基准视口 1280)时二者才重合;
  //   视口变大(如 1912 → a=5354)后命中区错位 26%, 终端永远点不中、悬停不亮
  const HIT_W = { x0: 1500, x1: 1755, y0: 2040, y1: 2670 };
  const WORLD = 4250, WC = 2125;              // 世界尺寸与中心

  function getA() { return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--a')) || WORLD; }
  function hitArea() {                        // 世界坐标 → 面坐标(运行时)
    const a = getA(), k = a / WORLD, half = a / 2;
    return {
      x0: (HIT_W.x0 - WC) * k + half, x1: (HIT_W.x1 - WC) * k + half,
      y0: (HIT_W.y0 - WC) * k + half, y1: (HIT_W.y1 - WC) * k + half
    };
  }
  function inHit(pt) {
    const h = hitArea();
    return pt.x >= h.x0 && pt.x <= h.x1 && pt.y >= h.y0 && pt.y <= h.y1;
  }

  const panel = document.getElementById('termPanel');
  const input = document.getElementById('diaryInput');
  const saveBtn = document.getElementById('diarySave');
  const listEl = document.getElementById('diaryList');
  const closeBtn = document.getElementById('termClose');
  let open = false;

  // v0.16d 最小接线(9-28): 保留旧开合逻辑(RS.reveal 显隐纪律——验证过),
  // 只从 panel.js 状态机借 Esc 统一收合; 完整迁移待三场景迁移后一并验证
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && open) close();
  });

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
      if (inHit(RSContract.wallXY(sx, sy, DESK))) openPanel();
    },
    /* 悬停监测(9-24 ①C): 屏幕点是否在终端命中区(计入 pan/zoom 与世界缩放) —— engine-box 的 mousemove 调用,
       命中时给 html 挂 .termhover(线亮一档+光标 pointer); 不用 CSS hover: preserve-viewport 下不可靠 */
    hitTest: function (sx, sy) {
      if (open || (window.RSBox && RSBox.mode !== 'wall')) return false;
      return inHit(RSContract.wallXY(sx, sy, DESK));
    },
    isOpen: function () { return open; },
    open: openPanel,        // 测试锚用
    close: close
  };
})();
