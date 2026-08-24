const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// ZOOM_MAX/ZOOM_MIN
const m = s.match(/ZOOM_MAX\s*=\s*[^;,]+/g);
console.log('ZOOM_MAX:', m ? m.join(' | ') : '未找到');
const m2 = s.match(/ZOOM_MIN\s*=\s*[^;,]+/g);
console.log('ZOOM_MIN:', m2 ? m2.join(' | ') : '未找到');
// SCENE_ZOOM_STREET
const m3 = s.match(/SCENE_ZOOM_STREET\s*=\s*[^;,]+/g);
console.log('SCENE_ZOOM_STREET:', m3 ? m3.join(' | ') : '未找到');
// getCellAtView
const i = s.indexOf('function getCellAtView');
console.log('\n=== getCellAtView ===\n' + s.substring(i, i + 400));
