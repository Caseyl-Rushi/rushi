// 轨道A无头冒烟 v4: 结构 + 声明顺序 + 桩环境真执行 + 昼夜逻辑 + **GLB内部零外部引用**
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '../../live/轨道A-浏览器街角.html'), 'utf8');
let pass = 0, fail = 0;
const chk = (n, c, d) => { if (c) { pass++; console.log('  ✓ ' + n + (d ? ' — ' + d : '')); } else { fail++; console.log('  ✗ ' + n + (d ? ' — ' + d : '')); } };

// 1. 结构(同 v1)
console.log('== 1. 文件结构 ==');
chk('three.js 库内嵌', html.includes('REVISION') && html.includes('WebGLRenderer'));
chk('GLTFLoader 内嵌', html.includes('GLTFLoader'));
const assetsMatch = html.match(/id="assets" type="application\/json">([\s\S]*?)<\/script>/);
const assets = assetsMatch ? JSON.parse(assetsMatch[1]) : {};
chk('11 个 GLB 且 magic=glTF 且**内部贴图全 data URI**', (() => {
  const keys = Object.keys(assets).filter(k => !k.startsWith('__'));
  if (keys.length !== 11) return false;
  for (const k of keys) {
    const buf = Buffer.from(assets[k].split(',')[1], 'base64');
    if (!(buf[0] === 0x67 && buf[1] === 0x6C && buf[2] === 0x54 && buf[3] === 0x46)) return false;
    const jLen = buf.readUInt32LE(12);
    const g = JSON.parse(buf.slice(20, 20 + jLen).toString('utf8'));
    const uris = (g.images || []).map(i => i.uri || '');
    if (!uris.every(u => u.startsWith('data:'))) return false;
  }
  return true;
})(), 'v4 核心: 模型自带贴图, file:// 零外部请求');

// 2. 主脚本: 语法 + 声明顺序审计(本次黑屏的根因类型)
console.log('== 2. 主脚本(语法+顺序) ==');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const main = scripts[scripts.length - 1];
chk('语法(new Function)', (() => { try { new Function(main); return true; } catch (e) { return false; } })());
const defAt = main.indexOf('THREE.Utils.base64ToArrayBuffer = function');
const useAt = main.indexOf('loader.parse(');
chk('base64 函数定义先于使用(黑屏根因类型)', defAt > -1 && defAt < useAt, '定义@' + defAt + ' 使用@' + useAt);

// 3. 主脚本真实执行(桩环境跑到 loop 被调用前)
console.log('== 3. 无头执行(桩环境) ==');
{
  const calls = { parse: 0, add: 0, render: 0 };
  // 桩 THREE: 只提供主脚本用到的类
  function V3(x, y, z) { this.set = () => this; this.x = x || 0; }
  const mesh = { position: { set() {} }, rotation: { y: 0 }, scale: { setScalar() {} }, traverse() {}, castShadow: false, receiveShadow: false };
  const THREE = {
    Scene: function() { this.add = () => { calls.add++; }; },
    PerspectiveCamera: function() { this.aspect = 1; this.updateProjectionMatrix = () => {}; this.position = new V3(); this.lookAt = () => {}; },
    WebGLRenderer: function() { this.setSize = () => {}; this.setPixelRatio = () => {}; this.shadowMap = {}; this.setClearColor = () => {}; this.render = () => { calls.render++; }; this.domElement = {}; },
    Color: function() { this.setRGB = () => {}; },
    DirectionalLight: function() { this.castShadow = false; this.shadow = { mapSize: { set() {} } }; this.position = new V3(); this.color = { setRGB() {} }; },
    HemisphereLight: function() { this.color = { setRGB() {} }; },
    PointLight: function() { this.position = new V3(); },
    Mesh: function() { return mesh; },
    BoxGeometry: function() {},
    MeshStandardMaterial: function() {},
    Clock: function() { this.getDelta = () => 0.016; },
    GLTFLoader: function() { this.parse = (buf, s, ok, err) => { calls.parse++;
        ok({ scene: mesh }); }; },
    LoadingManager: function() { this.resolveURL = u => u; this.setURLModifier = () => {}; },
    LoaderUtils: {},
    Utils: {}
  };
  const el = () => ({ textContent: '', appendChild() {}, style: {} });
  const els = {};
  const doc = { getElementById: id => { if (!els[id]) { els[id] = el(); if (id === 'assets') els[id].textContent = JSON.stringify(assets); } return els[id]; }, body: { appendChild() {} }, createElement: () => ({}) };
  const win = { innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, addEventListener() {} };
  try {
    const patched = main.replace('document.body.appendChild(renderer.domElement);', '')
                         .replace('new URLSearchParams(location.search)', 'new URLSearchParams("")');
    new Function('THREE', 'document', 'window', 'location', 'addEventListener', 'requestAnimationFrame', 'innerWidth', 'innerHeight', 'devicePixelRatio', 'console', patched)
      (THREE, doc, win, { search: '' }, win.addEventListener, () => {}, 1280, 720, 1, console);
    chk('执行无异常(跑到 loop 注册前)', true);
    chk('GLTFLoader.parse 被调用 11 次', calls.parse === 11, '实际 ' + calls.parse);
    chk('场景 add 次数≥16(地面+3灯组+11资产回调)', calls.add >= 16, '实际 ' + calls.add);
  } catch (e) {
    chk('执行无异常', false, e.message);
  }
}

// 4. 昼夜逻辑(同 v1 关键三点)
console.log('== 4. 昼夜逻辑 ==');
const SKY = eval(main.match(/const SKY = (\[[\s\S]*?\]);/)[1]);
function interp(h) {
  let i = 0;
  while (i < SKY.length - 1 && h > SKY[i + 1][0]) i++;
  const k0 = SKY[i], k1 = SKY[Math.min(i + 1, SKY.length - 1)];
  const t = Math.min(1, Math.max(0, (h - k0[0]) / Math.max(k1[0] - k0[0], 1e-4)));
  return k0[2] + (k1[2] - k0[2]) * t;
}
chk('正午≈1.0 / 午夜=0 / 20:12<0.08', Math.abs(interp(12) - 1) < 0.01 && interp(0) === 0 && interp(20.2) < 0.08);

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
