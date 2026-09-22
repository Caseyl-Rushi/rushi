/* ═══════════════════════════════════════════════════════════
   engine-time.js — 时间系统 v1(v0.15) · 真实时空驱动
   真实时钟 → 三个光参数(心象卡 13/17/19/21 直译):
     --ambient    房间明度(1=白昼 → 0.1=深夜)   ——时辰墨纱只暗墙面
     --wall-light 契约壁文字亮度(天暗字亮如星光)
     --night      夜色深度(终端月白荧光/面板辉光随之增强)
   调试钉定: hash 含 time=HH:MM (如 #terminal&time=21:30)
   纯 CSS 变量驱动, 每 60s 更新一次——增量极小, 如自然渐变。
   ═══════════════════════════════════════════════════════════ */
(function () {
  const m = location.hash.match(/time=(\d{1,2}):?(\d{2})/);
  const fixedHour = m ? (parseInt(m[1], 10) + parseInt(m[2], 10) / 60) % 24 : null;

  // 断点: [小时, ambient, wallLight, night] ——晨透光/午透支/暮交接/夜银河/午夜呼吸
  const KF = [
    [5.0, 0.50, 0.15, 0.50],   // 晨: 透光初起
    [7.0, 0.92, 0.00, 0.08],   // 上午
    [11.0, 1.00, 0.00, 0.00],  // 午: 光透支(峰值)
    [15.0, 1.00, 0.00, 0.00],  // 午后
    [17.5, 0.78, 0.10, 0.10],  // 下午末
    [19.5, 0.32, 0.62, 0.55],  // 暮: 光的交接
    [22.5, 0.16, 0.90, 0.85],  // 夜: 银河屋
    [24.0, 0.10, 1.00, 1.00],  // 午夜: 呼吸与邀请
    [29.0, 0.50, 0.15, 0.50]   // 次日 5:00(环形闭合, 供插值)
  ];

  function interp(h) {
    if (h < 5) h += 24;                       // 午夜后 0-5 点接在 24+ 段
    for (let i = 0; i < KF.length - 1; i++) {
      const a = KF[i], b = KF[i + 1];
      if (h >= a[0] && h <= b[0]) {
        if (b[0] === a[0]) return [b[1], b[2], b[3]];
        const t = (h - a[0]) / (b[0] - a[0]);
        return [
          a[1] + (b[1] - a[1]) * t,
          a[2] + (b[2] - a[2]) * t,
          a[3] + (b[3] - a[3]) * t
        ];
      }
    }
    return [1, 0, 0];
  }

  function hourNow() {
    const d = new Date();
    return d.getHours() + d.getMinutes() / 60;
  }

  function apply() {
    // 光栅保护(9-22 夜间卡顿修复配套): 墨纱变量更新会重绘大墙/全屏——
    // 转盒中(room 视角/过渡)或街上滑卷时推迟到下一轮, 避免撞上交互;
    // 环境光步进本来就极小, 推迟一步无感
    if (window.RSBox && (RSBox.mode === 'room' || RSBox.busy)) return;
    if (window.RSStreet && RSStreet.isOpen()) return;
    const h = fixedHour !== null ? fixedHour : hourNow();
    const v = interp(h);
    const r = document.documentElement.style;
    r.setProperty('--ambient', v[0].toFixed(3));
    r.setProperty('--wall-light', v[1].toFixed(3));
    r.setProperty('--night', v[2].toFixed(3));
  }

  apply();
  setInterval(apply, 60000);

  window.RSTime = { apply: apply, hour: function () { return fixedHour !== null ? fixedHour : hourNow(); } };
})();
