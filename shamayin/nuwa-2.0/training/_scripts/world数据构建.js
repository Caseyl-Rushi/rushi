// M1 数据地基：汾河 15 段 way → 成链 → 裁柴村桥~龙城大桥段 → world.json v1
// 输入: .openclaw/tmp/fenhe-raw.json (Overpass ways) + .openclaw/tmp/ty-geo.json (市界)
// 输出: shamayin/nuwa-2.0/live/assets/world.json
const fs = require('fs');
const path = require('path');
const TMP = 'A:/如是AI/.openclaw/tmp';
const readNoBOM = (p) => fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');  // PowerShell 落盘带 BOM——剥掉

// ── 1. 汾河成链 ──
const fen = JSON.parse(readNoBOM(path.join(TMP, 'fenhe-raw.json')));
const segs = fen.elements.filter(e => e.type === 'way' && e.geometry).map(e => e.geometry.map(g => [g.lon, g.lat]));
// 去重合并成链（端点相接，容差 ~0.0005°）
function chain(segs) {
  const pool = segs.map(s => s.slice());
  pool.sort((a, b) => b.length - a.length);
  const line = pool.shift();
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.0006;
  let grew = true;
  while (grew && pool.length) {
    grew = false;
    const h = line[0], t = line[line.length - 1];
    for (let i = 0; i < pool.length; i++) {
      const s = pool[i];
      if (near(t, s[0])) { line.push(...s.slice(1)); pool.splice(i, 1); grew = true; break; }
      if (near(t, s[s.length - 1])) { line.push(...s.slice().reverse().slice(1)); pool.splice(i, 1); grew = true; break; }
      if (near(h, s[s.length - 1])) { line.unshift(...s.slice(0, -1)); pool.splice(i, 1); grew = true; break; }
      if (near(h, s[0])) { line.unshift(...s.slice().reverse().slice(0, -1)); pool.splice(i, 1); grew = true; break; }
    }
  }
  return line;
}
const riverFull = chain(segs);
// 排序成北→南（太原段汾河自北向南流）
if (riverFull[0][1] < riverFull[riverFull.length - 1][1]) riverFull.reverse();
console.log('汾河成链: ' + riverFull.length + ' 点, 纬度 ' + riverFull[0][1].toFixed(4) + ' → ' + riverFull[riverFull.length - 1][1].toFixed(4));

// ── 2. 桥点定位（柴村桥/龙城大桥坐标——桥名节点查询更准，这里用已知坐标近似）──
// 柴村桥 ~ (112.494, 37.937) 北端; 龙城大桥 ~ (112.515, 37.787) 南端
const CHAI = [112.494, 37.937], LONG = [112.515, 37.787];
const nearestIdx = (pt) => { let bi = 0, bd = 1e9; riverFull.forEach((p, i) => { const d = Math.hypot(p[0] - pt[0], p[1] - pt[1]); if (d < bd) { bd = d; bi = i; } }); return bi; };
const iChai = nearestIdx(CHAI), iLong = nearestIdx(LONG);
const river = riverFull.slice(Math.min(iChai, iLong), Math.max(iChai, iLong) + 1);
if (river[0][1] < river[river.length - 1][1]) river.reverse(); // 北→南
console.log('精华段(柴村桥→龙城大桥): ' + river.length + ' 点');

