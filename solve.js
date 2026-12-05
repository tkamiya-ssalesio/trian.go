// trian.go 三角形を解く（正弦定理の練習と，正弦定理・余弦定理のミックス）
//   sineSide ：2角と1辺から辺（a/sin A = b/sin B）．与える角が向かいの角でないときは 180° からひいて出す
//   sineR    ：外接円の半径 R を求める／R から辺を求める（a/sin A = 2R）
//   sineAngle：2辺と1つの角（向かい合う組がある）から角．答えが2つ（鋭角と鈍角）のこともある
//   ミックスでは，これに余弦定理の cosSide・cosAngle（cosrule.js）をまぜる
// 角は有名角．答えの2乗がいつも整数になるように辺を選ぶ（答えは k√m）．
// ブラウザでは window.TrianSolve，Node では require('./solve.js')
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./core.js'), require('./wide.js'), require('./cosrule.js'));
  else root.TrianSolve = factory(root.TrianCore, root.TrianWide, root.TrianCosRule);
}(typeof self !== 'undefined' ? self : this, function (C, WD, CR) {
  'use strict';

  const RAD = Math.PI / 180;
  const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
  const tx = t => '$' + t + '$';
  const deg = d => d + '^\\circ';
  const sideTex = n2 => C.sqrtTex(n2);
  const LETTERS = ['A', 'B', 'C'];

  // sin² の値（分数 [分子, 分母]）と sin の TeX
  const S2 = { 30: [1, 4], 45: [1, 2], 60: [3, 4], 90: [1, 1], 120: [3, 4], 135: [1, 2], 150: [1, 4] };
  const SIN = { 30: '\\frac{1}{2}', 45: '\\frac{1}{\\sqrt{2}}', 60: '\\frac{\\sqrt{3}}{2}', 90: '1', 120: '\\frac{\\sqrt{3}}{2}', 135: '\\frac{1}{\\sqrt{2}}', 150: '\\frac{1}{2}' };
  const ANG = [30, 45, 60, 90, 120, 135, 150];
  // 辺の2乗の候補（k√m，m は 1，2，3，6）
  const SQ = [];
  for (let k = 1; k <= 6; k++) [1, 2, 3, 6].forEach(m => { if (k * k * m <= 108) SQ.push(k * k * m); });
  // 分数 n/d が整数ならその値，でなければ null
  const asInt = (n, d) => (n % d === 0 ? n / d : null);
  const others = (X, Y) => LETTERS.filter(L => L !== X && L !== Y);

  // ---------- ⑳-1 2角と1辺から辺 ----------
  function generateSineSide(rng) {
    rng = rng || Math.random;
    for (let t = 0; t < 500; t++) {
      const aX = pick(rng, ANG), aY = pick(rng, ANG);
      if (aX === aY || aX + aY >= 180) continue;
      const x2 = pick(rng, SQ);
      // y² = x² · sin²Y / sin²X
      const y2 = asInt(x2 * S2[aY][0] * S2[aX][1], S2[aY][1] * S2[aX][0]);
      if (!y2 || y2 > 300) continue;
      const X = pick(rng, LETTERS), Y = pick(rng, LETTERS.filter(L => L !== X)), Z = others(X, Y)[0];
      const aZ = 180 - aX - aY;
      // 4割は，x の向かいの角 X を与えず，Y と Z を与える（X は 180° からひいて出す）
      const derived = rng() < 0.4;
      return { kind: 'sineSide', X, Y, Z, x: X.toLowerCase(), y: Y.toLowerCase(), aX, aY, aZ, x2, y2, derived, target2: y2 };
    }
    return { kind: 'sineSide', X: 'A', Y: 'B', Z: 'C', x: 'a', y: 'b', aX: 60, aY: 45, aZ: 75, x2: 6, y2: 4, derived: false, target2: 4 };
  }
  function sineSideLines(p) {
    const L = [];
    if (p.derived) L.push({ text: '', tex: `${p.X} = 180^\\circ - (${deg(p.aY)} + ${deg(p.aZ)}) = ${deg(p.aX)}` });
    L.push({ text: '正弦定理により', tex: `\\frac{${p.x}}{\\sin ${p.X}} = \\frac{${p.y}}{\\sin ${p.Y}}` });
    L.push({ text: 'よって', tex: `${p.y} = \\frac{${p.x}\\sin ${p.Y}}{\\sin ${p.X}} = ${sideTex(p.x2)} \\times ${SIN[p.aY]} \\div ${SIN[p.aX]} = ${sideTex(p.y2)}` });
    return L;
  }

  // ---------- ⑳-2 外接円の半径 ----------
  function generateSineR(rng) {
    rng = rng || Math.random;
    for (let t = 0; t < 500; t++) {
      const aX = pick(rng, ANG), X = pick(rng, LETTERS);
      const [n, d] = S2[aX];
      if (rng() < 0.6) {
        // 辺から R：R² = x² / (4 sin²X)
        const x2 = pick(rng, SQ), R2 = asInt(x2 * d, 4 * n);
        if (!R2 || R2 > 100) continue;
        return { kind: 'sineR', sub: 'R', X, x: X.toLowerCase(), aX, x2, R2, target2: R2 };
      }
      // R から辺：x² = 4R² sin²X
      const R2 = pick(rng, SQ), x2 = asInt(4 * R2 * n, d);
      if (!x2 || x2 > 300) continue;
      return { kind: 'sineR', sub: 'side', X, x: X.toLowerCase(), aX, x2, R2, target2: x2 };
    }
    return { kind: 'sineR', sub: 'R', X: 'A', x: 'a', aX: 60, x2: 12, R2: 4, target2: 4 };
  }
  function sineRLines(p) {
    if (p.sub === 'R') {
      return [
        { text: '正弦定理により', tex: `\\frac{${p.x}}{\\sin ${p.X}} = 2R` },
        { text: 'よって', tex: `R = \\frac{${p.x}}{2\\sin ${p.X}} = ${sideTex(p.x2)} \\div \\left(2 \\times ${SIN[p.aX]}\\right) = ${sideTex(p.R2)}` }
      ];
    }
    return [
      { text: '正弦定理により', tex: `\\frac{${p.x}}{\\sin ${p.X}} = 2R` },
      { text: 'よって', tex: `${p.x} = 2R\\sin ${p.X} = 2 \\times ${sideTex(p.R2)} \\times ${SIN[p.aX]} = ${sideTex(p.x2)}` }
    ];
  }

  // ---------- ⑳-3 2辺と1つの角（向かい合う組）から角 ----------
  // 角 X とその向かいの辺 x，もう1つの辺 y を与えて，y の向かいの角 Y を求める
  function generateSineAngle(rng) {
    rng = rng || Math.random;
    for (let t = 0; t < 500; t++) {
      const aX = pick(rng, ANG.filter(d => d !== 90)), y1 = pick(rng, [30, 45, 60, 90]);
      if (aX + y1 >= 180) continue;
      const x2 = pick(rng, SQ);
      // y² = x² · sin²Y / sin²X
      const y2 = asInt(x2 * S2[y1][0] * S2[aX][1], S2[y1][1] * S2[aX][0]);
      if (!y2 || y2 > 300 || y2 === x2) continue;
      const angles = [y1];
      if (y1 !== 90 && aX + (180 - y1) < 180) angles.push(180 - y1);
      // 答えが2つの問題を半分くらいに
      if (angles.length === 1 && rng() < 0.45) continue;
      const X = pick(rng, LETTERS), Y = pick(rng, LETTERS.filter(L => L !== X));
      return { kind: 'sineAngle', X, Y, x: X.toLowerCase(), y: Y.toLowerCase(), aX, y1, x2, y2, angles };
    }
    return { kind: 'sineAngle', X: 'A', Y: 'B', x: 'a', y: 'b', aX: 45, y1: 60, x2: 4, y2: 6, angles: [60, 120] };
  }
  // 角度の答え（いくつでも）の判定
  function judgeAngles(p, list) {
    const vals = list.map(WD.readDeg).filter(v => v !== null);
    if (!vals.length) return { status: 'empty', hint: '角度を入れてください．' };
    if (vals.some(v => Number.isNaN(v))) return { status: 'invalid', hint: '角度は整数で入れてください（° は書かなくてよい）．' };
    if (vals.some(v => v <= 0 || v >= 180)) return { status: 'invalid', hint: '三角形の角は 0° より大きく 180° より小さい角です．' };
    const set = Array.from(new Set(vals));
    if (vals.length > set.length) return { status: 'form', hint: '同じ角が2つ入っています．' };
    const wrong = set.filter(v => p.angles.indexOf(v) < 0);
    if (!wrong.length) {
      if (set.length === p.angles.length) return { status: 'correct', hint: '' };
      return { status: 'form', hint: `ほかにも答えがあります．sin ${p.Y} の値が同じになる角は，${p.Y} と 180° − ${p.Y} の2つ．どちらも三角形になるか確かめましょう（「＋もう1つ」で欄を増やせます）．` };
    }
    // 180° − Y を答えたが，X + Y ≧ 180° で三角形にならない
    if (wrong.length === 1 && wrong[0] === 180 - p.y1 && p.angles.length === 1) {
      return { status: 'wrong', hint: `${p.X} + ${p.Y} < 180° になるか確かめましょう．${wrong[0]}° では三角形になりません．` };
    }
    return { status: 'wrong', hint: '' };
  }
  function sineAngleLines(p) {
    const other = 180 - p.y1;
    const L = [
      { text: '正弦定理により', tex: `\\frac{${p.x}}{\\sin ${p.X}} = \\frac{${p.y}}{\\sin ${p.Y}}` },
      { text: 'よって', tex: `\\sin ${p.Y} = \\frac{${p.y}\\sin ${p.X}}{${p.x}} = ${sideTex(p.y2)} \\times ${SIN[p.aX]} \\div ${sideTex(p.x2)} = ${SIN[p.y1]}` }
    ];
    if (p.y1 === 90) {
      L.push({ text: `${tx(`\\sin ${p.Y} = 1`)} であるから`, tex: `${p.Y} = 90^\\circ` });
      return L;
    }
    // 角の範囲を先に言い切り，その範囲で sin の値を満たす角を挙げる
    const range = `${tx(`${p.X} = ${deg(p.aX)}`)} であるから ${tx(`0^\\circ < ${p.Y} < ${deg(180 - p.aX)}`)}．この範囲で ${tx(`\\sin ${p.Y} = ${SIN[p.y1]}`)} を満たす ${p.Y} は`;
    if (p.angles.length === 2) {
      L.push({ text: range, tex: `${p.Y} = ${deg(p.y1)},\\ ${deg(other)}` });
      L.push({ text: `どちらも三角形ができるので，条件を満たす三角形は2つある（図の △ABC と △${['A', 'B', 'C'].map(L => (L === p.Y ? L + '′' : L)).join('')}）．`, tex: '' });
    } else {
      L.push({ text: range, tex: `${p.Y} = ${deg(p.y1)}` });
      L.push({ text: `（${tx(deg(other))} は ${tx(`0^\\circ < ${p.Y} < ${deg(180 - p.aX)}`)} を満たさないので適さない）`, tex: '' });
    }
    return L;
  }

  // ---------- 図 ----------
  // 角から3辺の2乗（数値）を作る（図をかくためだけ．辺は sin に比例）
  function sidesFromAngles(angs, scale) {
    const s2 = {};
    LETTERS.forEach(L => { const v = scale * Math.sin(angs[L] * RAD); s2[L.toLowerCase()] = v * v; });
    return s2;
  }
  // 2つの答えがある問題の図：X を原点，X から Y への半直線を横に．Z から半径 x の円が半直線と2回交わる
  const AW = 360, AH = 230;
  function ambiguousScene(p) {
    const x = Math.sqrt(p.x2), y = Math.sqrt(p.y2), aX = p.aX * RAD;
    const Z = [y * Math.cos(aX), y * Math.sin(aX)];
    const h = Math.sqrt(Math.max(0, x * x - Z[1] * Z[1]));
    // 円が半直線に接するとき（Y = 90°）は交点が1つ
    const ts = (h < 1e-6 ? [Z[0]] : [Z[0] + h, Z[0] - h]).filter(t => t > 1e-9);
    const pts = [[0, 0], Z, [Z[0] + x, 0], [Z[0] - x, 0]].concat(ts.map(t => [t, 0]));
    const minX = Math.min.apply(null, pts.map(q => q[0])), maxX = Math.max.apply(null, pts.map(q => q[0]));
    const maxY = Math.max(Z[1], 0.1);
    const k = Math.min((AW - 70) / (maxX - minX), (AH - 70) / maxY);
    const ox = (AW - k * (maxX - minX)) / 2 - k * minX, oy = (AH + k * maxY) / 2 + 6;
    const to = q => [ox + k * q[0], oy - k * q[1]];
    const f = v => v.toFixed(1);
    const P = { X: to([0, 0]), Z: to(Z) };
    let svg = `<line x1="${f(P.X[0])}" y1="${f(P.X[1])}" x2="${f(AW - 12)}" y2="${f(P.X[1])}" stroke="#94a3b8" stroke-width="1.4"/>`;
    // Z を中心とする半径 x の円は，半直線と交わるところだけ弧でかく
    const arcAt = (q, color) => {
      const phi = Math.atan2(q[1] - P.Z[1], q[0] - P.Z[0]), r = k * x, d = 0.32;
      const s0 = [P.Z[0] + r * Math.cos(phi - d), P.Z[1] + r * Math.sin(phi - d)], s1 = [P.Z[0] + r * Math.cos(phi + d), P.Z[1] + r * Math.sin(phi + d)];
      return `<path d="M ${f(s0[0])} ${f(s0[1])} A ${f(r)} ${f(r)} 0 0 1 ${f(s1[0])} ${f(s1[1])}" fill="none" stroke="${color}" stroke-width="1.6" stroke-dasharray="5 4"/>`;
    };
    const labels = [];
    const Zl = others(p.X, p.Y)[0];
    ts.forEach((t, i) => {
      const Yp = to([t, 0]);
      svg += `<polygon points="${[P.X, P.Z, Yp].map(q => f(q[0]) + ',' + f(q[1])).join(' ')}" fill="${i === 0 ? 'rgba(13,148,136,0.10)' : 'rgba(234,88,12,0.10)'}" stroke="${i === 0 ? '#0f172a' : '#ea580c'}" stroke-width="${i === 0 ? 2.4 : 2}" ${i === 0 ? '' : 'stroke-dasharray="6 4"'}/>`;
      svg += arcAt(Yp, '#0369a1') + `<circle cx="${f(Yp[0])}" cy="${f(Yp[1])}" r="3.5" fill="#0f172a"/>`;
      labels.push({ p: [Yp[0], Yp[1] + 16], tex: `\\mathrm{${p.Y}}${i === 0 ? '' : "'"}`, cls: 'uc-lbl uc-pt' });
    });
    svg += `<circle cx="${f(P.X[0])}" cy="${f(P.X[1])}" r="3.5" fill="#0f172a"/><circle cx="${f(P.Z[0])}" cy="${f(P.Z[1])}" r="3.5" fill="#0f172a"/>`;
    labels.push({ p: [P.X[0] - 12, P.X[1] + 12], tex: `\\mathrm{${p.X}}`, cls: 'uc-lbl uc-pt' });
    labels.push({ p: [P.Z[0], P.Z[1] - 16], tex: `\\mathrm{${Zl}}`, cls: 'uc-lbl uc-pt' });
    labels.push({ p: [(P.X[0] + P.Z[0]) / 2 - 14, (P.X[1] + P.Z[1]) / 2 - 6], tex: sideTex(p.y2), cls: 'uc-lbl uc-val' });
    // 角 X の弧と文字（半直線と XZ の間．二等分線の向きに）
    const half = aX / 2, rr = 22;
    svg += `<path d="M ${f(P.X[0] + rr)} ${f(P.X[1])} A ${rr} ${rr} 0 0 0 ${f(P.X[0] + rr * Math.cos(aX))} ${f(P.X[1] - rr * Math.sin(aX))}" fill="none" stroke="#ea580c" stroke-width="1.8"/>`;
    labels.push({ p: [P.X[0] + 42 * Math.cos(half), P.X[1] - 42 * Math.sin(half)], tex: deg(p.aX), cls: 'uc-lbl uc-ang' });
    // 辺 x の文字は，1つ目の三角形の辺 ZY の中点の外側に
    const Y1 = to([ts[0], 0]);
    labels.push({ p: [(P.Z[0] + Y1[0]) / 2 + 22, (P.Z[1] + Y1[1]) / 2 - 6], tex: sideTex(p.x2), cls: 'uc-lbl uc-val' });
    return { W: AW, H: AH, svg, labels };
  }
  // 問題の図（when = 'q'：解く前，'ex'：解説）
  function sceneFor(p, when) {
    if (p.kind === 'sineSide') {
      const angs = {}; angs[p.X] = p.aX; angs[p.Y] = p.aY; angs[p.Z] = p.aZ;
      const sides = {}; sides[p.x] = sideTex(p.x2); sides[p.y] = '?';
      const shownAngles = (p.derived ? [p.Y, p.Z] : [p.X, p.Y]).map(L => ({ X: L, tex: deg(angs[L]) }));
      if (when === 'ex' && p.derived) shownAngles.push({ X: p.X, tex: deg(p.aX) });
      return CR.triangleScene(sidesFromAngles(angs, 1), { sides, angles: shownAngles });
    }
    if (p.kind === 'sineR') {
      // ほかの2つの角は決まっていないので，1つの例でかく（問題文に「図は一例」と添える）
      const rest = 180 - p.aX, angs = {};
      const [U, V] = others(p.X, '');
      angs[p.X] = p.aX; angs[U] = rest * 0.45; angs[V] = rest * 0.55;
      const sides = {}; sides[p.x] = p.sub === 'R' ? sideTex(p.x2) : '?';
      return CR.triangleScene(sidesFromAngles(angs, 1), { sides, angles: [{ X: p.X, tex: deg(p.aX) }], circle: p.sub === 'R' ? 'R' : `R = ${sideTex(p.R2)}` });
    }
    if (p.kind === 'sineAngle') return when === 'ex' ? ambiguousScene(p) : null;
    return CR.sceneFor(p);
  }

  // 問題文の条件
  function givenTex(p) {
    if (p.kind === 'sineSide') {
      const parts = [`${p.x} = ${sideTex(p.x2)}`];
      const angs = p.derived ? [[p.Y, p.aY], [p.Z, p.aZ]] : [[p.X, p.aX], [p.Y, p.aY]];
      angs.sort((u, v) => (u[0] < v[0] ? -1 : 1)).forEach(([L, d]) => parts.push(`${L} = ${deg(d)}`));
      return parts.join(',\\ ');
    }
    if (p.kind === 'sineR') return p.sub === 'R' ? `${p.x} = ${sideTex(p.x2)},\\ ${p.X} = ${deg(p.aX)}` : `R = ${sideTex(p.R2)},\\ ${p.X} = ${deg(p.aX)}`;
    if (p.kind === 'sineAngle') {
      const sides = [[p.x, p.x2], [p.y, p.y2]].sort((u, v) => (u[0] < v[0] ? -1 : 1)).map(([l, v]) => `${l} = ${sideTex(v)}`);
      return sides.join(',\\ ') + `,\\ ${p.X} = ${deg(p.aX)}`;
    }
    return CR.givenTex(p);
  }
  // 問題文の前置き（R を使う問題では R を定義する）
  const leadText = p => (p.kind === 'sineR' ? '△ABC の外接円の半径を $R$ とする．' : '△ABC において ');
  // 何を求めるか（問題文）
  function askText(p) {
    if (p.kind === 'sineSide') return tx(p.y);
    if (p.kind === 'sineR') return p.sub === 'R' ? '$R$' : tx(p.x);
    if (p.kind === 'sineAngle') return tx(p.Y);
    if (p.kind === 'cosSide') return tx(p.x);
    return `${tx('\\cos ' + p.X)} と ${tx(p.X)}`;
  }
  // どちらの定理を使うか（解説の最初の1行）
  function whichLine(p) {
    if (p.kind === 'cosSide') return { text: `<b>2辺とその間の角</b>がわかっている．向かい合う辺と角の組がないので<b>余弦定理</b>．`, tex: '' };
    if (p.kind === 'cosAngle') return { text: `<b>3辺</b>がわかっていて，角が1つもわからない．<b>余弦定理</b>で角を求める．`, tex: '' };
    if (p.kind === 'sineR') return { text: `外接円の半径 R が関わるので<b>正弦定理</b>（${tx('\\frac{a}{\\sin A} = 2R')}）．`, tex: '' };
    if (p.kind === 'sineSide' && p.derived) return { text: `2つの角がわかれば残りの角もわかる．${tx(p.X)} を出すと，向かい合う辺と角の組（${tx(p.x)} と ${tx(p.X)}）ができるので<b>正弦定理</b>．`, tex: '' };
    if (p.kind === 'sineAngle') return { text: `向かい合う辺と角の組（${tx(p.x)} と ${tx(p.X)}）と，辺 ${tx(p.y)} がわかっていて，その向かいの角 ${tx(p.Y)} を求めるので<b>正弦定理</b>．`, tex: '' };
    return { text: `向かい合う辺と角の組（${tx(p.x)} と ${tx(p.X)}）がわかっていて，求める辺 ${tx(p.y)} の向かいの角 ${tx(p.Y)} もわかるので<b>正弦定理</b>．`, tex: '' };
  }

  // ---------- 出題 ----------
  const SINE_W = [['sineSide', 0.4], ['sineR', 0.25], ['sineAngle', 0.35]];
  const MIX_W = [['sineSide', 0.2], ['sineR', 0.12], ['sineAngle', 0.2], ['cosSide', 0.24], ['cosAngle', 0.24]];
  const GEN = { sineSide: generateSineSide, sineR: generateSineR, sineAngle: generateSineAngle, cosSide: r => CR.generateSide(r), cosAngle: r => CR.generateAngle(r) };
  function generate(category, rng) {
    rng = rng || Math.random;
    const W = category === 'solveMix' ? MIX_W : SINE_W;
    let t = rng() * W.reduce((s, w) => s + w[1], 0), kind = W[W.length - 1][0];
    for (const [k, w] of W) { if (t < w) { kind = k; break; } t -= w; }
    return GEN[kind](rng);
  }
  function lines(p) {
    const body = { sineSide: sineSideLines, sineR: sineRLines, sineAngle: sineAngleLines, cosSide: CR.sideLines, cosAngle: CR.angleLines }[p.kind](p);
    return [whichLine(p)].concat(body);
  }

  return {
    S2, SIN, ANG, SQ,
    generateSineSide, generateSineR, generateSineAngle, generate,
    judgeAngles, lines, sineSideLines, sineRLines, sineAngleLines,
    sceneFor, ambiguousScene, givenTex, askText, whichLine, leadText
  };
}));
