/* ────────────────────────────────────────────────────────────────────────────
   wall-contract.js — 契约壁（面 0 · 一张嘴·低声呐喊）· 2026-12-22 · A1「先搬家后装修」
   本文件 = box.html 内联 `const FaceContractWall = (() => {...})()` 的逐字搬家（零行为变更）。
   对宿主的依赖:
     加载时(本文件在 box.html 内联脚本之前加载)——document + window.RSPAL(palette.js)
       + 全局词法 qs / nowH(box.html 头部「A1 前置供给」块·nowHfine 随行) + RSPHI(layout-phi.js·typeof 守卫);
     调用时(draw / init / bus 回调)——faceNow(box.html 顶层 function)·bus(box.html 词法 const)·window.RSCard。
   导出: window.FaceContractWall(box.html 以 window 取用 + stubFace 降级: 模块 404/语法崩 → 素纸不白屏)。
   注(12-22 验收): 本文件先于 box.html 的天候段加载 → 文件内「缓存先到→立即对齐」那行在开机时休眠(此刻 RS_WX 尚未定义), 由天候 apply() 里的 if(window.__cwSet) 承接; 两种加载序终态相同(实测: 预置「雨」缓存开机, 搬家前后两页哈希一致, 见 tools/a1_accept_20261222.js)。
   探针: web/probe/probe-cw-1222.html(?time=12:00 钉时辰·手推帧钉 t=5000·纸面/hi 层字节哈希与搬家前基线比对)。
   ──────────────────────────────────────────────────────────────────────────── */
