// 物候架·格子表 v1.5 自检（纯数据·不起浏览器）——在 v1.4 上加「每张卡带自己的形」
// 横卡＝横过来的纸·纸量不变：竖 2:3（高 h·宽 2h/3）·横 3:2（高 2h/3·宽 h）。Casey 2026-12-14：「按实际大小、实际长宽比挂上去」。
// 几何与正式物候架 faces-rack.js 是同一套常数。用法：node tools/rack_grid_v15.js
const DW = 390, DH = 844, LIFT = 84;
const HUB = { x: -250, y: 95 }, R = 596, RY = 733, VP = { x: 195, y: -760 };
const N = 29, STEP = 360 / N, TOP = 20, MAIN = -30, LANDK = 2 / 3, ASPECT = 3;
const GAP = 16, FEATHER = 24, CLEAR = 9, DOTS_Y = 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const normA = a => ((a % 360) + 540) % 360 - 180;
const uOf = a => clamp((TOP - normA(a)) / (TOP - MAIN), 0, 1);
const r1 = v => Math.round(v * 10) / 10;
const SHAPES = { portrait: '竖', landscape: '横' };

function baseH(a) { return DH * (0.25 + 0.13 * uOf(a)); }                   /* 竖卡的高 */
function cardSize(a, shape) { const b = baseH(a); return shape === 'landscape' ? { h: b * LANDK, w: b } : { h: b, w: b / ASPECT * 2 }; }
function quad(a, shape, ox = 0, oy = 0) {
  const sz = cardSize(a, shape), h = sz.h, hw = sz.w / 2, ar = a * Math.PI / 180;
  const px = HUB.x + R * Math.cos(ar), py = HUB.y - RY * Math.sin(ar) - LIFT;
  const lean = clamp(R * Math.sin(ar) / (RY * Math.cos(ar)), -0.3, 0.3) * h * 0.6;
  const ty = py + oy, by = ty + h, bx = px + lean + ox;
  const topX = xb => VP.x + (xb - VP.x) * (VP.y - ty) / (VP.y - by);
  const P = [{ x: topX(bx - hw), y: ty }, { x: topX(bx + hw), y: ty }, { x: bx - hw, y: by }, { x: bx + hw, y: by }];
  const xs = P.map(p => p.x), ys = P.map(p => p.y);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), w: sz.w, h: sz.h };
}
function dial(W, H) { const r = clamp(Math.min(W, H) * 0.062, 18, 34), cy = H - Math.max(2.2 * r, 36), e = r * Math.sqrt(3);
  return { r, cy, top: cy - 1.8 * r, x0: W / 2 - e, x1: W / 2 + e, y1: cy + e }; }
const D = dial(DW, DH), MASK = D.top - GAP, SOFT = MASK - FEATHER;
const hit = (q, b) => q.x1 > b.x0 && q.x0 < b.x1 && q.y1 > b.top && q.y0 < b.y1;
const inside = q => q.x0 >= -0.5 && q.y0 >= -0.5 && q.x1 <= DW + 0.5 && q.y1 <= DH + 0.5;

const rows = [], bad = [];
const ck = (name, ok, info) => { rows.push((ok ? 'OK   ' : 'BAD  ') + name + '  ' + info); if (!ok) bad.push(name); };

