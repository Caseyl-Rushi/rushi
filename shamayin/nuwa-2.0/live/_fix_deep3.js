const fs = require('fs');
let d = fs.readFileSync('_deepcheck3.js', 'utf8');
const oldRe = String.raw`/(\b([A-Za-z_$][\w$]*)\s*(?=[:,]|\(|{))/g`;
// 直接替换整行
const oldLine = "  for (const m of seg.matchAll(/\\b([A-Za-z_$][\\w$]*)\\s*(?=[:,]|\\(|{)/g)) keys.add(m[1]);";
const newLine = "  for (const m of seg.matchAll(/\\b([A-Za-z_$][\\w$]*)\\s*(?=[:,]|\\(|\\{|})/g)) keys.add(m[1]);";
if (d.includes(oldLine)) {
  d = d.replace(oldLine, newLine);
  fs.writeFileSync('_deepcheck3.js', d);
  console.log('正则已修复');
} else {
  console.log('NOT FOUND - 当前内容:');
  const i = d.indexOf('for (const m of seg.matchAll');
  console.log(JSON.stringify(d.substring(i, i + 110)));
}
