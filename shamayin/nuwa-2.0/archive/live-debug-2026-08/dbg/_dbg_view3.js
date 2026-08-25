const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const dSeg = s.substring(s.indexOf('const D ='), s.indexOf('const N ='));
let i = 0;
while ((i = dSeg.indexOf("channel: 'eaves.interact', payload: { key", i)) >= 0) {
  console.log('=== dSeg@' + i + ' ===');
  console.log(JSON.stringify(dSeg.substring(i - 240, i + 40)));
  i += 30;
}
