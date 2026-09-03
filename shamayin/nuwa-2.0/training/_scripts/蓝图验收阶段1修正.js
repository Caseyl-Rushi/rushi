// 阶段1修正版静态校验：语法/内嵌JSON/声明唯一性/引用顺序/调用存在
const s = require('fs').readFileSync('live/integrated.html', 'utf8');
let fail = 0;
// 1) 主 script 语法
const m = s.match(/<script>([\s\S]*?)<\/script>/);
try { new Function(m[1]); console.log('OK script syntax'); }
catch (e) { console.error('FAIL script: ' + e.message); fail = 1; }
// 2) 内嵌蓝图 JSON 可解析
const jm = s.match(/<script type="application\/json" id="blueprint-json">([\s\S]*?)<\/script>/);
if (!jm) { console.error('FAIL: embedded blueprint tag missing'); fail = 1; }
else try {
  const bp = JSON.parse(jm[1]);
  console.log('OK embedded blueprint JSON: zones=' + bp.zones.length + ' nodes=' + bp.nodes.length + ' roads=' + bp.roads.length);
} catch (e) { console.error('FAIL embedded json: ' + e.message); fail = 1; }
// 3) BP_TABLE 声明唯一且在顶层（<script> 开始后、任何 function 定义前）
const decls = (s.match(/let BP_TABLE/g) || []).length;
console.log((decls === 1 ? 'OK' : 'FAIL') + ' BP_TABLE declared ' + decls + ' time(s)');
if (decls !== 1) fail = 1;
// 4) 声明在 fbTerrainFor / terrainFor 之前
const di = s.indexOf('let BP_TABLE'), fi = s.indexOf('function fbTerrainFor'), ti = s.indexOf('function terrainFor');
console.log(((di > 0 && di < fi && di < ti) ? 'OK' : 'FAIL') + ' decl@' + di + ' before fbTerrainFor@' + fi + ' terrainFor@' + ti);
if (!(di > 0 && di < fi && di < ti)) fail = 1;
// 5) loadBlueprint 调用存在
const invoked = s.includes('loadBlueprint();');
console.log((invoked ? 'OK' : 'FAIL') + ' loadBlueprint() invoked');
if (!invoked) fail = 1;
// 6) 烘焙逻辑一致性：顶层 bakeBlueprint 与验收脚本同构（抽查关键行存在）
for (const key of ['bpPointInPoly', 'bakeBlueprint', 'BP_TERRAIN_BY_ZONE', "location.protocol === 'file:'"]) {
  const ok = s.includes(key);
  console.log((ok ? 'OK' : 'FAIL') + ' contains: ' + key);
  if (!ok) fail = 1;
}
process.exit(fail);
