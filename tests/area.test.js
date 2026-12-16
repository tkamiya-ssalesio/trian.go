// node tests/area.test.js で実行する．失敗があれば exit 1．
const C = require('../core.js');
const AR = require('../area.js');
const AS = require('../areaslides.js');

let fails = 0;
function ok(cond, msg) { if (!cond) { fails++; if (fails <= 30) console.error('NG:', msg); } }
const near = (x, y, e) => Math.abs(x - y) < (e || 1e-7);
const rad = Math.PI / 180;
const rng = C.makeRng(20261213);
const noNaN = L => L.every(l => !/NaN|undefined/.test(l.text + l.tex));
const v = t => t.s * Math.sqrt(t.n2 / t.d2);
// 有理化した最も簡単な形の入力（a√b / c）
function simplestRatio(t) {
  const sh = AR.shape(t);
  const ans = { numRoot: sh.m !== 1, frac: sh.d !== 1, denRoot: false, neg: t.s < 0 };
  ans.a = sh.m !== 1 && sh.k === 1 ? null : sh.k;
  ans.b = sh.m !== 1 ? sh.m : null;
  ans.c = sh.d !== 1 ? sh.d : null;
  ans.d = null;
  if (t.s === 0) Object.assign(ans, { a: 0, numRoot: false, frac: false, neg: false });
  return ans;
}
function simplestSide(n2) { const s = C.simplifySqrt(n2); return s.m === 1 ? { k: s.k, root: false } : { k: s.k === 1 ? null : s.k, m: s.m, root: true }; }
// 3辺から面積（ヘロン）
const heron = (a, b, c) => { const s = (a + b + c) / 2; return Math.sqrt(s * (s - a) * (s - b) * (s - c)); };
const row = (p, k) => p.rows.find(r => r.key === k);

function commonChecks(p) {
  ok(p.kind === 'area' && typeof p.key === 'string' && p.prompt && p.rows.length, `形 ${p.sub}`);
  p.rows.forEach(r => {
    if (r.type === 'side') ok(AR.judgeRow(p, r.key, simplestSide(r.target2)).status === 'correct', `辺の正答 ${p.sub} ${r.key}`);
    else {
      const res = AR.judgeRow(p, r.key, simplestRatio(r.target));
      ok(res.status === 'correct', `値の正答 ${p.sub} ${r.key} ${JSON.stringify(r.target)} ${JSON.stringify(res)}`);
      // 答えは大きすぎない（入力欄は4桁）
      const sh = AR.shape(r.target);
      ok(sh.k < 10000 && sh.m < 10000 && sh.d < 10000, `桁数 ${p.sub}`);
    }
  });
  const L = AR.lines(p);
  ok(L.length >= 1 && noNaN(L), `解説 ${p.sub}`);
  const last = p.rows[p.rows.length - 1];
  ok(last.type === 'val' && L[L.length - 1].tex.endsWith(AR.vTex(last.target)), `解説の最後は最後の答え ${p.sub} ${L[L.length - 1].tex}`);
  ['q', 'ex'].forEach(w => { const sc = AR.sceneFor(p, w); ok(sc && !/NaN|undefined|Infinity/.test(JSON.stringify(sc)), `図 ${p.sub} ${w}`); });
  ok(!/NaN|undefined/.test(p.prompt), `問題文 ${p.sub}`);
}

