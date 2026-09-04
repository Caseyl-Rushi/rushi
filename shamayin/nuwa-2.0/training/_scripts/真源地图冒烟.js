// 真源地图无头冒烟: 桩 DOM/canvas 跑主脚本, 验证执行+绘制量
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '../../live/真源地图.html'), 'utf8');
const geo = html.match(/id="geodata">([\s\S]*?)<\/script>/)[1];
const wj = html.match(/id="world-json">([\s\S]*?)<\/script>/)[1];
const main = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).pop();

const counts = {};
const ctx = new Proxy({}, { get(t, p) { if (!(p in counts)) counts[p] = 0; return (...a) => { counts[p]++; }; }, set() { return true; } });
const els = {};
const el = id => {
  if (!els[id]) {
    els[id] = { textContent: '', classList: { add() {}, remove() {}, toggle() {} }, style: {} };
    if (id === 'geodata') els[id].textContent = geo;
    if (id === 'world-json') els[id].textContent = wj;
  }
  return els[id];
};
const cvStub = "const cv = { width: 2048, height: 919, addEventListener() {}, getBoundingClientRect: () => ({left:0,top:0,width:2048,height:919}), toDataURL: () => '' };";
try {
  const patched = main.replace("const cv = document.getElementById('c'), ctx = cv.getContext('2d');", cvStub + 'const ctx = CTX;');
  new Function('document', 'CTX', patched)({ getElementById: el, createElement: () => ({}) }, ctx);
  const ops = (counts.fill || 0) + (counts.stroke || 0) + (counts.fillRect || 0);
  console.log('执行无异常 ✓  绘制操作:', ops, ' fill:', counts.fill, ' stroke:', counts.stroke, ' fillText:', counts.fillText, ' arc:', counts.arc);
  if (ops > 300) console.log('冒烟通过 ✓'); else { console.log('冒烟失败 ✗ 绘制过少'); process.exit(1); }
} catch (e) { console.log('冒烟失败 ✗:', e.message); process.exit(1); }
