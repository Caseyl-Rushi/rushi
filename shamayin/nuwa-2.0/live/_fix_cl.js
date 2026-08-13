const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const oldText = "return { init, timeStr, dayStr, now: () => ({ yy, season: SEASON_NAMES[season], dd, hh, mm }) };";
const newText = "return { init, timeStr, dayStr, getTick, now: () => ({ yy, season: SEASON_NAMES[season], dd, hh, mm }) };";
if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('CL.getTick exported');
} else {
  console.log('NOT FOUND');
}