// ㉒ 2辺と間の角
const subs22 = {};
for (let i = 0; i < 3000; i++) {
  const p = AR.generate('areaSAS', rng);
  subs22[p.sub] = (subs22[p.sub] || 0) + 1;
  commonChecks(p);
  const S = v(row(p, 'S').target);
  if (p.sub === 'equi') ok(near(S, Math.sqrt(3) / 4 * p.side2), '正三角形');
  else ok(near(S, 0.5 * Math.sqrt(p.s2[p.y] * p.s2[p.z]) * Math.sin(p.ang * rad)), `½bc sin A ${p.sub}`);
  if (p.sub === 'derived') {
    const Y = p.y.toUpperCase(), Z = p.z.toUpperCase();
    ok(p.angs[p.X] + p.angs[Y] + p.angs[Z] === 180, '内角の和');
    // 2辺と2角が矛盾しない（正弦定理）
    ok(near(Math.sqrt(p.s2[p.y]) / Math.sin(p.angs[Y] * rad), Math.sqrt(p.s2[p.z]) / Math.sin(p.angs[Z] * rad)), '正弦定理で矛盾なし');
  }
  // ½ を忘れたら案内
  const r = row(p, 'S'), twice = { s: 1, n2: r.target.n2 * 4, d2: r.target.d2 };
  const res = AR.judgeRow(p, 'S', simplestRatio(twice));
  ok(res.status === 'wrong' && /½/.test(res.hint), '½ を忘れた案内');
}
ok(subs22.sas > 1500 && subs22.derived > 400 && subs22.equi > 200, `㉒ の種類 ${JSON.stringify(subs22)}`);

// ㉓ 3辺から面積
let negCos = 0;
for (let i = 0; i < 3000; i++) {
  const p = AR.generate('areaSSS', rng);
  commonChecks(p);
  const s = p.s;
  ok(near(v(row(p, 'S').target), heron(s.a, s.b, s.c)), 'ヘロンと一致');
  const x = p.X.toLowerCase(), [y, z] = { A: ['b', 'c'], B: ['c', 'a'], C: ['a', 'b'] }[p.X];
  const cosX = (s[y] ** 2 + s[z] ** 2 - s[x] ** 2) / (2 * s[y] * s[z]);
  ok(near(v(row(p, 'cos').target), cosX), 'cos');
  ok(near(v(row(p, 'sin').target), Math.sqrt(1 - cosX * cosX)), 'sin');
  if (cosX < 0) negCos++;
}
ok(negCos > 300, `鈍角の問題 ${negCos}`);

// ㉔ 内接円・外接円
const subs24 = {};
for (let i = 0; i < 3000; i++) {
  const p = AR.generate('areaIn', rng);
  subs24[p.sub] = (subs24[p.sub] || 0) + 1;
  commonChecks(p);
  const s = p.s, P = s.a + s.b + s.c, Sv = heron(s.a, s.b, s.c);
  ok(near(v(row(p, 'r').target), 2 * Sv / P), 'r = 2S/(a+b+c)');
  if (row(p, 'S')) ok(near(v(row(p, 'S').target), Sv), 'S');
  if (p.sub === 'Rr') ok(near(v(row(p, 'R').target), s.a * s.b * s.c / (4 * Sv)), 'R = abc/4S');
  if (p.sub === 'rSAS') {
    ok(row(p, p.x).target2 === s[p.x] * s[p.x], '残りの辺');
    const cosX = (s[p.y] ** 2 + s[p.z] ** 2 - s[p.x] ** 2) / (2 * s[p.y] * s[p.z]);
    ok(near(cosX, Math.cos(p.ang * rad)), '与えた角と3辺が合う');
  }
  const res = AR.judgeRow(p, 'r', simplestRatio({ s: 1, n2: row(p, 'r').target.n2, d2: row(p, 'r').target.d2 * 4 }));
  ok(res.status === 'wrong' && res.hint, 'r の ½ の案内');
}
ok(subs24.r3 > 800 && subs24.rSAS > 600 && subs24.Rr > 600, `㉔ の種類 ${JSON.stringify(subs24)}`);

