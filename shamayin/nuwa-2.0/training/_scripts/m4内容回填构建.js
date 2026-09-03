// M4 构建脚本：把 world.json + components/manifest.json 注入模板 → 最终页面
// 用法: node training/_scripts/M4内容回填构建.js
// 输出: live/双形态地图-M4内容回填.html（内嵌数据，file:// 直开可用）
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../../');   // nuwa-2.0/
const WS = path.resolve(__dirname, '../../../../');  // 工作区根(模板暂存处)
const tplPath = path.join(WS, '.openclaw/tmp/m4-template.html');
const tpl = fs.readFileSync(tplPath, 'utf8');

function readNoBOM(p) {           // PowerShell 历史坑: 剥 BOM 再 JSON.parse
  let t = fs.readFileSync(p, 'utf8');
  if (t.charCodeAt(0) === 0xFEFF) t = t.slice(1);
  return JSON.parse(t);
}
const world = readNoBOM(path.join(ROOT, 'live/assets/world.json'));
const manifest = readNoBOM(path.join(ROOT, 'live/assets/components/manifest.json'));

// 注入前先 JSON.stringify 校验一遍(数据合法性)
const worldStr = JSON.stringify(world);
const manifestStr = JSON.stringify(manifest);

let out = tpl.replace('/*__WORLD_JSON__*/', () => worldStr)
             .replace('/*__COMP_MANIFEST__*/', () => manifestStr);

// 自检 1: 占位符已清零
if (out.includes('__WORLD_JSON__') || out.includes('__COMP_MANIFEST__')) {
  console.error('[FAIL] 占位符残留'); process.exit(1);
}
// 自检 2: 内嵌数据可被重新解析
JSON.parse(out.match(/id="world-json">([\s\S]*?)<\/script>/)[1]);
JSON.parse(out.match(/id="comp-manifest-json">([\s\S]*?)<\/script>/)[1]);

const outPath = path.join(ROOT, 'live/双形态地图-M4内容回填.html');
fs.writeFileSync(outPath, out);
console.log('[OK] 已生成', outPath, (out.length / 1024).toFixed(1) + 'KB');
console.log('[OK] world: 河' + world.river.lengthKm + 'km / 区块' + world.zones.length + ' / 金点' + world.nodes.length);
console.log('[OK] manifest: 贴图' + Object.keys(manifest).length + '张');
