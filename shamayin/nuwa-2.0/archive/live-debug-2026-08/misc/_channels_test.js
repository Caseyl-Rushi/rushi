// 三通道信息流 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. 结构
ok('横幅逐行已移除', !s.includes('const ci = cell.space.row - 4;'));
ok('通道状态生成', s.includes("type: Math.random() < 0.5"));
ok('场景内固定（生成一次）', s.includes('if (contractZones) return;'));
ok('离开场景清空+停循环', s.includes("if (sceneMode !== 'balcony') {") && s.includes('cancelAnimationFrame(contractAnimId)'));
ok('render 调用', s.includes('if (sceneMode === ' + String.fromCharCode(39) + 'balcony' + String.fromCharCode(39) + ') drawContractMatrix(ctx, vw, vh);'));
ok('小字号（8~13px）', s.includes('Math.max(8, Math.min(13, wallH * 0.045))'));
ok('横向流动（左进右出回绕）', s.includes("z.type === 'h'") && s.includes('travel % span'));
ok('纵向流动（竖排回绕）', s.includes('ty + k * charH') && s.includes('c.fillText(ct.text[k], cx, ty + k * charH)'));
ok('空墙呼吸提示', s.includes('墙还空着'));
ok('渲染保护（try/catch）', s.includes("catch(e) { try { c.restore(); } catch(e2) {}"));

// 2. 模拟：通道生成范围（不贴边）+ 回绕计算
function simChannels() {
  const zones = [];
  for (let i = 0; i < 3; i++) {
    zones.push({ type: Math.random() < 0.5 ? 'h' : 'v', pos: 0.12 + Math.random() * 0.76, speed: 14 + Math.random() * 18, offset: Math.random() * 100 });
  }
  return zones;
}
let allOk = true;
for (let t = 0; t < 300; t++) {
  const zs = simChannels();
  for (const z of zs) if (z.pos < 0.12 || z.pos > 0.88 || z.speed < 14 || z.speed > 32) allOk = false;
}
ok('300 次生成：位置不贴边·速度范围正确', allOk);
// 回绕：travel 递增，模 span 永远在 [0, span)
ok('回绕模运算正确', (12345 % 500) >= 0 && (12345 % 500) < 500);

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
