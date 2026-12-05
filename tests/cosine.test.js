// node tests/cosine.test.js で実行する．失敗があれば exit 1．
const S = require('../sine.js');
const C = require('../cosine.js');

let fails = 0;
function ok(cond, msg) { if (!cond) { fails++; if (fails <= 30) console.error('NG:', msg); } }
const rad = Math.PI / 180;
const near = (x, y, e) => Math.abs(x - y) < (e || 1e-9);

// 1. 測量の問題：BC = 70
ok(near(C.SURVEY.a, 70, 1e-9), 'BC = 70');
// 垂線の解き方と同じ値（C から：CH = 25√3，HB = 55／B から：BH = 40√3，HC = 10）
ok(near(Math.hypot(50 * Math.sin(60 * rad), 80 - 50 * Math.cos(60 * rad)), 70), 'C から下ろした垂線で 70');
ok(near(Math.hypot(80 * Math.sin(60 * rad), 50 - 80 * Math.cos(60 * rad)), 70), 'B から下ろした垂線で 70');
// 7 枚目の例：a = 7，b = 5，c = 8 → cos A = 1/2
ok(near(C.cosFromSides(7, 5, 8), 0.5), 'cos A = 1/2');
// 8 枚目の例
ok(C.kindBySides(6, 4, 5) === 'acute' && C.kindBySides(7, 3, 5) === 'obtuse' && C.kindBySides(5, 3, 4) === 'right', '判定の例');
ok(near(Math.acos(C.cosFromSides(7, 3, 5)) / rad, 120, 1e-9), '3，5，7 の最大の角は 120°');

// 2. 乱数の三角形で，3つの形と，垂線の各部分（鈍角でも）
let seed = 11;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
let tested = 0, obtuseA = 0, obtuseB = 0;
for (let i = 0; i < 5000; i++) {
  const A = [rnd() * 360, rnd() * 290], B = [rnd() * 360, rnd() * 290], P = [rnd() * 360, rnd() * 290];
  if (!S.healthy(A, B, P)) continue;
  tested++;
  const m = S.measure(A, B, P);
  ok(near(m.a * m.a, C.lawRhs(m.b, m.c, m.A), 1e-5), 'a² = b² + c² − 2bc cos A');
  ok(near(m.b * m.b, C.lawRhs(m.c, m.a, m.B), 1e-5), 'b² = c² + a² − 2ca cos B');
  ok(near(m.c * m.c, C.lawRhs(m.a, m.b, m.C), 1e-5), 'c² = a² + b² − 2ab cos C');
  ok(near(Math.acos(C.cosFromSides(m.a, m.b, m.c)) / rad, m.A, 1e-6), '3辺から角');
  // C から直線 AB への垂線：AH（A から B の向きを正）= b cos A，HB（符号つき）= c − b cos A，CH = b sin A
  const f = S.foot(P, A, B);
  ok(near(f.t * m.c, m.b * Math.cos(m.A * rad), 1e-6), '符号つき AH = b cos A');
  ok(near((1 - f.t) * m.c, m.c - m.b * Math.cos(m.A * rad), 1e-6), '符号つき HB = c − b cos A');
  ok(near(S.dist(P, f.pt), m.b * Math.sin(m.A * rad), 1e-6), 'CH = b sin A');
  // H が AB の外に出るのは，A か B が鈍角のときだけ
  ok((f.t < 0) === (m.A > 90) && (f.t > 1) === (m.B > 90), '足の位置と鈍角');
  if (m.A > 90) obtuseA++;
  if (m.B > 90) obtuseB++;
  // 判定：角の大小と辺の関係，最大の辺の向かいが最大の角
  ok(C.kindBySides(m.a, m.b, m.c) === (m.A > 90 ? 'obtuse' : 'acute') || near(m.A, 90, 1e-6), '辺で判定');
  const big = Math.max(m.a, m.b, m.c), bigAng = Math.max(m.A, m.B, m.C);
  ok(near(big, m.a) === near(bigAng, m.A, 1e-6) || near(m.a, m.b) || near(m.a, m.c), '最大の辺の向かいが最大の角');
}
ok(tested > 1000 && obtuseA > 50 && obtuseB > 50, '三角形の数（鈍角もふくむ）');

// 3. 座標での証明：0° < A < 180° のどこでも同じ式（場合分けなし）
for (let Ad = 1; Ad < 180; Ad += 1) {
  for (const [b, c] of [[3, 4], [5, 2], [1, 7]]) {
    const q = C.coord(b, c, Ad);
    ok(q.C[1] > 0, `C は x 軸の上 ${Ad}°`);
    ok(near(q.a * q.a, q.dx * q.dx + q.dy * q.dy, 1e-9) && near(q.a * q.a, C.lawRhs(b, c, Ad), 1e-9), `座標 ${Ad}°`);
    ok((q.C[0] < 0) === (Ad > 90) || Ad === 90, `鈍角なら C は y 軸の左 ${Ad}°`);
  }
}
// 三平方の定理の拡張：b = 3，c = 4 で ∠A と a² の大小
ok(near(C.lawRhs(3, 4, 90), 25), '90° で三平方');
for (let Ad = 20; Ad <= 160; Ad++) {
  const a2 = C.lawRhs(3, 4, Ad), k = C.kindByAngle(Ad);
  ok(k === 'right' ? near(a2, 25, 1e-9) : k === 'acute' ? a2 < 25 : a2 > 25, `a² と b² + c² ${Ad}°`);
}

// 4. スライドが描ける（NaN・undefined が出ない）
const api = C.create({ T: s => `[${s}]`, D: s => `[[${s}]]` });
ok(api.slides.length === 10, 'スライドは10枚');
global.document = { getElementById: () => null, querySelectorAll: () => [] };
api.slides.forEach((f, i) => {
  const html = f();
  ok(!/NaN|undefined|Infinity/.test(html), `スライド ${i + 1} に NaN など`);
});
ok(api.advance() === false, '1行ずつ表示がオフなら advance しない');

if (fails) { console.error(`${fails} 件の失敗`); process.exit(1); }
console.log('cosine: ok');
