/* js/planets.js — 行星与月亮升格 v1（2026-11-01 Casey 审定·复述稿存档 docs/设计决策/）
   开普勒低精度历算（Meeus 天文年历要素表·J2000+世纪变率）·全程本地·零网络·确定性
   五星五色（古名即颜色·与实相·九色宪法三重吻合）:
     太白金星=月白 · 荧惑火星=赭石 · 岁星木星=藤黄 · 镇星土星=拓黄 · 辰星水星=玄灰(玄混月白) · 天王=天青 · 海王=靛蓝混月白
   接口: RUSHI_EPHEM.planetsAt(jd) / sunAt(jd) / moonAt(jd)  —— jd=儒略日(含时刻小数) */
(function () {
  'use strict';
  const D = Math.PI / 180;

  /* 开普勒要素 [a(AU), e, i°, L°, ϖ°, Ω°] + 每儒略世纪变率 —— Meeus《天文算法》表33.A/天文年历低精度 */
  const EL = {
    mercury: [[.38709927, .20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593], [.00000037, .00001906, -.00594749, 149472.67411175, .16047689, -.12534081]],
    venus:   [[.72333566, .00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255], [.00000390, -.00004107, -.00078890, 58517.81538729, .00268329, -.27769418]],
    earth:   [[1.00000261, .01671123, -.00001531, 100.46457166, 102.93768193, 0], [.00000562, -.00004392, -.01294668, 35999.37244981, .32327364, 0]],
    mars:    [[1.52371034, .09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891], [.00001847, .00007882, -.00813131, 19140.30268499, .44441088, -.29257343]],
    jupiter: [[5.20288700, .04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909], [-.00011607, -.00013253, -.00183714, 3034.74612775, .21252668, .20469106]],
    saturn:  [[9.53667594, .05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], [-.00125060, -.00050991, .00193609, 1222.49362201, -.41897216, -.28867794]],
    uranus:  [[19.18916464, .04725744, .77263783, 313.23810451, 170.95427630, 74.01692503], [-.00196176, -.00004397, -.00242939, 428.48202785, .40805281, .04240589]],
    neptune: [[30.06992276, .00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574], [.00026291, .00005105, .00035372, 218.45945325, -.32241464, -.00508664]]
  };

  const norm180 = (x) => { x = ((x % 360) + 360) % 360; return x > 180 ? x - 360 : x; };

  /* 日心黄道直角坐标（J2000 黄道·AU） */
  function helio(jd, name) {
    const T = (jd - 2451545.0) / 36525, e0 = EL[name][0], e1 = EL[name][1];
    const a = e0[0] + e1[0] * T, e = e0[1] + e1[1] * T, i = (e0[2] + e1[2] * T) * D;
    const L = e0[3] + e1[3] * T, peri = e0[4] + e1[4] * T, node = (e0[5] + e1[5] * T) * D;
    let M = norm180(L - peri) * D;                       /* 平近点角 */
    const w = (peri - (e0[5] + e1[5] * T)) * D;          /* 近日点幅角 ω=ϖ−Ω */
    let Ea = M;                                          /* 开普勒方程迭代（偏心率小·5 轮足够） */
    for (let k = 0; k < 6; k++) Ea = M + e * Math.sin(Ea);
    const xp = a * (Math.cos(Ea) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(Ea);
    const cw = Math.cos(w), sw = Math.sin(w), cn = Math.cos(node), sn = Math.sin(node), ci = Math.cos(i), si = Math.sin(i);
    return [
      (cw * cn - sw * sn * ci) * xp + (-sw * cn - cw * sn * ci) * yp,
      (cw * sn + sw * cn * ci) * xp + (-sw * sn + cw * cn * ci) * yp,
      (sw * si) * xp + (cw * si) * yp
    ];
  }

  /* 黄道直角 → 星表赤道向量约定 (ex=cosδcosα, ey=sinδ[极轴], ez=cosδsinα) */
  const EPS = 23.43928 * D;                              /* J2000 黄赤交角 */
  function eclToEq(x, y, z) {
    const X = x, Y = y * Math.cos(EPS) - z * Math.sin(EPS), Z = y * Math.sin(EPS) + z * Math.cos(EPS);
    const r = Math.sqrt(X * X + Y * Y + Z * Z) || 1;
    return { ex: X / r, ey: Z / r, ez: Y / r, ra: Math.atan2(Y, X), dec: Math.asin(Z / r), dist: r };
  }

  /* 行星典型星等（近似定值·各行星有相位变幅·v1 记录为近似） */
  const DEF = {
    mercury: { cn: '辰星·水星', mag: -0.5, rgb: [178, 184, 188] },   /* 玄灰=玄混月白 */
    venus:   { cn: '太白·金星', mag: -4.2, rgb: [222, 234, 236] },   /* 月白 */
    mars:    { cn: '荧惑·火星', mag: 0.8,  rgb: [195, 96, 66] },     /* 赭石 #C36042 */
    jupiter: { cn: '岁星·木星', mag: -2.3, rgb: [240, 189, 18] },    /* 藤黄 #F0BD12 */
    saturn:  { cn: '镇星·土星', mag: 0.6,  rgb: [247, 161, 45] },    /* 拓黄 #F7A12D */
    uranus:  { cn: '天王星',    mag: 5.7,  rgb: [145, 198, 202] },   /* 天青 #91C6CA */
    neptune: { cn: '海王星',    mag: 7.8,  rgb: [108, 130, 160] }    /* 靛蓝混月白·发光体提亮 */
  };

  function planetsAt(jd) {
    const earth = helio(jd, 'earth'), out = [];
    for (const name of ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']) {
      const p = helio(jd, name), q = eclToEq(p[0] - earth[0], p[1] - earth[1], p[2] - earth[2]);
      out.push({ name: name, cn: DEF[name].cn, ex: q.ex, ey: q.ey, ez: q.ez, ra: q.ra, dec: q.dec, mag: DEF[name].mag, rgb: DEF[name].rgb });
    }
    return out;
  }

  function sunAt(jd) {                                   /* 太阳=地球日心矢量的反向（同一套开普勒·天然与真源日出日落对表） */
    const e = helio(jd, 'earth'), q = eclToEq(-e[0], -e[1], -e[2]);
    return { ex: q.ex, ey: q.ey, ez: q.ez, ra: q.ra, dec: q.dec, eclLon: Math.atan2(-e[1], -e[0]) };
  }

  /* 月亮: 截断月理（Meeus 主要项·~0.3° 级·肉眼无感）+ 真月相（日月黄经差→照亮比） */
  function moonAt(jd) {
    const T = (jd - 2451545.0) / 36525;
    const Lp = 218.3164477 + 481267.88123421 * T, Dm = 297.8501921 + 445267.1114034 * T;
    const M = 357.5291092 + 35999.0502909 * T, Mp = 134.9633964 + 477198.8675055 * T, F = 93.2720950 + 483202.0175233 * T;
    const s = (x) => Math.sin(x * D);
    let lon = Lp + 6.288774 * s(Mp) + 1.274027 * s(2 * Dm - Mp) + 0.658314 * s(2 * Dm) + 0.213618 * s(2 * Mp)
      - 0.185116 * s(M) - 0.114332 * s(2 * F) + 0.058793 * s(2 * Dm - 2 * Mp) + 0.057066 * s(2 * Dm - Mp - M) + 0.053322 * s(2 * Dm + Mp) + 0.045758 * s(2 * Dm - M);
    let lat = 5.128122 * s(F) + 0.280602 * s(Mp + F) + 0.277693 * s(Mp - F) + 0.173237 * s(2 * Dm - F) + 0.055413 * s(2 * Dm - Mp + F);
    const l = lon * D, b = lat * D;
    const q = eclToEq(Math.cos(b) * Math.cos(l), Math.cos(b) * Math.sin(l), Math.sin(b));
    const sunL = sunAt(jd).eclLon;
    const elong = Math.abs(norm180((lon - sunL / D)));   /* 日月黄经差(0=朔·180=望) */
    const illum = (1 - Math.cos(elong * D)) / 2;         /* 真照亮比 */
    return { ex: q.ex, ey: q.ey, ez: q.ez, ra: q.ra, dec: q.dec, illum: illum, elong: elong };
  }

  (typeof window !== 'undefined' ? window : globalThis).RUSHI_EPHEM = { planetsAt: planetsAt, sunAt: sunAt, moonAt: moonAt };
})();