// ㉕ 多角形
const subs25 = {};
const polyArea = pts => { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
const d = (P, Q) => Math.hypot(P[0] - Q[0], P[1] - Q[1]);
for (let i = 0; i < 3000; i++) {
  const p = AR.generate('areaPoly', rng);
  subs25[p.sub] = (subs25[p.sub] || 0) + 1;
  commonChecks(p);
  const S = v(row(p, 'S').target);
  if (p.sub === 'regular') {
    const R = p.out ? p.r / Math.cos(Math.PI / p.n) : p.r;
    ok(near(S, p.n / 2 * R * R * Math.sin(2 * Math.PI / p.n)), `正${p.n}角形`);
  } else {
    // 図の座標から面積と長さを測って比べる
    const Q = p.P, pts = ['A', 'B', 'C', 'D'].map(k => Q[k]);
    ok(near(S, polyArea(pts), 1e-6), `四角形の面積 ${p.sub} ${S} ${polyArea(pts)}`);
    if (p.sub === 'quadSplit') {
      ok(near(v(row(p, 't1').target), polyArea([Q.A, Q.B, Q.C]), 1e-6) && near(v(row(p, 't2').target), polyArea([Q.A, Q.C, Q.D]), 1e-6), '2つの三角形');
    }
    if (p.sub === 'quadDiag') ok(near(Math.sqrt(row(p, 'BD').target2), d(Q.B, Q.D), 1e-6), 'BD');
    if (p.sub === 'cyclic') {
      ok(near(Math.sqrt(row(p, p.diag).target2), d(Q[p.diag[0]], Q[p.diag[1]]), 1e-6), '対角線');
      ok(near(Math.sqrt(row(p, p.side).target2), d(Q[p.side[0]], Q[p.side[1]]), 1e-6), '求める辺');
      // 4点が同じ円の上
      const O = Q._O; ok(['A', 'B', 'C', 'D'].every(k => near(d(Q[k], O), Q._R, 1e-6)), '円に内接');
      const [, p1, , p3] = p.ord;
      // 向かい合う角
      const ang = (V, U, W) => { const a = [U[0] - V[0], U[1] - V[1]], b = [W[0] - V[0], W[1] - V[1]]; return Math.acos((a[0] * b[0] + a[1] * b[1]) / (Math.hypot(a[0], a[1]) * Math.hypot(b[0], b[1]))) / rad; };
      const nb = k => { const o = ['A', 'B', 'C', 'D'], i2 = o.indexOf(k); return [o[(i2 + 3) % 4], o[(i2 + 1) % 4]]; };
      ok(near(ang(Q[p1], Q[nb(p1)[0]], Q[nb(p1)[1]]), p.th, 1e-6), '与えた角');
      ok(near(ang(Q[p3], Q[nb(p3)[0]], Q[nb(p3)[1]]), 180 - p.th, 1e-6), '向かい合う角は 180° − θ');
    }
  }
}
ok(Object.keys(subs25).length === 4 && Object.values(subs25).every(n => n > 400), `㉕ の種類 ${JSON.stringify(subs25)}`);

// プリントの問題（解答と一致するか）
const Q = AR.Q;
const same = (t, n2, d2) => near(v(t), Math.sqrt(n2 / d2));
// #01 2(1) a=3, b=6, c=7 → 4√5．#03 2：5，6，7 → r = 2√6/3
ok(same(Q(3 * 3 * 4 * 4 * 0 + 80, 1), 80, 1), '値の形');
ok(near(heron(3, 6, 7), 4 * Math.sqrt(5)), '#01 2(1)');
ok(near(2 * heron(5, 6, 7) / 18, 2 * Math.sqrt(6) / 3), '#03 2');
// #02 1：AB=3，BC=2，CD=2，∠B=60° → AD=1，S=2√3（ORDERS に ABCD の向きがあり，x の式が合う）
ok(AR.ORDERS.some(o => o.join('') === 'ABCD') && AR.ORDERS.length === 8, '頂点の並び');

// 解説スライドの計算
ok(near(AS.areaSAS(3, 5, 30), 3.75) && near(AS.areaSAS(3, 5, 150), 3.75), 'A と 180° − A で同じ面積');
const ic = AS.incircle([0, 0], [4, 0], [0, 3]);
ok(near(ic.r, 1) && near(ic.I[0], 1) && near(ic.I[1], 1), '内接円（3，4，5）');
ok(near(AS.heron(5, 6, 7), 6 * Math.sqrt(6)), 'ヘロン');

if (fails) { console.error(`${fails} 件の失敗`); process.exit(1); }
console.log('area: ok');
