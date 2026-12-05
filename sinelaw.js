// trian.go 正弦定理の練習（04-09 正弦定理#01，04-10 正弦定理#02）
//   sideL  ：辺の長さ・外接円の半径を求める
//     side   2角と1辺から辺（a = 10，A = 30°，B = 45° → b）
//     third  先に残りの角を求めてから辺（b = 8，A = 105°，B = 45° → c．ときどき R も）
//     R      外接円の半径（a = 7，A = 135° → R．a = 6，B = 70°，C = 80° → R）
//     fromR  外接円の半径から辺（A = 135°，R = 4 → a）
//   angleL ：角を求める（答えが2つのことがある）
//     ssa    2辺と1角から角（a = 2，b = 2√2，A = 30° → B = 45°，135°）
//     angleR 辺と外接円の半径から角（b = 2√3，R = 2 → B = 60°，120°．c = R → C）
//   sineMix：ミックス
// 長さは2乗した値の分数 [n, d]（√(n/d)）で持つ．判定は core の judgeRatio．
// ブラウザでは window.TrianSineLaw，Node では require('./sinelaw.js')
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./core.js'), require('./relation.js'), require('./wide.js'));
  else root.TrianSineLaw = factory(root.TrianCore, root.TrianRelation, root.TrianWide);
}(typeof self !== 'undefined' ? self : this, function (C, RL, WD) {
  'use strict';

  const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
  const gcd = C.gcd;
  const deg = d => d + '^\\circ';
  const tx = t => '$' + t + '$';
  const LETTERS = ['A', 'B', 'C'];
  const lo = L => L.toLowerCase();

  // ---------- 値 ----------
  const FAM = [30, 45, 60, 120, 135, 150];
  const ref = d => (d > 90 ? 180 - d : d);
  // sin² の値
  const SIN2 = { 30: [1, 4], 45: [1, 2], 60: [3, 4], 90: [1, 1] };
  const sin2 = d => SIN2[ref(d)];
  // 計算の途中で使う形（プリントと同じ 1/√2）と，答えの形（有理化）
  const SIN_TEX = { 30: '\\frac{1}{2}', 45: '\\frac{1}{\\sqrt{2}}', 60: '\\frac{\\sqrt{3}}{2}', 90: '1' };
  const SIN_ANS = { 30: '\\frac{1}{2}', 45: '\\frac{\\sqrt{2}}{2}', 60: '\\frac{\\sqrt{3}}{2}', 90: '1' };
  const sinTex = d => SIN_TEX[ref(d)];
  // 係数 1 は書かない：1 sin 60° → sin 60°，1 · (√3/2) → √3/2
  const cf = v => (v === '1' ? '' : v);
  const times = (v, rest) => (v === '1' ? rest : `${v} \\cdot ${rest}`);

  const red = (n, d) => { const g = gcd(n, d); return [n / g, d / g]; };
  const mul = (p, q) => red(p[0] * q[0], p[1] * q[1]);
  const div = (p, q) => red(p[0] * q[1], p[1] * q[0]);
  // 長さ（2乗が n/d）の TeX．有理化した形
  const lenTex = v => RL.form(v[0], v[1], true).tex;
  // 有理化した形 k√m / D の k，m，D
  function lenParts(v) {
    const f = RL.form(v[0], v[1], true);
    const A = C.simplifySqrt(f.N2), B = C.simplifySqrt(f.D2);
    return { k: A.k, m: A.m, D: B.k };
  }
  // 答えとして扱いやすい長さか（プリントの答えは 4√6/3，7√2/2 くらい）
  function niceLen(v, maxK) {
    const q = lenParts(v);
    return q.D <= 3 && q.m <= 30 && q.k <= (maxK || 60);
  }
  // 与える長さ（2乗した整数）：整数，k√2，k√3，k√6
  const GIVEN2 = [4, 9, 16, 25, 36, 49, 64, 100, 144, 2, 8, 18, 32, 50, 72, 3, 12, 27, 48, 75, 6, 24, 54];
  const R2S = [1, 4, 9, 16, 25, 36, 2, 8, 18, 32, 3, 12, 27, 6];

  function shuffle(rng, arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  // 与えた条件を「辺 → 角」「アルファベット順」に並べて $a = 10$，$A = 30^\circ$ に
  function givenText(sides, angles, extra) {
    const s = Object.keys(sides).sort().map(k => tx(`${k} = ${sides[k]}`));
    const a = Object.keys(angles).sort().map(k => tx(`${k} = ${deg(angles[k])}`));
    return s.concat(a, extra || []).join('，');
  }

  // ---------- 辺・半径 ----------
  // X：わかっている辺 x の向かいの角，Y：求める辺 y の向かいの角，Z：残りの角
  function pickXY(rng) {
    let X, Y;
    do { X = pick(rng, FAM); Y = pick(rng, FAM); } while (X === Y || X + Y >= 180);
    return [X, Y];
  }
  function sideValue(x2, X, Y) { return mul([x2, 1], div(sin2(Y), sin2(X))); }

  // sub: 'side' | 'third'
  function genSide(rng, sub) {
    for (let t = 0; t < 2000; t++) {
      const [X, Y] = pickXY(rng), Z = 180 - X - Y;
      const x2 = pick(rng, GIVEN2), y = sideValue(x2, X, Y);
      if (!niceLen(y)) continue;
      const withR = sub === 'third' && rng() < 0.35;
      const Rv = div([x2, 1], mul([4, 1], sin2(X)));
      if (withR && !niceLen(Rv)) continue;
      const [lx, ly, lz] = shuffle(rng, LETTERS);
      // third：x の向かいの角か y の向かいの角のどちらかを隠す
      const hide = sub === 'third' ? (rng() < 0.5 ? 'X' : 'Y') : null;
      const ang = {};
      if (hide !== 'X') ang[lx] = X;
      if (hide !== 'Y') ang[ly] = Y;
      if (hide) ang[lz] = Z;
      const p = {
        kind: 'sineLaw', sub, X, Y, Z, x2, lx, ly, lz, hide, withR,
        angles: { [lx]: X, [ly]: Y, [lz]: Z },
        rows: [{ key: lo(ly), tex: lo(ly), type: 'len', target: y }]
      };
      if (withR) p.rows.push({ key: 'R', tex: 'R', type: 'len', target: Rv });
      const ask = withR ? `${tx(lo(ly))} と外接円の半径 ${tx('R')}` : tx(lo(ly));
      p.text = `△ABC において，${givenText({ [lo(lx)]: C.sqrtTex(x2) }, ang)} のとき，${ask} を求めなさい．`;
      return p;
    }
    return null;
  }
  // 外接円の半径：x と X（ときどき残りの2角から X を求める）
  function genR(rng) {
    for (let t = 0; t < 2000; t++) {
      const X = pick(rng, FAM), x2 = pick(rng, GIVEN2);
      const Rv = div([x2, 1], mul([4, 1], sin2(X)));
      if (!niceLen(Rv)) continue;
      const [lx, ly, lz] = shuffle(rng, LETTERS);
      // 残りの2角（5° 刻みで 15° 以上．プリントの B = 70°，C = 80° のように）
      const hi = (180 - X) / 5 - 3, Y = 5 * (3 + Math.floor(rng() * (hi - 2)));
      const Z = 180 - X - Y;
      const hide = rng() < 0.35 ? 'X' : null;
      const ang = hide ? { [ly]: Y, [lz]: Z } : { [lx]: X };
      return {
        kind: 'sineLaw', sub: 'R', X, Y, Z, x2, lx, ly, lz, hide,
        angles: { [lx]: X, [ly]: Y, [lz]: Z },
        rows: [{ key: 'R', tex: 'R', type: 'len', target: Rv }],
        text: `△ABC において，${givenText({ [lo(lx)]: C.sqrtTex(x2) }, ang)} のとき，外接円の半径 ${tx('R')} を求めなさい．`
      };
    }
    return null;
  }
  // 外接円の半径から辺：x = 2R sin X
  function genFromR(rng) {
    for (let t = 0; t < 2000; t++) {
      const X = pick(rng, FAM), r2 = pick(rng, R2S);
      const x = mul([4 * r2, 1], sin2(X));
      if (!niceLen(x) || lenParts(x).D !== 1) continue;
      const [lx, ly, lz] = shuffle(rng, LETTERS);
      const Y = (180 - X) / 2;
      return {
        kind: 'sineLaw', sub: 'fromR', X, r2, lx, ly, lz,
        angles: { [lx]: X, [ly]: Y, [lz]: 180 - X - Y },
        rows: [{ key: lo(lx), tex: lo(lx), type: 'len', target: x }],
        text: `△ABC において，外接円の半径を ${tx('R')} とする．${givenText({}, { [lx]: X }, [tx('R = ' + C.sqrtTex(r2))])} のとき，${tx(lo(lx))} を求めなさい．`
      };
    }
    return null;
  }

  // ---------- 角 ----------
  // sin Y の値が 1/2，1/√2，√3/2 になる角 Y0（鋭角）．答えは Y0 と 180° − Y0 のうち三角形の角になれるもの
  const ACUTE = [30, 45, 60];
  function angleSet(X, Y0) { return [Y0, 180 - Y0].filter(y => X + y < 180); }
  // 2辺と1角：x，X，y → Y
  function genSSA(rng) {
    const wantTwo = rng() < 0.5;
    for (let t = 0; t < 5000; t++) {
      const X = pick(rng, FAM), Y0 = pick(rng, ACUTE);
      const set = angleSet(X, Y0);
      if (!set.length || (set.length === 2) !== wantTwo) continue;
      const x2 = pick(rng, GIVEN2), y = sideValue(x2, X, Y0);
      if (y[1] !== 1 || !niceLen(y, 20) || y[0] === x2) continue; // 与える辺は整数か k√m で，x と同じ長さにしない
      const [lx, ly, lz] = shuffle(rng, LETTERS);
      return {
        kind: 'sineLaw', sub: 'ssa', X, Y0, x2, y2: y[0], lx, ly, lz,
        answers: set,
        rows: [{ key: ly, tex: ly, type: 'angle' }],
        text: `△ABC において，${givenText({ [lo(lx)]: C.sqrtTex(x2), [lo(ly)]: C.sqrtTex(y[0]) }, { [lx]: X })} のとき，${tx(ly)} を求めなさい．`
      };
    }
    return null;
  }
  // 辺と外接円の半径：y，R → Y（ほかの角がわからないので，答えはいつも2つ）
  function genAngleR(rng) {
    for (let t = 0; t < 2000; t++) {
      const Y0 = pick(rng, ACUTE), [ly, lx, lz] = shuffle(rng, LETTERS);
      // c = R のように文字で与える問題（プリント 04-10［2］(8)）
      if (Y0 === 30 && rng() < 0.3) {
        return {
          kind: 'sineLaw', sub: 'angleR', Y0, ly, lx, lz, symbolic: true, answers: [Y0, 180 - Y0],
          rows: [{ key: ly, tex: ly, type: 'angle' }],
          text: `△ABC において，外接円の半径を ${tx('R')} とする．${tx(lo(ly) + ' = R')} のとき，${tx(ly)} を求めなさい．`
        };
      }
      const r2 = pick(rng, R2S), y = mul([4 * r2, 1], sin2(Y0));
      if (y[1] !== 1 || !niceLen(y, 20)) continue;
      return {
        kind: 'sineLaw', sub: 'angleR', Y0, r2, y2: y[0], ly, lx, lz, answers: [Y0, 180 - Y0],
        rows: [{ key: ly, tex: ly, type: 'angle' }],
        text: `△ABC において，外接円の半径を ${tx('R')} とする．${givenText({ [lo(ly)]: C.sqrtTex(y[0]) }, {}, [tx('R = ' + C.sqrtTex(r2))])} のとき，${tx(ly)} を求めなさい．`
      };
    }
    return null;
  }

  // ---------- 出題 ----------
  const SIDE_W = [['side', 0.35], ['third', 0.3], ['R', 0.2], ['fromR', 0.15]];
  const ANGLE_W = [['ssa', 0.7], ['angleR', 0.3]];
  const GEN = {
    side: r => genSide(r, 'side'), third: r => genSide(r, 'third'), R: genR, fromR: genFromR,
    ssa: genSSA, angleR: genAngleR
  };
  function weighted(rng, list) {
    let t = rng();
    for (const [k, w] of list) { if (t < w) return k; t -= w; }
    return list[list.length - 1][0];
  }
  // category：'sideL' | 'angleL' | 'sineMix'
  function generate(category, rng) {
    rng = rng || Math.random;
    const cat = category === 'sineMix' ? (rng() < 0.55 ? 'sideL' : 'angleL') : category;
    const sub = weighted(rng, cat === 'sideL' ? SIDE_W : ANGLE_W);
    return GEN[sub](rng);
  }

  // ---------- 判定 ----------
  // 長さ：ans = { a, b, c, d, numRoot, frac, denRoot }，target = [n, d]
  function judgeLen(ans, target) {
    const r = C.judgeRatio(ans, { n: target[0], d: target[1] });
    if (r.status === 'invalid') return { status: 'invalid', hint: '1 以上の整数を入れてください（長さは正の数です）．' };
    // 分母に √ が残っている長さは正解．ただし有理化した形をすすめる
    if (r.status === 'correct' && ans.frac && ans.denRoot && !r.note) {
      r.note = `長さはふつう有理化して ${C.rationalizedPlain(target[0], target[1])} と書きます．`;
    }
    return r;
  }
  // 角：list は入力した角度の文字列の配列
  function judgeAngle(p, list) {
    const vals = list.map(WD.readDeg).filter(v => v !== null);
    if (!vals.length) return { status: 'empty', hint: '角度を入れてください．' };
    if (vals.some(v => Number.isNaN(v))) return { status: 'invalid', hint: '角度は整数で入れてください（° は書かなくてよい）．' };
    if (vals.some(v => v <= 0 || v >= 180)) return { status: 'invalid', hint: '三角形の角は 0° より大きく 180° より小さい角です．' };
    const set = Array.from(new Set(vals));
    if (vals.length > set.length) return { status: 'form', hint: '同じ角が2つ入っています．' };
    const Y = p.rows[0].tex, Y0 = p.Y0;
    const wrong = set.filter(v => p.answers.indexOf(v) < 0);
    if (!wrong.length) {
      if (set.length === p.answers.length) return { status: 'correct', hint: '' };
      return { status: 'form', hint: 'ほかにも答えがあります．sin(180° − θ) = sin θ を使って，もう1つの角も三角形の角になれるか確かめましょう（「＋もう1つ」で欄を増やせます）．' };
    }
    // sin の値は合っているが，三角形の角になれない（鈍角を足して 180° 以上）
    const bad = wrong.find(v => v === 180 - Y0 || v === Y0);
    if (bad !== undefined && p.sub === 'ssa') {
      return { status: 'wrong', hint: `${Y} = ${bad}° だと ${[p.lx, Y].sort().join(' + ')} = ${p.X + bad}° となり，三角形の角の和が 180° をこえます．` };
    }
    return { status: 'wrong', hint: '' };
  }

  // ---------- 解説 ----------
  // 鈍角の sin を鋭角の sin に直す行
  function obtuseLines(list) {
    return Array.from(new Set(list)).filter(d => d > 90).map(d => ({
      text: 'ここで', tex: `\\sin ${deg(d)} = \\sin(180^\\circ - ${deg(180 - d)}) = \\sin ${deg(180 - d)} = ${sinTex(d)}`
    }));
  }
  // 隠した角を求める行
  function thirdLine(p) {
    const hid = p.hide === 'X' ? p.lx : p.ly, val = p.hide === 'X' ? p.X : p.Y;
    const others = LETTERS.filter(L => L !== hid);
    return { text: '', tex: `${hid} = 180^\\circ - (${others.join(' + ')}) = 180^\\circ - (${others.map(L => deg(p.angles[L])).join(' + ')}) = ${deg(val)}` };
  }
  function lines(p) {
    const L = [];
    const xv = C.sqrtTex(p.x2 || 1);
    if (p.sub === 'side' || p.sub === 'third') {
      const y = p.rows[0].target;
      if (p.sub === 'third') L.push(thirdLine(p));
      const ny = lo(p.ly), nx = lo(p.lx), Yn = p.ly, Xn = p.lx;
      L.push({ text: `正弦定理により，${tx(`\\frac{${ny}}{\\sin ${Yn}} = \\frac{${nx}}{\\sin ${Xn}}`)} であるから`, tex: `\\frac{${ny}}{\\sin ${deg(p.Y)}} = \\frac{${xv}}{\\sin ${deg(p.X)}}` });
      L.push(...obtuseLines([p.X, p.Y]));
      L.push({ text: 'よって', tex: `${ny} = \\frac{${cf(xv)}\\sin ${deg(p.Y)}}{\\sin ${deg(p.X)}} = ${times(xv, sinTex(p.Y))} \\div ${sinTex(p.X)} = ${lenTex(y)}` });
      if (p.withR) {
        L.push({ text: `また，${tx(`\\frac{${nx}}{\\sin ${Xn}} = 2R`)} であるから`, tex: `R = \\frac{${xv}}{2\\sin ${deg(p.X)}} = \\frac{1}{2} \\cdot ${xv} \\div ${sinTex(p.X)} = ${lenTex(p.rows[1].target)}` });
      }
      return L;
    }
    if (p.sub === 'R') {
      if (p.hide) L.push(thirdLine(p));
      const nx = lo(p.lx);
      L.push({ text: `正弦定理により，${tx(`\\frac{${nx}}{\\sin ${p.lx}} = 2R`)} であるから`, tex: `\\frac{${xv}}{\\sin ${deg(p.X)}} = 2R` });
      L.push(...obtuseLines([p.X]));
      L.push({ text: 'よって', tex: `R = \\frac{${xv}}{2\\sin ${deg(p.X)}} = \\frac{1}{2} \\cdot ${xv} \\div ${sinTex(p.X)} = ${lenTex(p.rows[0].target)}` });
      return L;
    }
    if (p.sub === 'fromR') {
      const nx = lo(p.lx), rv = C.sqrtTex(p.r2), twoR = p.r2 === 1 ? '2' : '2 \\cdot ' + rv; // R = 1 なら「2 · 1」と書かない
      L.push({ text: `正弦定理により，${tx(`\\frac{${nx}}{\\sin ${p.lx}} = 2R`)} であるから`, tex: `\\frac{${nx}}{\\sin ${deg(p.X)}} = ${twoR}` });
      L.push(...obtuseLines([p.X]));
      L.push({ text: 'よって', tex: `${nx} = ${twoR} \\cdot \\sin ${deg(p.X)} = ${twoR} \\cdot ${sinTex(p.X)} = ${lenTex(p.rows[0].target)}` });
      return L;
    }
    const Y = p.ly, ny = lo(Y), ansTex = p.answers.map(deg).join(',\\ ');
    if (p.sub === 'ssa') {
      const nx = lo(p.lx), yv = C.sqrtTex(p.y2);
      L.push({ text: `正弦定理により，${tx(`\\frac{${ny}}{\\sin ${Y}} = \\frac{${nx}}{\\sin ${p.lx}}`)} であるから`, tex: `\\frac{${yv}}{\\sin ${Y}} = \\frac{${xv}}{\\sin ${deg(p.X)}}` });
      L.push(...obtuseLines([p.X]));
      L.push({ text: 'よって', tex: `\\sin ${Y} = \\frac{${cf(yv)}\\sin ${deg(p.X)}}{${xv}} = ${times(yv, sinTex(p.X))} \\div ${xv} = ${SIN_ANS[p.Y0]}` });
      const sum = [p.lx, Y].sort().join(' + ');
      if (p.answers.length === 1) {
        L.push({ text: `${tx(`${p.lx} = ${deg(p.X)}`)} より ${tx(`0^\\circ < ${Y} < ${deg(180 - p.X)}`)}．${tx(`${Y} = ${deg(180 - p.Y0)}`)} は ${tx(`${sum} = ${deg(p.X + 180 - p.Y0)}`)} となり，三角形の角の和が 180° をこえるので`, tex: `${Y} = ${ansTex}` });
      } else {
        L.push({ text: `${tx(`${p.lx} = ${deg(p.X)}`)} より ${tx(`0^\\circ < ${Y} < ${deg(180 - p.X)}`)} であるから`, tex: `${Y} = ${ansTex}` });
        L.push({ text: `どちらも ${tx(`${sum} < 180^\\circ`)} となるので，三角形は2通りある（図）．`, tex: '' });
      }
      return L;
    }
    // angleR
    if (p.symbolic) {
      L.push({ text: `正弦定理により，${tx(`\\frac{${ny}}{\\sin ${Y}} = 2R`)} であるから`, tex: `\\frac{R}{\\sin ${Y}} = 2R` });
      L.push({ text: 'よって', tex: `\\sin ${Y} = \\frac{R}{2R} = \\frac{1}{2}` });
    } else {
      const yv = C.sqrtTex(p.y2), rv = C.sqrtTex(p.r2), twoR = p.r2 === 1 ? '2' : '2 \\cdot ' + rv;
      L.push({ text: `正弦定理により，${tx(`\\frac{${ny}}{\\sin ${Y}} = 2R`)} であるから`, tex: `\\frac{${yv}}{\\sin ${Y}} = ${twoR}` });
      L.push({ text: 'よって', tex: `\\sin ${Y} = ${[`\\frac{${yv}}{${twoR}}`, SIN_ANS[p.Y0]].filter((t, i, arr) => arr.indexOf(t) === i).join(' = ')}` }); // 同じ式を2回書かない
    }
    L.push({ text: `${tx(`0^\\circ < ${Y} < 180^\\circ`)} であるから`, tex: `${Y} = ${ansTex}` });
    L.push({ text: 'ほかの角がわからないので，どちらの三角形もありえる（図）．', tex: '' });
    return L;
  }

  // ---------- 図 ----------
  // 三角形を BC を底辺（B 左，C 右，A 上）にして描く．
  // tri = { ang: {A,B,C}, sides: { a: tex }, angs: { A: tex }, hidden: 'a' など（破線）, circle: bool }
  const SW = 360, SH = 230, RAD = Math.PI / 180;
  function triScene(tris) {
    const f = v => v.toFixed(1);
    let svg = '';
    const labels = [];
    const bw = SW / tris.length;
    tris.forEach((t, i) => {
      // 外接円の直径 1：a = sin A など
      const a = Math.sin(t.ang.A * RAD), c = Math.sin(t.ang.C * RAD);
      const P = { B: [0, 0], C: [a, 0], A: [c * Math.cos(t.ang.B * RAD), c * Math.sin(t.ang.B * RAD)] };
      const O = [a / 2, 0.5 * Math.cos(t.ang.A * RAD)];
      let xs = LETTERS.map(L => P[L][0]), ys = LETTERS.map(L => P[L][1]);
      if (t.circle) { xs = xs.concat([O[0] - 0.5, O[0] + 0.5]); ys = ys.concat([O[1] - 0.5, O[1] + 0.5]); }
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const m = t.circle ? 40 : 32, s = Math.min((bw - 2 * m) / (x1 - x0), (SH - 2 * m) / Math.max(y1 - y0, 1e-6));
      const ox = i * bw + (bw - s * (x1 - x0)) / 2, oy = (SH + s * (y1 - y0)) / 2;
      const S = q => [ox + s * (q[0] - x0), oy - s * (q[1] - y0)];
      const Q = {}; LETTERS.forEach(L => { Q[L] = S(P[L]); });
      const G = [(Q.A[0] + Q.B[0] + Q.C[0]) / 3, (Q.A[1] + Q.B[1] + Q.C[1]) / 3];
      const unit = v => { const n = Math.hypot(v[0], v[1]) || 1; return [v[0] / n, v[1] / n]; };
      if (t.circle) {
        const Os = S(O), r = s * 0.5;
        svg += `<circle cx="${f(Os[0])}" cy="${f(Os[1])}" r="${f(r)}" class="uc-circle"/>`;
        svg += `<circle cx="${f(Os[0])}" cy="${f(Os[1])}" r="2.5" class="sl-dot"/>`;
        // 半径 R は，O から見て頂点のどれからもいちばん離れた向きに引く（辺や角の文字とぶつからないように）
        const dirs = LETTERS.map(L => Math.atan2(Q[L][1] - Os[1], Q[L][0] - Os[0]));
        let best = 0, bestGap = -1;
        for (let k = 0; k < 24; k++) {
          const th = k * Math.PI / 12;
          const gap = Math.min(...dirs.map(d0 => { const x = Math.abs(((th - d0) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI); return x; }));
          if (gap > bestGap + 1e-9) { bestGap = gap; best = th; }
        }
        const d = [Math.cos(best), Math.sin(best)], E = [Os[0] + r * d[0], Os[1] + r * d[1]];
        svg += `<line x1="${f(Os[0])}" y1="${f(Os[1])}" x2="${f(E[0])}" y2="${f(E[1])}" class="uc-guide"/>`;
        labels.push({ p: [Os[0] - 12 * d[0], Os[1] - 12 * d[1]], tex: '\\mathrm{O}', cls: 'uc-lbl' });
        if (t.showR) {
          const mid = [(Os[0] + E[0]) / 2, (Os[1] + E[1]) / 2];
          labels.push({ p: [mid[0] - 12 * d[1], mid[1] + 12 * d[0]], tex: 'R', cls: 'uc-lbl uc-val' });
        }
      }
      svg += `<polygon points="${LETTERS.map(L => f(Q[L][0]) + ',' + f(Q[L][1])).join(' ')}" class="tri-fill"/>`;
      // 辺：a = BC，b = CA，c = AB
      const ends = { a: ['B', 'C'], b: ['C', 'A'], c: ['A', 'B'] };
      Object.keys(ends).forEach(k => {
        const [u, v] = ends[k];
        svg += `<line x1="${f(Q[u][0])}" y1="${f(Q[u][1])}" x2="${f(Q[v][0])}" y2="${f(Q[v][1])}" class="tri-side thin${t.hidden === k ? ' is-hidden' : ''}"/>`;
        if (t.sides && t.sides[k] !== undefined) {
          const M = [(Q[u][0] + Q[v][0]) / 2, (Q[u][1] + Q[v][1]) / 2];
          let nrm = unit([-(Q[v][1] - Q[u][1]), Q[v][0] - Q[u][0]]);
          if (nrm[0] * (M[0] - G[0]) + nrm[1] * (M[1] - G[1]) < 0) nrm = [-nrm[0], -nrm[1]];
          labels.push({ p: [M[0] + 15 * nrm[0], M[1] + 15 * nrm[1]], tex: t.sides[k], cls: 'uc-lbl uc-val' + (t.hidden === k ? ' sl-unknown' : '') });
        }
      });
      LETTERS.forEach(L => {
        const V = Q[L], others = LETTERS.filter(K => K !== L);
        const u1 = unit([Q[others[0]][0] - V[0], Q[others[0]][1] - V[1]]), u2 = unit([Q[others[1]][0] - V[0], Q[others[1]][1] - V[1]]);
        const out = unit([V[0] - G[0], V[1] - G[1]]);
        // V から向かいの辺までの高さと，となりの短いほうの辺
        const P1 = Q[others[0]], P2 = Q[others[1]];
        const h = Math.abs((P2[0] - P1[0]) * (V[1] - P1[1]) - (P2[1] - P1[1]) * (V[0] - P1[0])) / Math.hypot(P2[0] - P1[0], P2[1] - P1[1]);
        const adjMin = Math.min(Math.hypot(P1[0] - V[0], P1[1] - V[1]), Math.hypot(P2[0] - V[0], P2[1] - V[1]));
        // 平たい鈍角の三角形では，鈍角の大きさを三角形の外（頂点の文字の手前）に書く
        const flat = t.angs && t.angs[L] !== undefined && t.ang[L] > 90 && h < 34;
        const vd = flat ? 34 : 14;
        labels.push({ p: [V[0] + vd * out[0], V[1] + vd * out[1]], tex: '\\mathrm{' + L + '}', cls: 'uc-lbl uc-pt' });
        if (t.angs && t.angs[L] !== undefined) {
          const r = 15, A0 = [V[0] + r * u1[0], V[1] + r * u1[1]], A1 = [V[0] + r * u2[0], V[1] + r * u2[1]];
          const sweep = u1[0] * u2[1] - u1[1] * u2[0] > 0 ? 1 : 0;
          svg += `<path d="M ${f(A0[0])} ${f(A0[1])} A ${r} ${r} 0 0 ${sweep} ${f(A1[0])} ${f(A1[1])}" class="uc-arc"/>`;
          const bis = unit([u1[0] + u2[0], u1[1] + u2[1]]), ang = t.ang[L];
          // 細い角は弧から離して2辺の間に．ただし短い辺の半分くらいまで（向かいの頂点に近づかないように）
          const dist = Math.max(24, Math.min(ang >= 60 ? 30 : 30 + (60 - ang) * 0.9, 0.55 * adjMin));
          const lp = flat ? [V[0] + 17 * out[0], V[1] + 17 * out[1]] : [V[0] + dist * bis[0], V[1] + dist * bis[1]];
          labels.push({ p: lp, tex: t.angs[L], cls: 'uc-lbl uc-ang' });
        }
      });
    });
    return { W: SW, H: SH, svg, labels };
  }
  // 問題ごとの図．reveal なら答えも書く（解説用）
  function sceneFor(p, reveal) {
    const angTex = d => deg(d);
    if (p.sub === 'ssa' || p.sub === 'angleR') {
      // 解く前の図は1つ目の三角形だけ（いくつ答えがあるかは見せない）
      const tris = (reveal ? p.answers : p.answers.slice(0, 1)).map(Yv => {
        const ang = {};
        if (p.sub === 'ssa') { ang[p.lx] = p.X; ang[p.ly] = Yv; ang[p.lz] = 180 - p.X - Yv; }
        else { ang[p.ly] = Yv; ang[p.lx] = (180 - Yv) / 2; ang[p.lz] = (180 - Yv) / 2; }
        const sides = {}, angs = {};
        if (p.sub === 'ssa') { sides[lo(p.lx)] = C.sqrtTex(p.x2); sides[lo(p.ly)] = C.sqrtTex(p.y2); angs[p.lx] = angTex(p.X); }
        else sides[lo(p.ly)] = p.symbolic ? 'R' : C.sqrtTex(p.y2);
        angs[p.ly] = reveal ? angTex(Yv) : '?';
        return { ang, sides, angs, circle: p.sub === 'angleR', showR: p.sub === 'angleR' };
      });
      const sc = triScene(tris);
      // 解く前の図は1つの例．答えが鋭角だけと思いこまないように添える
      if (!reveal) sc.labels.push({ p: [SW - 52, SH - 12], tex: '\\text{（図は一例）}', cls: 'uc-lbl' });
      return sc;
    }
    const t = { ang: p.angles, sides: {}, angs: {} };
    if (p.sub === 'fromR') {
      t.angs[p.lx] = deg(p.X); t.circle = true; t.showR = true;
      t.sides[lo(p.lx)] = reveal ? lenTex(p.rows[0].target) : '?'; t.hidden = lo(p.lx);
      return triScene([t]);
    }
    // side・third・R：与えた辺と角
    t.sides[lo(p.lx)] = C.sqrtTex(p.x2);
    LETTERS.forEach(L => {
      const given = p.sub === 'side' ? L !== p.lz : p.hide ? L !== (p.hide === 'X' ? p.lx : p.ly) : L === p.lx;
      if (given || reveal) t.angs[L] = deg(p.angles[L]);
    });
    if (p.sub !== 'R') { t.sides[lo(p.ly)] = reveal ? lenTex(p.rows[0].target) : '?'; t.hidden = lo(p.ly); }
    if (p.sub === 'R' || p.withR) { t.circle = true; t.showR = true; }
    // X だけ与えた R の問題では，残りの2角は決まらない（図はその一例）ので書かない
    if (p.sub === 'R' && !p.hide) LETTERS.forEach(L => { if (L !== p.lx) delete t.angs[L]; });
    return triScene([t]);
  }

  return {
    FAM, SIN2, sin2, lenTex, lenParts, sideValue, angleSet,
    genSide, genR, genFromR, genSSA, genAngleR, generate,
    judgeLen, judgeAngle, lines, triScene, sceneFor
  };
}));
