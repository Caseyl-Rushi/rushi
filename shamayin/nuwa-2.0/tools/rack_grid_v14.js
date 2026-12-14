// 物候架·格子表 v1.4 自检（纯数据·不起浏览器）
// 几何与可拨小样 v14 是同一套常数：位置照小样算，再对照小六面体的真实占位。
// 2026-12-14 Casey 过目：领地线选 A（卡沉到台面下面）——遮罩线 = 领地线 − 16，其上 24px 为柔边。
// 用法：node tools/rack_grid_v14.js
const DW = 390, DH = 844, LIFT = 84;
const HUB = { x: -250, y: 95 }, R = 596, RY = 733, VP = { x: 195, y: -760 };
const N = 29, STEP = 360 / N, TOP = 20, MAIN = -30;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const normA = a => ((a % 360) + 540) % 360 - 180;
const uOf = a => clamp((TOP - normA(a)) / (TOP - MAIN), 0, 1);
const r1 = v => Math.round(v * 10) / 10;

// 一张卡的四角包络（含掉出位移 ox/oy）
function quad(a, ox = 0, oy = 0) {
  const ar = a * Math.PI / 180, h = DH * (0.25 + 0.13 * uOf(a)), hw = h / 3;
  const px = HUB.x + R * Math.cos(ar), py = HUB.y - RY * Math.sin(ar) - LIFT;
  const lean = clamp(R * Math.sin(ar) / (RY * Math.cos(ar)), -0.3, 0.3) * h * 0.6;
  const ty = py + oy, by = ty + h, bx = px + lean + ox;
  const topX = xb => VP.x + (xb - VP.x) * (VP.y - ty) / (VP.y - by);
  const P = [{ x: topX(bx - hw), y: ty }, { x: topX(bx + hw), y: ty }, { x: bx - hw, y: by }, { x: bx + hw, y: by }];
  const xs = P.map(p => p.x), ys = P.map(p => p.y);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), h, w: 2 * hw };
}
// 小六面体的占位（照 dial-cube.js：r=clamp(短边×.062,18,34)·cy=H−max(2.2r,36)·顶=cy−1.8r·横向最大到中心两侧 r×√3）
function dial(W, H) {
  const r = clamp(Math.min(W, H) * 0.062, 18, 34), cy = H - Math.max(2.2 * r, 36), e = r * Math.sqrt(3);
  return { r, cy, top: cy - 1.8 * r, y0: cy - 1.8 * r, x0: W / 2 - e, x1: W / 2 + e, y1: cy + e };
}
const D = dial(DW, DH), GAP = 16, FEATHER = 24, MASK = D.top - GAP, SOFT = MASK - FEATHER;
const hit = (q, b) => q.x1 > b.x0 && q.x0 < b.x1 && q.y1 > b.y0 && q.y0 < b.y1;

const rows = [], bad = [];
const ck = (name, ok, info) => { rows.push((ok ? 'OK   ' : 'BAD  ') + name + '  ' + info); if (!ok) bad.push(name); };

// ── 静止时的卡位（某张卡正好在主卡位）──
const slots = [];
for (let j = 4; j >= -3; j--) {
  const a = normA(MAIN + j * STEP), q = quad(a);
  slots.push({ j, a: r1(a), x0: r1(q.x0), x1: r1(q.x1), y0: r1(q.y0), y1: r1(q.y1), h: Math.round(q.h) });
}
const M = quad(MAIN), w = M.w;
const pulled = quad(MAIN, -0.4 * w, -0.05 * DH * 0.27);
const opened = quad(MAIN, -0.4 * w - 10, -0.05 * DH * 0.27 - 40);
const inside = q => q.x0 >= 0 && q.y0 >= 0 && q.x1 <= DW && q.y1 <= DH;

ck('主卡四角都在画内', inside(M), `x ${r1(M.x0)}–${r1(M.x1)}  y ${r1(M.y0)}–${r1(M.y1)}`);
ck('主卡底到领地线 ≥16', M.y1 <= D.top - GAP, `卡底 ${r1(M.y1)}  领地线 ${r1(D.top)}  间隙 ${r1(D.top - M.y1)}`);
ck('掉出的卡四角都在画内·不碰小六面体', inside(pulled) && !hit(pulled, D), `x ${r1(pulled.x0)}–${r1(pulled.x1)}  y ${r1(pulled.y0)}–${r1(pulled.y1)}`);
ck('打开的卡四角都在画内·不碰小六面体', inside(opened) && !hit(opened, D), `x ${r1(opened.x0)}–${r1(opened.x1)}  y ${r1(opened.y0)}–${r1(opened.y1)}`);
const up1 = quad(MAIN + STEP);
ck('主卡上面那张完整在画内', inside(up1), `x ${r1(up1.x0)}–${r1(up1.x1)}  y ${r1(up1.y0)}–${r1(up1.y1)}`);
ck('遮罩线在领地线上方·留足 16', MASK <= D.top - GAP, `遮罩线 ${r1(MASK)}  领地线 ${r1(D.top)}`);
ck('主卡不进遮罩的柔边', M.y1 <= SOFT, `卡底 ${r1(M.y1)}  柔边从 ${r1(SOFT)} 起  余 ${r1(SOFT - M.y1)}px`);
const low1 = quad(MAIN - STEP);
rows.push(`—— 静止时主卡下面那张：卡底 ${r1(low1.y1)}，遮罩线以下 ${r1(low1.y1 - MASK)}px 不画；露出上面 ${Math.round((Math.min(low1.y1, MASK) - low1.y0) / (low1.y1 - low1.y0) * 100)}%`);

// ── 转一圈：不设遮罩的话，卡在什么角度越线、压到本体（留档用）──
let crossLo = 90, crossHi = -90, dialLo = 90, dialHi = -90;
for (let rot = 0; rot < 360; rot += 0.25) for (let k = 0; k < N; k++) {
  const a = normA(TOP - k * STEP + rot); if (a > 45 || a < -110) continue;
  const q = quad(a);
  if (q.y1 > D.top) { crossLo = Math.min(crossLo, a); crossHi = Math.max(crossHi, a); }
  if (hit(q, D))   { dialLo = Math.min(dialLo, a); dialHi = Math.max(dialHi, a); }
}
rows.push(`—— 留档（不设遮罩时）：卡角 ${r1(crossLo)}° 起卡底越线；${r1(dialLo)}° 到 ${r1(dialHi)}° 之间压到本体方框`);

console.log('小六面体：r=' + r1(D.r) + '  领地线 y=' + r1(D.top) + '  本体方框 x ' + r1(D.x0) + '–' + r1(D.x1) + '  y ' + r1(D.y0) + '–' + r1(D.y1));
console.log('遮罩：柔边 y ' + r1(SOFT) + '–' + r1(MASK) + '，' + r1(MASK) + ' 以下不画卡');
console.log('—— 静止卡位（位置·角度·左·右·上·下·高）');
slots.forEach(s => console.log(`  ${String(s.j).padStart(2)}  ${String(s.a).padStart(6)}°  x ${String(s.x0).padStart(6)}–${String(s.x1).padStart(6)}  y ${String(s.y0).padStart(6)}–${String(s.y1).padStart(6)}  高 ${s.h}`));
console.log(rows.join('\n'));
console.log(bad.length ? 'FAILED: ' + bad.join(' · ') : 'ALL OK');
