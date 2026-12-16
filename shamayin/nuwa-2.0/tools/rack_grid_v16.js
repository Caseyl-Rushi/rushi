// 物候架·格子表 v1.6 自检（纯数据·不起浏览器）——锚点规则（Casey 2026-12-15 定）
// Casey 原话：转轮转动，卡消失的位置就是锚点；从左下角移除＝转轮靠左；无论哪个分辨率锚点都在下角；
//            从锚点往上画圆弧，卡进入的点是算出来的；卡片排布不拉伸，背景自适应屏幕。
// 技术翻译：屏幕是输入——
//   · 缩放 s 不变（宽高两限取小）：窄于设计比例的手机与 v1.5 逐像素相同（画幅＝390）
//   · 画幅宽 wd＝纸宽/s（多出来的宽度不再堆在一边）；λ＝wd/390
//   · 宽屏＝把手机的轮「横向拉开」λ 倍：轮心横距与横半径同倍、竖半径不变——弧交左缘的锚点、弧交上边的入口，
//     在每种屏上都在与手机相同的相对位置（锚点＝左缘 80% 高·入口＝89% 宽）
//   · 卡不拉伸是构造出来的：每张卡的形状按手机那套公式原样算（同一个灭点·同一个倾角），只把挂点沿拉开的轮缘横移
//   · 挂位数随 λ 走（主卡位的疏密与手机相同）；矮宽屏上主卡压领地→先整幅上移（上限 90）、不够再等比量高（kH）
// 手机 390×844 代入＝v1.5 逐数相同（手机锁）。与正式物候架 faces-rack.js 是同一套公式。
// 用法：node tools/rack_grid_v16.js
const DW = 390, DH = 844, LIFT = 84;
const HUB = { x: -250, y: 95 }, R0 = 596, RY = 733, VP0 = { x: 195, y: -760 };
const N0 = 29, TOP = 20, MAIN = -30, LANDK = 2 / 3, ASPECT = 3;
const GAP = 16, FEATHER = 24, CLEAR = 9, LIFTMAX = 90, DOTS_Y = 180;
const RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const normA = a => ((a % 360) + 540) % 360 - 180;
const uOf = a => clamp((TOP - normA(a)) / (TOP - MAIN), 0, 1);
const r1 = v => Math.round(v * 10) / 10, r3 = v => Math.round(v * 1000) / 1000, r5 = v => Math.round(v * 1e5) / 1e5;

