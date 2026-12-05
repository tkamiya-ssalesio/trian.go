// node tests/proofs.test.js で実行する．失敗があれば exit 1．
const S = require('../sine.js');
const P = require('../proofs.js');

let fails = 0;
function ok(cond, msg) { if (!cond) { fails++; if (fails <= 30) console.error('NG:', msg); } }
const near = (x, y, e) => Math.abs(x - y) < (e || 1e-9);
const nearP = (p, q, e) => S.dist(p, q) < (e || 1e-9);
const rad = Math.PI / 180;
// 点が三角形の内部にあるか
function inTri(p, T) {
  const cr = (a, b) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const d1 = cr(T[0], T[1]), d2 = cr(T[1], T[2]), d3 = cr(T[2], T[0]);
  return (d1 > 1e-9 && d2 > 1e-9 && d3 > 1e-9) || (d1 < -1e-9 && d2 < -1e-9 && d3 < -1e-9);
}

// 1. 並べかえ：三角形は直角三角形（脚 a，b）で重ならない．残りの面積は c²（前）と a² + b²（後）
for (const [a, b] of [[3, 4], [1, 2.5], [2, 2.2], [0.8, 3.1]]) {
  const c2 = a * a + b * b, s = a + b;
  for (const t of [0, 1]) {
    const tris = P.rearrange(a, b, t);
    tris.forEach(T => ok(near(P.polyArea(T), a * b / 2), '三角形の面積'));
    // 格子の点で，重なり・はみ出し・残りの面積を数える
    const N = 300; let free = 0, over = 0, outside = 0;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const p = [(i + 0.5) * s / N, (j + 0.5) * s / N];
      const k = tris.filter(T => inTri(p, T)).length;
      if (k === 0) free++; if (k > 1) over++;
    }
    tris.forEach(T => T.forEach(p => { if (p[0] < -1e-9 || p[1] < -1e-9 || p[0] > s + 1e-9 || p[1] > s + 1e-9) outside++; }));
    ok(over === 0 && outside === 0, `重ならない a=${a} t=${t}`);
    ok(near(free * (s / N) ** 2, c2, s * s * 0.01), `残りの面積 a=${a} t=${t}`);
  }
  // t = 1 では，左下の a×a と右上の b×b の正方形に三角形がかからない
  const T1 = P.rearrange(a, b, 1);
  ok(!T1.some(T => inTri([a / 2, a / 2], T) || inTri([a + b / 2, a + b / 2], T)), '並べかえた後の2つの正方形');
}

// 2. バースカラ：4つの三角形は脚 a，b の直角三角形，真ん中は1辺 b − a
for (const [a, b] of [[1, 2], [3, 4], [0.5, 3]]) {
  const tris = P.bhaskara(a, b);
  tris.forEach(([p, q, R]) => {
    ok(near(S.dist(p, R), b, 1e-9) && near(S.dist(R, q), a, 1e-9), '脚 a，b');
    ok(near(S.angleAt(R, p, q), 90, 1e-7), '直角');
  });
  // 真ん中の正方形の頂点 = 各三角形の直角の頂点．1辺は b − a
  const Rs = tris.map(t => t[2]);
  ok(Rs.every((r, i) => near(S.dist(r, Rs[(i + 1) % 4]), b - a, 1e-9)), '真ん中の正方形');
}

