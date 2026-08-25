const fs = require('fs');
// 1. module_test：BR 截到 </script>
let m = fs.readFileSync('_module_test.js', 'utf8');
m = m.replace(`  const nexts = mods.map(([_, mk]) => { const i = s.indexOf(mk, start + marker.length); return i < 0 ? s.length : i; });`,
  `  const nexts = mods.map(([_, mk]) => { const i = s.indexOf(mk, start + marker.length); return i < 0 ? s.length : i; });
  const htmlEnd = s.indexOf('</script>', start);
  const end = Math.min(...nexts, htmlEnd);`);
m = m.replace(`  const end = Math.min(...nexts);\n  const code = s.substring(start, end);`,
  `  const code = s.substring(start, end);`);
fs.writeFileSync('_module_test.js', m);

// 2. zoomat_test：断言更新（方法存在，非简写）
let z = fs.readFileSync('_zoomat_test.js', 'utf8');
z = z.replace("ok('zoomAt 导出', s.includes('zoomAt,'));",
  "ok('zoomAt 方法在对象中', s.includes('zoomAt: function(dir, ax, ay)'));");
fs.writeFileSync('_zoomat_test.js', z);
console.log('tests fixed');