/* ── 一屏 → 活几何（与 faces-rack.js 的 map() 同式）── */
const cardH0 = a => DH * (0.25 + 0.13 * uOf(a));                                      /* 卡的高（未量高） */
const sp = R => Math.hypot(R * Math.sin(MAIN * RAD), RY * Math.cos(MAIN * RAD));      /* 主卡位处每弧度的弧长 */
function rim(deg) { const a = deg * RAD; return { x: HUB.x + R0 * Math.cos(a), y: HUB.y - RY * Math.sin(a) - LIFT }; }   /* 手机帧里的轮缘点 */
function geo(W, H) {
  const pw = 1024, php = Math.round(1024 * H / W);
  const s = Math.min(pw / DW, php / DH), k = pw / W, y0 = (php - DH * s) / 2;        /* 缩放与竖向居中＝v1.5 原样 */
  const wd = pw / s, lam = wd / DW;                                                    /* 画幅宽·横向拉开的倍数 */
  const R = R0 * lam, N = clamp(Math.round(N0 * sp(R) / sp(R0)), N0, 72);
  const r = clamp(Math.min(W, H) * 0.062, 18, 34), cy = H - Math.max(2.2 * r, 36), dialTop = cy - 1.8 * r;
  const base = Math.min(DH, (dialTop * k - y0) / s);                                  /* 领地线（画坐标·未上移） */
  const mainBottom = rim(MAIN).y + cardH0(MAIN);
  const lift = clamp(mainBottom - (base - GAP - FEATHER - CLEAR), 0, LIFTMAX);
  const need = mainBottom - lift - (base - GAP - FEATHER - CLEAR);
  const kH = need <= 1 ? 1 : clamp(1 - need / cardH0(MAIN), 0.6, 1);
  const thE = -Math.acos(-HUB.x / R0) / RAD, th0 = Math.asin((HUB.y - LIFT) / RY) / RAD;   /* 弧交左缘·弧交上边的角度（与 λ 无关） */
  const sx = x => x * lam;                                                             /* 挂点横移：轮缘点的 x 乘 λ */
  return { W, H, pw, php, s, k, y0, wd, lam, R, N, r, dialTop, base, my: base + lift - GAP, lift, kH, soft: base + lift - GAP - FEATHER,
    anchor: { x: sx(rim(thE).x), y: rim(thE).y }, entry: { x: sx(rim(th0).x), y: rim(th0).y }, sx };
}
function cardSize(g, a, shape) { const b = cardH0(a) * g.kH; return shape === 'landscape' ? { h: b * LANDK, w: b } : { h: b, w: b / ASPECT * 2 }; }
function quad(g, a, shape, ox = 0, oy = 0) {                                           /* 四角（画坐标·未上移）：先按手机那套公式算形状，再整体横移 (λ−1)×挂点 */
  const sz = cardSize(g, a, shape), h = sz.h, hw = sz.w / 2, ar = a * RAD, lam = g ? g.lam : 1;
  const px = HUB.x + R0 * Math.cos(ar), py = HUB.y - RY * Math.sin(ar) - LIFT;
  const lean = clamp(R0 * Math.sin(ar) / (RY * Math.cos(ar)), -0.3, 0.3) * h * 0.6;
  const ty = py + oy, by = ty + h, bx = px + lean + ox;
  const topX = xb => VP0.x + (xb - VP0.x) * (VP0.y - ty) / (VP0.y - by);
  const T = (lam - 1) * px;                                                            /* 挂点沿拉开的轮缘横移：卡的形状一点不变 */
  const P = [{ x: topX(bx - hw) + T, y: ty }, { x: topX(bx + hw) + T, y: ty }, { x: bx - hw + T, y: by }, { x: bx + hw + T, y: by }];
  const xs = P.map(p => p.x), ys = P.map(p => p.y);
  return { TL: P[0], TR: P[1], BL: P[2], BR: P[3], x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), w: sz.w, h, rx: px + T };
}
/* v1.5 的四角（常数版）：手机锁的对照 */
function v15quad(a, shape) { const sz = (() => { const b = cardH0(a); return shape === 'landscape' ? { h: b * LANDK, w: b } : { h: b, w: b / ASPECT * 2 }; })(), h = sz.h, hw = sz.w / 2, ar = a * RAD;
  const px = HUB.x + R0 * Math.cos(ar), py = HUB.y - RY * Math.sin(ar) - LIFT, lean = clamp(R0 * Math.sin(ar) / (RY * Math.cos(ar)), -0.3, 0.3) * h * 0.6;
  const ty = py, by = ty + h, bx = px + lean, topX = xb => VP0.x + (xb - VP0.x) * (VP0.y - ty) / (VP0.y - by);
  const P = [{ x: topX(bx - hw), y: ty }, { x: topX(bx + hw), y: ty }, { x: bx - hw, y: by }, { x: bx + hw, y: by }];
  return { TL: P[0], TR: P[1], BL: P[2], BR: P[3] }; }
const distort = q => { const tw = Math.hypot(q.TR.x - q.TL.x, q.TR.y - q.TL.y), bw = Math.hypot(q.BR.x - q.BL.x, q.BR.y - q.BL.y);
  return { ratio: tw / bw, lean: Math.max(Math.atan2(Math.abs(q.BL.x - q.TL.x), q.BL.y - q.TL.y), Math.atan2(Math.abs(q.BR.x - q.TR.x), q.BR.y - q.TR.y)) / RAD, w: q.TL ? Math.hypot(q.TR.x - q.TL.x, 0) : 0 }; };
const ANGS = []; for (let a = 10; a >= -85; a -= 5) ANGS.push(a);
const PHONE = geo(390, 844), REF = ANGS.map(a => distort(quad(PHONE, a, 'portrait')));

const rows = [], bad = [];
const ck = (name, okc, info) => { rows.push((okc ? 'OK   ' : 'BAD  ') + name + '  ' + info); if (!okc) bad.push(name); };
const SCREENS = [
  ['手机 390×844', 390, 844], ['手机 420×907', 420, 907], ['安卓 360×800', 360, 800], ['安卓长屏 360×780', 360, 780],
  ['折叠屏(小窗) 512×574', 512, 574], ['折叠屏 720×808', 720, 808], ['折叠屏宽 883×736', 883, 736],
  ['平板 820×1180', 820, 1180], ['电脑 1180×840', 1180, 840], ['电脑 1920×1048', 1920, 1048], ['带鱼屏 2560×1080', 2560, 1080],
  ['矮窗 780×420', 780, 420]
];
const SHAPES = { portrait: '竖', landscape: '横' };
const phoneArc = 360 / N0 * sp(R0) * RAD;                                              /* 手机主卡位相邻两挂位的弧长 */
const table = [];

