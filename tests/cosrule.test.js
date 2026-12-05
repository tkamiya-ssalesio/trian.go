// node tests/cosrule.test.js で実行する．失敗があれば exit 1．
const C = require('../core.js');
const CR = require('../cosrule.js');

let fails = 0;
function ok(cond, msg) { if (!cond) { fails++; if (fails <= 30) console.error('NG:', msg); } }
const near = (x, y, e) => Math.abs(x - y) < (e || 1e-9);
const rng = C.makeRng(20261203);
const rad = Math.PI / 180;
const cosVal = v => v.s * Math.sqrt(v.n2 / v.d2);

// ⑰ 辺：生成した3辺が本当にその角の三角形か．答えの判定と解説の最後の値
const angSeen = {}, askSeen = {};
for (let i = 0; i < 3000; i++) {
  const p = CR.generateSide(rng);
  angSeen[p.ang] = 1; askSeen[p.x] = 1;
  const s = p.sides2;
  ok([s.a, s.b, s.c].every(v => Number.isInteger(v) && v > 0), '辺の2乗は正の整数');
  ok(CR.isTri(s.a, s.b, s.c), '三角形になる');
  ok(near(CR.anglesOf(s)[p.X], p.ang, 1e-6), `角 ${p.X} = ${p.ang}°`);
  ok(near(s[p.x], s[p.y] + s[p.z] - 2 * Math.sqrt(s[p.y] * s[p.z]) * Math.cos(p.ang * rad), 1e-6), '余弦定理');
  ok(p.target2 === s[p.x], '答えは x²');
  // 最も簡単な形の答えが正解
  const sm = C.simplifySqrt(p.target2);
  const ans = sm.m === 1 ? { k: sm.k, root: false } : { k: sm.k === 1 ? null : sm.k, m: sm.m, root: true };
  ok(C.judgeSide(ans, p.target2).status === 'correct', '正しい形は正解');
  const lines = CR.sideLines(p);
  ok(lines[lines.length - 1].tex === `${p.x} = ${C.sqrtTex(s[p.x])}`, '解説の答え');
  ok(lines.every(l => !/NaN|undefined/.test(l.tex + l.text)), '解説に NaN なし');
  const sc = CR.sceneFor(p);
  ok(!/NaN|undefined/.test(sc.svg + JSON.stringify(sc.labels)), '図に NaN なし');
}
ok([30, 45, 60, 120, 135, 150].every(d => angSeen[d]) && !angSeen[90], '⑰ の角（90° は出さない）');
ok(askSeen.a && askSeen.b && askSeen.c, 'a，b，c のどれも問う');

// ⑱ 角：cos の値，角の判定
const seen18 = {};
for (let i = 0; i < 3000; i++) {
  const p = CR.generateAngle(rng);
  seen18[p.ang] = 1;
  const s = p.sides2;
  const cosX = (s[p.y] + s[p.z] - s[p.x]) / (2 * Math.sqrt(s[p.y] * s[p.z]));
  ok(near(cosX, cosVal(p.target), 1e-9), 'cos の値');
  ok(CR.judgeAngle(p, String(p.ang)).status === 'correct', '角は正解');
  ok(CR.judgeAngle(p, p.ang + '°').status === 'correct', '° 付きでも正解');
  if (p.ang !== 90) ok(CR.judgeAngle(p, String(180 - p.ang)).status === 'wrong' && CR.judgeAngle(p, String(180 - p.ang)).hint, '180° − θ には案内');
  const lines = CR.angleLines(p);
  ok(lines.every(l => !/NaN|undefined/.test(l.tex + l.text)), '解説に NaN なし');
  ok(/= -?\\frac|= 0$/.test(lines[1].tex), '解説の cos');
}
ok([30, 45, 60, 90, 120, 135, 150].every(d => seen18[d]), '⑱ の角');
ok(CR.judgeAngle({ ang: 120, X: 'A' }, '').status === 'empty' && CR.judgeAngle({ ang: 120, X: 'A' }, 'abc').status === 'invalid', '空欄・読めない');

// ⑲ 判定：答えが角度と一致．3種類が出る．最大の辺はいつも c ではない
const kinds = {}, bigs = {};
for (let i = 0; i < 3000; i++) {
  const p = CR.generateKind(rng);
  const s = p.sides2;
  kinds[p.answer] = (kinds[p.answer] || 0) + 1; bigs[p.big] = 1;
  ok(CR.isTri(s.a, s.b, s.c), '三角形になる');
  const A = CR.anglesOf(s), mx = Math.max(A.A, A.B, A.C);
  const want = Math.abs(mx - 90) < 1e-7 ? 'right' : mx < 90 ? 'acute' : 'obtuse';
  ok(p.answer === want, `判定 ${JSON.stringify(s)}`);
  ok(near(A[p.big.toUpperCase()], mx, 1e-9), '最大の辺の向かいが最大の角');
  ok(CR.judgeKind(p, p.answer).status === 'correct' && CR.judgeKind(p, p.answer === 'right' ? 'acute' : 'right').status === 'wrong', '選択の判定');
  ok(CR.kindLines(p).every(l => !/NaN|undefined/.test(l.tex + l.text)), '解説に NaN なし');
}
ok(kinds.acute > 700 && kinds.right > 700 && kinds.obtuse > 700, '3種類が同じくらい');
ok(bigs.a && bigs.b && bigs.c, '最大の辺の位置');
ok(CR.judgeKind({ answer: 'acute' }, '').status === 'empty', '未選択');

if (fails) { console.error(`${fails} 件の失敗`); process.exit(1); }
console.log('cosrule: ok');
