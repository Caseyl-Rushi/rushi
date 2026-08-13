const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
const kws = ['冬藏', '截取', 'delay', 'setTimeout', '寂灭', 'updateClimateLayer', '氛围'];
for (let i = 0; i < lines.length; i++) {
  const l = lines[i];
  for (const k of kws) {
    if (l.includes(k)) {
      console.log((i + 1) + ' [' + k + '] ' + l.trim().substring(0, 110));
      break;
    }
  }
}
