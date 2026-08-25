const vm = require('vm');
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const m = s.match(/<script>([\s\S]*?)<\/script>/);
// 兜底：任何 ctx 方法调用都返回 no-op（Proxy）
const ctx2d = new Proxy({}, { get: (t, k) => (k === 'measureText' ? () => ({ width: 10 }) : (k === 'createRadialGradient' ? () => ({ addColorStop: () => {} }) : () => {})) });
const fakeEl = () => ({ textContent: '', style: {}, classList: { add: () => {}, remove: () => {}, contains: () => false }, addEventListener: () => {}, appendChild: () => {}, focus: () => {}, blur: () => {}, value: '', clientWidth: 1280, clientHeight: 720, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }), getContext: () => ctx2d });
const sandbox = {
  window: { devicePixelRatio: 1, location: { search: '' }, dispatchEvent: () => {}, addEventListener: () => {} },
  location: { search: '' },
  document: { getElementById: () => fakeEl(), addEventListener: () => {}, body: { classList: { add: () => {}, remove: () => {}, contains: () => false } }, createElement: () => fakeEl() },
  console, Date, Math, JSON, setTimeout, clearTimeout, setInterval, clearInterval,
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  requestAnimationFrame: () => 0, cancelAnimationFrame: () => {},
  T: { register: () => {}, send: () => {}, addFilter: () => {} },
};
try {
  vm.createContext(sandbox);
  vm.runInContext(m[1], sandbox, { timeout: 5000 });
  console.log('✅ 模块求值 OK（无 ReferenceError/TypeError）');
} catch (e) {
  console.log('❌ ERR: ' + e.message);
  process.exit(1);
}
