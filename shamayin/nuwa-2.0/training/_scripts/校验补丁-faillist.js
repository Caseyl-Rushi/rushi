// 给校验脚本埋 failList(补丁文件, 避开 PowerShell 转义)
const fs = require('fs');
const path = require('path');
const p = path.resolve(__dirname, 'godot正式项目校验.js');
let s = fs.readFileSync(p, 'utf8');
if (!s.includes('failList')) {
  s = s.replace('let pass = 0, fail = 0;', 'let pass = 0, fail = 0;\nconst failList = [];');
  s = s.replace("} else { fail++; console.log('  ✗ '", "} else { fail++; failList.push(n); console.log('  ✗ '");
  s = s.replace("process.exit(fail ? 1 : 0);", "require('fs').writeFileSync(__dirname + '/_fails.json', JSON.stringify(failList));\nprocess.exit(fail ? 1 : 0);");
  fs.writeFileSync(p, s);
  console.log('[OK] failList 埋点完成');
} else {
  console.log('[跳过] 已埋点');
}
