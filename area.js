// trian.go 三角形の面積の練習（プリント「三角形の面積 #01〜#03」）
//   areaSAS ：㉒ 2辺と間の角から面積（S = ½bc sin A）．2角がわかるとき（残りの角を出す），正三角形
//   areaSSS ：㉓ 3辺から面積（余弦定理で cos → sin² + cos² = 1 で sin → 面積）
//   areaIn  ：㉔ 内接円・外接円の半径（S = ½r(a + b + c)，a/sin A = 2R）
//   areaPoly：㉕ 多角形の面積（正多角形，四角形を対角線で2つに分ける，円に内接する四角形）
// 答えはいつも「値の2乗が有理数」の形（k√m/n）にして，三角比と同じ入力欄（分数・√）で答える．
// 四角形の面積は2つの三角形の和なので，√ の中がそろう組み合わせだけを出す（3 + 5√3 のような和は出さない）．
// 長さの答え（対角線・辺）は k√m の欄で答える．
// ブラウザでは window.TrianArea，Node では require('./area.js')
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./core.js'), require('./wide.js'));
  else root.TrianArea = factory(root.TrianCore, root.TrianWide);
}(typeof self !== 'undefined' ? self : this, function (C, WD) {
  'use strict';

  const RAD = Math.PI / 180;
  const gcd = (a, b) => (a === 0 ? Math.abs(b) : C.gcd(Math.abs(a), Math.abs(b)));
  const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
  const randInt = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
  const tx = t => '$' + t + '$';
  const deg = d => d + '^\\circ';
  const rm = s => `\\mathrm{${s}}`;
  const sideTex = n2 => C.sqrtTex(n2);
  const sqTex = n2 => (C.simplifySqrt(n2).m === 1 ? `${sideTex(n2)}^2` : `(${sideTex(n2)})^2`);
  const isSq = n => n > 0 && Math.round(Math.sqrt(n)) ** 2 === n;
  const LETTERS = ['A', 'B', 'C'];
  // 角 X をはさむ2辺（½bc sin A の順）
  const PAIR = { A: ['b', 'c'], B: ['c', 'a'], C: ['a', 'b'] };
  const HALF = '\\frac{1}{2}';

  // sin² の値 [分子, 分母]，sin の TeX，sin = (num/den)√root
  const S2 = { 30: [1, 4], 45: [1, 2], 60: [3, 4], 90: [1, 1], 120: [3, 4], 135: [1, 2], 150: [1, 4] };
  const SIN = { 30: '\\frac{1}{2}', 45: '\\frac{1}{\\sqrt{2}}', 60: '\\frac{\\sqrt{3}}{2}', 90: '1', 120: '\\frac{\\sqrt{3}}{2}', 135: '\\frac{1}{\\sqrt{2}}', 150: '\\frac{1}{2}' };
  const SINQ = { 30: [1, 2, 1], 150: [1, 2, 1], 90: [1, 1, 1], 60: [1, 2, 3], 120: [1, 2, 3], 45: [1, 2, 2], 135: [1, 2, 2] };
  const COS = { 60: '\\frac{1}{2}', 90: '0', 120: '-\\frac{1}{2}' };
  const ANG = [30, 45, 60, 90, 120, 135, 150];
  // 辺の2乗の候補（k√m，m は 1，2，3，6）
  const SQ = [];
  for (let k = 1; k <= 6; k++) [1, 2, 3, 6].forEach(m => { if (k * k * m <= 108) SQ.push(k * k * m); });

  function pickW(rng, list) {
    const total = list.reduce((s, x) => s + x[1], 0);
    let t = rng() * total;
    for (const [v, w] of list) { if (t < w) return v; t -= w; }
    return list[list.length - 1][0];
  }

  // ---------- 値（2乗が有理数の数） ----------
  // { s: 符号, n2, d2 }：s√(n2/d2)．wide.js の judgeSigned の target と同じ形
  function Q(n2, d2, s) {
    if (n2 === 0) return { s: 0, n2: 0, d2: 1 };
    const g = gcd(n2, d2);
    return { s: s || 1, n2: n2 / g, d2: d2 / g };
  }
  const vTex = v => (v.s === 0 ? '0' : (v.s < 0 ? '-' : '') + C.rationalizedTex(v.n2, v.d2));
  const vNum = v => v.s * Math.sqrt(v.n2 / v.d2);
  const vMul = (v, n2, d2) => Q(v.n2 * n2, v.d2 * d2, v.s);
  // 有理化した形 k√m / d
  function shape(v) {
    const g = gcd(v.n2, v.d2), n = v.n2 / g, d = v.d2 / g;
    const s = C.simplifySqrt(n * d), g2 = gcd(s.k, d);
    return { k: s.k / g2, m: s.m, d: d / g2 };
  }
  // 答えとして見やすいか（√ の中・分母・係数が大きすぎない）
  const nice = (v, mMax, dMax) => { const s = shape(v); return s.m <= mMax && s.d <= dMax && s.k <= 400; };
  // 分数 p/q（符号つき）の TeX
  function fracTex(p, q) {
    const g = gcd(p, q); p /= g; q /= g;
    if (q === 1) return String(p);
    return `${p < 0 ? '-' : ''}\\frac{${Math.abs(p)}}{${q}}`;
  }
  // 有理数 × √root の和をまとめる（四角形の面積）．terms：[[分子, 分母]]，root は共通
  function sumQ(terms, root) {
    let n = 0, d = 1;
    terms.forEach(([a, b]) => { n = n * b + a * d; d *= b; const g = gcd(n, d); n /= g; d /= g; });
    return Q(n * n * root, d * d);
  }
  // ½·y·z·sin X（y, z は2乗で）の値
  const triArea = (y2, z2, ang) => Q(y2 * z2 * S2[ang][0], 4 * S2[ang][1]);
  // ½·y·z·sin X を「有理数 × √root」で（y, z は整数のとき）
  const triAreaQ = (y, z, ang) => { const [a, b, r] = SINQ[ang]; return { q: [y * z * a, 2 * b], root: r }; };
  // 3辺の2乗から 16S²（ヘロンの公式を2乗して整理した形）
  const sixteenS2 = (a2, b2, c2) => 2 * (a2 * b2 + b2 * c2 + c2 * a2) - (a2 * a2 + b2 * b2 + c2 * c2);
  // 整数の3辺（正三角形は除く）
  function intTriangle(rng, lo, hi) {
    for (;;) {
      const a = randInt(rng, lo, hi), b = randInt(rng, lo, hi), c = randInt(rng, lo, hi);
      if (a + b <= c || b + c <= a || c + a <= b) continue;
      if (a === b && b === c) continue;
      return { a, b, c };
    }
  }
  // 3辺の整数で，1つの角が 60°・90°・120° の三角形 { ang, y, z, x }（x が ang の向かいの辺）
  const FAMOUS_TRI = [];
  for (let y = 1; y <= 10; y++) {
    for (let z = 1; z <= 10; z++) {
      [[60, -1], [120, 1]].forEach(([ang, sg]) => {
        const x2 = y * y + z * z + sg * y * z;
        if (!isSq(x2) || (y === z && ang === 60)) return;
        const x = Math.sqrt(x2);
        if (x > 16 || x === y || x === z) return; // 二等辺は除く
        FAMOUS_TRI.push({ ang, y, z, x });
      });
    }
  }
  [[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10], [5, 12, 13], [12, 5, 13]].forEach(([y, z, x]) => FAMOUS_TRI.push({ ang: 90, y, z, x }));

  // ---------- 行（答える欄）と判定 ----------
  // rows：[{ key, type: 'val'|'side', tex, neg, target | target2, traps: [{ v, hint }] }]
  const HALF_HINT = '面積の公式 S = ½bc sin A の ½ を忘れていませんか．';
  function judgeRow(p, key, ans) {
    const row = p.rows.find(r => r.key === key);
    if (!row) return { status: 'wrong', hint: '' };
    if (row.type === 'side') return C.judgeSide(ans, row.target2);
    const r = WD.judgeSigned(ans, row.target);
    if (r.status === 'wrong' && row.traps && !ans.neg) {
      for (const t of row.traps) {
        const q = C.judgeRatio(ans, { n: t.v.n2, d: t.v.d2 });
        if (q.status !== 'wrong' && q.status !== 'empty' && q.status !== 'invalid') return { status: 'wrong', hint: t.hint };
      }
    }
    return r;
  }
  const valRow = (key, tex, target, extra) => Object.assign({ key, type: 'val', tex, target }, extra || {});
  const sideRow = (key, tex, target2) => ({ key, type: 'side', tex, target2 });
  const areaRow = (key, tex, v) => valRow(key, tex, v, { traps: [{ v: vMul(v, 4, 1), hint: HALF_HINT }] });

  // 3辺 s（整数）の三角形の角 X について，cos X = p/q と sin X
  function cosSin(s, X) {
    const x = X.toLowerCase(), [y, z] = PAIR[X];
    const num = s[y] * s[y] + s[z] * s[z] - s[x] * s[x], den = 2 * s[y] * s[z];
    const g = gcd(num, den), p = num / g, q = den / g;
    return { x, y, z, num, den, p, q, cos: Q(p * p, q * q, p < 0 ? -1 : 1), sin: Q(q * q - p * p, q * q) };
  }
  // 3辺から，余弦定理 → 相互関係 → 面積 の解説行（㉓・㉔ で使う）
  function cosSinLines(s, X, cs) {
    const { x, y, z } = cs;
    const L = [];
    const raw = `${cs.num < 0 ? '-' : ''}\\frac{${Math.abs(cs.num)}}{${cs.den}}`;
    const red = fracTex(cs.num, cs.den);
    L.push({ text: '余弦定理により', tex: `\\cos ${X} = \\frac{${y}^2 + ${z}^2 - ${x}^2}{2${y}${z}} = \\frac{${s[y]}^2 + ${s[z]}^2 - ${s[x]}^2}{2 \\cdot ${s[y]} \\cdot ${s[z]}} = ${cs.num === 0 ? '0' : raw === red ? red : raw + ' = ' + red}` });
    if (cs.p === 0) {
      L.push({ text: `${tx(`0^\\circ < ${X} < 180^\\circ`)} であるから ${tx(`${X} = 90^\\circ`)}（直角三角形）．よって`, tex: `\\sin ${X} = 1` });
      return L;
    }
    const cosT = fracTex(cs.p, cs.q);
    L.push({ text: `${tx(`\\sin ${X} > 0`)} であるから`, tex: `\\sin ${X} = \\sqrt{1 - \\cos^2 ${X}} = \\sqrt{1 - \\left(${cosT}\\right)^2} = \\sqrt{\\frac{${cs.q * cs.q - cs.p * cs.p}}{${cs.q * cs.q}}} = ${vTex(cs.sin)}` });
    return L;
  }
  // S = ½yz sin X の行（3辺が整数のとき）
  const areaLine = (s, X, cs, S, lead) => ({ text: lead || 'したがって', tex: `S = ${HALF}${cs.y}${cs.z}\\sin ${X} = ${HALF} \\cdot ${s[cs.y]} \\cdot ${s[cs.z]} \\cdot ${vTex(cs.sin)} = ${vTex(S)}` });

  // ================= ㉒ 2辺と間の角 =================
  const SAS_W = [[30, 2], [45, 1.5], [60, 2], [90, 0.6], [120, 2], [135, 1.5], [150, 2]];
  function generateSAS(rng) {
    const r = rng();
    if (r < 0.14) return generateEqui(rng);
    if (r < 0.38) return generateDerived(rng);
    const X = pick(rng, LETTERS), ang = pickW(rng, SAS_W);
    let y2 = Math.pow(randInt(rng, 2, 9), 2), z2 = Math.pow(randInt(rng, 2, 9), 2);
    // ときどき1辺に √2・√3 を含める
    if (rng() < 0.25) { const k = randInt(rng, 1, 4); y2 = k * k * pick(rng, [2, 3]); if (rng() < 0.5) { const t = y2; y2 = z2; z2 = t; } }
    const [yk, zk] = PAIR[X];
    const S = triArea(y2, z2, ang);
    const s2 = {}; s2[yk] = y2; s2[zk] = z2;
    const given = [[yk, y2], [zk, z2]].sort((u, v) => (u[0] < v[0] ? -1 : 1)).map(([k, v]) => `${k} = ${sideTex(v)}`).join(',\\ ') + `,\\ ${X} = ${deg(ang)}`;
    return {
      kind: 'area', cat: 'areaSAS', sub: 'sas', X, y: yk, z: zk, ang, s2, S,
      key: JSON.stringify(['sas', X, ang, y2, z2]),
      prompt: `△ABC において ${tx(given)} のとき，△ABC の面積 $S$ を求めなさい．`,
      rows: [areaRow('S', 'S =', S)]
    };
  }
  function sasLines(p) {
    const { X, y, z, ang } = p, y2 = p.s2[y], z2 = p.s2[z];
    return [
      { text: '', tex: `S = ${HALF}${y}${z}\\sin ${X} = ${HALF} \\cdot ${sideTex(y2)} \\cdot ${sideTex(z2)} \\cdot \\sin ${deg(ang)}` },
      { text: '', tex: `= ${HALF} \\cdot ${sideTex(y2)} \\cdot ${sideTex(z2)} \\cdot ${SIN[ang]} = ${vTex(p.S)}` }
    ];
  }

  // 2辺と，その間にない2つの角（間の角は 180° からひいて出す）．3つの角はすべて有名角
  const TRI_ANG = [];
  ANG.forEach(aY => ANG.forEach(aZ => { const aX = 180 - aY - aZ; if (ANG.indexOf(aX) >= 0 && !(aX === 60 && aY === 60)) TRI_ANG.push([aX, aY, aZ]); }));
  function generateDerived(rng) {
    for (let t = 0; t < 500; t++) {
      const [aX, aY, aZ] = pick(rng, TRI_ANG);
      const y2 = pick(rng, SQ.filter(v => v >= 4));
      // 正弦定理 y/sin Y = z/sin Z から z² を決める（2辺と2角が矛盾しないように）
      const num = y2 * S2[aZ][0] * S2[aY][1], den = S2[aZ][1] * S2[aY][0];
      if (num % den) continue;
      const z2 = num / den;
      if (z2 > 108) continue;
      const X = pick(rng, LETTERS), [yk, zk] = PAIR[X];
      const Y = yk.toUpperCase(), Z = zk.toUpperCase();
      const S = triArea(y2, z2, aX);
      const s2 = {}; s2[yk] = y2; s2[zk] = z2;
      const angs = {}; angs[X] = aX; angs[Y] = aY; angs[Z] = aZ;
      const sides = [[yk, y2], [zk, z2]].sort((u, v) => (u[0] < v[0] ? -1 : 1)).map(([k, v]) => `${k} = ${sideTex(v)}`);
      const angTx = [[Y, aY], [Z, aZ]].sort((u, v) => (u[0] < v[0] ? -1 : 1)).map(([k, v]) => `${k} = ${deg(v)}`);
      return {
        kind: 'area', cat: 'areaSAS', sub: 'derived', X, y: yk, z: zk, ang: aX, angs, s2, S,
        key: JSON.stringify(['der', X, aX, aY, y2]),
        prompt: `△ABC において ${tx(sides.concat(angTx).join(',\\ '))} のとき，△ABC の面積 $S$ を求めなさい．`,
        rows: [areaRow('S', 'S =', S)]
      };
    }
    return generateEqui(rng);
  }
  function derivedLines(p) {
    const { X, y, z } = p, Y = y.toUpperCase(), Z = z.toUpperCase();
    return [
      { text: `わかっている2辺 ${tx(y)}，${tx(z)} の<b>間の角は ${tx(X)}</b>．まず ${tx(X)} を求める．`, tex: `${X} = 180^\\circ - (${deg(p.angs[Y])} + ${deg(p.angs[Z])}) = ${deg(p.ang)}` },
      { text: 'よって', tex: `S = ${HALF}${y}${z}\\sin ${X} = ${HALF} \\cdot ${sideTex(p.s2[y])} \\cdot ${sideTex(p.s2[z])} \\cdot ${SIN[p.ang]} = ${vTex(p.S)}` }
    ];
  }

  // 正三角形
  function generateEqui(rng) {
    const s2 = rng() < 0.75 ? Math.pow(randInt(rng, 2, 8), 2) : pick(rng, [2, 3, 8, 12, 18, 27]);
    const S = Q(s2 * s2 * 3, 16);
    return {
      kind: 'area', cat: 'areaSAS', sub: 'equi', side2: s2, S,
      key: JSON.stringify(['equi', s2]),
      prompt: `1辺の長さが ${tx(sideTex(s2))} の正三角形の面積 $S$ を求めなさい．`,
      rows: [areaRow('S', 'S =', S)]
    };
  }
  function equiLines(p) {
    const s = sideTex(p.side2);
    return [
      { text: '正三角形の1つの角は 60° だから，2辺が ' + tx(s) + '，その間の角が 60° の三角形として', tex: `S = ${HALF} \\cdot ${s} \\cdot ${s} \\cdot \\sin 60^\\circ = ${HALF} \\cdot ${s} \\cdot ${s} \\cdot ${SIN[60]} = ${vTex(p.S)}` }
    ];
  }

  // ================= ㉓ 3辺から面積 =================
  function generateSSS(rng) {
    for (let t = 0; t < 2000; t++) {
      const s = intTriangle(rng, 2, 9);
      const X = pick(rng, LETTERS);
      const cs = cosSin(s, X);
      if (cs.p === 0 && rng() < 0.6) continue; // 直角は少なめに
      const S = Q(s[cs.y] * s[cs.y] * s[cs.z] * s[cs.z] * (cs.q * cs.q - cs.p * cs.p), 4 * cs.q * cs.q);
      if (!nice(S, 99, 8) || !nice(cs.sin, 120, 99)) continue;
      return {
        kind: 'area', cat: 'areaSSS', sub: 'sss', s, X, cs, S,
        key: JSON.stringify(['sss', s, X]),
        prompt: `△ABC において ${tx(`a = ${s.a},\\ b = ${s.b},\\ c = ${s.c}`)} のとき，${tx('\\cos ' + X)}，${tx('\\sin ' + X)} の値と，△ABC の面積 $S$ を求めなさい．`,
        rows: [valRow('cos', `\\cos ${X} =`, cs.cos, { neg: true }), valRow('sin', `\\sin ${X} =`, cs.sin, { traps: [{ v: Q(cs.p * cs.p, cs.q * cs.q), hint: `sin ${X} = √(1 − cos²${X}) です．` }] }), areaRow('S', 'S =', S)]
      };
    }
    return generateSSS(Math.random);
  }
  function sssLines(p) {
    return cosSinLines(p.s, p.X, p.cs).concat([areaLine(p.s, p.X, p.cs, p.S)]);
  }

  // ================= ㉔ 内接円・外接円の半径 =================
  // r = 2S/(a + b + c)
  const inR = (S, P) => Q(4 * S.n2, S.d2 * P * P);
  const R_HINT = 'S = ½r(a + b + c) です．両辺を2倍してから a + b + c でわりましょう．';
  const rRow = (r, S, P) => valRow('r', 'r =', r, { traps: [{ v: Q(S.n2, S.d2 * P * P), hint: R_HINT }] });
  function rLines(s, S, r) {
    const P = s.a + s.b + s.c;
    return [
      { text: `${tx('S = \\frac{1}{2}r(a + b + c)')} であるから`, tex: `${vTex(S)} = ${HALF}r(${s.a} + ${s.b} + ${s.c})` },
      { text: 'よって', tex: `r = ${vTex(S)} \\times \\frac{2}{${P}} = ${vTex(r)}` }
    ];
  }
  function generateIn(rng) {
    const sub = pickW(rng, [['r3', 0.4], ['rSAS', 0.3], ['Rr', 0.3]]);
    if (sub === 'r3') {
      for (let t = 0; t < 3000; t++) {
        const s = intTriangle(rng, 2, 9);
        const cs = cosSin(s, 'A');
        const S = Q(s.b * s.b * s.c * s.c * (cs.q * cs.q - cs.p * cs.p), 4 * cs.q * cs.q);
        const r = inR(S, s.a + s.b + s.c);
        if (!nice(S, 99, 8) || !nice(r, 99, 9) || !nice(cs.sin, 120, 99)) continue;
        return {
          kind: 'area', cat: 'areaIn', sub, s, X: 'A', cs, S, r,
          key: JSON.stringify(['r3', s]),
          prompt: `△ABC において ${tx(`a = ${s.a},\\ b = ${s.b},\\ c = ${s.c}`)} のとき，△ABC の面積 $S$ と内接円の半径 $r$ を求めなさい．`,
          rows: [areaRow('S', 'S =', S), rRow(r, S, s.a + s.b + s.c)]
        };
      }
    }
    const f = pick(rng, FAMOUS_TRI), X = pick(rng, LETTERS), [yk, zk] = PAIR[X], x = X.toLowerCase();
    const s = {}; s[x] = f.x; s[yk] = f.y; s[zk] = f.z;
    const S = triArea(f.y * f.y, f.z * f.z, f.ang), P = s.a + s.b + s.c, r = inR(S, P);
    if (sub === 'rSAS') {
      const given = [[yk, f.y], [zk, f.z]].sort((u, v) => (u[0] < v[0] ? -1 : 1)).map(([k, v]) => `${k} = ${v}`).join(',\\ ') + `,\\ ${X} = ${deg(f.ang)}`;
      return {
        kind: 'area', cat: 'areaIn', sub, s, X, x, y: yk, z: zk, ang: f.ang, S, r,
        key: JSON.stringify(['rSAS', s, X]),
        prompt: `△ABC において ${tx(given)} のとき，${tx(x)} と，△ABC の面積 $S$，内接円の半径 $r$ を求めなさい．`,
        rows: [sideRow(x, `${x} =`, f.x * f.x), areaRow('S', 'S =', S), rRow(r, S, P)]
      };
    }
    // 外接円と内接円（1つの角が有名角）
    const R = Q(f.x * f.x * S2[f.ang][1], 4 * S2[f.ang][0]);
    return {
      kind: 'area', cat: 'areaIn', sub: 'Rr', s, X, x, y: yk, z: zk, ang: f.ang, S, r, R,
      key: JSON.stringify(['Rr', s]),
      prompt: `△ABC において ${tx(`a = ${s.a},\\ b = ${s.b},\\ c = ${s.c}`)} のとき，外接円の半径 $R$ と内接円の半径 $r$ を求めなさい．`,
      rows: [valRow('R', 'R =', R, { traps: [{ v: vMul(R, 4, 1), hint: '正弦定理は a/sin A = 2R です．2 でわるのを忘れていませんか．' }] }), rRow(r, S, P)]
    };
  }
  function inLines(p) {
    const s = p.s;
    if (p.sub === 'r3') {
      const L = cosSinLines(s, 'A', p.cs);
      L.push(areaLine(s, 'A', p.cs, p.S, '△ABC の面積 S は'));
      return L.concat(rLines(s, p.S, p.r));
    }
    const { X, x, y, z, ang } = p;
    if (p.sub === 'rSAS') {
      const sign = ang === 60 ? ` - ${s[y] * s[z]}` : ` + ${s[y] * s[z]}`;
      const first = ang === 90
        ? [{ text: `${tx(X + ' = 90^\\circ')} であるから，三平方の定理により`, tex: `${x}^2 = ${y}^2 + ${z}^2 = ${s[y]}^2 + ${s[z]}^2 = ${s[x] * s[x]}` }]
        : [{ text: '余弦定理により', tex: `${x}^2 = ${y}^2 + ${z}^2 - 2${y}${z}\\cos ${X} = ${s[y]}^2 + ${s[z]}^2 - 2 \\cdot ${s[y]} \\cdot ${s[z]} \\cdot ${ang === 120 ? `\\left(${COS[ang]}\\right)` : COS[ang]}` },
          { text: '', tex: `= ${s[y] * s[y]} + ${s[z] * s[z]}${sign} = ${s[x] * s[x]}` }];
      return first.concat([
        { text: `${tx(x + ' > 0')} であるから`, tex: `${x} = ${s[x]}` },
        { text: '△ABC の面積 S は', tex: `S = ${HALF}${y}${z}\\sin ${X} = ${HALF} \\cdot ${s[y]} \\cdot ${s[z]} \\cdot ${SIN[ang]} = ${vTex(p.S)}` }
      ]).concat(rLines(s, p.S, p.r));
    }
    // Rr
    const num = s[y] * s[y] + s[z] * s[z] - s[x] * s[x], den = 2 * s[y] * s[z];
    return [
      { text: `${ang === 60 ? `角 ${tx(X)} を調べる（どの角からでも R は求められるが，${tx(X)} なら cos がきりのよい値になる）．` : `最大の辺 ${tx(x)} の向かいの角 ${tx(X)} を調べる．`}余弦定理により`, tex: `\\cos ${X} = \\frac{${y}^2 + ${z}^2 - ${x}^2}{2${y}${z}} = \\frac{${s[y]}^2 + ${s[z]}^2 - ${s[x]}^2}{2 \\cdot ${s[y]} \\cdot ${s[z]}} = ${fracTex(num, den)}` },
      { text: `${tx(`0^\\circ < ${X} < 180^\\circ`)} であるから`, tex: `${X} = ${deg(ang)}` },
      { text: `正弦定理 ${tx(`\\frac{${x}}{\\sin ${X}} = 2R`)} により`, tex: `R = \\frac{${x}}{2\\sin ${X}} = \\frac{${s[x]}}{2 \\cdot ${SIN[ang]}} = ${vTex(p.R)}` },
      { text: '△ABC の面積 S は', tex: `S = ${HALF}${y}${z}\\sin ${X} = ${HALF} \\cdot ${s[y]} \\cdot ${s[z]} \\cdot ${SIN[ang]} = ${vTex(p.S)}` }
    ].concat(rLines(s, p.S, p.r));
  }

  // ================= ㉕ 多角形の面積 =================
  const POLY_NAME = { 3: '正三角形', 4: '正方形', 6: '正六角形', 8: '正八角形', 12: '正十二角形' };
  // 外接する正多角形：O から頂点までの長さの2乗 d² = r²/cos²(180°/n)（[分子, 分母] を r² にかける）
  const OUT_D2 = { 3: [4, 1], 4: [2, 1], 6: [4, 3] };
  const COS_HALF = { 3: '\\cos 60^\\circ', 4: '\\cos 45^\\circ', 6: '\\cos 30^\\circ' };
  const COS_HALF_V = { 3: '\\frac{1}{2}', 4: '\\frac{1}{\\sqrt{2}}', 6: '\\frac{\\sqrt{3}}{2}' };
  function generateRegular(rng) {
    const out = rng() < 0.3;
    const n = out ? pickW(rng, [[6, 3], [3, 1.5], [4, 1]]) : pickW(rng, [[6, 3], [3, 1.5], [8, 1.5], [12, 1.5], [4, 0.6]]);
    const r = randInt(rng, 1, 6), c = 360 / n;
    let S, d2 = null;
    if (!out) S = Q(n * n * Math.pow(r, 4) * S2[c][0], 4 * S2[c][1]);
    else {
      d2 = Q(r * r * OUT_D2[n][0], OUT_D2[n][1]);
      S = Q(n * n * d2.n2 * d2.n2 * S2[c][0], 4 * d2.d2 * d2.d2 * S2[c][1]);
    }
    return {
      kind: 'area', cat: 'areaPoly', sub: 'regular', out, n, r, c, d2, S,
      key: JSON.stringify(['reg', out, n, r]),
      prompt: `半径 ${tx(r)} の円に${out ? '外接' : '内接'}する${POLY_NAME[n]}の面積 $S$ を求めなさい．`,
      rows: [areaRow('S', 'S =', S)]
    };
  }
  function regularLines(p) {
    const { n, r, c } = p;
    if (!p.out) {
      return [
        { text: `円の中心 O と各頂点を結ぶと，2辺が ${tx(r)}，その間の角が ${tx(`360^\\circ \\div ${n} = ${deg(c)}`)} の三角形 ${n} 個に分けられる．`, tex: '' },
        { text: 'よって', tex: `S = ${n} \\times ${HALF} \\cdot ${r} \\cdot ${r} \\cdot \\sin ${deg(c)} = ${n} \\times ${HALF} \\cdot ${r} \\cdot ${r} \\cdot ${SIN[c]} = ${vTex(p.S)}` }
      ];
    }
    const h = 180 / n, dT = vTex(p.d2);
    return [
      { text: `円の中心 O と各頂点を結ぶと，頂角が ${tx(`360^\\circ \\div ${n} = ${deg(c)}`)} の二等辺三角形 ${n} 個に分けられる．O から各辺までの距離（高さ）は半径 ${tx(r)}．`, tex: '' },
      { text: `O から辺に垂線を下ろすと，頂角の半分 ${tx(deg(h))} の直角三角形ができる．O から頂点までの長さを ${tx('d')} とすると ${tx(`${COS_HALF[n]} = \\frac{${r}}{d}`)} だから`, tex: `d = \\frac{${r}}{${COS_HALF[n]}} = ${r} \\div ${COS_HALF_V[n]} = ${dT}` },
      { text: 'よって', tex: `S = ${n} \\times ${HALF} \\cdot d \\cdot d \\cdot \\sin ${deg(c)} = ${n} \\times ${HALF} \\cdot ${/\\/.test(dT) ? `\\left(${dT}\\right)` : dT}^2 \\cdot ${SIN[c]} = ${vTex(p.S)}` }
    ];
  }

  // √ の中がそろう角の組（四角形の2つの三角形）
  const FAMILY = [[30, 150, 90], [60, 120], [45, 135]];
  const famOf = a => FAMILY.find(f => f.indexOf(a) >= 0);
  // 四角形が凸か（頂点の順に外積の符号がそろう）
  function convex(pts) {
    let sg = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length], r = pts[(i + 2) % pts.length];
      const cr = (q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]);
      if (Math.abs(cr) < 1e-6) return false;
      if (sg === 0) sg = Math.sign(cr); else if (Math.sign(cr) !== sg) return false;
    }
    return true;
  }
  // 頂点 V から，点 W への向きを ang 度まわした向きに長さ len の点（sgn：まわす向き）
  function rayPoint(V, W, ang, len, sgn) {
    const base = Math.atan2(W[1] - V[1], W[0] - V[0]) + sgn * ang * RAD;
    return [V[0] + len * Math.cos(base), V[1] + len * Math.sin(base)];
  }
  // 頂点の内角が ang 度になるよう2点 (Q, R) と頂点 V を書く TeX
  const angTex = (Q, V, R) => `\\angle ${rm(Q + V + R)}`;
  const segName = (P, R) => (P < R ? P + R : R + P);
  const segTex = (P, R) => rm(segName(P, R));

  // 対角線 AC で2つに分ける（三角形の2辺とその間の角が図に書いてある）
  function generateQuadSplit(rng) {
    for (let t = 0; t < 500; t++) {
      const fam = pickW(rng, [[FAMILY[0], 1.2], [FAMILY[1], 1.2], [FAMILY[2], 0.8]]);
      const a1 = pick(rng, fam), a2 = pick(rng, fam);
      const ac = randInt(rng, 4, 8), s1 = randInt(rng, 2, ac + 1), s2 = randInt(rng, 2, ac + 1);
      const v1 = pick(rng, ['A', 'C']), v2 = pick(rng, ['A', 'C']);
      const P = { A: [0, 0], C: [ac, 0] };
      // B は AC の下側，D は上側
      P.B = rayPoint(P[v1], P[v1 === 'A' ? 'C' : 'A'], a1, s1, v1 === 'A' ? -1 : 1);
      P.D = rayPoint(P[v2], P[v2 === 'A' ? 'C' : 'A'], a2, s2, v2 === 'A' ? 1 : -1);
      if (!convex([P.A, P.B, P.C, P.D])) continue;
      // つぶれた形は除く（どの内角も 25° 以上 155° 以下）
      if (!quadOk(P)) continue;
      const t1 = triAreaQ(ac, s1, a1), t2 = triAreaQ(ac, s2, a2);
      const S1 = Q(t1.q[0] * t1.q[0] * t1.root, t1.q[1] * t1.q[1]), S2v = Q(t2.q[0] * t2.q[0] * t2.root, t2.q[1] * t2.q[1]);
      const S = sumQ([t1.q, t2.q], t1.root);
      const o1 = v1 === 'A' ? 'C' : 'A', o2 = v2 === 'A' ? 'C' : 'A';
      const g = {
        e1: segName('B', v1), e2: segName('D', v2),
        an1: angTex('B', v1, o1), an2: angTex(o2, v2, 'D')
      };
      const given = `${rm(g.e1)} = ${s1},\\ \\mathrm{AC} = ${ac},\\ ${g.an1} = ${deg(a1)},\\ ${rm(g.e2)} = ${s2},\\ ${g.an2} = ${deg(a2)}`;
      return {
        kind: 'area', cat: 'areaPoly', sub: 'quadSplit', P, ac, s1, s2, a1, a2, v1, v2, g, S1, S2: S2v, S,
        key: JSON.stringify(['qs', ac, s1, s2, a1, a2, v1, v2]),
        prompt: `図の四角形 ABCD（${tx(given)}）で，△ABC，△ACD の面積と，四角形 ABCD の面積 $S$ を求めなさい．`,
        rows: [areaRow('t1', '\\triangle \\mathrm{ABC} =', S1), areaRow('t2', '\\triangle \\mathrm{ACD} =', S2v), valRow('S', 'S =', S)]
      };
    }
    return generateCyclic(rng);
  }
  function quadOk(P) {
    const names = ['A', 'B', 'C', 'D'];
    return names.every((V, i) => {
      const Q1 = P[names[(i + 3) % 4]], R1 = P[names[(i + 1) % 4]], O = P[V];
      const u = [Q1[0] - O[0], Q1[1] - O[1]], v = [R1[0] - O[0], R1[1] - O[1]];
      const a = Math.acos((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]))) / RAD;
      return a > 25 && a < 155;
    }) && (() => {
      // 辺の長さが極端にちがう（文字が重なる）形も除く
      const L = names.map((V, i) => { const W2 = P[names[(i + 1) % 4]]; return Math.hypot(W2[0] - P[V][0], W2[1] - P[V][1]); });
      return Math.min.apply(null, L) >= 0.28 * Math.max.apply(null, L);
    })();
  }
  const sumTex = (v1, v2, S) => `${vTex(v1)} + ${vTex(v2)} = ${vTex(S)}`;
  function quadSplitLines(p) {
    const g = p.g;
    return [
      { text: '対角線 AC で2つの三角形に分ける．', tex: `\\triangle \\mathrm{ABC} = ${HALF} \\cdot ${rm(g.e1)} \\cdot \\mathrm{AC} \\cdot \\sin ${g.an1} = ${HALF} \\cdot ${p.s1} \\cdot ${p.ac} \\cdot ${SIN[p.a1]} = ${vTex(p.S1)}` },
      { text: '', tex: `\\triangle \\mathrm{ACD} = ${HALF} \\cdot \\mathrm{AC} \\cdot ${rm(g.e2)} \\cdot \\sin ${g.an2} = ${HALF} \\cdot ${p.ac} \\cdot ${p.s2} \\cdot ${SIN[p.a2]} = ${vTex(p.S2)}` },
      { text: 'よって，求める面積は', tex: `S = \\triangle \\mathrm{ABC} + \\triangle \\mathrm{ACD} = ${sumTex(p.S1, p.S2, p.S)}` }
    ];
  }

  // 対角線 BD を余弦定理で求めてから2つに分ける
  function generateQuadDiag(rng) {
    for (let t = 0; t < 500; t++) {
      const f = pick(rng, FAMOUS_TRI); // △BCD：BC = y，CD = z，∠C = ang，BD = x
      const fam = famOf(f.ang), a2 = pick(rng, fam), ab = randInt(rng, 2, 9);
      const P = { B: [0, 0], D: [f.x, 0] };
      // C は BD の下側（∠CBD を余弦定理で）
      const cosB = (f.y * f.y + f.x * f.x - f.z * f.z) / (2 * f.y * f.x);
      const angB = Math.acos(cosB) / RAD;
      P.C = rayPoint(P.B, P.D, angB, f.y, -1);
      P.A = rayPoint(P.B, P.D, a2, ab, 1);
      if (!convex([P.A, P.B, P.C, P.D]) || !quadOk(P)) continue;
      const t1 = triAreaQ(ab, f.x, a2), t2 = triAreaQ(f.y, f.z, f.ang);
      const S1 = Q(t1.q[0] * t1.q[0] * t1.root, t1.q[1] * t1.q[1]), S2v = Q(t2.q[0] * t2.q[0] * t2.root, t2.q[1] * t2.q[1]);
      const S = sumQ([t1.q, t2.q], t1.root);
      const given = `\\mathrm{AB} = ${ab},\\ \\angle\\mathrm{ABD} = ${deg(a2)},\\ \\mathrm{BC} = ${f.y},\\ \\mathrm{CD} = ${f.z},\\ \\angle\\mathrm{BCD} = ${deg(f.ang)}`;
      return {
        kind: 'area', cat: 'areaPoly', sub: 'quadDiag', P, f, a2, ab, S1, S2: S2v, S,
        key: JSON.stringify(['qd', f, a2, ab]),
        prompt: `図の四角形 ABCD（${tx(given)}）で，対角線 BD の長さと，四角形 ABCD の面積 $S$ を求めなさい．`,
        rows: [sideRow('BD', '\\mathrm{BD} =', f.x * f.x), valRow('S', 'S =', S)]
      };
    }
    return generateCyclic(rng);
  }
  function quadDiagLines(p) {
    const f = p.f;
    const sign = f.ang === 60 ? ` - ${f.y * f.z}` : ` + ${f.y * f.z}`;
    return [
      f.ang === 90
        ? { text: '△BCD は ∠C = 90° の直角三角形．三平方の定理により', tex: `\\mathrm{BD}^2 = ${f.y}^2 + ${f.z}^2 = ${f.x * f.x}` }
        : { text: '△BCD において，余弦定理により', tex: `\\mathrm{BD}^2 = ${f.y}^2 + ${f.z}^2 - 2 \\cdot ${f.y} \\cdot ${f.z} \\cos ${deg(f.ang)} = ${f.y * f.y} + ${f.z * f.z}${sign} = ${f.x * f.x}` },
      { text: `${tx('\\mathrm{BD} > 0')} であるから`, tex: `\\mathrm{BD} = ${f.x}` },
      { text: 'よって', tex: `\\triangle \\mathrm{ABD} = ${HALF} \\cdot ${p.ab} \\cdot ${f.x} \\cdot \\sin ${deg(p.a2)} = ${HALF} \\cdot ${p.ab} \\cdot ${f.x} \\cdot ${SIN[p.a2]} = ${vTex(p.S1)}` },
      { text: '', tex: `\\triangle \\mathrm{BCD} = ${HALF} \\cdot ${f.y} \\cdot ${f.z} \\cdot \\sin ${deg(f.ang)} = ${HALF} \\cdot ${f.y} \\cdot ${f.z} \\cdot ${SIN[f.ang]} = ${vTex(p.S2)}` },
      { text: '求める面積は', tex: `S = \\triangle \\mathrm{ABD} + \\triangle \\mathrm{BCD} = ${sumTex(p.S1, p.S2, p.S)}` }
    ];
  }

  // 円に内接する四角形．P0，P1，P2，P3 は円の上に順に並ぶ頂点（ABCD を回したり裏返したりしたもの）
  //   わかっている：P0P1，P1P2，P2P3，∠P1 = θ．求める：対角線 P0P2，P3P0 = x，面積
  //   ∠P3 = 180° − θ なので，△P0P2P3 に余弦定理を使うと x の2次方程式
  const ORDERS = [];
  ['ABCD', 'DCBA'].forEach(w => { for (let i = 0; i < 4; i++) ORDERS.push((w + w).slice(i, i + 4).split('')); });
  function generateCyclic(rng) {
    for (let t = 0; t < 2000; t++) {
      const th = pickW(rng, [[60, 0.45], [120, 0.35], [90, 0.2]]);
      const s01 = randInt(rng, 1, 9), s12 = randInt(rng, 1, 9), s23 = randInt(rng, 1, 8);
      const cs = th === 60 ? -1 : th === 120 ? 1 : 0; // d² = s01² + s12² + cs·s01·s12
      const d2 = s01 * s01 + s12 * s12 + cs * s01 * s12;
      if (d2 <= s23 * s23) continue; // x がただ1つに決まるように（d > P2P3）
      let x;
      if (th === 90) { if (!isSq(d2 - s23 * s23)) continue; x = Math.sqrt(d2 - s23 * s23); }
      else {
        const disc = 4 * d2 - 3 * s23 * s23;
        if (!isSq(disc)) continue;
        const num = cs * s23 + Math.sqrt(disc); // 60°：(−s + √)/2，120°：(s + √)/2
        if (num % 2) continue;
        x = num / 2;
      }
      if (x < 1 || x > 12) continue;
      if (th !== 90 && isSq(d2) && rng() < 0.4) continue; // 対角線が √ になる問題を多めに
      const ord = pick(rng, ORDERS);
      const P = cyclicPoints(s01, s12, s23, th, ord);
      if (!P || !quadOk(P)) continue;
      // △P0P1P2 と △P0P2P3（sin θ = sin(180° − θ) なので √ の中はそろう）
      const t1 = triAreaQ(s01, s12, th), t2 = triAreaQ(s23, x, 180 - th);
      const S = sumQ([t1.q, t2.q], t1.root);
      const [p0, p1, p2, p3] = ord;
      const known = [[segName(p0, p1), s01], [segName(p1, p2), s12], [segName(p2, p3), s23]].sort((u, v) => (u[0] < v[0] ? -1 : 1));
      const given = known.map(([n, v]) => `${rm(n)} = ${v}`).join(',\\ ') + `,\\ \\angle${rm(p1)} = ${deg(th)}`;
      const diag = segName(p0, p2), side = segName(p3, p0);
      return {
        kind: 'area', cat: 'areaPoly', sub: 'cyclic', ord, th, s01, s12, s23, d2, x, P, S,
        T1: Q(t1.q[0] * t1.q[0] * t1.root, t1.q[1] * t1.q[1]), T2: Q(t2.q[0] * t2.q[0] * t2.root, t2.q[1] * t2.q[1]),
        diag, side,
        key: JSON.stringify(['cy', ord, th, s01, s12, s23]),
        prompt: `円に内接する四角形 ABCD において ${tx(given)} のとき，${diag}，${side} の長さと，四角形 ABCD の面積 $S$ を求めなさい．`,
        rows: [sideRow(diag, `${rm(diag)} =`, d2), sideRow(side, `${rm(side)} =`, x * x), valRow('S', 'S =', S)]
      };
    }
    return generateQuadSplit(rng);
  }
  // 円に内接する四角形の頂点の座標（図用）．P1 を原点に，P0 を x 軸の上に
  function cyclicPoints(s01, s12, s23, th, ord) {
    const [p0, p1, p2, p3] = ord;
    const Pm = {};
    Pm[p1] = [0, 0];
    Pm[p0] = [s01, 0];
    Pm[p2] = [s12 * Math.cos(th * RAD), s12 * Math.sin(th * RAD)];
    const O = circumcenter(Pm[p0], Pm[p1], Pm[p2]), R = Math.hypot(Pm[p1][0] - O[0], Pm[p1][1] - O[1]);
    // P2 を中心とする半径 s23 の円と外接円の交点のうち，直線 P0P2 について P1 と反対側
    const A2 = Pm[p2], dx = O[0] - A2[0], dy = O[1] - A2[1], dd = Math.hypot(dx, dy);
    const a = (s23 * s23 - R * R + dd * dd) / (2 * dd), h2 = s23 * s23 - a * a;
    if (h2 < 0) return null;
    const h = Math.sqrt(h2), mx = A2[0] + a * dx / dd, my = A2[1] + a * dy / dd;
    const cands = [[mx + h * dy / dd, my - h * dx / dd], [mx - h * dy / dd, my + h * dx / dd]];
    const side = q => (Pm[p2][0] - Pm[p0][0]) * (q[1] - Pm[p0][1]) - (Pm[p2][1] - Pm[p0][1]) * (q[0] - Pm[p0][0]);
    const s1 = side(Pm[p1]);
    const c = cands.find(q => side(q) * s1 < 0);
    if (!c) return null;
    Pm[p3] = c;
    // 2次方程式の正の解と図の長さが一致するか
    Pm._O = O; Pm._R = R;
    return Pm;
  }
  function circumcenter(A, B, Cc) {
    const d = 2 * (A[0] * (B[1] - Cc[1]) + B[0] * (Cc[1] - A[1]) + Cc[0] * (A[1] - B[1]));
    const a2 = A[0] * A[0] + A[1] * A[1], b2 = B[0] * B[0] + B[1] * B[1], c2 = Cc[0] * Cc[0] + Cc[1] * Cc[1];
    return [(a2 * (B[1] - Cc[1]) + b2 * (Cc[1] - A[1]) + c2 * (A[1] - B[1])) / d, (a2 * (Cc[0] - B[0]) + b2 * (A[0] - Cc[0]) + c2 * (B[0] - A[0])) / d];
  }
  function cyclicLines(p) {
    const [p0, p1, p2, p3] = p.ord, th = p.th, s = p.s23, x = p.x;
    const D = rm(p.diag), X = rm(p.side);
    const e01 = rm(segName(p0, p1)), e12 = rm(segName(p1, p2)), e23 = rm(segName(p2, p3));
    const L = [];
    const cs = th === 60 ? ` - ${p.s01 * p.s12}` : th === 120 ? ` + ${p.s01 * p.s12}` : '';
    const tri = str => str.split('').sort().join('');
    L.push({ text: `△${tri(p0 + p1 + p2)} に余弦定理を使うと`, tex: `${D}^2 = ${e01}^2 + ${e12}^2 - 2 \\cdot ${e01} \\cdot ${e12} \\cos \\angle ${rm(p1)} = ${p.s01}^2 + ${p.s12}^2 - 2 \\cdot ${p.s01} \\cdot ${p.s12} \\cos ${deg(th)}` });
    L.push({ text: '', tex: `= ${p.s01 * p.s01} + ${p.s12 * p.s12}${cs} = ${p.d2}` });
    L.push({ text: `${tx(D + ' > 0')} であるから`, tex: `${D} = ${sideTex(p.d2)}` });
    L.push({ text: '四角形 ABCD は円に内接するから，向かい合う角の和は 180°．', tex: `\\angle ${rm(p3)} = 180^\\circ - \\angle ${rm(p1)} = 180^\\circ - ${deg(th)} = ${deg(180 - th)}` });
    L.push({ text: `${tx(X + ' = x')} として，△${tri(p0 + p2 + p3)} に余弦定理を使うと`, tex: `${D}^2 = ${e23}^2 + x^2 - 2 \\cdot ${e23} \\cdot x \\cos ${deg(180 - th)}` });
    if (th === 90) {
      L.push({ text: 'よって', tex: `${p.d2} = ${s * s} + x^2 \\quad \\text{より} \\quad x^2 = ${p.d2 - s * s}` });
    } else {
      const lin = th === 60 ? `+ ${s === 1 ? '' : s}x` : `- ${s === 1 ? '' : s}x`; // cos 120° = −½ → +s x，cos 60° = ½ → −s x
      L.push({ text: 'よって', tex: `${p.d2} = ${s}^2 + x^2 ${lin}` });
      const b = th === 60 ? s : -s, c = s * s - p.d2; // x² + bx + c = 0
      const x1 = -b - x; // もう1つの解
      const term = (k, v) => (v === 0 ? '' : `${v > 0 ? '+' : '-'} ${Math.abs(v) === 1 && k ? '' : Math.abs(v)}${k}`);
      L.push({ text: '整理すると', tex: `x^2 ${term('x', b)} ${term('', c)} = 0` });
      L.push({ text: 'これを解くと', tex: `(x - ${x})(x ${x1 < 0 ? '+' : '-'} ${Math.abs(x1)}) = 0` });
    }
    L.push({ text: `${tx('x > 0')} であるから`, tex: `x = ${x} \\quad \\text{すなわち} \\quad ${X} = ${x}` });
    L.push({ text: 'したがって，四角形 ABCD の面積 S は', tex: `S = \\triangle ${rm(tri(p0 + p1 + p2))} + \\triangle ${rm(tri(p0 + p2 + p3))} = ${HALF} \\cdot ${p.s01} \\cdot ${p.s12} \\sin ${deg(th)} + ${HALF} \\cdot ${s} \\cdot ${x} \\sin ${deg(180 - th)}` });
    L.push({ text: '', tex: `= ${sumTex(p.T1, p.T2, p.S)}` });
    return L;
  }

  function generatePoly(rng) {
    const sub = pickW(rng, [['regular', 0.25], ['quadSplit', 0.22], ['quadDiag', 0.2], ['cyclic', 0.33]]);
    return { regular: generateRegular, quadSplit: generateQuadSplit, quadDiag: generateQuadDiag, cyclic: generateCyclic }[sub](rng);
  }

  // ================= 出題・解説 =================
  const GEN = { areaSAS: generateSAS, areaSSS: generateSSS, areaIn: generateIn, areaPoly: generatePoly };
  function generate(category, rng) { return GEN[category](rng || Math.random); }
  function lines(p) {
    return ({ sas: sasLines, derived: derivedLines, equi: equiLines, sss: sssLines, r3: inLines, rSAS: inLines, Rr: inLines, regular: regularLines, quadSplit: quadSplitLines, quadDiag: quadDiagLines, cyclic: cyclicLines })[p.sub](p);
  }

  // ================= 図 =================
  // cosrule.js の triangleScene と同じ形 { W, H, svg, labels } を返す（script.js の unitFigureHTML で描く）
  const FW = 360, FH = 230;
  const INK = '#0f172a', BLUE = '#0369a1';
  const f1 = v => v.toFixed(1);
  const unit = v => { const n = Math.hypot(v[0], v[1]) || 1; return [v[0] / n, v[1] / n]; };
  // P：{ 名前: [x, y] }（数学の座標，y は上向き）
  //   o.outline：外形の頂点の順．o.names：名前を書く頂点．o.segs：[[P, Q, dashed]]（対角線など）
  //   o.sides：[[P, Q, tex]]（辺の長さ．外形の外側に）．o.angles：[{ V, Q, R, tex }]
  //   o.circles：[{ c, r, dashed, tex, foot }]（tex を書く半径を1本．foot があればその点へ）
  function scene(P, o) {
    const pts = Object.keys(P).filter(k => k.charAt(0) !== '_').map(k => P[k]);
    const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
    (o.circles || []).forEach(c => { xs.push(c.c[0] - c.r, c.c[0] + c.r); ys.push(c.c[1] - c.r, c.c[1] + c.r); });
    const minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs), minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
    const big = (o.circles || []).some(c => !c.inner);
    const k = Math.min((FW - (big ? 64 : 100)) / (maxX - minX || 1), (FH - (big ? 56 : 70)) / (maxY - minY || 1));
    const ox = (FW - k * (maxX - minX)) / 2 - k * minX, oy = (FH + k * (maxY - minY)) / 2 + k * minY;
    const to = q => [ox + k * q[0], oy - k * q[1]];
    const S = {};
    Object.keys(P).forEach(n => { if (n.charAt(0) !== '_') S[n] = to(P[n]); });
    const out = o.outline.map(n => S[n]);
    const G = [out.reduce((s, q) => s + q[0], 0) / out.length, out.reduce((s, q) => s + q[1], 0) / out.length];
    const labels = [];
    let svg = '';
    (o.circles || []).forEach(c => {
      const O = to(c.c), r = k * c.r;
      svg += `<circle cx="${f1(O[0])}" cy="${f1(O[1])}" r="${f1(r)}" fill="none" stroke="${BLUE}" stroke-width="1.6" ${c.dashed ? 'stroke-dasharray="6 5"' : ''}/>`;
    });
    svg += `<polygon points="${out.map(q => f1(q[0]) + ',' + f1(q[1])).join(' ')}" fill="rgba(13,148,136,0.06)" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`;
    (o.segs || []).forEach(([a, b, dashed]) => {
      svg += `<line x1="${f1(S[a][0])}" y1="${f1(S[a][1])}" x2="${f1(S[b][0])}" y2="${f1(S[b][1])}" stroke="${dashed ? '#64748b' : INK}" stroke-width="${dashed ? 1.6 : 2}" ${dashed ? 'stroke-dasharray="6 5"' : ''}/>`;
    });
    (o.names || o.outline).forEach(n => {
      const u = unit([S[n][0] - G[0], S[n][1] - G[1]]);
      labels.push({ p: [S[n][0] + 18 * u[0], S[n][1] + 18 * u[1]], tex: rm(n), cls: 'uc-lbl uc-pt' });
      svg += `<circle cx="${f1(S[n][0])}" cy="${f1(S[n][1])}" r="3.5" fill="${INK}"/>`;
    });
    (o.sides || []).forEach(([a, b, t, ref, toward]) => {
      if (t == null) return;
      let M = [(S[a][0] + S[b][0]) / 2, (S[a][1] + S[b][1]) / 2];
      // toward：角の文字をよけて，その端の方へ少しずらす
      if (toward) M = [M[0] + 0.44 * (S[toward][0] - M[0]), M[1] + 0.44 * (S[toward][1] - M[1])];
      let nrm = unit([-(S[b][1] - S[a][1]), S[b][0] - S[a][0]]);
      const R0 = ref ? S[ref] : G;
      if (nrm[0] * (M[0] - R0[0]) + nrm[1] * (M[1] - R0[1]) < 0) nrm = [-nrm[0], -nrm[1]];
      labels.push({ p: [M[0] + 16 * nrm[0], M[1] + 16 * nrm[1]], tex: t, cls: 'uc-lbl uc-val' });
    });
    (o.angles || []).forEach(an => {
      const V = S[an.V], u1 = unit([S[an.Q][0] - V[0], S[an.Q][1] - V[1]]), u2 = unit([S[an.R][0] - V[0], S[an.R][1] - V[1]]);
      const rr = an.r || 18, s = [V[0] + rr * u1[0], V[1] + rr * u1[1]], e = [V[0] + rr * u2[0], V[1] + rr * u2[1]];
      const cross = u1[0] * u2[1] - u1[1] * u2[0];
      svg += `<path d="M ${f1(s[0])} ${f1(s[1])} A ${rr} ${rr} 0 0 ${cross > 0 ? 1 : 0} ${f1(e[0])} ${f1(e[1])}" class="uc-arc"/>`;
      const bis = unit([u1[0] + u2[0], u1[1] + u2[1]]);
      labels.push({ p: [V[0] + (rr + 18) * bis[0], V[1] + (rr + 18) * bis[1]], tex: an.tex, cls: 'uc-lbl uc-ang' });
    });
    (o.circles || []).forEach(c => {
      if (!c.tex) return;
      const O = to(c.c), r = k * c.r;
      let E;
      if (c.foot) E = to(c.foot);
      else if (c.toVertex && inside(O, out)) {
        // 頂点への半径．O から両どなりの辺までの距離がいちばん大きい頂点へ（辺の文字と重ならないように）
        const n = out.length;
        const dl = (Q1, R1) => Math.abs((R1[0] - Q1[0]) * (O[1] - Q1[1]) - (R1[1] - Q1[1]) * (O[0] - Q1[0])) / (Math.hypot(R1[0] - Q1[0], R1[1] - Q1[1]) || 1);
        let best = -1;
        out.forEach((V, i) => { const m = Math.min(dl(V, out[(i + 1) % n]), dl(V, out[(i + n - 1) % n])); if (m > best) { best = m; E = V; } });
      } else {
        // 頂点からいちばん離れた向きに1本
        const ang = out.map(q => Math.atan2(q[1] - O[1], q[0] - O[0])).sort((u, v) => u - v);
        let best = 0, dir = 0;
        ang.forEach((t, i) => { const nx = i === ang.length - 1 ? ang[0] + 2 * Math.PI : ang[i + 1]; if (nx - t > best) { best = nx - t; dir = (t + nx) / 2; } });
        E = [O[0] + r * Math.cos(dir), O[1] + r * Math.sin(dir)];
      }
      svg += `<line x1="${f1(O[0])}" y1="${f1(O[1])}" x2="${f1(E[0])}" y2="${f1(E[1])}" stroke="${BLUE}" stroke-width="1.6"/><circle cx="${f1(O[0])}" cy="${f1(O[1])}" r="3" fill="${BLUE}"/>`;
      const d = unit([E[0] - O[0], E[1] - O[1]]);
      if (c.foot && c.right) {
        // 接点で直角の印
        const along = unit(c.right === 'h' ? [1, 0] : [-d[1], d[0]]), m = 7;
        const p1 = [E[0] - m * d[0], E[1] - m * d[1]], p2 = [p1[0] + m * along[0], p1[1] + m * along[1]], p3 = [E[0] + m * along[0], E[1] + m * along[1]];
        svg += `<polyline points="${f1(p1[0])},${f1(p1[1])} ${f1(p2[0])},${f1(p2[1])} ${f1(p3[0])},${f1(p3[1])}" fill="none" stroke="${BLUE}" stroke-width="1.2"/>`;
      }
      const side = c.foot ? -1 : 1;
      labels.push({ p: [(O[0] + E[0]) / 2 + 11 * side * d[1], (O[1] + E[1]) / 2 - 11 * side * d[0]], tex: c.tex, cls: 'uc-lbl uc-val' });
      if (c.oName) labels.push({ p: [O[0] - 10 * d[0] + 4, O[1] - 10 * d[1] - 6], tex: c.oName, cls: 'uc-lbl' });
    });
    return { W: FW, H: FH, svg, labels };
  }

  // 点 X が凸多角形 pts の内側（辺の上をふくむ）か
  function inside(X, pts) {
    let sg = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const cr = (b[0] - a[0]) * (X[1] - a[1]) - (b[1] - a[1]) * (X[0] - a[0]);
      if (Math.abs(cr) < 1e-3 * Math.hypot(b[0] - a[0], b[1] - a[1])) continue; // 辺の上
      if (sg === 0) sg = Math.sign(cr); else if (Math.sign(cr) !== sg) return false;
    }
    return true;
  }
  // 3辺（数値）から頂点の座標：B を原点，C を x 軸の正の向き
  function triPts(a, b, c) {
    const cosB = (a * a + c * c - b * b) / (2 * a * c), sinB = Math.sqrt(Math.max(0, 1 - cosB * cosB));
    return { A: [c * cosB, c * sinB], B: [0, 0], C: [a, 0] };
  }
  function incircle(P, a, b, c) {
    const s = a + b + c;
    const I = [(a * P.A[0] + b * P.B[0] + c * P.C[0]) / s, (a * P.A[1] + b * P.B[1] + c * P.C[1]) / s];
    const area = Math.abs((P.B[0] - P.A[0]) * (P.C[1] - P.A[1]) - (P.C[0] - P.A[0]) * (P.B[1] - P.A[1])) / 2;
    return { c: I, r: 2 * area / s };
  }
  const OPP_ENDS = { a: ['B', 'C'], b: ['C', 'A'], c: ['A', 'B'] };
  // 三角形の図．sides：{ a: tex, ... }，angles：[{ X, tex }]，inc / circ：内接円・外接円の半径の文字
  function triScene(len, show) {
    const P = triPts(len.a, len.b, len.c);
    const o = { outline: ['A', 'B', 'C'], sides: [], angles: [], circles: [] };
    Object.keys(show.sides || {}).forEach(k => { const [u, v] = OPP_ENDS[k]; o.sides.push([u, v, show.sides[k]]); });
    (show.angles || []).forEach(an => { const [u, v] = { A: ['B', 'C'], B: ['C', 'A'], C: ['A', 'B'] }[an.X]; o.angles.push({ V: an.X, Q: u, R: v, tex: an.tex }); });
    if (show.circ) { const O = circumcenter(P.A, P.B, P.C); o.circles.push({ c: O, r: Math.hypot(P.A[0] - O[0], P.A[1] - O[1]), dashed: true, tex: show.circ, toVertex: true }); }
    if (show.inc) { const ic = incircle(P, len.a, len.b, len.c); o.circles.push({ c: ic.c, r: ic.r, inner: true, tex: show.inc, foot: [ic.c[0], 0], right: 'h' }); }
    return scene(P, o);
  }
  const lenOf = s2 => ({ a: Math.sqrt(s2.a), b: Math.sqrt(s2.b), c: Math.sqrt(s2.c) });
  // 2辺の2乗と間の角から，3辺の2乗（図用．数値）
  function fill3(s2, X, ang) {
    const x = X.toLowerCase(), [y, z] = PAIR[X], o = Object.assign({}, s2);
    o[x] = s2[y] + s2[z] - 2 * Math.sqrt(s2[y] * s2[z]) * Math.cos(ang * RAD);
    return o;
  }
  // 正多角形の図
  function regularScene(p) {
    const n = p.n, R = p.out ? 1 / Math.cos(Math.PI / n) : 1;
    const P = {};
    const names = [];
    for (let i = 0; i < n; i++) {
      const t = -Math.PI / 2 - Math.PI / n + 2 * Math.PI * i / n;
      const nm = 'V' + i; names.push(nm);
      P[nm] = [R * Math.cos(t), R * Math.sin(t)];
    }
    P.O = [0, 0];
    const o = { outline: names, names: [], segs: names.map(nm => ['O', nm, true]) };
    // 外接円（内接する多角形）か内接円（外接する多角形）．半径の文字は，内接は頂点へ，外接は辺の中点へ
    o.circles = [{ c: [0, 0], r: 1, inner: !!p.out, tex: String(p.r), foot: p.out ? [0, -1] : P.V0, right: p.out ? 'h' : null, oName: '\\mathrm{O}' }];
    // 中心角（V1 と V2 の間）
    o.angles = [{ V: 'O', Q: 'V1', R: 'V2', tex: deg(p.c), r: n >= 8 ? 26 : 16 }];
    return scene(P, o);
  }
  function sceneFor(p, when) {
    const ex = when === 'ex';
    if (p.sub === 'sas') {
      const sides = {}; sides[p.y] = sideTex(p.s2[p.y]); sides[p.z] = sideTex(p.s2[p.z]);
      return triScene(lenOf(fill3(p.s2, p.X, p.ang)), { sides, angles: [{ X: p.X, tex: deg(p.ang) }] });
    }
    if (p.sub === 'derived') {
      const sides = {}; sides[p.y] = sideTex(p.s2[p.y]); sides[p.z] = sideTex(p.s2[p.z]);
      const Y = p.y.toUpperCase(), Z = p.z.toUpperCase();
      const angles = [{ X: Y, tex: deg(p.angs[Y]) }, { X: Z, tex: deg(p.angs[Z]) }];
      if (ex) angles.push({ X: p.X, tex: deg(p.ang) });
      return triScene(lenOf(fill3(p.s2, p.X, p.ang)), { sides, angles });
    }
    if (p.sub === 'equi') {
      const t = sideTex(p.side2);
      return triScene({ a: 1, b: 1, c: 1 }, { sides: { a: t, b: t, c: t }, angles: ex ? [{ X: 'A', tex: '60^\\circ' }] : [] });
    }
    if (p.sub === 'sss' || p.sub === 'r3' || p.sub === 'Rr' || p.sub === 'rSAS') {
      const s = p.s, sides = { a: String(s.a), b: String(s.b), c: String(s.c) };
      const show = { sides, angles: [] };
      // 内接円をかく図では角の文字が円と重なるので，角は問題の図（rSAS，内接円なし）だけに書く
      if (p.sub === 'rSAS') { sides[p.x] = ex ? String(s[p.x]) : '?'; if (!ex) show.angles.push({ X: p.X, tex: deg(p.ang) }); }
      if (p.sub === 'sss' && ex) show.angles.push({ X: p.X, tex: p.X });
      // Rr は2つの円を1つの図にかくと重なって読めないので，問題の図は内接円，解説の図は外接円
      if (p.sub === 'r3' || (p.sub === 'Rr' && !ex) || (p.sub === 'rSAS' && ex)) show.inc = 'r';
      if (p.sub === 'Rr' && ex) show.circ = 'R';
      return triScene(s, show);
    }
    if (p.sub === 'regular') return regularScene(p);
    if (p.sub === 'quadSplit') {
      const o1 = p.v1 === 'A' ? 'C' : 'A', o2 = p.v2 === 'A' ? 'C' : 'A';
      return scene(p.P, {
        outline: ['A', 'B', 'C', 'D'], segs: [['A', 'C']],
        sides: [['B', p.v1, String(p.s1)], ['D', p.v2, String(p.s2)], ['A', 'C', String(p.ac), 'D', o1]],
        angles: [{ V: p.v1, Q: 'B', R: o1, tex: deg(p.a1) }, { V: p.v2, Q: o2, R: 'D', tex: deg(p.a2) }]
      });
    }
    if (p.sub === 'quadDiag') {
      const f = p.f;
      return scene(p.P, {
        outline: ['A', 'B', 'C', 'D'], segs: [['B', 'D', !ex]],
        sides: [['A', 'B', String(p.ab)], ['B', 'C', String(f.y)], ['C', 'D', String(f.z)]].concat(ex ? [['B', 'D', String(f.x), 'C']] : []),
        angles: [{ V: 'B', Q: 'A', R: 'D', tex: deg(p.a2) }, { V: 'C', Q: 'B', R: 'D', tex: deg(f.ang) }]
      });
    }
    if (p.sub === 'cyclic') {
      const [p0, p1, p2, p3] = p.ord;
      const order = ['A', 'B', 'C', 'D'];
      const sides = [[p0, p1, String(p.s01)], [p1, p2, String(p.s12)], [p2, p3, String(p.s23)], [p3, p0, ex ? String(p.x) : 'x']];
      if (ex) sides.push([p0, p2, sideTex(p.d2), p3]); // 対角線の文字は ∠P3（180° − θ）の文字と反対側に
      const angles = [{ V: p1, Q: p0, R: p2, tex: deg(p.th) }];
      if (ex) angles.push({ V: p3, Q: p2, R: p0, tex: deg(180 - p.th) });
      return scene(p.P, { outline: order, segs: [[p0, p2, !ex]], sides, angles, circles: [{ c: p.P._O, r: p.P._R }] });
    }
    return null;
  }

  return {
    S2, SIN, SQ, FAMOUS_TRI, TRI_ANG, ORDERS,
    Q, vTex, vNum, shape, nice, sumQ, sixteenS2, cosSin,
    generate, generateSAS, generateDerived, generateEqui, generateSSS, generateIn,
    generateRegular, generateQuadSplit, generateQuadDiag, generateCyclic, generatePoly,
    judgeRow, lines, sceneFor, circumcenter
  };
}));
