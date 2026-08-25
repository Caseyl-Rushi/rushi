const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const oldText = `        if (ep) {
          if (ep.mode === 'view') FG.closeEavesPanel();  // 预览态：直接关闭
          else FG.eavesSetMode('view');                  // 编辑态：退回预览
          return;
        }`;
const newText = `        if (ep) {
          if (ep.mode === 'view') { FG.closeEavesPanel(); FG.blurIme(); }  // 预览态：直接关闭
          else FG.eavesSetMode('view');                  // 编辑态：退回预览
          return;
        }`;
if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('ESC eaves 失焦 OK');
} else {
  console.log('NOT FOUND');
  const i = s.indexOf("if (ep.mode === 'view')");
  console.log(JSON.stringify(s.substring(i - 120, i + 200)));
}
