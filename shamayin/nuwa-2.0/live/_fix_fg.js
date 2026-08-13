const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8');
const marker = '══════════════════';
const idx = s.lastIndexOf(marker);
if (idx > 0) {
  const afterMarker = s.indexOf('\n', idx + marker.length) + 1;
  s = s.slice(0, afterMarker) + '\n})();\n\n' + s.slice(afterMarker);
  fs.writeFileSync('integrated.html', s);
  console.log(s.includes('})();\n\nconst P') ? 'OK' : 'FAIL');
} else {
  console.log('Marker not found');
}
