// 轨道A构建脚本 v4: GLB 二进制内嵌贴图(釜底抽薪版)
// 变更史: v1 内嵌GLB→v2 修定义顺序→v3 运行时resolveURL拦截(在r128 GLTFLoader里不生效, Casey实测fetch仍外联)
// v4: 构建时改写 GLB 的 JSON chunk——images[].uri 直接换成 data URI, 模型自带贴图, 零外部引用, 不依赖任何运行时技巧
// 产物: live/轨道A-浏览器街角.html —— 双击即开, 零网络依赖
// 用法: node training/_scripts/轨道A构建.js
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../../');
const KD = path.join(ROOT, 'training/_data/kenney-city');

// ── GLB 二进制改写: 把外部贴图引用换成内嵌 data URI ──
// GLB 结构: 12B头(magic/version/totalLen) + chunk0(JSON) + chunk1(BIN)
// JSON chunk 改长后需重算两处长度并重铺整个文件; JSON 尾部用空格(0x20)补齐到4字节对齐
function embedTextures(glbBuf, uriMap) {
  if (glbBuf.readUInt32LE(0) !== 0x46546C67) throw new Error('非 GLB(magic 错误)');
  const version = glbBuf.readUInt32LE(4);
  if (version !== 2) throw new Error('GLB 版本≠2: ' + version);
  const jsonLen = glbBuf.readUInt32LE(12);
  const jsonType = glbBuf.readUInt32LE(16);          // 0x4E4F534A = 'JSON'
  if (jsonType !== 0x4E4F534A) throw new Error('chunk0 非 JSON');
  const jsonStr = glbBuf.slice(20, 20 + jsonLen).toString('utf8');
  const g = JSON.parse(jsonStr);
  let changed = false;
  if (g.images) {
    for (const img of g.images) {
      if (img.uri) {
        const base = img.uri.split('/').pop();       // 'Textures/colormap.png' → 'colormap.png'
        if (uriMap[base]) { img.uri = uriMap[base]; changed = true; }
      }
    }
  }
  if (!changed) return glbBuf;                        // 无外部引用, 原样返回
  let newJson = Buffer.from(JSON.stringify(g), 'utf8');
  while (newJson.length % 4 !== 0) newJson = Buffer.concat([newJson, Buffer.from(' ')]);
  const binStart = 20 + jsonLen;
  const binLen = glbBuf.readUInt32LE(binStart);
  const binType = glbBuf.readUInt32LE(binStart + 4);  // 'BIN\0'(按原值复用)
  const binData = glbBuf.slice(binStart + 8, binStart + 8 + binLen);
  const total = 12 + 8 + newJson.length + 8 + binData.length;
  const out = Buffer.alloc(total);
  out.writeUInt32LE(0x46546C67, 0);
  out.writeUInt32LE(2, 4);
  out.writeUInt32LE(total, 8);
  out.writeUInt32LE(newJson.length, 12);
  out.writeUInt32LE(0x4E4F534A, 16);
  newJson.copy(out, 20);
  const binOff = 20 + newJson.length;
  out.writeUInt32LE(binData.length, binOff);
  out.writeUInt32LE(binType, binOff + 4);
  binData.copy(out, binOff + 8);
  return out;
}

// ── 1. 资产: Kenney 共用色表 → data URI → 改写进每个 GLB ──
const PICKS = [
  'building-a.glb', 'building-b.glb', 'building-c.glb', 'building-d.glb',
  'low-detail-building-a.glb', 'low-detail-building-b.glb', 'low-detail-building-c.glb',
  'detail-awning.glb', 'detail-awning-wide.glb', 'detail-parasol-a.glb', 'detail-parasol-b.glb'
];
const colormapB64 = fs.readFileSync(path.join(KD, 'Models/GLB format/Textures/colormap.png')).toString('base64');
const uriMap = { 'colormap.png': 'data:image/png;base64,' + colormapB64 };
const assets = {};
for (const p of PICKS) {
  const raw = fs.readFileSync(path.join(KD, p));
  const patched = embedTextures(raw, uriMap);
  assets[p] = 'data:model/gltf-binary;base64,' + patched.toString('base64');
}
// 自检: 改写后的 GLB 内部不再有外部贴图引用
for (const p of PICKS) {
  const buf = Buffer.from(assets[p].split(',')[1], 'base64');
  const jLen = buf.readUInt32LE(12);
  const j = JSON.parse(buf.slice(20, 20 + jLen).toString('utf8'));
  const uris = (j.images || []).map(i => i.uri);
  if (!uris.every(u => u.startsWith('data:'))) { console.error('[FAIL] ' + p + ' 仍有外部引用: ' + uris); process.exit(1); }
}
console.log('[OK] 11 件 GLB 已内嵌贴图(colormap → data URI, 零外部引用)');