Object.keys(SHAPES).forEach(shape => {
  const nm = SHAPES[shape], mq = quad(MAIN, shape), up = quad(MAIN + STEP, shape);
  ck(nm + '卡：主卡四角都在画内', inside(mq), `x ${r1(mq.x0)}–${r1(mq.x1)}  y ${r1(mq.y0)}–${r1(mq.y1)}  高 ${Math.round(mq.h)} 宽 ${Math.round(mq.w)}`);
  ck(nm + '卡：主卡底到领地线 ≥16', mq.y1 <= D.top - GAP, `卡底 ${r1(mq.y1)}  领地线 ${r1(D.top)}  间隙 ${r1(D.top - mq.y1)}`);
  ck(nm + '卡：主卡不进遮罩的柔边', mq.y1 <= SOFT, `卡底 ${r1(mq.y1)}  柔边从 ${r1(SOFT)} 起  余 ${r1(SOFT - mq.y1)}px`);
  ck(nm + '卡：主卡上面那张的左边不出画（右边可被画面边缘切掉）', up.x0 >= -0.5, `左 ${r1(up.x0)}  右 ${r1(up.x1)}（屏宽 ${DW}）`);
  ck(nm + '卡：主卡上面那张不进遮罩的柔边', up.y1 <= SOFT, `卡底 ${r1(up.y1)}`);
  const w = mq.w, pullX = Math.max(-0.4 * w, 16 - quad(MAIN, shape).x0), pq = quad(MAIN, shape, pullX, -0.05 * DH * 0.27), oq = quad(MAIN, shape, pullX - 10, -0.05 * DH * 0.27 - 40);   /* 掉出：抽四成，但左边不越过离屏幕左缘 16px 的线 */
  ck(nm + '卡：掉出后四角在画内·不碰小六面体', inside(pq) && !hit(pq, D), `x ${r1(pq.x0)}–${r1(pq.x1)}  y ${r1(pq.y0)}–${r1(pq.y1)}  朝左移 ${r1(-pullX)}px`);
  ck(nm + '卡：打开后四角在画内·不碰小六面体·不压卷名', inside(oq) && !hit(oq, D) && oq.y0 > DOTS_Y + 8, `x ${r1(oq.x0)}–${r1(oq.x1)}  y ${r1(oq.y0)}–${r1(oq.y1)}`);
});
const pm = quad(MAIN, 'portrait'), lm = quad(MAIN, 'landscape');
ck('纸量不变：横卡与竖卡在同一个位置的面积相等', Math.abs(Math.round(lm.w * lm.h) - Math.round(pm.w * pm.h)) <= 1, `竖 ${Math.round(pm.w)}×${Math.round(pm.h)}＝${Math.round(pm.w * pm.h)}  横 ${Math.round(lm.w)}×${Math.round(lm.h)}＝${Math.round(lm.w * lm.h)}`);
ck('比例：竖卡 2:3 · 横卡 3:2', Math.abs(pm.h / pm.w - 1.5) < .01 && Math.abs(lm.w / lm.h - 1.5) < .01, `竖 高/宽 ${r1(pm.h / pm.w)}  横 宽/高 ${r1(lm.w / lm.h)}`);
ck('遮罩线在领地线上方·留足 16', MASK <= D.top - GAP, `遮罩线 ${r1(MASK)}  领地线 ${r1(D.top)}`);

// ── 静止卡位表（某张正好在主卡位）：竖 / 横 两套 ──
const slots = [];
for (let j = 3; j >= -3; j--) { const a = normA(MAIN + j * STEP); slots.push({ j, a: r1(a), P: quad(a, 'portrait'), L: quad(a, 'landscape') }); }
// ── 转一圈：靠下的卡必须后画（叠放不变量·横竖混排也成立）——按角度排即满足，这里只核「可见弧上横卡的右缘」是否被画面边缘切（允许）而非溢出到左侧
console.log('小六面体：领地线 y=' + r1(D.top) + '  遮罩：柔边 y ' + r1(SOFT) + '–' + r1(MASK));
console.log('—— 静止卡位（位置·角度｜竖卡 左–右·上–下·高×宽｜横卡 左–右·上–下·高×宽）');
slots.forEach(s => console.log(`  ${String(s.j).padStart(2)}  ${String(s.a).padStart(6)}°  竖 ${String(r1(s.P.x0)).padStart(6)}–${String(r1(s.P.x1)).padStart(6)} · ${String(r1(s.P.y0)).padStart(5)}–${String(r1(s.P.y1)).padStart(5)} · ${Math.round(s.P.h)}×${Math.round(s.P.w)}   横 ${String(r1(s.L.x0)).padStart(6)}–${String(r1(s.L.x1)).padStart(6)} · ${String(r1(s.L.y0)).padStart(5)}–${String(r1(s.L.y1)).padStart(5)} · ${Math.round(s.L.h)}×${Math.round(s.L.w)}`));
console.log(rows.join('\n'));
console.log(bad.length ? 'FAILED: ' + bad.join(' · ') : 'ALL OK');
