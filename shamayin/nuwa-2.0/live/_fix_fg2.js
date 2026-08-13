const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8');

// Find the section header before const P
const marker = '// ═══════════════════════════════════════════\n// 皮肤 · 输入接口';
const replacement = '})();\n\n// ═══════════════════════════════════════════\n// 皮肤 · 输入接口';

if (s.includes(marker)) {
  s = s.replace(marker, replacement);
  fs.writeFileSync('integrated.html', s);
  console.log(s.includes('})();\n\n// ═══') ? 'OK' : 'FAIL');
} else {
  console.log('Marker not found');
}
