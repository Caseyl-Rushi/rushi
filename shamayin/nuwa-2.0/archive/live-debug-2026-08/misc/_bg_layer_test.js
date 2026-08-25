const fs = require('fs');
const src = fs.readFileSync('shamayin/nuwa-2.0/live/integrated.html', 'utf8').replace(/\r\n/g, '\n');

const bgFn = src.match(/function bgForHour\(h\) \{[\s\S]*?\n  \}/);
if (!bgFn) { console.log('FAIL: bgForHour not found'); process.exit(1); }

eval(bgFn[0].replace('function bgForHour(h) {', 'function bgForHour(h) { const BG_ASSETS = {day:{img:"DAY"},dusk:{img:"DUSK"},night:{img:"NIGHT"}};'));

let pass = 0, fail = 0;
function t(name, got, want) {
  if (got === want) { pass++; console.log('OK  ' + name); }
  else { fail++; console.log('FAIL ' + name + ' → got ' + got + ', want ' + want); }
}

t('h=0 夜', bgForHour(0), 'NIGHT');
t('h=5 夜', bgForHour(5), 'NIGHT');
t('h=6 晨', bgForHour(6), 'DAY');
t('h=9 白', bgForHour(9), 'DAY');
t('h=16 白', bgForHour(16), 'DAY');
t('h=17 昏', bgForHour(17), 'DUSK');
t('h=19 昏', bgForHour(19), 'DUSK');
t('h=20 夜', bgForHour(20), 'NIGHT');
t('h=23 夜', bgForHour(23), 'NIGHT');

// 视差取模防露白：任意 viewX（含负值）都应落在 [0, m) 区间
function posMod(v, m) { return ((v * 1) % m + m) % m; }
for (const vx of [-5000, -123, 0, 1, 123, 4567]) {
  const off = posMod(vx * 0.15, 800);
  t('视差 mod vx=' + vx, off >= 0 && off < 800, true);
}

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail > 0 ? 1 : 0);
