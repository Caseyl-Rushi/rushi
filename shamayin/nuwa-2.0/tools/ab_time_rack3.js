// 判决性对照（12-16）：rack3 探针在 dpr2.5 下超时——是改码改慢了，还是环境？
// 同机、同时刻、同一探针：旧版（git HEAD 的 faces-rack.js）与新版各跑一遍，量墙钟、看判定。临时对照页用完即收。
// 用法：node tools/ab_time_rack3.js [虚拟预算ms，默认 150000]
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..'), REPO = path.resolve(ROOT, '..', '..');
const PY = 'A:\\AutoClaw2\\resources\\vendor\\python\\python.exe', PEEK = path.join(ROOT, 'web', 'tools', 'regress_peek.py');
const OLD_JS = path.join(ROOT, 'web', 'probe', 'old-rack-1216.js'), OLD_HTML = path.join(ROOT, 'web', 'probe', 'box-old-1216.html'), OLD_P3 = path.join(ROOT, 'web', 'probe', 'probe-rack3-old-1216.html');
const budget = process.argv[2] || '150000';
(function makeOld() {   /* 旧版对照页（同 ab_rack_phone.js 的做法）＋一份指向它的 rack3 探针副本 */
  fs.writeFileSync(OLD_JS, cp.execFileSync('git', ['-C', REPO, 'show', 'HEAD:shamayin/nuwa-2.0/web/js/faces-rack.js']));
  let html = fs.readFileSync(path.join(ROOT, 'web', 'box.html'), 'utf8');
  html = html.replace(/<head(\s[^>]*)?>/i, m => m + '\r\n<base href="../">');
  html = html.replace('<script src="js/faces-rack.js"></script>', '<script src="probe/old-rack-1216.js"></script>');
  fs.writeFileSync(OLD_HTML, html);
  const p3 = fs.readFileSync(path.join(ROOT, 'web', 'probe', 'probe-rack3-1214.html'), 'utf8');
  const src = "F.src = '../box.html?spin=0&idb=0&cb=' + Date.now();";
  if (p3.split(src).length !== 2) { console.log('rack3 探针的加载行不是唯一锚，中止'); process.exit(2); }
  fs.writeFileSync(OLD_P3, p3.replace(src, "F.src = 'box-old-1216.html?spin=0&idb=0&cb=' + Date.now();"));
  console.log('对照页就绪（旧版 js ' + fs.statSync(OLD_JS).size + ' 字节）');
})();
function run(label, page) {
  const t0 = Date.now();
  let out = '';
  try { out = cp.execFileSync(PY, [PEEK, 'probe/' + page + '?w=390&h=844&fz=40', '2.5', budget, '8001'], { cwd: ROOT, encoding: 'utf8', timeout: +budget / 1000 * 1000 + 120000, stdio: ['ignore', 'pipe', 'pipe'] }); }
  catch (e) { out = (e.stdout || '') + (e.stderr || '') + '\n[异常] ' + String(e.message).slice(0, 200); }
  const sec = ((Date.now() - t0) / 1000).toFixed(0);
  const lines = out.split(/\r?\n/).filter(l => /verdict|fatal|caught|stage|stdout|退出码|异常/.test(l)).map(l => l.length > 420 ? l.slice(0, 420) + ' …' : l);
  console.log('—— ' + label + '：墙钟 ' + sec + ' 秒\n' + lines.join('\n'));
  return +sec;
}
try {
  const o = run('旧版（git HEAD）', 'probe-rack3-old-1216.html');
  const n = run('新版（工作区）', 'probe-rack3-1214.html');
  console.log('结论：旧 ' + o + ' 秒 · 新 ' + n + ' 秒 · 差 ' + (n - o) + ' 秒');
} finally {
  [OLD_JS, OLD_HTML, OLD_P3].forEach(p => { try { if (fs.existsSync(p)) fs.unlinkSync(p); } catch (e) { console.log('临时文件没收回：' + p); } });
  console.log('临时对照页已收走：' + [OLD_JS, OLD_HTML, OLD_P3].every(p => !fs.existsSync(p)));
}
