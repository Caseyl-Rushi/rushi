const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// wheel / pinch / smoothZoom / zoom
const w = s.indexOf("cv.addEventListener('wheel'");
console.log('=== wheel ===');
console.log(s.substring(w - 150, w + 250));
const p = s.indexOf('pinchStart');
const seg = s.substring(p - 100, p + 700);
console.log('=== pinch ===');
console.log(seg.substring(0, 700));
const z = s.indexOf('zoom: function(dir)');
console.log('=== zoom ===');
console.log(s.substring(z, z + 400));
const sm = s.indexOf('function smoothZoom()');
console.log('=== smoothZoom ===');
console.log(s.substring(sm, sm + 800));