SCREENS.forEach(([nm, W, H]) => {
  const g = geo(W, H), tag = nm + '｜';
  const dialBox = (() => { const e = g.r * Math.sqrt(3), cx = W / 2, cy = H - Math.max(2.2 * g.r, 36); const f = v => v * g.k / g.s - g.y0 / g.s; return { x0: f(cx - e), x1: f(cx + e), y0: f(cy - e), y1: f(cy + e) }; })();   /* 小六面体领地（画坐标·未上移） */
  const hit = q => q.x1 - 0 > dialBox.x0 && q.x0 < dialBox.x1 && (q.y1 - g.lift) > dialBox.y0 && (q.y0 - g.lift) < dialBox.y1;
  const inside = q => q.x0 >= -0.5 && q.y0 - g.lift >= -0.5 && q.x1 <= g.wd + 0.5 && q.y1 - g.lift <= DH + 0.5;
  table.push([nm, r1(g.wd), r3(g.lam), g.N, r1(g.lift), r3(g.kH), Math.round(g.anchor.y / DH * 100) + '%', Math.round(g.entry.x / g.wd * 100) + '%', r1(g.soft - g.anchor.y)]);
  /* ── 锚点规则（每屏） ── */
  ck(tag + '锚点：弧交左缘处、与手机同位（80% 高）·在雾线以上', Math.abs(g.anchor.x) < .01 && Math.abs(g.anchor.y - PHONE.anchor.y) < 1e-9 && g.anchor.y <= g.soft - 8, `锚点 (${r1(g.anchor.x)}, ${r1(g.anchor.y)})＝${Math.round(g.anchor.y / DH * 100)}% 高  离雾线 ${r1(g.soft - g.anchor.y)}`);
  ck(tag + '入口：弧交上边、与手机同位（89% 宽）', Math.abs(g.entry.y) < .01 && Math.abs(g.entry.x / g.wd - PHONE.entry.x / PHONE.wd) < 1e-9, `入口 (${r1(g.entry.x)}, ${r1(g.entry.y)})＝${Math.round(g.entry.x / g.wd * 100)}% 宽`);
  ck(tag + '宽屏＝手机的轮横向拉开 λ：轮心横距与横半径同倍·竖半径不变', Math.abs(g.R - R0 * g.lam) < 1e-9, `λ ${r3(g.lam)}  横半径 ${r1(g.R)}  轮心横距 ${r1(HUB.x * g.lam)}  竖半径 ${RY}`);
  ck(tag + '画面铺满整幅纸：画幅宽×s＝纸宽', Math.abs(g.wd * g.s - g.pw) < .01, `${r1(g.wd)}×${r3(g.s)}＝${r1(g.wd * g.s)}`);
  const step = 360 / g.N, arc = step * sp(g.R) * RAD;
  ck(tag + '疏密：主卡位相邻两挂位的弧长与手机同（±10%）', Math.abs(arc / phoneArc - 1) <= .1, `挂位 ${g.N}·每格 ${r1(step)}°·弧长 ${r1(arc)}（手机 ${r1(phoneArc)}）`);
  /* ── 不拉伸：可见弧上每一张卡，与手机同角度的那张形状逐点相同（只横移） ── */
  let dmax = 0, dr = 0, dl = 0;
  ANGS.forEach(a => { const A = quad(g, a, 'portrait'), B = quad(PHONE, a, 'portrait'), T = A.rx - B.rx, dA = distort(A), dB = distort(B); dr = Math.max(dr, Math.abs(dA.ratio - dB.ratio)); dl = Math.max(dl, Math.abs(dA.lean - dB.lean));
    if (g.kH === 1) ['TL', 'TR', 'BL', 'BR'].forEach(c => { dmax = Math.max(dmax, Math.abs(A[c].x - B[c].x - T), Math.abs(A[c].y - B[c].y)); }); });
  ck(tag + '不拉伸：可见弧上每张卡与手机同角度的那张同形（量高＝1 时逐点相同·只横移）', (g.kH === 1 ? dmax < 1e-9 : (dr <= .02 && dl <= .5)), `量高 ${r3(g.kH)}  逐点差 ${r5(dmax)}  上/下边比差 ${r3(dr)}  倾角差 ${r1(dl)}°`);
  /* ── 主卡位（竖、横各查） ── */
  Object.keys(SHAPES).forEach(shape => {
    const s2 = SHAPES[shape], mq = quad(g, MAIN, shape), up = quad(g, MAIN + step, shape), rx = mq.rx / g.wd;
    ck(tag + s2 + '卡：主卡四角在画内', inside(mq), `x ${r1(mq.x0)}–${r1(mq.x1)}  y ${r1(mq.y0 - g.lift)}–${r1(mq.y1 - g.lift)}  ${Math.round(mq.h)}×${Math.round(mq.w)}（屏上 ${Math.round(mq.h * g.s / g.k)}×${Math.round(mq.w * g.s / g.k)}px）`);
    ck(tag + s2 + '卡：主卡挂点在右半（读的位置远离锚点）', rx >= .6 && rx <= .92, `挂点 ${Math.round(rx * 100)}% 宽`);
    ck(tag + s2 + '卡：主卡底不进遮罩柔边·离领地线留足', mq.y1 <= g.soft + .01, `卡底 ${r1(mq.y1)}  柔边从 ${r1(g.soft)} 起  遮罩线 ${r1(g.my)}  领地线 ${r1(g.base)}`);
    ck(tag + s2 + '卡：主卡上面那张的左边不出画', up.x0 >= -0.5, `左 ${r1(up.x0)}  右 ${r1(up.x1)}（画幅 ${r1(g.wd)}）`);
    const pullX = Math.max(-0.4 * mq.w, 16 - mq.x0), pq = quad(g, MAIN, shape, pullX, -0.05 * DH * 0.27), oq = quad(g, MAIN, shape, pullX - 10, -0.05 * DH * 0.27 - 40);
    ck(tag + s2 + '卡：掉出后四角在画内·不碰小六面体', inside(pq) && !hit(pq), `x ${r1(pq.x0)}–${r1(pq.x1)}  朝左移 ${r1(-pullX)}`);
    ck(tag + s2 + '卡：打开后四角在画内·不碰小六面体·不压卷名', inside(oq) && !hit(oq) && oq.y0 - g.lift > DOTS_Y + 8, `y ${r1(oq.y0 - g.lift)}–${r1(oq.y1 - g.lift)}`);
  });
  ck(tag + '上移不把卷名推出画外', 150 - g.lift >= 20, `卷名离画顶 ${r1(150 - g.lift)}`);
  if (W === 390 && H === 844) {                                                        /* ── 手机锁：与 v1.5 逐数相同 ── */
    let dv = 0; ['portrait', 'landscape'].forEach(sh => [-60, -30, -10, 0, 20].forEach(a => { const A = quad(g, a, sh), B = v15quad(a, sh); ['TL', 'TR', 'BL', 'BR'].forEach(c => { dv = Math.max(dv, Math.abs(A[c].x - B[c].x), Math.abs(A[c].y - B[c].y)); }); }));
    ck('手机锁：390×844 上 λ＝1·挂位 29·量高 1·上移 0', Math.abs(g.lam - 1) < 1e-4 && g.N === 29 && g.kH === 1 && g.lift === 0 && g.y0 === 0, `λ ${r5(g.lam)}  N ${g.N}  kH ${g.kH}  lift ${g.lift}  y0 ${g.y0}`);
    ck('手机锁：十张卡的四角与 v1.5 逐点相同（≤0.05 画单位）', dv <= .05, `最大差 ${r5(dv)}`);
  }
});
/* 极矮窗两种：排得下的要排下（上移到顶＋量高）；排不下的要如实报出——不是瞒着 */
(function () { const g = geo(780, 200), mq = quad(g, MAIN, 'portrait'); ck('极矮窗 780×200：上移到顶＋量高收一点·主卡仍在柔边以上', g.lift === LIFTMAX && g.kH < 1 && mq.y1 <= g.soft, '上移 ' + r1(g.lift) + '  量高 ' + r3(g.kH) + '  卡底 ' + r1(mq.y1) + '  柔边 ' + r1(g.soft));
  const h = geo(780, 150), hq = quad(h, MAIN, 'portrait'); ck('极矮窗 780×150：上移到顶·量高到下限仍进柔边→如实报出', h.lift === LIFTMAX && h.kH === 0.6 && hq.y1 > h.soft, '上移 ' + r1(h.lift) + '  量高 ' + r3(h.kH) + '  卡底 ' + r1(hq.y1) + '  柔边 ' + r1(h.soft) + '→gridBad 会报「主卡:进遮罩柔边」'); })();

console.log('—— 一屏一行的活几何（画幅宽·λ·挂位·上移·量高｜锚点高·入口宽·锚点离雾线）');
table.forEach(t => console.log('  ' + t[0].padEnd(22) + String(t[1]).padStart(7) + String(t[2]).padStart(7) + String(t[3]).padStart(5) + String(t[4]).padStart(6) + String(t[5]).padStart(7) + '  ｜ ' + String(t[6]).padStart(5) + '  ' + String(t[7]).padStart(5) + '  ' + String(t[8]).padStart(6)));
console.log(rows.join('\n'));
console.log(bad.length ? 'FAILED (' + bad.length + '): ' + bad.join(' · ') : 'ALL OK (' + rows.length + ' 条)');
process.exit(bad.length ? 1 : 0);
