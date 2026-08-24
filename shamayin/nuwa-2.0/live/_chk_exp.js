const fs = require('fs');
let v = fs.readFileSync('_camv2_test.js', 'utf8');
// 看 expectMin/expectMax 定义（旧公式）
const i = v.indexOf('const expectMin');
console.log(v.substring(i - 200, i + 200));