// 3. ユークリッド：∠C = 90° の三角形で，正方形 a² = 長方形 BHH′K．アニメーションの面積は一定
function rightTri(phiDeg) {
  const A = [40, 236], B = [320, 236], O = [180, 236], R = 140;
  return { A, B, C: [O[0] + R * Math.cos(phiDeg * rad), O[1] - R * Math.sin(phiDeg * rad)] };
}
for (let phi = 20; phi <= 160; phi += 7) {
  const { A, B, C } = rightTri(phi);
  ok(near(S.angleAt(C, A, B), 90, 1e-7), '半円の上で直角');
  const e = P.euclidParts(A, B, C);
  ok(near(e.a * e.a, e.c * S.dist(B, e.H), 1e-6) && near(e.b * e.b, e.c * S.dist(A, e.H), 1e-6), 'a² = c·BH，b² = c·AH（相似の結果）');
  ok(near(P.polyArea([e.H, B, e.K, e.H2]), e.a * e.a, 1e-6), '長方形 BHH′K = a²');
  // 正方形は三角形の外側
  ok(!S.sameSide(e.Q, A, B, C) && !S.sameSide(e.K, C, A, B) && !S.sameSide(e.R, B, C, A), '正方形は外向き');
  for (let s = 0; s <= 3.0001; s += 0.25) ok(near(P.polyArea(P.euclidTri(A, B, C, s)), e.a * e.a / 2, 1e-6), `等積 s=${s}`);
  ok(nearP(P.euclidTri(A, B, C, 2)[0], C, 1e-9) && nearP(P.euclidTri(A, B, C, 2)[2], e.K, 1e-9), '回すと △CBK');
  ok(nearP(P.euclidTri(A, B, C, 3)[0], e.H, 1e-9), '最後は △HBK');
}
{ // 画面の 3 : 4 : 5
  const A = [120, 184], B = [270, 184], C = [216, 112];
  ok(near(S.angleAt(C, A, B), 90, 1e-9) && near(S.dist(B, C), 90) && near(S.dist(C, A), 120) && near(S.dist(A, B), 150), '3 : 4 : 5');
}

// 4. 余弦定理（ユークリッドを広げる）：となりの2つの長方形は等しく，正方形 = 2つの長方形の和
for (let Ad = 40; Ad <= 90; Ad++) {
  const A = [0, 0], B = [4.5, 0], C = [4 * Math.cos(Ad * rad), 4 * Math.sin(Ad * rad)];
  const m = S.measure(A, B, C);
  ok(Math.max(m.A, m.B, m.C) <= 90 + 1e-9, `鋭角三角形 A=${Ad}`);
  const q = P.cosParts(A, B, C);
  const area = r => P.polyArea(r);
  const want = { A: m.b * m.c * Math.cos(m.A * rad), B: m.c * m.a * Math.cos(m.B * rad), C: m.a * m.b * Math.cos(m.C * rad) };
  ['A', 'B', 'C'].forEach(X => {
    ok(q.rect[X].length === 2, '長方形は2つずつ');
    q.rect[X].forEach(r => ok(near(area(r), want[X], 1e-9), `長方形 ${X} A=${Ad}`));
  });
  ok(near(area(q.squares.a), m.a * m.a, 1e-9) && near(m.a * m.a, want.B + want.C, 1e-9), 'a² = ca cos B + ab cos C');
  ok(near(m.b * m.b + m.c * m.c - m.a * m.a, 2 * want.A, 1e-9), '余弦定理');
  // 正方形は外向き
  ok(!S.sameSide(q.squares.a[2], A, B, C) && !S.sameSide(q.squares.b[2], B, C, A) && !S.sameSide(q.squares.c[2], C, A, B), '外向き');
}
// 第一余弦定理（鈍角もふくむ）
let seed = 3;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
for (let i = 0; i < 3000; i++) {
  const A = [rnd() * 360, rnd() * 290], B = [rnd() * 360, rnd() * 290], C = [rnd() * 360, rnd() * 290];
  if (!S.healthy(A, B, C)) continue;
  const m = S.measure(A, B, C), c = d => Math.cos(d * rad);
  ok(near(m.a, m.b * c(m.C) + m.c * c(m.B), 1e-6) && near(m.b, m.c * c(m.A) + m.a * c(m.C), 1e-6) && near(m.c, m.a * c(m.B) + m.b * c(m.A), 1e-6), '第一余弦定理');
  // 面積の3通り
  const s = d => Math.sin(d * rad);
  ok(near(m.b * m.c * s(m.A), m.c * m.a * s(m.B), 1e-5) && near(m.c * m.a * s(m.B), m.a * m.b * s(m.C), 1e-5), '面積の3通り');
}


