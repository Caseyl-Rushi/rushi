/* ═══════════════════════════════════════════════════════════
   config.js — 单一事实源(R1 架构拆分 2026-09-21)
   φ 常量 / 屏幕几何推导参数 / 面序常量。
   颜色在 CSS :root, 此处只放 JS 需要的数——改基准只动这里和 :root。
   ═══════════════════════════════════════════════════════════ */
window.RS = window.RS || {};

RS.PHI = 1.618;                             // 黄金比(尺寸链遍布各模块注释)
RS.FRONT = 0;                               // 面序: 0契约壁 1工作面 2阳台面 3留白角落
RS.NAMES = ['契约壁', '工作面', '阳台面', '留白角落'];
RS.STILL = /-still/.test(location.hash);    // 截图自检锚后缀: 冻结动画
// 测试钉视口(2026-09-22): 【仅自检锚】钉 1280×800 —— 严禁误伤用户参数(如 #time= 必须自适应!)
RS.TESTPIN = /^#(room|rot45|rot90|t\?|drawdesk|stress|horizon|blank|write|stamp|channels|terminal|diary|street|hitprobe|panelprobe)/.test(location.hash);
if (RS.TESTPIN) document.documentElement.classList.add('testpin');
RS.BASE_W = 1280; RS.BASE_H = 800;          // 钉定后的一切推导都从这个基准走

RS.GEO = {
  wallP: 0.8,     // P_WALL = max边×0.8(墙态透视)
  roomP: 0.627,   // P_ROOM = max边×0.627(room 态; 实测标定 v0.9)
  /* --a = max边×aF(面宽)。9-23/24 两轮修正(色块 → 桌子掉出屏幕):
     ① 3.32(旧): 4K 下每面 11424px → tile 光栅带宽爆炸 → 旋转色块(实测);
     ② 1.6(上轮): 矫枉过正——面投影 a×projS = P×a/(P+a/2) < 视口时墙铺不满屏,
       下半张桌子/终端掉出屏幕底(Casey 真机"终端点不到"真因; 我当时"视觉中性"判断
       只对面框成立, 对内容覆盖不成立——学费);
     ③ 正确下限: a×projS ≥ V → aF ≥ 2.667(P=0.8V 时); 取 2.8 留余量, DPR 自适应夹 [2.8,3.32] */
  aF: Math.min(3.32, Math.max(2.8, 2.8 * (window.devicePixelRatio || 1))),
  retF: 0.315     // RET(退役保留, #t 参数扫描锚仍引用)
};

// 9-23 诊断: --a 系数可被 hash 覆盖(#room&a=2.4) —— 实测光栅化面积/色块的最小安全值
// (必须在 engine-box 的 computeSizes 前生效——config 最早加载)
(function () {
  var am = location.hash.match(/[?&#]a=([0-9.]+)/);
  if (am) RS.GEO.aF = parseFloat(am[1]);
})();

RS.TUNE = { S: 0.84, R: 0 };                // room 收缩(实测标定: S=0.84 → 前墙~90%屏)

/* 显隐纪律工具(2026-09-22 两次评审凝练): hidden → 强制落定 → 加类——过渡才触发。
   单帧 rAF 会被批量合并(实测无过渡), 勿用; 终端/签/街道三处统一走这里 */
RS.reveal = function (el, cls) {
  el.hidden = false;
  void el.offsetWidth;
  el.classList.add(cls);
};
