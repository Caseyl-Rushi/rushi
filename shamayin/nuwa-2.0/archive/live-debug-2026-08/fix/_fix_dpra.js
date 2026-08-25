const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const old1 = `      const dprA = window.devicePixelRatio || 1;
`;
if (s.includes(old1)) {
  s = s.replace(old1, '');
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('dprA 清理 OK');
} else {
  // 尝试无换行变体
  const old2 = 'const dprA = window.devicePixelRatio || 1;\n';
  if (s.includes(old2)) {
    s = s.replace(old2, '');
    fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
    console.log('dprA 清理 OK (v2)');
  } else {
    console.log('NOT FOUND');
  }
}