// 6. 正弦定理 ⑤ 座標：C の y 座標 = b sin A = a sin(180° − B)．⑥ 余弦定理から：N は対称で 16S²
for (let i = 0; i < 3000; i++) {
  const A = [0, 0], B = [0.5 + rnd() * 6, 0], C = [rnd() * 10 - 4, 0.3 + rnd() * 5];
  if (!S.healthy([A[0] * 40, A[1] * 40], [B[0] * 40, B[1] * 40], [C[0] * 40, C[1] * 40])) continue;
  const m = S.measure(A, B, C), s = d => Math.sin(d * rad);
  ok(near(C[1], m.b * s(m.A), 1e-9) && near(C[1], m.a * s(180 - m.B), 1e-9), 'y 座標の2通り');
  // B を中心とみたとき，BC が x 軸の正の向きとなす角は 180° − B
  ok(near(Math.atan2(C[1] - B[1], C[0] - B[0]) / rad, 180 - m.B, 1e-7), '180° − B');
  const a2 = m.a * m.a, b2 = m.b * m.b, c2 = m.c * m.c;
  const N = 2 * a2 * b2 + 2 * b2 * c2 + 2 * c2 * a2 - a2 * a2 - b2 * b2 - c2 * c2;
  ok(near(N, 4 * b2 * c2 - (b2 + c2 - a2) ** 2, 1e-6), 'N の展開');
  const S2 = (m.b * m.c * s(m.A) / 2) ** 2;
  ok(near(N, 16 * S2, 1e-6), 'N = 16S²');
  ok(near(s(m.A) ** 2 / a2, N / (4 * a2 * b2 * c2), 1e-9) && near(s(m.B) ** 2 / b2, N / (4 * a2 * b2 * c2), 1e-9), 'sin²/辺² が等しい');
}
{ // 数で確かめる：7，5，8
  const a2 = 49, b2 = 25, c2 = 64;
  const N = 2 * (a2 * b2 + b2 * c2 + c2 * a2) - (a2 * a2 + b2 * b2 + c2 * c2);
  ok(N === 4800 && 4 * a2 * b2 * c2 === 313600 && near(N / 313600, 3 / 196), '7，5，8 の N');
  const cosv = [(b2 + c2 - a2) / 80, (a2 + c2 - b2) / 112, (a2 + b2 - c2) / 70];
  ok(near(cosv[0], 1 / 2) && near(cosv[1], 11 / 14) && near(cosv[2], 1 / 7), 'cos の値');
  ok(near((1 - cosv[0] ** 2) / a2, 3 / 196) && near((1 - cosv[1] ** 2) / b2, 3 / 196) && near((1 - cosv[2] ** 2) / c2, 3 / 196), '3/196');
  ok(near(1 - cosv[1] ** 2, 75 / 196) && near(1 - cosv[2] ** 2, 48 / 49), 'sin² の値');
}
// 5. スライドが描ける（NaN・undefined が出ない）
global.document = { getElementById: () => null, querySelectorAll: () => [] };
const tuts = P.create({ T: s => `[${s}]`, D: s => `[[${s}]]` });
const keys = ['pfPyArr', 'pfPySim', 'pfPyEuc', 'pfCosEuc', 'pfSinArea', 'pfSinCoord', 'pfSinCos', 'pfCompare'];
ok(keys.every(k => tuts[k] && tuts[k].slides.length >= 1 && typeof tuts[k].mount === 'function'), '8つの解説');
keys.forEach(k => tuts[k].slides.forEach((f, i) => {
  const html = f();
  ok(!/NaN|undefined|Infinity/.test(html), `${k} の ${i + 1} 枚目に NaN など`);
}));
ok(tuts.pfPyArr.advance() === false, '1行ずつ表示がオフなら advance しない');

if (fails) { console.error(`${fails} 件の失敗`); process.exit(1); }
console.log('proofs: ok');
