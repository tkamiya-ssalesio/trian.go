// trian.go 余弦定理の練習
//   cosSide ：2辺とその間の角から，残りの辺を求める（a² = b² + c² − 2bc cos A）
//   cosAngle：3辺から cos と角を求める（cos A = (b² + c² − a²)/2bc）
//   cosKind ：3辺から，鋭角三角形・直角三角形・鈍角三角形のどれかを判定する
// 角は有名角（30°，45°，60°，90°，120°，135°，150°）．45°・135° のときは1辺に √2，30°・150° のときは √3 を含め，
// 答えの2乗がいつも整数になるようにする．辺の長さは2乗（整数）で持つ．
// 頂点の名前は A，B，C を入れかえて出す（いつも a を求める問題にしない）．
// ブラウザでは window.TrianCosRule，Node では require('./cosrule.js')
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./core.js'), require('./wide.js'));
  else root.TrianCosRule = factory(root.TrianCore, root.TrianWide);
}(typeof self !== 'undefined' ? self : this, function (C, WD) {
  'use strict';

  const RAD = Math.PI / 180;
  const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
  const randInt = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
  const tx = t => '$' + t + '$';
  const deg = d => d + '^\\circ';
  const gcd = C.gcd;

  // 角 X の向かいの辺 x と，X をはさむ2辺（余弦定理の右辺の順）
  const PAIR = { A: ['b', 'c'], B: ['c', 'a'], C: ['a', 'b'] };
  // cos の値 { s, n2, d2 }（s√(n2/d2)）と TeX
  const COS = {
    30: { v: { s: 1, n2: 3, d2: 4 }, tex: '\\frac{\\sqrt{3}}{2}' },
    45: { v: { s: 1, n2: 1, d2: 2 }, tex: '\\frac{1}{\\sqrt{2}}' },
    60: { v: { s: 1, n2: 1, d2: 4 }, tex: '\\frac{1}{2}' },
    90: { v: { s: 0, n2: 0, d2: 1 }, tex: '0' },
    120: { v: { s: -1, n2: 1, d2: 4 }, tex: '-\\frac{1}{2}' },
    135: { v: { s: -1, n2: 1, d2: 2 }, tex: '-\\frac{1}{\\sqrt{2}}' },
    150: { v: { s: -1, n2: 3, d2: 4 }, tex: '-\\frac{\\sqrt{3}}{2}' }
  };
  // 解説で有理化した形も添える（判定は有理化してもしなくても正解）
  const RAT = { 45: '\\frac{\\sqrt{2}}{2}', 135: '-\\frac{\\sqrt{2}}{2}' };
  // 角ごとに √ を含める辺の √ の中（45° 系は √2，30° 系は √3）
  const ROOT = { 30: 3, 150: 3, 45: 2, 135: 2, 60: 1, 120: 1, 90: 1 };

  // 辺 k√m の TeX（2乗した値 n2 から）
  const sideTex = n2 => C.sqrtTex(n2);
  // 2乗するときのかっこ
  const sqTex = n2 => (C.simplifySqrt(n2).m === 1 ? `${sideTex(n2)}^2` : `(${sideTex(n2)})^2`);

  // 重みつきで角を選ぶ（60°・120° を多めに）
  function pickAngle(rng, list) {
    const total = list.reduce((s, x) => s + x[1], 0);
    let t = rng() * total;
    for (const [d, w] of list) { if (t < w) return d; t -= w; }
    return list[list.length - 1][0];
  }

  // 2辺とその間の角 X（度）を決めて，3辺の2乗を返す
  //   y = p√r（r は ROOT），z = q（整数）．どちらに √ を付けるかは入れかえる
  //   2yz cos X = T（整数）とすると x² = y² + z² − T
  function makeTriangle(rng, angles) {
    for (let tries = 0; tries < 200; tries++) {
      const X = pick(rng, ['A', 'B', 'C']);
      const ang = pickAngle(rng, angles);
      const r = ROOT[ang];
      const p = r === 1 ? randInt(rng, 1, 8) : randInt(rng, 1, 4), q = randInt(rng, 1, r === 1 ? 8 : 7);
      if (r === 1 && ang === 60 && p === q) continue; // 正三角形は少し味気ないので除く
      const y2 = p * p * r, z2 = q * q;
      // 2yz cos X：60° 系は ±pq，45° 系は ±2pq，30° 系は ±3pq，90° は 0
      const T = ang === 90 ? 0 : Math.sign(COS[ang].v.s) * (r === 1 ? p * q : r * p * q);
      const x2 = y2 + z2 - T;
      if (x2 <= 0 || x2 > 160) continue;
      const swap = rng() < 0.5;
      const [yk, zk] = PAIR[X];
      const sides2 = {};
      sides2[X.toLowerCase()] = x2;
      sides2[yk] = swap ? z2 : y2;
      sides2[zk] = swap ? y2 : z2;
      return { X, x: X.toLowerCase(), y: yk, z: zk, ang, T, sides2 };
    }
    // ここには来ない（念のため）
    return { X: 'A', x: 'a', y: 'b', z: 'c', ang: 120, T: -15, sides2: { a: 49, b: 9, c: 25 } };
  }

  // 3辺の2乗から，3つの角（度）
  function anglesOf(s2) {
    const a = Math.sqrt(s2.a), b = Math.sqrt(s2.b), c = Math.sqrt(s2.c);
    const ang = (o, p, q) => Math.acos(Math.max(-1, Math.min(1, (p * p + q * q - o * o) / (2 * p * q)))) / RAD;
    return { A: ang(a, b, c), B: ang(b, c, a), C: ang(c, a, b) };
  }

  // 2yz の TeX（約分の前の分母）．y² と z² の一方は √ を含むことがある
  function twoYZTex(y2, z2) {
    const sy = C.simplifySqrt(y2), sz = C.simplifySqrt(z2);
    const k = 2 * sy.k * sz.k, m = sy.m * sz.m;
    const s = C.simplifySqrt(m); // m は 1，2，3 のどれか（念のため簡約）
    return s.m === 1 ? String(k * s.k) : `${k * s.k === 1 ? '' : k * s.k}\\sqrt{${s.m}}`;
  }
  // 2 \cdot y \cdot z \cdot cos の TeX
  const prodTex = (p, X) => `2 \\cdot ${sideTex(p.sides2[p.y])} \\cdot ${sideTex(p.sides2[p.z])} \\cdot ${p.ang === 90 ? '0' : COS[p.ang].v.s < 0 ? `\\left(${COS[p.ang].tex}\\right)` : COS[p.ang].tex}`;

  // ---------- ⑰ 残りの辺 ----------
  const SIDE_ANGLES = [[60, 3], [120, 3], [45, 1.5], [135, 1.5], [30, 1], [150, 1]];
  function generateSide(rng) {
    rng = rng || Math.random;
    const t = makeTriangle(rng, SIDE_ANGLES);
    return Object.assign({ kind: 'cosSide', target2: t.sides2[t.x] }, t);
  }
  function sideLines(p) {
    const s = p.sides2, X = p.X, x = p.x, y = p.y, z = p.z;
    const sign = p.T >= 0 ? '-' : '+';
    return [
      { text: '余弦定理により', tex: `${x}^2 = ${y}^2 + ${z}^2 - 2${y}${z}\\cos ${X}` },
      { text: '', tex: `= ${sqTex(s[y])} + ${sqTex(s[z])} - ${prodTex(p)}` },
      { text: '', tex: `= ${s[y]} + ${s[z]} ${sign} ${Math.abs(p.T)} = ${s[x]}` },
      { text: `${tx(x + ' > 0')} であるから`, tex: `${x} = ${sideTex(s[x])}` }
    ];
  }

  // ---------- ⑱ 3辺から角 ----------
  const ANGLE_ANGLES = [[60, 2.5], [120, 2.5], [45, 1.5], [135, 1.5], [30, 1], [150, 1], [90, 0.6]];
  function generateAngle(rng) {
    rng = rng || Math.random;
    const t = makeTriangle(rng, ANGLE_ANGLES);
    return Object.assign({ kind: 'cosAngle', target: COS[t.ang].v }, t);
  }
  // 角の答えの判定
  function judgeAngle(p, text) {
    const v = WD.readDeg(text);
    if (v === null) return { status: 'empty', hint: '角度を入れてください．' };
    if (Number.isNaN(v)) return { status: 'invalid', hint: '角度は整数で入れてください（° は書かなくてよい）．' };
    if (v === p.ang) return { status: 'correct', hint: '' };
    if (p.ang !== 90 && v === 180 - p.ang) return { status: 'wrong', hint: p.ang > 90 ? `cos ${p.X} < 0 のとき，${p.X} は鈍角（90° < ${p.X} < 180°）です．` : `cos ${p.X} > 0 のとき，${p.X} は鋭角（0° < ${p.X} < 90°）です．` };
    return { status: 'wrong', hint: '' };
  }
  function angleLines(p) {
    const s = p.sides2, X = p.X, x = p.x, y = p.y, z = p.z;
    const num = s[y] + s[z] - s[x]; // = T
    const den = twoYZTex(s[y], s[z]);
    const frac = num === 0 ? `\\frac{0}{${den}}` : `${num < 0 ? '-' : ''}\\frac{${Math.abs(num)}}{${den}}`;
    return [
      { text: '余弦定理により', tex: `\\cos ${X} = \\frac{${y}^2 + ${z}^2 - ${x}^2}{2${y}${z}}` },
      { text: '', tex: `= \\frac{${sqTex(s[y])} + ${sqTex(s[z])} - ${sqTex(s[x])}}{2 \\cdot ${sideTex(s[y])} \\cdot ${sideTex(s[z])}} = ${frac} = ${COS[p.ang].tex}${RAT[p.ang] ? ' = ' + RAT[p.ang] : ''}` },
      { text: `${tx(`0^\\circ < ${X} < 180^\\circ`)} であるから`, tex: `${X} = ${deg(p.ang)}` }
    ];
  }

  // ---------- ⑲ 鋭角・直角・鈍角の判定 ----------
  const KIND_NAME = { acute: '鋭角三角形', right: '直角三角形', obtuse: '鈍角三角形' };
  // 直角三角形になる3辺（2乗）．√ を含むものも
  const RIGHT = [[9, 16, 25], [25, 144, 169], [36, 64, 100], [64, 225, 289], [4, 9, 13], [4, 5, 9], [9, 7, 16], [1, 3, 4], [4, 12, 16], [2, 2, 4], [8, 1, 9],
    // 斜辺に √ が付くもの（「最大の辺に √ があれば直角でない」という見かけの手がかりを作らない）
    [1, 9, 10], [4, 16, 20], [4, 4, 8], [3, 6, 9]];
  const isTri = (u, v, w) => { const a = Math.sqrt(u), b = Math.sqrt(v), c = Math.sqrt(w); return a + b > c + 1e-9 && b + c > a + 1e-9 && c + a > b + 1e-9; };
  function classify(s2) {
    const L = Math.max(s2.a, s2.b, s2.c);
    const big = s2.a === L ? 'a' : s2.b === L ? 'b' : 'c';
    const rest = ['a', 'b', 'c'].filter(k => k !== big);
    const d = s2[rest[0]] + s2[rest[1]] - L;
    return { big, rest, kind: d > 0 ? 'acute' : d < 0 ? 'obtuse' : 'right' };
  }
  function generateKind(rng) {
    rng = rng || Math.random;
    const want = pick(rng, ['acute', 'right', 'obtuse']);
    let sq;
    if (want === 'right') {
      sq = pick(rng, RIGHT).slice();
    } else {
      for (let tries = 0; tries < 500; tries++) {
        const u = randInt(rng, 2, 9), v = randInt(rng, 2, 10);
        // 3つ目は整数か，ときどき √n
        const w = rng() < 0.3 ? randInt(rng, 5, 120) : Math.pow(randInt(rng, 2, 13), 2);
        const cand = [u * u, v * v, w];
        if (!isTri(cand[0], cand[1], cand[2])) continue;
        if (new Set(cand).size < 3) continue; // 二等辺は除く（最大の辺を1つに）
        const L = Math.max.apply(null, cand), d = cand.reduce((s, x) => s + x, 0) - 2 * L;
        if (d === 0) continue;
        if ((d > 0) !== (want === 'acute')) continue;
        sq = cand; break;
      }
      if (!sq) sq = want === 'acute' ? [16, 25, 36] : [9, 25, 49];
    }
    // 最大の辺がいつも c にならないよう並べかえる
    for (let i = sq.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = sq[i]; sq[i] = sq[j]; sq[j] = t; }
    const s2 = { a: sq[0], b: sq[1], c: sq[2] };
    const cl = classify(s2);
    return { kind: 'cosKind', sides2: s2, big: cl.big, rest: cl.rest, answer: cl.kind };
  }
  function judgeKind(p, choice) {
    if (!choice) return { status: 'empty', hint: '鋭角三角形・直角三角形・鈍角三角形のどれかを選んでください．' };
    return choice === p.answer ? { status: 'correct', hint: '' } : { status: 'wrong', hint: '最大の辺の2乗と，残りの2辺の2乗の和を比べましょう．' };
  }
  function kindLines(p) {
    const s = p.sides2, x = p.big, [y, z] = p.rest, X = x.toUpperCase();
    const sum = s[y] + s[z];
    const rel = p.answer === 'acute' ? '<' : p.answer === 'obtuse' ? '>' : '=';
    const cosRel = p.answer === 'acute' ? '> 0' : p.answer === 'obtuse' ? '< 0' : '= 0';
    const Y = y.toUpperCase(), Z = z.toUpperCase();
    const num = { acute: '正', obtuse: '負', right: '0' }[p.answer];
    const last = p.answer === 'acute' ? `${X} は鋭角．${Y}，${Z} も鋭角であるから，3つの角はすべて鋭角`
      : p.answer === 'obtuse' ? `${X} は鈍角` : `${tx(X + ' = 90^\\circ')}`;
    return [
      { text: `最大の辺は ${tx(x + ' = ' + sideTex(s[x]))}．${tx(`${y} \\leqq ${x},\\ ${z} \\leqq ${x}`)} であるから ${tx(`${y}^2 < ${x}^2 + ${z}^2`)}，${tx(`${z}^2 < ${x}^2 + ${y}^2`)}．よって余弦定理から ${tx(`\\cos ${Y} > 0,\\ \\cos ${Z} > 0`)} となり，${Y}，${Z} は鋭角．<b>最大の辺の向かいの角 ${X} だけ調べればよい</b>．`, tex: '' },
      { text: '', tex: `${x}^2 = ${s[x]},\\quad ${y}^2 + ${z}^2 = ${s[y]} + ${s[z]} = ${sum}` },
      { text: `${tx(`${x}^2 ${rel} ${y}^2 + ${z}^2`)} であるから，余弦定理 ${tx(`\\cos ${X} = \\frac{${y}^2 + ${z}^2 - ${x}^2}{2${y}${z}}`)} の分子は${num}，分母は正．`, tex: `\\cos ${X} ${cosRel}` },
      { text: `${tx(`0^\\circ < ${X} < 180^\\circ`)} であるから ${last}．この三角形は<b>${KIND_NAME[p.answer]}</b>．`, tex: '' }
    ];
  }

  // ---------- 図（三角形） ----------
  // wide.js の semicircle と同じ形 { W, H, svg, labels } を返す（script.js の unitFigureHTML で描く）
  //   show：{ sides: { a: tex|'?'|null, ... }, angle: { X, tex } }
  const FW = 360, FH = 230;
  function triangleScene(s2, show) {
    const a = Math.sqrt(s2.a), b = Math.sqrt(s2.b), c = Math.sqrt(s2.c);
    // B を原点，C を x 軸の正の向き，A を上に
    const cosB = (a * a + c * c - b * b) / (2 * a * c), sinB = Math.sqrt(Math.max(0, 1 - cosB * cosB));
    let P = { B: [0, 0], C: [a, 0], A: [c * cosB, c * sinB] };
    const xs = [P.A[0], P.B[0], P.C[0]], ys = [P.A[1], P.B[1], P.C[1]];
    // 外接円をかくときは，円も枠に入るようにする（外接円の中心は BC の垂直二等分線 x = a/2 の上）
    let circ = null;
    if (show && show.circle) {
      const cx = a / 2, cy = (P.A[0] * P.A[0] + P.A[1] * P.A[1] - a * P.A[0]) / (2 * P.A[1]);
      circ = [cx, cy, Math.hypot(cx, cy)];
      xs.push(cx - circ[2], cx + circ[2]); ys.push(cy - circ[2], cy + circ[2]);
    }
    const minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs), minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
    const k = Math.min((FW - (circ ? 60 : 100)) / (maxX - minX), (FH - (circ ? 56 : 70)) / (maxY - minY)); // 外接円のときも頂点の名前が枠に入るように
    const ox = (FW - k * (maxX - minX)) / 2 - k * minX, oy = (FH + k * (maxY - minY)) / 2 + k * minY; // 上下も中央に
    const to = q => [ox + k * q[0], oy - k * q[1]];
    P = { A: to(P.A), B: to(P.B), C: to(P.C) };
    const G = [(P.A[0] + P.B[0] + P.C[0]) / 3, (P.A[1] + P.B[1] + P.C[1]) / 3];
    const f = v => v.toFixed(1);
    const unit = v => { const n = Math.hypot(v[0], v[1]) || 1; return [v[0] / n, v[1] / n]; };
    let svg = `<polygon points="${[P.A, P.B, P.C].map(q => f(q[0]) + ',' + f(q[1])).join(' ')}" fill="rgba(13,148,136,0.06)" stroke="#0f172a" stroke-width="2.4" stroke-linejoin="round"/>`;
    const labels = [];
    ['A', 'B', 'C'].forEach(V => {
      const u = unit([P[V][0] - G[0], P[V][1] - G[1]]);
      labels.push({ p: [P[V][0] + 18 * u[0], P[V][1] + 18 * u[1]], tex: `\\mathrm{${V}}`, cls: 'uc-lbl uc-pt' });
      svg += `<circle cx="${f(P[V][0])}" cy="${f(P[V][1])}" r="3.5" fill="#0f172a"/>`;
    });
    const ends = { a: ['B', 'C'], b: ['C', 'A'], c: ['A', 'B'] };
    Object.keys(show.sides || {}).forEach(sk => {
      const t = show.sides[sk];
      if (t == null) return;
      const [Q, R] = ends[sk], M = [(P[Q][0] + P[R][0]) / 2, (P[Q][1] + P[R][1]) / 2];
      const u = unit([M[0] - G[0], M[1] - G[1]]);
      labels.push({ p: [M[0] + 20 * u[0], M[1] + 20 * u[1]], tex: t, cls: 'uc-lbl uc-val' });
    });
    // 角の印．show.angles（いくつでも）か show.angle（1つ）
    (show.angles || (show.angle ? [show.angle] : [])).forEach(an => {
      const V = an.X, [Q, R] = { A: ['B', 'C'], B: ['C', 'A'], C: ['A', 'B'] }[V];
      const u1 = unit([P[Q][0] - P[V][0], P[Q][1] - P[V][1]]), u2 = unit([P[R][0] - P[V][0], P[R][1] - P[V][1]]);
      const rr = 20, s = [P[V][0] + rr * u1[0], P[V][1] + rr * u1[1]], e = [P[V][0] + rr * u2[0], P[V][1] + rr * u2[1]];
      const cross = u1[0] * u2[1] - u1[1] * u2[0];
      svg += `<path d="M ${f(s[0])} ${f(s[1])} A ${rr} ${rr} 0 0 ${cross > 0 ? 1 : 0} ${f(e[0])} ${f(e[1])}" class="uc-arc"/>`;
      const bis = unit([u1[0] + u2[0], u1[1] + u2[1]]);
      labels.push({ p: [P[V][0] + 40 * bis[0], P[V][1] + 40 * bis[1]], tex: an.tex, cls: 'uc-lbl uc-ang' });
    });
    // 外接円（show.circle に半径の文字）
    if (circ) {
      const O = to([circ[0], circ[1]]), r = k * circ[2];
      svg = `<circle cx="${f(O[0])}" cy="${f(O[1])}" r="${f(r)}" fill="none" stroke="#0369a1" stroke-width="1.6" stroke-dasharray="6 5"/>` + svg;
      // 半径は，3つの頂点からいちばん離れた向き（となり合う頂点の間で最も大きい弧の真ん中）に1本
      const ang = [P.A, P.B, P.C].map(q => Math.atan2(q[1] - O[1], q[0] - O[0])).sort((u, v) => u - v);
      let best = 0, dir = 0;
      ang.forEach((t, i) => { const nx = i === 2 ? ang[0] + 2 * Math.PI : ang[i + 1]; if (nx - t > best) { best = nx - t; dir = (t + nx) / 2; } });
      const E = [O[0] + r * Math.cos(dir), O[1] + r * Math.sin(dir)];
      svg += `<line x1="${f(O[0])}" y1="${f(O[1])}" x2="${f(E[0])}" y2="${f(E[1])}" stroke="#0369a1" stroke-width="1.6"/><circle cx="${f(O[0])}" cy="${f(O[1])}" r="3" fill="#0369a1"/>`;
      labels.push({ p: [(O[0] + E[0]) / 2 + 12 * Math.sin(dir), (O[1] + E[1]) / 2 - 12 * Math.cos(dir)], tex: show.circle, cls: 'uc-lbl uc-val' });
      labels.push({ p: [O[0] + 10, O[1] - 10], tex: '\\mathrm{O}', cls: 'uc-lbl' });
    }
    return { W: FW, H: FH, svg, labels };
  }
  // 問題の図（解く前に見せる）
  function sceneFor(p) {
    const sides = {};
    if (p.kind === 'cosSide') {
      sides[p.y] = sideTex(p.sides2[p.y]); sides[p.z] = sideTex(p.sides2[p.z]); sides[p.x] = '?';
      return triangleScene(p.sides2, { sides, angle: { X: p.X, tex: deg(p.ang) } });
    }
    if (p.kind === 'cosAngle') {
      ['a', 'b', 'c'].forEach(k => { sides[k] = sideTex(p.sides2[k]); });
      return triangleScene(p.sides2, { sides, angle: { X: p.X, tex: '?' } });
    }
    ['a', 'b', 'c'].forEach(k => { sides[k] = sideTex(p.sides2[k]); });
    return triangleScene(p.sides2, { sides, angle: { X: p.big.toUpperCase(), tex: '?' } });
  }

  // 問題文の条件（b = 3，c = 5，A = 120° など）
  function givenTex(p) {
    const s = p.sides2;
    // 辺は a，b，c の順に書いてから角（教科書の書き方）
    if (p.kind === 'cosSide') return [p.y, p.z].sort().map(k => `${k} = ${sideTex(s[k])}`).join(',\\ ') + `,\\ ${p.X} = ${deg(p.ang)}`;
    return `a = ${sideTex(s.a)},\\ b = ${sideTex(s.b)},\\ c = ${sideTex(s.c)}`;
  }

  return {
    COS, ROOT, PAIR, KIND_NAME,
    makeTriangle, anglesOf, classify, isTri, sideTex,
    generateSide, sideLines,
    generateAngle, judgeAngle, angleLines,
    generateKind, judgeKind, kindLines,
    triangleScene, sceneFor, givenTex
  };
}));
