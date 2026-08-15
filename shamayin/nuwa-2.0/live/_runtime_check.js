// 运行时引用验证：完整沙箱（含 location）
const vm = require('vm');
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const m = s.match(/<script>([\s\S]*?)<\/script>/);
const sandbox = {
  window: { devicePixelRatio: 1, location: { search: '' }, dispatchEvent: () => {}, addEventListener: () => {} },
  location: { search: '' },
  cv: { width: 1280, height: 720, getContext: () => ({ measureText: () => ({ width: 10 }) }) },
  document: { getElementById: () => null, addEventListener: () => {}, body: { classList: { add: () => {} } } },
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
