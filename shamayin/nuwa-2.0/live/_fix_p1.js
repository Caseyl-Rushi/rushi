const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const oldText = `      if (p.channel === 'npc.dialogue' && p.type === 'response') {
        // 女娲已按连接度组装对话 → 转发浮光渲染 + 通知呼吸回填完整对话
        T.send({ type: 'event', from: '丹元', to: '浮光', channel: 'render.dialogue', payload: { quote: p.payload.quote, npc: p.payload.npc, style: p.payload.style, connection: pendingConnection, replace: p.payload.replace || false } });
        T.send({ type: 'event', from: '丹元', to: '呼吸', channel: 'memory.update', payload: { npcId: p.payload.npc?.id, fullText: p.payload.quote } });
        pendingConnection = null;
        return;
      }`;
const newText = `      if (p.channel === 'npc.dialogue' && p.type === 'response') {
        // 女娲已按连接度组装对话 → 转发浮光渲染 + 通知呼吸回填完整对话
        // 冬藏：发言发布延迟（空气凝固）——热量越低，话越晚到，20-39 区间延迟 1.5~2.5s
        const heatNow = (BR && BR.getHeat) ? BR.getHeat() : 60;
        let dDelay = 0;
        if (heatNow >= 20 && heatNow < 40) dDelay = 1500 + (40 - heatNow) * 50;
        const fwd = () => {
          T.send({ type: 'event', from: '丹元', to: '浮光', channel: 'render.dialogue', payload: { quote: p.payload.quote, npc: p.payload.npc, style: p.payload.style, connection: pendingConnection, replace: p.payload.replace || false } });
          T.send({ type: 'event', from: '丹元', to: '呼吸', channel: 'memory.update', payload: { npcId: p.payload.npc?.id, fullText: p.payload.quote } });
          pendingConnection = null;
        };
        if (dDelay) setTimeout(fwd, dDelay); else fwd();
        return;
      }`;
if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('冬藏发布延迟 added');
} else {
  console.log('NOT FOUND');
}
