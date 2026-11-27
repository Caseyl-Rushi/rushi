// 仿真: 复刻 dialArm/dialTurn 逻辑(与 box.html 同步), 验证 bug 与修复
function makeSim(fixed) {
  let viewFace = 0, dialFrom = 0, dialTgt = -1;
  const arm = () => { if (!fixed) dialFrom = viewFace; else if (viewFace < 4) dialFrom = viewFace; dialTgt = viewFace; };
  const turn = (dir) => {
    const ring = [0, 1, 2, 3], i = ring.indexOf(dialTgt);
    if (dialTgt === 4) { if (dir === 2) dialTgt = dialFrom; return; }
    if (dialTgt === 5) { if (dir === -2) dialTgt = dialFrom; return; }
    if (dir === -1) dialTgt = ring[(i + 1) % 4];
    else if (dir === 1) dialTgt = ring[(i + 3) % 4];
    else if (dir === -2) dialTgt = 4;
    else if (dir === 2) dialTgt = 5;
  };
  const release = () => { if (dialTgt !== viewFace) viewFace = dialTgt; };  // dialStep 推进
  return { get: () => ({ viewFace, dialFrom, dialTgt }), arm, turn, release };
}
function scenario(sim, label) {
  // 契约壁(0) armed → 上扳进时间海 → 松手 → 再 armed → 往回扳(下) → 松手
  sim.arm(); sim.turn(-2); sim.release(); const onTop = sim.get().viewFace;
  sim.arm(); sim.turn(2); sim.release(); const back = sim.get().viewFace;
  console.log(label, '| 进时间海:', onTop === 4 ? 'OK' : 'FAIL', '| 回侧面:', back === 0 ? 'OK(回' + back + ')' : 'FAIL(停在' + back + ')');
}
scenario(makeSim(false), '旧逻辑');
scenario(makeSim(true),  '新逻辑');
// 补充: 底面(如实·5)同路 + 顶/底左右扳应无效(定本: 顶底只回来路)
const s3 = makeSim(true);
s3.arm(); s3.turn(2); s3.release(); const onBot = s3.get().viewFace;          // 0→下→5
s3.arm(); s3.turn(-1); s3.arm(); s3.turn(-2); s3.release();                   // 左扳(无效)→重新armed→上扳回来路
console.log('进如实:', onBot === 5 ? 'OK' : 'FAIL', '| 如实回侧面:', s3.get().viewFace === 0 ? 'OK(回0)' : 'FAIL(停在' + s3.get().viewFace + ')');
