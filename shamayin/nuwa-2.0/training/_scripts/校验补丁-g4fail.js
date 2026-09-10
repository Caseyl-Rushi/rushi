// 给 g4v3审查.js 埋 failNames(补丁文件方式, 避开 PowerShell 转义地狱)
const fs = require('fs');
const path = require('path');
const p = path.resolve(__dirname, 'g4v3审查.js');
let s = fs.readFileSync(p, 'utf8');
if (!s.includes('failNames')) {
  s = s.replace(
    "let pass = 0, fail = 0;",
    "let pass = 0, fail = 0;\nconst failNames = [];"
  );
  s = s.replace(
    "} else { fail++; console.log('  ✗ '",
    "} else { fail++; failNames.push(n); console.log('  ✗ '"
  );
  s = s.replace(
    "process.exit(fail ? 1 : 0);",
    "fs.writeFileSync(__dirname + '/_g4fails.json', JSON.stringify({ pass: pass, fail: fail, names: failNames }));\nprocess.exit(fail ? 1 : 0);"
  );
  fs.writeFileSync(p, s);
  console.log('[OK] 埋点完成');
} else {
  console.log('[跳过]');
}