(function (root) {
/* face:contract-wall —— 契约壁 v7-search（三星寻点 · 稠密星图 · 夜灯突出）2026-10-16

   机理(16:59 定稿): 三个火炬在黑暗中找散落的点; 找到就点亮;

   全部找到后自然暗下去消失; 再下一轮找新的点。

   22:09 修正: ①点=沿字骨架均匀撒点(64-120/字·自适应)——点的集合即星图, 全亮可辨;

   ②夜里灯提亮(点×1.8·痕×1.5·火炬加亮), 背景保持暗。 */

root.FaceContractWall = (() => {

  const id = 'contract-wall', name = '契约壁';

  const PW = 1024, PH = 1024;

  const paper = document.createElement('canvas'); paper.width = PW; paper.height = PH;

  const g = paper.getContext('2d');

  const mul = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  const smooth01 = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

  const FONT2 = '210px "KaiTi", "楷体", STKaiti, SimSun, serif';



  /* ── 三颗星(火炬): 各自轨迹·各自步速 ── */

function genOrbit(seed) {

    const rng = mul(seed | 0);

    const fx = [], fy = [];

    const nx = 2 + Math.floor(rng() * 2), ny = 2 + Math.floor(rng() * 2);

    for (let k = 0; k < nx; k++) fx.push({ f: (1 + k * (0.95 + rng() * .5)) * (1 + (rng() - .5) * .04), a: 1 / (1 + k * (.9 + rng() * .2)), p: rng() * 6.28 });

    for (let k = 0; k < ny; k++) fy.push({ f: (1 + k * (1.0 + rng() * .45)) * (1 + (rng() - .5) * .04), a: 1 / (1 + k * (.95 + rng() * .2)), p: rng() * 6.28 });

    /* 10-26 Casey: 光轨走满整面墙——旧公式只在中心约 40% 区域游走;

       采样一个长周期的实际范围, 仿射重映射到全墙(6%..94% × 10%..90%), 同种子仍确定 */

    const raw = (u) => {

      let x = 0, y = 0;

      for (const c of fx) x += Math.sin(u * c.f * Math.PI * 2 + c.p) * c.a;

      for (const c of fy) y += Math.sin(u * c.f * Math.PI * 2 + c.p) * c.a;

      return [x, y];

    };

    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;

    for (let i = 0; i <= 4096; i++) {

      const p = raw(i * .05);

      if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0];

      if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1];

    }

    const toPx = (u) => {

      const p = raw(u);

      const vx = (p[0] - minX) / Math.max(1e-6, maxX - minX);

      const vy = (p[1] - minY) / Math.max(1e-6, maxY - minY);

      return [PW * (.06 + .88 * vx), PH * (.10 + .80 * vy)];

    };

    return { toPx: toPx };

  }

  const STARS = [

    { o: genOrbit(20261101), tp: 17000 },

    { o: genOrbit(20261207), tp: 20000 },

    { o: genOrbit(20261313), tp: 23000 },

  ];

  const DS = .03;

  function smoothAt(o, u) {

    const a = o.toPx(u - DS), b = o.toPx(u), c = o.toPx(u + DS);

    return [a[0] * .25 + b[0] * .5 + c[0] * .25, a[1] * .25 + b[1] * .5 + c[1] * .25];

  }



  /* ── 字的星图: 楷体→Zhang-Suen 骨架→最远点采样(均匀·64-120点) ──

     22:09: 点的集合本身就是字(全亮可辨); 不再用"端点/交点≤16"稀疏取样 */

  function skeletonOf(ch) {

    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;

    const c2 = cv.getContext('2d');

    c2.fillStyle = '#000'; c2.fillRect(0, 0, 256, 256);

    c2.fillStyle = '#fff';

    c2.font = FONT2;

    c2.textAlign = 'center'; c2.textBaseline = 'middle';

    c2.fillText(ch, 128, 136);

    const im = c2.getImageData(0, 0, 256, 256).data;

    const S = new Uint8Array(256 * 256);

    let ink = 0;

    for (let i = 0; i < 256 * 256; i++) if (im[i * 4] > 80) { S[i] = 1; ink++; }

    if (ink < 30) return null;

    const at = (x, y) => (x < 0 || y < 0 || x > 255 || y > 255) ? 0 : S[y * 256 + x];

    let changed = true, guard = 0;

    while (changed && guard++ < 24) {

      changed = false;

      for (let step = 0; step < 2; step++) {

        const rm = [];

        for (let y = 1; y < 255; y++) for (let x = 1; x < 255; x++) {

          const i = y * 256 + x; if (!S[i]) continue;

          const p2 = at(x, y - 1), p3 = at(x + 1, y - 1), p4 = at(x + 1, y), p5 = at(x + 1, y + 1),

                p6 = at(x, y + 1), p7 = at(x - 1, y + 1), p8 = at(x - 1, y), p9 = at(x - 1, y - 1);

          const B = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9;

          if (B < 2 || B > 6) continue;

          let A = 0;

          if (p2 === 0 && p3 === 1) A++; if (p3 === 0 && p4 === 1) A++; if (p4 === 0 && p5 === 1) A++; if (p5 === 0 && p6 === 1) A++;

          if (p6 === 0 && p7 === 1) A++; if (p7 === 0 && p8 === 1) A++; if (p8 === 0 && p9 === 1) A++; if (p9 === 0 && p2 === 1) A++;

          if (A !== 1) continue;

          if (step === 0) { if ((p2 * p4 * p6) !== 0 || (p4 * p6 * p8) !== 0) continue; }

          else { if ((p2 * p4 * p8) !== 0 || (p2 * p6 * p8) !== 0) continue; }

          rm.push(i);

        }

        if (rm.length) { changed = true; for (const i of rm) S[i] = 0; }

      }

    }

    /* 骨架像素集 */

    const skel = [];

    for (let y = 1; y < 255; y++) for (let x = 1; x < 255; x++) if (S[y * 256 + x]) skel.push([x, y]);

    if (!skel.length) return null;

    /* 最远点采样(FPS·确定性): N 随字繁简自适应 */

    const N = Math.max(64, Math.min(120, Math.round(skel.length / 14)));

    const dist = new Float64Array(skel.length).fill(1e18);

    const sel = [skel[skel.length >> 1]];

    for (let r = 1; r < N; r++) {

      const last = sel[sel.length - 1];

      let bi = -1, bd = -1;

      for (let q = 0; q < skel.length; q++) {

        if (skel[q] === last) { dist[q] = 0; continue; }

        const dx = skel[q][0] - last[0], dy = skel[q][1] - last[1];

        const d = dx * dx + dy * dy;

        if (d < dist[q]) dist[q] = d;

        if (dist[q] > bd) { bd = dist[q]; bi = q; }

      }

      sel.push(skel[bi]);

    }

    /* 质心化(bbox) */

    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;

    for (const p of sel) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }

    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;

    return { pts: sel.map(p => [p[0] - cx, p[1] - cy]), cx: cx, cy: cy, n: N };

  }

  /* 10-17(审阅②③处置): 字库种子——六字骨架点位在开发机(Windows 楷体)提取后固化;

     运行时不再依赖设备字体(无楷体的系统会退化成黑/宋体→字型与点位漂移), 亦免去首轮提取卡顿(20-50ms/字)。

     新增字流程: ?dbg=1 → __cwDebug.extractAll() → __cwDebug.seedDump() → 贴进这里 */

  const GLYPH_SEED = {"裂":{"pts":[[-81,9],[88,73],[45,-82],[-8,70],[-43,-71],[41,-2],[-88,69],[-23,14],[12,-44],[40,64],[-53,-25],[-49,50],[13,37],[-6,-77],[47,-38],[-21,-37],[43,28],[-52,17],[14,8],[-24,42],[-9,-7],[63,72],[-29,82],[-44,-47],[47,-60],[-68,61],[-56,-4],[23,54],[-34,-21],[-7,33],[-62,-72],[-25,61],[12,-25],[26,-13],[5,-61],[-25,-74],[-5,11],[48,-20],[-69,-28],[27,30],[29,9],[-38,15],[-25,28],[-38,41],[-36,-59],[-68,3],[-45,-13],[-30,-47],[3,63],[-53,-38],[51,70],[75,73],[-19,76],[2,40],[47,-71],[47,-49],[14,48],[-58,56],[-78,66],[-27,-29],[12,-54],[35,-10],[-15,28],[31,59]],"cx":130,"cy":135,"n":64},"钟":{"pts":[[41.5,-14],[-81.5,0],[39.5,86],[-36.5,-85],[-17.5,38],[36.5,-86],[-23.5,-24],[41.5,36],[81.5,-41],[-43.5,9],[11.5,-35],[-58.5,-27],[41.5,-52],[76.5,-7],[-13.5,-54],[14.5,1],[-43.5,-55],[-13.5,0],[-38.5,53],[40.5,61],[41.5,11],[60.5,-43],[-64.5,12],[0.5,28],[-31.5,24],[41.5,-33],[-31.5,-6],[57.5,-5],[11.5,-17],[-68.5,-12],[42.5,-70],[-42.5,-19],[76.5,-24],[30.5,-1],[-50.5,-41],[-28.5,-50],[-38.5,-70],[26.5,-37],[-33.5,39],[-31.5,7],[41.5,49],[40.5,74],[41.5,23],[49.5,-41],[46.5,-4],[71.5,-45],[-13.5,-27],[-8.5,33],[-53.5,11],[-32.5,-21],[-23.5,2],[9.5,-26],[12.5,-8],[66.5,-6],[41.5,-61],[41.5,-24],[41.5,-79],[-63.5,-20],[-74.5,-5],[78.5,-33],[-25.5,42],[-37.5,-49],[41.5,-43],[34.5,-38]],"cx":121.5,"cy":142,"n":64},"光":{"pts":[[-22,2],[84,65],[-85,78],[44,-59],[12,66],[-43,-49],[-46,47],[-2,-78],[24,-15],[-67,-5],[8,27],[48,76],[-2,-41],[57,-16],[85,33],[-2,-15],[-30,26],[23,-43],[-64,64],[-44,-5],[9,5],[7,47],[67,74],[29,75],[-2,-60],[-31,-36],[40,-17],[84,49],[11,-35],[-15,-10],[33,-52],[11,-14],[-2,-28],[-38,36],[-31,-7],[-24,15],[-74,71],[-55,56],[-56,-3],[9,16],[6,-5],[7,37],[8,57],[76,71],[20,72],[58,75],[38,76],[-2,-69],[-2,-51],[-36,-43],[49,-17],[32,-16],[-23,-7],[85,41],[84,57],[17,-39],[-8,-11],[-21,9],[37,-57],[28,-48],[-34,31],[-42,42],[-79,75],[4,-13]],"cx":128,"cy":139,"n":64},"净":{"pts":[[31.5,-3],[-78.5,50],[-71.5,-54],[3.5,84],[3.5,-84],[-31.5,8],[-18.5,-40],[78.5,-7],[11.5,39],[21.5,-47],[-65.5,17],[0.5,3],[44.5,-29],[-14.5,30],[-46.5,-15],[3.5,-24],[41.5,21],[-0.5,-59],[54.5,-6],[11.5,62],[-53.5,-40],[-14.5,74],[11.5,19],[-15.5,-21],[33.5,-62],[25.5,-29],[-55.5,1],[-76.5,32],[-15.5,5],[10.5,-10],[15.5,-61],[26.5,23],[-0.5,27],[43.5,-15],[38.5,8],[-10.5,-51],[-0.5,-72],[15.5,-36],[19.5,-1],[66.5,-8],[9.5,74],[-61.5,-48],[11.5,7],[11.5,50],[41.5,-5],[-24.5,29],[11.5,29],[-4.5,78],[25.5,-56],[12.5,-27],[-60.5,9],[34.5,-31],[-6.5,-23],[-70.5,25],[-24.5,-22],[-78.5,41],[-51.5,-7],[-24.5,-34],[10.5,-1],[-7.5,4],[-23.5,6],[18.5,24],[7.5,-59],[6.5,-17]],"cx":132.5,"cy":135,"n":64},"陪":{"pts":[[27,1],[-79,79],[-80,-58],[7,-79],[-4,70],[-75,10],[80,1],[49,-48],[-24,11],[40,48],[-13,-39],[-48,-21],[-42,-64],[7,37],[-76,45],[18,-42],[-74,-31],[40,-23],[22,67],[53,0],[2,7],[-4,-18],[-12,49],[-48,-43],[22,-65],[-74,-10],[26,34],[-61,-60],[41,66],[-75,28],[-79,62],[-44,-5],[33,-45],[3,-39],[-59,-9],[40,33],[-74,-45],[33,-11],[67,-1],[-11,9],[9,69],[40,1],[15,5],[-5,38],[-50,-32],[-10,60],[-44,-53],[-34,9],[15,-73],[-74,-21],[-75,0],[-52,-62],[-70,-58],[16,35],[-14,40],[38,57],[31,66],[-75,19],[-8,78],[-46,-13],[-78,53],[41,-47],[-5,-38],[-76,36]],"cx":136,"cy":138,"n":64},"慢":{"pts":[[-56,-4.5],[87,82.5],[42,-77.5],[-5,72.5],[25,-0.5],[-65,-82.5],[-57,51.5],[-11,-73.5],[42,71.5],[-15,-18.5],[-10,23.5],[19,-42.5],[59,-21.5],[-56,-44.5],[30,36.5],[-87,13.5],[-81,-24.5],[-33,78.5],[-56,23.5],[15,-75.5],[17,58.5],[1,1.5],[-57,76.5],[40,-53.5],[36,-26.5],[9,-21.5],[49,-0.5],[63,81.5],[14,20.5],[-1,-53.5],[3,41.5],[-20,1.5],[-38,-35.5],[-56,-64.5],[-56,-24.5],[-82,-5.5],[32,18.5],[14,-59.5],[3,-39.5],[-2,-12.5],[-19,76.5],[-29,-19.5],[-56,9.5],[-57,37.5],[21,-14.5],[30,64.5],[28,-78.5],[2,-73.5],[32,-43.5],[25,48.5],[7,66.5],[-59,63.5],[43,-65.5],[48,-27.5],[37,-1.5],[13,1.5],[2,23.5],[75,82.5],[-16,12.5],[-8,37.5],[52,77.5],[54,-11.5],[-22,-9.5],[-5,-64.5],[25,-24.5],[11,48.5]],"cx":129,"cy":138.5,"n":66}};

  /* 依赖: GLYPH_SEED 必须先于 getGlyph 的任何调用完成初始化(本处已置于其上方) */

  const glyphs = {};

  function getGlyph(ch) {

    if (ch in glyphs) return glyphs[ch];

    let r = null;

    if (GLYPH_SEED && ch in GLYPH_SEED) r = GLYPH_SEED[ch];   /* 10-17: 种子优先(跨端一致) */

    else { try { r = skeletonOf(ch); } catch (e) { r = null; } }

    glyphs[ch] = r;

    return r;

  }

  const CHARS = ['裂', '钟', '光', '净', '陪', '慢'];





  /* ── 契约壁 v8 升级口子一览(2026-10-17 落正本; 只列口子·不改行为) ──

     ① 天候真源: setWeather(k)  (k ∈ clear/overcast/rain/snow; 宿主天候系统接进来)

     ② 字库:     CHARS 数组(六字循环) + FONT2 字体名(楷体); 换字/换体只动这两处

     ③ 回合节奏: W_WINDOW(拟合窗) / HOLD(定格) / FADE2(淡出) / AGE_MAX(痕寿)

     ④ 点位与精度: szSet(字号) / offSet(摆位) / R_SNAP+NUDGE(贴轨) / NSMP(采样)

     ⑤ 亮度与火候: CW_LINE/DOT/TORCH 四况四色 + 各透明度系数(dot .8 / torch .98 / trail .40)

     ⑥ 夜灯通道: __hiExtract() + 宿主 renderBox「夜灯重贴」段(alpha .62+.38*tdN)

     ⑦ 调试钩子: ?cwT= ?wx= ?still= 与 __cwDebug.state() ── */

  /* ── 底+灯色: 时间(时辰)×天气(四况)×坚毅果敢(22:56 定色) ── */

  /* 10-25 面 1 归化：墙底四况只从 night-0…3 混出；不再有 9 个夜色散值 */

  const CW_WALL = {

    clear:    [RSPAL.mix('night1','night0',.5), RSPAL.mix('night2','night1',.5), RSPAL.hex('night0')],

    overcast: [RSPAL.mix('night3','night2',.5), RSPAL.mix('night2','night3',.4), RSPAL.mix('night2','night0',.5)],

    rain:     [RSPAL.mix('night2','night0',.4), RSPAL.mix('night2','night0',.5), RSPAL.hex('night0')],

    snow:     [RSPAL.hex('night2'), RSPAL.mix('night2','night0',.3), RSPAL.hex('night1')]

  };

  const CW_LINE = { clear: [255, 221, 153], overcast: [232, 205, 140], rain: [228, 225, 205], snow: [238, 244, 240] };

  const CW_DOT = { clear: [255, 244, 214], overcast: [245, 240, 210], rain: [201, 215, 227], snow: [251, 249, 245] };

  const CW_TORCH = { clear: [255, 248, 225], overcast: [248, 240, 214], rain: [226, 238, 246], snow: [255, 253, 248] };

  let CW_KEY = (typeof qs !== 'undefined' && qs.get('wx') in CW_WALL) ? qs.get('wx') : 'clear';

  function cwTimeK(h) {

    if (h == null) h = nowH();

    if (h >= 5 && h < 8) return 1 - (h - 5) / 3;

    if (h >= 8 && h < 16) return 0;

    if (h >= 16 && h < 19) return -(h - 16) / 3;

    if (h >= 19 && h < 22) return -1 + (h - 19) / 3;

    return .35;

  }

  const fieldCv = document.createElement('canvas'); fieldCv.width = PW; fieldCv.height = PH;

  let fieldTk = 0;   /* 10-17(审阅①): 底图烘焙时的时辰系数——跨档自动重烘 */

  let tkCachedAt = -1, tkNowCached = 0;   /* 10-17(审阅三②): 时辰系数 1s 缓存(免每帧 new Date) */

  function paintField() {

    const fg = fieldCv.getContext('2d');

    const tk = cwTimeK(nowH());

    fieldTk = tk;

    const wall3 = CW_WALL[CW_KEY].map(c => {

      const r = parseInt(c.slice(1, 3), 16), gv = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16);

      const w = -tk * 6, wb = tk * 5;

      return [Math.max(0, Math.min(255, r + w)), Math.max(0, Math.min(255, gv + w * .3)), Math.max(0, Math.min(255, b + wb))];

    });

    const bgd = fg.createLinearGradient(0, 0, 0, PH);

    bgd.addColorStop(0, 'rgb(' + wall3[0].join(',') + ')');

    bgd.addColorStop(.55, 'rgb(' + wall3[1].join(',') + ')');

    bgd.addColorStop(1, 'rgb(' + wall3[2].join(',') + ')');

    fg.fillStyle = bgd; fg.fillRect(0, 0, PW, PH);

    const rng = mul(20261102);

    for (let i = 0; i < 2200; i++) {

      const x = rng() * PW, y = rng() * PH;

      fg.fillStyle = rng() < .55 ? 'rgba(200,214,222,' + (0.008 + rng() * 0.02).toFixed(3) + ')' : 'rgba(6,9,12,' + (0.02 + rng() * 0.04).toFixed(3) + ')';

      fg.fillRect(x, y, 1.3, 1.3);

    }

    const vg = fg.createRadialGradient(PW/2, PH/2, Math.min(PW,PH)*.24, PW/2, PH/2, Math.max(PW,PH)*.72);

    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(4,7,10,.5)');

    fg.fillStyle = vg; fg.fillRect(0, 0, PW, PH);

  }

  paintField();



  /* ── 升级口子(2026-10-17 Casey「留好接口」): 天候真源接入只需一行 —— FACES[0].setWeather('rain') ──

     四况: clear / overcast / rain / snow; 现在仍由 ?wx= 驱动(CW_KEY 初值), 真源接好后改调这里 */

  function setWeather(k) { if (k === 'partly') k = 'overcast';   /* 11-14: 多云归阴档(墙色差异微·三团光不变) */ if (k in CW_WALL) { CW_KEY = k; paintField(); } }
  window.__cwSet = setWeather;                                                       /* 真源天气联动口子(10-31 方案) */
  if (window.__RS_WX && window.__RS_WX.last) setWeather(window.__RS_WX.last.name);   /* 缓存先到(模块序在前后)→契约壁立即对齐 */





  /* ══ 契约壁 v9(2026-10-26 Casey 八答④⑤): 刻字之墙 ══

     机理反转: 字不发光、深刻在墙上(静·恒常); 三团光+余光是唯一照明(动·不停歇)。

     旧「找点点亮→淡出换字」退役; 字亮过不灭(余烬缓沉), 每次进入重新布字。

     布字: 进入面时从字库随机挑 N 字, 以 φ 网格排布(组守φ·件等距), 锚定后不变;

     照明: 三团游走光(轨迹与旧 STARS 同族·纯函数), 每团拖余光(AGE 慢消);

     被光照到的笔画才可见——「拂过碑面的手电」。 */

  const EMBER_MAX = 60;            /* 余光寿命: 秒(缓; 与 80s 轨迹痕同级但更慢一档) */

  const LANTERN_N = 3;             /* 三团光 */

  const WALL_CHARS_N = 5;          /* 每次进入布 5 字(横向 φ 组) */

  let wallLayout = null;           /* { chars:[{ch,g,pts,cx,cy,x,y,scale}], seed } 布局缓存 */

  let mailGlowAt = 0, mailGlowSeen = 0;   /* 邮路回执(v9 保留): 投刊→亮新光 */



  /* 布字: 纯随机种子→挑字→φ 横组(0.236..0.764 等距)→字骨架缩放置于纸面 */

  function layoutWall(seed) {

    const rnd = mul(seed);

    const pool = CHARS.slice();

    const picked = [];

    for (let i = 0; i < WALL_CHARS_N && pool.length; i++) {

      picked.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);

    }

    const slots = (typeof RSPHI !== 'undefined') ? RSPHI.group(WALL_CHARS_N) : [0.236, 0.382, 0.5, 0.618, 0.764].slice(0, WALL_CHARS_N);

    const items = picked.map((ch, i) => {

      const g = getGlyph(ch);

      const x = slots[i] * PW;

      const y = PH * (.50 + (rnd() - .5) * .12);   /* 纵向微差·不排死 */

      const scale = .52 + rnd() * .16;

      return { ch: ch, g: g, x: x, y: y, scale: scale, seedRot: rnd() };

    });

    return { items: items, seed: seed };

  }

  function ensureLayout(t) {

    if (wallLayout) return wallLayout;

    /* 进入面重新布字(八答④): seed=进入时刻取整秒——同一次会话内稳定, 重进则换 */

    wallLayout = layoutWall(Math.floor((t != null ? t : performance.now()) / 1000) & 0x7fffffff);

    return wallLayout;

  }

  window.__cwRelayout = () => { wallLayout = null; };   /* 手动重布(调试/将来「挑选」入口) */



  /* 三团游走光: 沿用旧闭轨(平滑·无规律感), 位置=纯函数(t, seed) */

  const NIGHT_WARM_BASE = 18;

  function warmRGB2(c0, nightK) {

    const w = nightK * NIGHT_WARM_BASE;

    return [Math.round(Math.max(0, Math.min(255, c0[0] + w))), Math.round(Math.max(0, Math.min(255, c0[1] + w * .4))), Math.round(Math.max(0, Math.min(255, c0[2] - w * .2)))];

  }

  const STARS9 = [

    { o: genOrbit(20261101), tp: 17000 },

    { o: genOrbit(20261207), tp: 20000 },

    { o: genOrbit(20261313), tp: 23000 }

  ];

  function lanternAt(s, t) { return smoothAt(s.o, t / s.tp); }



  function draw(g2, env) {

    const t = (env && env.t) || 0;

    const nNowMs = performance.now();

    if (tkCachedAt < 0 || nNowMs - tkCachedAt > 1000) { tkCachedAt = nNowMs; tkNowCached = cwTimeK(nowH()); }

    if (Math.abs(tkNowCached - fieldTk) > .07) paintField();

    g2.drawImage(fieldCv, 0, 0);

    /* v9: 回合制退役; advance 仅保轨(不再需要 cur, 但 __cwDebug.state 仍引用) */



    const ambient2 = (env && env.ambient) || .5;

    const nightK = Math.max(0, Math.min(1, (.55 - ambient2) / .40));

    const lcW = warmRGB2(CW_LINE[CW_KEY], nightK);

    const rgba = (c, a2) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a2.toFixed(3) + ')';



    /* ── 1. 刻字层: 字刻在墙上, 默认几乎不可见(深底上的暗刻痕) ── */

    const lay = ensureLayout(t);

    g2.save();

    for (const it of lay.items) {

      if (!it.g || !it.g.pts) continue;

      g2.fillStyle = rgba([26, 30, 36], .55 + nightK * .12);   /* 刻痕色: 比底色深一档·夜稍深 */

      for (const p of it.g.pts) {

        const px = it.x + p[0] * it.scale, py = it.y + p[1] * it.scale;

        g2.fillRect(px - 1.1, py - 1.1, 2.2, 2.2);

      }

    }

    g2.restore();



    /* ── 2. 照明层: 三团光+余光, lighter 叠在刻字上——照到哪里哪里可见 ── */

    g2.save();

    g2.globalCompositeOperation = 'lighter';

    const NSEG = 56, STEPS = 20;

    for (const s of STARS9) {

      /* 2a. 余光(轨迹痕): 慢消——EMBER_MAX 秒线性衰减 */

      const uT = t / s.tp;

      const win = EMBER_MAX * 1000 / s.tp;

      const u0 = Math.max(0, uT - win);

      for (let c2 = 0; c2 < NSEG; c2++) {

        const a0 = u0 + (uT - u0) * c2 / NSEG;

        const a1 = u0 + (uT - u0) * (c2 + 1) / NSEG;

        const age = (uT - a1) * s.tp / 1000;

        let a = .34 * Math.pow(Math.max(0, 1 - age / EMBER_MAX), 1.6);

        if (a < .012) continue;

        g2.strokeStyle = rgba(lcW, Math.min(1, a * (1 + nightK * .3)));

        g2.lineWidth = 2.0; g2.lineCap = 'round'; g2.lineJoin = 'round';

        g2.beginPath();

        for (let s2 = 0; s2 <= STEPS; s2++) {

          const p = smoothAt(s.o, a0 + (a1 - a0) * s2 / STEPS);

          if (s2 === 0) g2.moveTo(p[0], p[1]); else g2.lineTo(p[0], p[1]);

        }

        g2.stroke();

      }

      /* 2b. 光团本体: 无明确边界的光感(多层径向渐变·模糊状) */

      const hp = lanternAt(s, t);

      const R = 15 + nightK * 4;

      const gg = g2.createRadialGradient(hp[0], hp[1], 0, hp[0], hp[1], R);

      const torchW = warmRGB2(CW_TORCH[CW_KEY], nightK);

      gg.addColorStop(0, rgba(torchW, .92 + nightK * .06));

      gg.addColorStop(.30, rgba(torchW.map(v => Math.round(v * .9)), .38));

      gg.addColorStop(.65, rgba(lcW, .12));

      gg.addColorStop(1, rgba(lcW, 0));

      g2.fillStyle = gg;

      g2.fillRect(hp[0] - R, hp[1] - R, R * 2, R * 2);

    }

    g2.restore();



    /* ── 3. hi 层(夜幕之上重贴): 光团+余光的亮部 ── */

    hiG.clearRect(0, 0, PW, PH);

    for (const s of STARS9) {

      const hp = lanternAt(s, t);

      const R = 15;

      const gg = hiG.createRadialGradient(hp[0], hp[1], 0, hp[0], hp[1], R);

      /* 10-26 Casey: 消「大光球后一串小点」——hi 层同点位重画即成第二颗亮点(主层+hi层叠加两枚核)。

         修法: hi 层不再画光团体, 只留极低亮度的晕(夜幕补光用), 无核无点 */

      gg.addColorStop(0, rgba(warmRGB2(CW_TORCH[CW_KEY], nightK), .28));

      gg.addColorStop(.5, rgba(warmRGB2(CW_TORCH[CW_KEY], nightK).map(v => Math.round(v * .87)), .10));

      gg.addColorStop(1, rgba(warmRGB2(CW_TORCH[CW_KEY], nightK), 0));

      hiG.fillStyle = gg;

      hiG.fillRect(hp[0] - R, hp[1] - R, R * 2, R * 2);

    }



    /* ── 3b. 读卡(12-02 卡011-8): 刚上路的卡·串码一行淡墨 3s ── */
    if (window.__cwRead && faceNow() - window.__cwRead.at < 3000) {
      const rk = 1 - (faceNow() - window.__cwRead.at) / 3000, ra = Math.min(1, (1 - rk) * 6) * Math.min(1, rk * 3);
      g2.fillStyle = rgba([26, 30, 36], .5 * ra); g2.font = Math.round(PH * .018) + 'px Consolas,"SF Mono",monospace'; g2.textAlign = 'center'; g2.textBaseline = 'bottom';
      g2.fillText(window.__cwRead.code, PW / 2, PH * .93); g2.textAlign = 'left'; g2.textBaseline = 'alphabetic';
    }

    /* ── 4. 邮路回执: 投刊→亮一点新光(6s 渐隐; v9 保留) ── */

    if (mailGlowAt && !mailGlowSeen) mailGlowSeen = faceNow();

    const mgAge = mailGlowSeen ? faceNow() - mailGlowSeen : 1e9;

    if (mgAge < 6000) {

      const mg = 1 - mgAge / 6000;

      const gk = 0;

      const gx2 = PW * .3 + (gk % 5) * PW * .08;

      const gy2 = PH * .24 + (gk % 3) * PH * .09;

      const gr = 24 + (1 - mg) * 30;

      const gg2 = g2.createRadialGradient(gx2, gy2, 0, gx2, gy2, gr);

      gg2.addColorStop(0, 'rgba(238,214,160,' + (mg * .5).toFixed(3) + ')');

      gg2.addColorStop(1, 'rgba(238,214,160,0)');

      g2.fillStyle = gg2; g2.fillRect(gx2 - gr, gy2 - gr, gr * 2, gr * 2);

      const gh2 = hiG.createRadialGradient(gx2, gy2, 0, gx2, gy2, gr);

      gh2.addColorStop(0, 'rgba(255,240,205,' + (mg * .75).toFixed(3) + ')');

      gh2.addColorStop(1, 'rgba(255,240,205,0)');

      hiG.fillStyle = gh2; hiG.fillRect(gx2 - gr, gy2 - gr, gr * 2, gr * 2);

    }

    this.__drawn = true;

  }



  /* 调试钩子 */

  window.__cwDebug = {

    state: () => ({ v: 9, layout: wallLayout ? wallLayout.items.map(i => i.ch) : [], embers: LANTERN_N, emberMax: EMBER_MAX }),

    extractAll: () => { CHARS.forEach(getGlyph); return CHARS.slice(); },

    seedDump: () => JSON.stringify({ '裂': glyphs['裂'], '钟': glyphs['钟'], '光': glyphs['光'], '净': glyphs['净'], '陪': glyphs['陪'], '慢': glyphs['慢'] })

  };



  /* 22:09 夜灯通道: 把亮于阈值的自发光提出来, 供宿主在夜幕之上重贴(照星层先例)

     宿主每帧调 hiExtract(); 重贴时用 proj 三角扇与主贴面同源(视觉位置严格一致) */

  const hiCv = document.createElement('canvas'); hiCv.width = PW; hiCv.height = PH;

  const hiG = hiCv.getContext('2d');

  function hiExtract() { return hiCv; }   /* 22:09 hi 层: draw() 内同步绘制(免 getImageData·保 60fps) */



  return {

    id: id, name: name,

    paper: { w: PW, h: PH, base: '#1d242a' },

    paperCanvas: paper, __g: g,

    setWeather: setWeather,   /* 契约壁口子: 天候真源(clear/overcast/rain/snow) */

    refreshField: paintField, /* 契约壁口子: 手动重烘底图(时辰/环境变化时宿主也可主动调) */

    __i: -1, __state: 'sleep', __drawn: false,

    init(host, busRef) {

      busRef.emit({ type: 'face.ready', from: id, to: 'box' });

      /* 10-17(审阅③): 预热字库——种子已有的字即时命中; 未入种子的新字空闲时懒提取, 避免首轮卡顿 */

      if (typeof requestIdleCallback === 'function') requestIdleCallback(() => { CHARS.forEach(getGlyph); });

      /* 10-20 邮路·跨面通信: 灯语墙投刊 → 这面墙亮一点新光(6s 渐隐) */

      busRef.on('mail.sent', (m) => { mailGlowAt = faceNow(); mailGlowSeen = 0; window.__cwMails = (window.__cwMails || 0) + 1; const c = m && m.payload && m.payload.card; if (c && window.RSCard) window.__cwRead = { code: window.RSCard.codePretty(c), id: c.id, at: faceNow() }; });   /* 12-02 卡011-8 读卡: 契约壁记住刚上路那张的串码(墙上淡墨 3s; 捺印留印鉴栏卡) */

    },

    /* 10-27 外审⑥-一: sleep 清布局——「每次进入重新布字」真正生效(expandAll 曾以 t=0 定死 seed) */

    wake() {},

    sleep() { wallLayout = null; },

    draw: draw,

    input(evt) {},

    snapshot() { return null; },

    send(to, msg) { bus.emit({ type: 'face.msg', from: id, to: 'box', payload: msg }); },

    on(type, fn) { bus.on(type, fn); },

    __hiExtract: () => hiExtract()

    ,

    resetLayout() { wallLayout = null; }   /* 10-27 外审⑦-二: 生命周期钩子——still 路径「刷新=进入一次」; __cwRelayout 仅存调试 */

  };

})();
})(window);
