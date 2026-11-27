// 仿真: dialArm/dialTurn(2026-11-27 方向修订版·画面跟手), 验证全部挡位与回程
function makeSim() {
  let viewFace = 0, dialFrom = 0, dialTgt = -1;
  const arm = () => { if (viewFace < 4) dialFrom = viewFace; dialTgt = viewFace; };
  const turn = (dir) => {   // 与 box.html dialTurn 同步(画面跟手修订版)
    const ring = [0, 1, 2, 3], i = ring.indexOf(dialTgt);
    if (dialTgt === 4) { if (dir === -2) dialTgt = dialFrom; return; }
    if (dialTgt === 5) { if (dir === 2) dialTgt = dialFrom; return; }
    if (dir === -1) dialTgt = ring[(i + 3) % 4];
    else if (dir === 1) dialTgt = ring[(i + 1) % 4];
    else if (dir === -2) dialTgt = 5;
    else if (dir === 2) dialTgt = 4;
  };
  const release = () => { if (dialTgt !== viewFace) viewFace = dialTgt; };
  return { get: () => ({ viewFace, dialFrom, dialTgt }), arm, turn, release };
}
const ok = (label, got, want) => console.log(label + ':', got === want ? 'OK(' + got + ')' : 'FAIL(got ' + got + ' want ' + want + ')');
// ① 下拨进时间海·上拨回来路
let s = makeSim(); s.arm(); s.turn(2); s.release(); ok('下拨→时间海', s.get().viewFace, 4);
s.arm(); s.turn(-2); s.release(); ok('时间海上拔回来路', s.get().viewFace, 0);
// ② 上拨进如实·下拨回来路
s = makeSim(); s.arm(); s.turn(-2); s.release(); ok('上拨→如实', s.get().viewFace, 5);
s.arm(); s.turn(2); s.release(); ok('如实下拔回来路', s.get().viewFace, 0);
// ③ 左拨走一圈(0→3→2→1→0)·右拨反向
s = makeSim();
for (const want of [3, 2, 1, 0]) { s.arm(); s.turn(-1); s.release(); if (s.get().viewFace !== want) { ok('左拨环', s.get().viewFace, want); break; } if (want === 0) console.log('左拨环 0→3→2→1→0: OK'); }
s = makeSim(); s.arm(); s.turn(1); s.release(); ok('右拨 0→1', s.get().viewFace, 1);
// ④ 顶面左右扳无效(定本: 顶底只回来路)
s = makeSim(); s.arm(); s.turn(2); s.release(); s.arm(); s.turn(-1); s.turn(1);
ok('顶面左右扳仍停顶', s.get().dialTgt, 4);
