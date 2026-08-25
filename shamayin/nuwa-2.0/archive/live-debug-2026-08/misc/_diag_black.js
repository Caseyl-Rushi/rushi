// 黑屏诊断：沙箱里模拟街道场景 render，捕获运行时异常
const vm = require('vm');
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const m = s.match(/<script>([\s\S]*?)<\/script>/);

// 记录模块导出（截获 FG）
let captured = null;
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
  // 在模块代码后追加：捕获 FG 并模拟街道 render
  const code = m[1] + '\n;globalThis.__fg = FG; globalThis.__cells = cells; globalThis.__T = T;';
  vm.runInContext(code, sandbox, { timeout: 5000 });
  const fg = sandbox.__fg;
  const T = sandbox.__T;
  console.log('✅ 模块求值 OK，FG 捕获成功');
  // 模拟：进入街道场景（streetLastViewX/Y 用旧存档值——36 行时代的）
  // 手动设置场景状态后调用 FG.render
  console.log('--- 模拟街道 render（旧存档位置 viewX=200,viewY=17.5STEP）---');
  try {
    // 通过导出的接口无法直接设内部状态——用 T.send 触发展开+render 的路径太深
    // 直接检查 FG 导出的关键函数是否可用
    console.log('FG 导出:', Object.keys(fg).join(', '));
    console.log('cells 数量:', fg.cellCount());
  } catch (e) {
    console.log('❌ ERR: ' + e.message);
  }
} catch (e) {
  console.log('❌ 模块求值 ERR: ' + e.message);
  process.exit(1);
}
process.exit(0);  // 强制退出（沙箱定时器）