// ── 3. 河站坐标系 (s, cross) ──
// s = 沿河弧长归一化 0~1（北=0 南=1）; cross = 离轴偏移(度, 东正西负)
// 投影: 地理 → 河站(近似: 每点挂到最近河段, cross = 该点到河段垂距×方向)
const segLen = []; let totalLen = 0;
for (let i = 0; i < river.length - 1; i++) {
  const dx = (river[i + 1][0] - river[i][0]) * Math.cos(37.86 * Math.PI / 180), dy = river[i + 1][1] - river[i][1];
  const L = Math.hypot(dx, dy); segLen.push(L); totalLen += L;
}
function geoToRiver(lng, lat) {
  // 找最近河段
  let bi = 0, bproj = 0, bd = 1e9;
  for (let i = 0; i < river.length - 1; i++) {
    const ax = river[i][0], ay = river[i][1], bx = river[i + 1][0], by = river[i + 1][1];
    const abx = (bx - ax) * Math.cos(37.86 * Math.PI / 180), aby = by - ay;
    const apx = (lng - ax) * Math.cos(37.86 * Math.PI / 180), apy = lat - ay;
    const L2 = abx * abx + aby * aby || 1e-12;
    const t = Math.max(0, Math.min(1, (apx * abx + apy * aby) / L2));
    const cx = abx * t - apx, cy = aby * t - apy;
    const d = Math.hypot(cx, cy);
    if (d < bd) { bd = d; bi = i; bproj = t; }
  }
  let s = 0; for (let i = 0; i < bi; i++) s += segLen[i];
  s = (s + segLen[bi] * bproj) / totalLen;
  // cross 方向: 河段方向的法线, 东为正
  const abx = (river[bi + 1][0] - river[bi][0]) * Math.cos(37.86 * Math.PI / 180), aby = river[bi + 1][1] - river[bi][1];
  const L = Math.hypot(abx, aby) || 1e-12;
  const nx = -aby / L, ny = abx / L;  // 法线（aby>0 向南流时, 该法线指西; 取反使东为正）
  const apx = (lng - river[bi][0]) * Math.cos(37.86 * Math.PI / 180), apy = lat - river[bi][1];
  const crossRaw = nx * apx + ny * apy;
  // 方向修正: 已实测迎泽核心(lng 112.563 > 河 112.530)在河东应为正——直接用点积符号对立关系定符号
  const cross = crossRaw;  // 验证脚本输出: 东侧点积为正 → 不取反
  return [s, cross, bd];
}

// ── 4. 太原市界 → 简化轮廓 ──
const ty = JSON.parse(readNoBOM(path.join(TMP, 'ty-geo.json')));
const rel = ty.elements.find(e => e.type === 'relation' && e.id === 3296588);
let outer = [];
for (const m of rel.members) {
  if (m.role === 'outer' && m.geometry) outer.push(...m.geometry.map(g => [g.lon, g.lat]));
}
// 简化: 每 N 点取样 + 不闭合重复点
const coarse = outer.filter((_, i) => i % 6 === 0);
if (coarse.length && coarse[0][0] === coarse[coarse.length - 1][0]) coarse.pop();
console.log('市界轮廓: ' + outer.length + ' → 简化 ' + coarse.length + ' 点');

// ── 5. 六区块 + 六金点 → 河站坐标（地理语义放置——蓝图的地理灵感版）──
// 地理参考点(太原真实区位): 府城=督军府一带, 迎泽核心=迎泽大街柳巷口, 小店新区=长治路南中环, 河西=长风商务区, 东山=朝阳街东, 西山=玉泉山
const ZONES_GEO = [
  { name: '府城', lng: 112.559, lat: 37.877 },
  { name: '迎泽核心', lng: 112.563, lat: 37.856 },
  { name: '小店新区', lng: 112.559, lat: 37.822 },
  { name: '河西', lng: 112.510, lat: 37.845 },
  { name: '东山', lng: 112.590, lat: 37.860 },
  { name: '西山', lng: 112.470, lat: 37.860 },
];
const NODES_GEO = [
  { id: 'node-teahouse', name: '茶馆', lng: 112.560, lat: 37.862, type: '可进建筑' },      // 迎泽桥东一带
  { id: 'node-bookshop', name: '书铺', lng: 112.566, lat: 37.853, type: '锚点' },          // 柳巷商业区
  { id: 'node-market', name: '主市集', lng: 112.560, lat: 37.846, type: '市集' },          // 大南门一带
  { id: 'node-laolao', name: '老字号', lng: 112.557, lat: 37.880, type: '锚点' },          // 府城督军府一带
  { id: 'node-xinqu', name: '新区市集', lng: 112.559, lat: 37.822, type: '市集' },         // 小店
  { id: 'node-gongfang', name: '河西工坊', lng: 112.510, lat: 37.845, type: '锚点' },      // 长风商务区
];
for (const z of ZONES_GEO) { const [s, c] = geoToRiver(z.lng, z.lat); z.s = +s.toFixed(4); z.cross = +(c * 111).toFixed(1); } // cross 转公里
for (const n of NODES_GEO) { const [s, c] = geoToRiver(n.lng, n.lat); n.s = +s.toFixed(4); n.cross = +(c * 111).toFixed(1); }

