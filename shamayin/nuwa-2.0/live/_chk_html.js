const fs = require('fs');
const h = fs.readFileSync('../docs/相机视口方案-2026-08-15.html', 'utf8');
const i = h.indexOf('碰边回弹');
console.log(JSON.stringify(h.substring(i - 80, i + 160)));
