/* ═══════════════════════════════════════════════════════════
   hittest.js — 统一命中路由(v0.16d 交互统一层 · 9-28)
   一个点落下, 按层级问一遍: 面板层 → 场景层(街道) → 墙体 → 无人接。
   穿透规则一处定义; 替换各引擎散装的 onPanel/onSlipTarget 手工判定。
   机构照果厂(hit-testing 层级), 命中判定本身仍用 elementFromPoint(浏览器原生)。
   依赖: 无(被 engine-box / engine-street / wall-terminal 调用)
   ═══════════════════════════════════════════════════════════ */
(function () {
  /* 层级判定——从上到下, 命中即返回:
     panel  = 终端面板/签(面板内交互到此为止, 不外泄)
     street = 街道场景层(开卷时整个屏幕归它)
     wall   = 房间墙体(.viewport 的 3D 子树内)
     none   = 谁都不在(理论上到不了, 保底) */
  function layerOf(x, y) {
    var e = document.elementFromPoint(x, y);
    if (!e) return { layer: 'none', el: null };
    // 沿父链找归属(3D 子树内的元素父链会回到 .viewport)
    var n = e;
    while (n && n !== document.body) {
      if (n.id === 'termPanel' || (typeof n.className === 'string' && (n.className.indexOf('slip') >= 0 || n.className.indexOf('term-panel') >= 0))) {
        return { layer: 'panel', el: e };
      }
      if (n.id === 'street' || n.id === 'streetScroll') {
        return { layer: 'street', el: e };
      }
      if (n.classList && n.classList.contains('viewport')) {
        return { layer: 'wall', el: e };
      }
      n = n.parentElement;
    }
    return { layer: 'none', el: e };
  }

  window.RSHit = {
    layerOf: layerOf,
    /* 便捷判定 */
    onPanel: function (x, y) { return layerOf(x, y).layer === 'panel'; },
    onStreet: function (x, y) { return layerOf(x, y).layer === 'street'; },
    onWall: function (x, y) { return layerOf(x, y).layer === 'wall'; }
  };
})();
