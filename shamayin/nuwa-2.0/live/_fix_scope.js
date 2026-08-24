const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// 1. 从 S 模块删除
const old1 = `  const STREET_LEADING_MARGIN = 4;  // 画卷右侧留白格数（卷首说明区——将来放说明内容，现在是呼吸边占位）
`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, '');

// 2. 顶层定义（script 开头）
const old2 = `<script>
var _ldStart=Date.now();`;
const new2 = `<script>
const STREET_LEADING_MARGIN = 4;  // 画卷右侧留白格数（卷首说明区）——顶层定义：阵元与浮光共用
var _ldStart=Date.now();`;
if (!s.includes(old2)) { console.log('FAIL 2'); process.exit(1); }
s = s.replace(old2, new2);

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('作用域修复 OK');