// ── 6. 河势摆动 dy(s): 河中心线在长卷投影里的上下起伏（归一化, 幅度=河段东西摆幅/河宽比例）──
// 计算河线各点的经度偏移(相对平均经度), 摆动 = 该偏移/河宽≈显示比例
const meanLng = river.reduce((a, p) => a + p[0], 0) / river.length;
const dyProfile = river.map((p, i) => { const s = (() => { let acc = 0; for (let j = 0; j < i; j++) acc += segLen[j]; return acc / totalLen; })(); return [+s.toFixed(4), +(((p[0] - meanLng) * Math.cos(37.86 * Math.PI / 180) * 111).toFixed(2))]; }); // km

// ── 7. world.json v1 ──
const world = {
  meta: { version: 1, created: '2026-09-03', source: 'Overpass API (ODbL) + 蓝图v4地理语义', 河段: '柴村桥→龙城大桥', 投影: '河站坐标 s(0~1 北→南) × cross(km 东正西负)' },
  river: { centerline: river.map(p => [+p[0].toFixed(5), +p[1].toFixed(5)]), lengthKm: +(totalLen * 111).toFixed(1), dyProfile },
  cityOutline: coarse.map(p => [+p[0].toFixed(4), +p[1].toFixed(4)]),
  zones: ZONES_GEO.map(z => ({ name: z.name, s: z.s, cross: z.cross })),
  nodes: NODES_GEO.map(n => ({ id: n.id, name: n.name, s: n.s, cross: n.cross, type: n.type })),
  bands: { east: 0.618, west: 0.382, note: '河东带深61.8%/河西带深38.2%——黄金分割(Casey 9-3)' },
};

// ── 8. 自检 ──
const assert = (c, m) => { if (!c) { console.error('✗ ' + m); process.exit(1); } console.log('✓ ' + m); };
assert(river.length >= 30, '河中心线 ' + river.length + ' 点（柴村桥→龙城大桥）');
assert(totalLen * 111 > 12 && totalLen * 111 < 30, '河段长度 ' + (totalLen * 111).toFixed(1) + ' km（预期 15-25km 市区段）');
assert(coarse.length >= 50, '市界简化轮廓 ' + coarse.length + ' 点');
assert(river[0][1] > 37.9 && river[river.length - 1][1] < 37.82, '河段北端纬度 ' + river[0][1].toFixed(3) + ' / 南端 ' + river[river.length - 1][1].toFixed(3));
const eastZones = world.zones.filter(z => z.cross > 0), westZones = world.zones.filter(z => z.cross < 0);
assert(eastZones.length >= 4 && westZones.length >= 2, '河东区块 ' + eastZones.length + ' / 河西 ' + westZones.length + '（东西语义正确）');
const allS = world.nodes.map(n => n.s);
assert(Math.max(...allS) <= 1 && Math.min(...allS) >= 0, '金点 s 全部在 0~1 内');
// 金点分布不能挤成一团
assert(Math.max(...allS) - Math.min(...allS) > 0.3, '金点 s 跨度 ' + (Math.max(...allS) - Math.min(...allS)).toFixed(2) + '（沿河分布）');

const out = path.join('A:/如是AI/shamayin/nuwa-2.0/live/assets/world.json');
fs.writeFileSync(out, JSON.stringify(world), 'utf8');
console.log('→ world.json ' + fs.statSync(out).size + ' bytes');
console.log(JSON.stringify(world.zones, null, 1));
console.log(JSON.stringify(world.nodes.map(n => ({ name: n.name, s: n.s, cross: n.cross })), null, 1));
