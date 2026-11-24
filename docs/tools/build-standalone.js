/* build-standalone.js — 把 box.html + 全部 js 依赖内联成单文件(box-standalone.html)
   用途: 真机测试拷单个文件到 Android 设备(file:// 可跑全部功能·含星图)
   运行: node tools/build-standalone.js  (在 web/ 目录下) */
const fs = require('fs');
const path = require('path');
const root = __dirname + '/..';
let html = fs.readFileSync(path.join(root, 'box.html'), 'utf8');
/* 匹配 <script src="js/xxx.js"></script> 并内联 */
const re = /<script src="js\/([A-Za-z0-9\-_.]+)"><\/script>/g;
let count = 0;
html = html.replace(re, (m, name) => {
  const p = path.join(root, 'js', name);
  if (!fs.existsSync(p)) throw new Error('missing ' + p);
  const code = fs.readFileSync(p, 'utf8');
  if (code.includes('</script')) throw new Error(name + ' 内含 </script 需人工处理');
  count++;
  return '<script>\n/* === 内联自 js/' + name + ' (build-standalone) === */\n' + code + '\n</script>';
});
html = html.replace('<title>六面体 · 骨架</title>', '<title>六面体 · 真机单文件版</title>');
const out = path.join(root, 'box-standalone.html');
fs.writeFileSync(out, html);
console.log('内联脚本数:', count, ' 输出:', out, ' 大小:', (fs.statSync(out).size / 1024).toFixed(0) + 'KB');