const threeJs = fs.readFileSync(path.join(KD, 'three.min.js'), 'utf8');
const gltfLoader = fs.readFileSync(path.join(KD, 'GLTFLoader.js'), 'utf8');

// ── 2. 页面模板(v4: 无任何运行时拦截, 纯净) ──
const tpl = `<!DOCTYPE html>
<html lang="zh">
<head>
<meta charset="UTF-8">
<title>如是 · 轨道A — 浏览器街角</title>
<style>
* { margin:0; padding:0; box-sizing:border-box; }
html, body { height:100%; overflow:hidden; background:#12100c; font-family:"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif; }
canvas { display:block; }
#hud { position:fixed; top:12px; left:50%; transform:translateX(-50%); background:rgba(14,12,8,.82); color:#c9b98a; border:1px solid #3a3220; border-radius:20px; padding:6px 18px; font-size:12px; letter-spacing:1px; pointer-events:none; z-index:10; }
#tip { position:fixed; bottom:16px; left:50%; transform:translateX(-50%); color:#7a6f55; font-size:11px; letter-spacing:2px; pointer-events:none; z-index:10; }
</style>
</head>
<body>
<div id="hud">如是 · 轨道A · 浏览器街角(Kenney CC0)</div>
<div id="tip">拖动旋转 · 滚轮缩放 · 底色与灯效随真实时间 · ?ts=3600 看一天</div>
<script>/*__THREE__*/</script>
<script>/*__GLTFLOADER__*/</script>
<script id="assets" type="application/json">/*__ASSETS__*/</script>
<script>
// ═══════════════════════════════════════════
// 轨道A · 浏览器街角 v4 —— 与 Godot 试炼场对照的另一个引擎样本
// 同一问题: "3D 资产+光照, 有没有那个感觉?"
// 同一套昼夜: 心象卡09(真实时间 → 底色+灯效)
// v4: 贴图已在构建时写进 GLB 内部(data URI), file:// 下零外部请求
// ═══════════════════════════════════════════
const ASSETS = JSON.parse(document.getElementById('assets').textContent);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 200);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

// ── 昼夜(心象卡09): 与 Godot 试炼场同一条曲线 ──
const SKY = [
  [0.0,  [0.05,0.05,0.09], 0.00],
  [5.0,  [0.10,0.08,0.12], 0.05],
  [6.5,  [0.85,0.55,0.35], 0.35],
  [9.0,  [0.65,0.75,0.85], 0.90],
  [12.0, [0.72,0.80,0.88], 1.00],
  [16.5, [0.75,0.70,0.60], 0.85],
  [18.5, [0.90,0.55,0.30], 0.40],
  [20.0, [0.15,0.10,0.15], 0.08],
  [24.0, [0.05,0.05,0.09], 0.00],
];
const urlTs = new URLSearchParams(location.search).get('ts');
const timeScale = urlTs ? parseFloat(urlTs) : 1.0;   // 默认真实时间
let worldTime = new Date().getHours() / 24 + new Date().getMinutes() / 1440;

// ── 灯光组: 太阳(平行光) + 环境(半球光) + 两盏街灯 ──
const sun = new THREE.DirectionalLight(0xffffff, 1);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
scene.add(sun);
const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.6);
scene.add(hemi);
const lampLights = [];
for (const lp of [[2.2, 2.7, 1.4], [-5.5, 2.7, -2.0]]) {
  const l = new THREE.PointLight(0xffcc88, 0, 9, 2);
  l.position.set(lp[0], lp[1], lp[2]);
  scene.add(l); lampLights.push(l);
}

// ── 地面(暖灰街面, 与两轨同色族) ──
const ground = new THREE.Mesh(
  new THREE.BoxGeometry(30, 0.2, 30),
  new THREE.MeshStandardMaterial({ color: 0x6b6152, roughness: 0.95 })
);
ground.position.y = -0.1;
ground.receiveShadow = true;
scene.add(ground);

// ── base64 → ArrayBuffer(先定义后使用——v2 黑屏教训) ──
THREE.Utils = THREE.Utils || {};
THREE.Utils.base64ToArrayBuffer = function(b64) {
  const bin = atob(b64), len = bin.length, buf = new Uint8Array(len);
  for (let i = 0; i < len; i++) buf[i] = bin.charCodeAt(i);
  return buf.buffer;
};

// ── GLB 资产装载与摆位(贴图已内嵌, 无外部请求) ──
const loader = new THREE.GLTFLoader();
const LAYOUT = [
  // [资产名, x, z, 旋转°, (可选)缩放]
  ['building-a.glb',          -4.5, -4.2,  0],
  ['building-b.glb',          -1.2, -4.4,  4],
  ['building-c.glb',           2.1, -4.2, -3],
  ['building-d.glb',           5.6, -4.5,  6],
  ['low-detail-building-a.glb',-6.8,  1.8, 12],
  ['low-detail-building-b.glb', 7.4,  1.2, -8],
  ['low-detail-building-c.glb', 3.9,  2.6, 30],
  ['detail-awning.glb',        -1.2, -2.2,  0, 1.4],
  ['detail-awning-wide.glb',    2.1, -2.2,  0, 1.4],
  ['detail-parasol-a.glb',      0.8,  2.2,  0, 1.2],
  ['detail-parasol-b.glb',     -3.6,  2.4, 20, 1.2],
];
let loaded = 0;
for (const [name, x, z, ry, sc] of LAYOUT) {
  loader.parse(THREE.Utils.base64ToArrayBuffer(ASSETS[name].split(',')[1]), '', (gltf) => {
    const obj = gltf.scene;
    obj.position.set(x, 0, z);
    obj.rotation.y = ry * Math.PI / 180;
    if (sc) obj.scale.setScalar(sc);
    obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(obj);
    loaded++;
    if (loaded === LAYOUT.length) console.log('[A] ' + loaded + ' 件全部就位');
  }, (e) => console.warn('[A] 装载失败', name, e));
}

// ── 昼夜应用(与 Godot 同款逻辑: 底色+灯效) ──
function applyDaylight() {
  const h = worldTime * 24;
  let i = 0;
  while (i < SKY.length - 1 && h > SKY[i + 1][0]) i++;
  const k0 = SKY[i], k1 = SKY[Math.min(i + 1, SKY.length - 1)];
  const t = Math.min(1, Math.max(0, (h - k0[0]) / Math.max(k1[0] - k0[0], 1e-4)));
  const sky = [0,1,2].map(c => k0[1][c] + (k1[1][c] - k0[1][c]) * t);
  const energy = k0[2] + (k1[2] - k0[2]) * t;
  renderer.setClearColor(new THREE.Color(sky[0], sky[1], sky[2]));
  hemi.color.setRGB(sky[0]*0.5+0.5, sky[1]*0.5+0.5, sky[2]*0.5+0.5);
  hemi.intensity = 0.25 + energy * 0.55;
  const ang = (h - 6) / 12 * Math.PI;
  sun.position.set(Math.cos(ang) * 20, Math.sin(ang) * 18 + 2, 8);
  sun.intensity = Math.max(0, energy) * 1.2;
  sun.color.setRGB(1, 0.92 - (1-energy)*0.3, 0.8 - (1-energy)*0.45);
  const on = Math.max(0, Math.min(1, (0.08 - energy) / 0.08));
  for (const l of lampLights) l.intensity = on * 1.8;
}

// ── 轨道相机(拖拽旋转/滚轮缩放) ──
let dist = 14, yaw = 0.6, pitch = 0.38, dragging = false, lx = 0, ly = 0;
addEventListener('pointerdown', e => { dragging = true; lx = e.clientX; ly = e.clientY; });
addEventListener('pointerup', () => dragging = false);
addEventListener('pointermove', e => {
  if (!dragging) return;
  yaw -= (e.clientX - lx) * 0.005;
  pitch = Math.min(1.35, Math.max(0.08, pitch + (e.clientY - ly) * 0.005));
  lx = e.clientX; ly = e.clientY;
});
addEventListener('wheel', e => { dist = Math.min(34, Math.max(4, dist + e.deltaY * 0.02)); }, { passive: true });
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// ── 主循环 ──
const clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  worldTime = (worldTime + clock.getDelta() * timeScale / 86400) % 1;
  applyDaylight();
  camera.position.set(
    dist * Math.cos(pitch) * Math.sin(yaw),
    dist * Math.sin(pitch),
    dist * Math.cos(pitch) * Math.cos(yaw)
  );
  camera.lookAt(0, 1.2, 0);
  renderer.render(scene, camera);
}
loop();
console.log('[A] 轨道A街角v4就绪: ' + LAYOUT.length + ' 件 Kenney CC0(贴图内嵌), 时间=' + (timeScale === 1 ? '真实' : 'x' + timeScale));
</script>
</body>
</html>`;

// ── 3. 注入(函数替换防 $ 冲突) + 校验 ──
let out = tpl.replace('/*__THREE__*/', () => threeJs)
             .replace('/*__GLTFLOADER__*/', () => gltfLoader)
             .replace('/*__ASSETS__*/', () => JSON.stringify(assets));
if (/\/\*__THREE__\*\/|\/\*__GLTFLOADER__\*\/|\/\*__ASSETS__\*\//.test(out)) { console.error('[FAIL] 占位符残留'); process.exit(1); }
const scripts = [...out.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
new Function(scripts[scripts.length - 1]);
const outPath = path.join(ROOT, 'live/轨道A-浏览器街角.html');
fs.writeFileSync(outPath, out);
console.log('[OK] 已生成 ' + outPath + ' (' + (out.length / 1024 / 1024).toFixed(2) + 'MB)');
