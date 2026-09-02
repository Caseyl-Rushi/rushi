// 从 Casey 宽度剖面生成分段宽度方案：两个水库（椭圆）+ 山区细 + 市区宽
const fs = require('fs');
const prof = JSON.parse(fs.readFileSync('A:/如是AI/.openclaw/tmp/casey-河宽剖面.json', 'utf8')); // 2400 系
// 剖面字段: {y, cx, w, bw}
// 找宽度峰（w > 60 = 水库候选），其余行做平滑分段宽度
const peaks = [];
let cur = null;
for (const row of prof) {
  if (row.w > 60) { if (!cur) cur = { y0: row.y, y1: row.y, cx: [], w: [] }; cur.y1 = row.y; cur.cx.push(row.cx); cur.w.push(row.w); }
  else if (cur) { peaks.push(cur); cur = null; }
}
if (cur) peaks.push(cur);
console.log('宽度峰（水库候选）:', peaks.length, '个');
const S = 3600 / 2400; // 到 3600 画布系
const reservoirs = peaks.map(p => ({
  cy: (p.y0 + p.y1) / 2 * S,
  cx: p.cx.reduce((a, b) => a + b, 0) / p.cx.length * S,
  rx: Math.max(...p.w) / 2 * S * 0.75,      // 半宽（鼓包宽度的 3/4，椭圆化）
  ry: Math.max(12, (p.y1 - p.y0) / 2 * S * 1.2), // 半高
}));
reservoirs.forEach((r, i) => console.log('  水库' + (i + 1), 'cx' + Math.round(r.cx), 'cy' + Math.round(r.cy), 'rx' + Math.round(r.rx), 'ry' + Math.round(r.ry)));

// 非峰行的宽度（3600 系，上限截断防误触）：分段取中位
const segs = [];
for (const row of prof) {
  if (row.w > 60) { segs.push({ y: row.y, w: null }); continue; } // 水库段标记
  segs.push({ y: row.y, w: Math.min(24, Math.max(8, row.w * S)) }); // 2400→3600 换算，8-24px 范围
}
// 生成"每 y 的河宽"映射（3600 系 y）
const widthMap = {};
for (const s of segs) if (s.w) widthMap[Math.round(s.y * S)] = s.w;
fs.writeFileSync('A:/如是AI/.openclaw/tmp/河宽方案.json', JSON.stringify({ reservoirs, widthMap }));
console.log('河宽方案已存：水库', reservoirs.length, '个 + 变宽映射', Object.keys(widthMap).length, '行');
// 打印关键段宽度概览
const ys = Object.keys(widthMap).map(Number).sort((a, b) => a - b);
console.log('北段(y' + ys[0] + '-' + ys[Math.floor(ys.length*0.25)] + ')宽度样例:', [0,0.1,0.2].map(k => widthMap[ys[Math.floor(ys.length*k)]]).join(','));
console.log('市区段(y' + ys[Math.floor(ys.length*0.4)] + '-' + ys[Math.floor(ys.length*0.7)] + ')宽度样例:', [0.4,0.5,0.6].map(k => widthMap[ys[Math.floor(ys.length*k)]]).join(','));
console.log('南段(y' + ys[Math.floor(ys.length*0.8)] + '-' + ys[ys.length-1] + ')宽度样例:', [0.8,0.9,0.99].map(k => widthMap[ys[Math.floor(ys.length*k)]]).join(','));
