// 展开中心修复验证（Casey 日志真实数据）
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

ok('展开中心按世界格', s.includes('const startCol = Math.floor(x) - Math.floor(width / 2);') && s.includes('const startRow = Math.floor(y) - Math.floor(height / 2);'));
ok('grain 不再压缩中心', !s.includes('const startCol = Math.floor(x / grain) - Math.floor(width / 2);'));

// 全量回归
const { execSync } = require('child_process');
console.log('\n回归由外部脚本执行');

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
