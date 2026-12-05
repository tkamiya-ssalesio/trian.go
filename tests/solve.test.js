// node tests/solve.test.js で実行する．失敗があれば exit 1．
const C = require('../core.js');
const SV = require('../solve.js');

let fails = 0;
function ok(cond, msg) { if (!cond) { fails++; if (fails <= 30) console.error('NG:', msg); } }
const near = (x, y, e) => Math.abs(x - y) < (e || 1e-9);
const rad = Math.PI / 180;
const sin = d => Math.sin(d * rad);
const rng = C.makeRng(20261205);
const noNaN = L => L.every(l => !/NaN|undefined/.test(l.text + l.tex));
const simplest = n2 => { const s = C.simplifySqrt(n2); return s.m === 1 ? { k: s.k, root: false } : { k: s.k === 1 ? null : s.k, m: s.m, root: true }; };

// 1. 2角と1辺から辺
let derived = 0;
for (let i = 0; i < 3000; i++) {
  const p = SV.generateSineSide(rng);
  ok(p.aX + p.aY + p.aZ === 180 && p.aZ > 0, '内角の和');
  ok(Number.isInteger(p.y2) && p.y2 > 0, 'y² は整数');
  ok(near(Math.sqrt(p.x2) / sin(p.aX), Math.sqrt(p.y2) / sin(p.aY), 1e-9), '正弦定理');
  ok(new Set([p.X, p.Y, p.Z]).size === 3, '頂点の名前');
  ok(C.judgeSide(simplest(p.y2), p.target2).status === 'correct', '正答は正解');
  const L = SV.lines(p);
  ok(noNaN(L) && L[L.length - 1].tex.endsWith(C.sqrtTex(p.y2)), '解説の答え');
  if (p.derived) { derived++; ok(L[1].tex.indexOf('180^\\circ') >= 0, '180° からひく行'); }
  ok(!/NaN|undefined/.test(JSON.stringify(SV.sceneFor(p, 'q')) + SV.givenTex(p)), '図と条件');
}
ok(derived > 600 && derived < 1800, '角を180°からひく問題の割合');

// 2. 外接円
const subs = {};
for (let i = 0; i < 3000; i++) {
  const p = SV.generateSineR(rng);
  subs[p.sub] = 1;
  ok(Number.isInteger(p.x2) && Number.isInteger(p.R2), '2乗は整数');
  ok(near(Math.sqrt(p.x2) / sin(p.aX), 2 * Math.sqrt(p.R2), 1e-9), 'a/sin A = 2R');
  ok(C.judgeSide(simplest(p.target2), p.target2).status === 'correct', '正答は正解');
  ok(noNaN(SV.lines(p)) && SV.lines(p).slice(-1)[0].tex.endsWith(C.sqrtTex(p.target2)), '解説の答え');
  ok(!/NaN|undefined/.test(JSON.stringify(SV.sceneFor(p, 'q'))), '図');
}
ok(subs.R && subs.side, 'R を求める・辺を求めるの両方');

// 3. 2辺と1角から角（答えが2つのことも）
let two = 0, one = 0, excluded = 0;
for (let i = 0; i < 3000; i++) {
  const p = SV.generateSineAngle(rng);
  const sY = Math.sqrt(p.y2) * sin(p.aX) / Math.sqrt(p.x2);
  ok(near(sY, sin(p.y1), 1e-9), 'sin Y');
  // 答えは「sin が等しく，X + Y < 180°」の角すべて
  const want = [];
  for (let d = 1; d < 180; d++) if (near(sin(d), sY, 1e-9) && p.aX + d < 180) want.push(d);
  ok(JSON.stringify(want) === JSON.stringify(p.angles), `答えの角 ${JSON.stringify(p)}`);
  // 実際に三角形が作れる（Y の位置が半直線の上に2つ／1つ）
  if (p.angles.length === 2) two++; else { one++; if (p.y1 !== 90) excluded++; }
  ok(SV.judgeAngles(p, p.angles.map(String)).status === 'correct', '全部答えると正解');
  ok(SV.judgeAngles(p, p.angles.slice().reverse().map(d => d + '°')).status === 'correct', '順番・°');
  if (p.angles.length === 2) ok(SV.judgeAngles(p, [String(p.angles[0])]).status === 'form', '1つだけは惜しい');
  if (p.angles.length === 1 && p.y1 !== 90) {
    const r = SV.judgeAngles(p, [String(p.y1), String(180 - p.y1)]);
    ok(r.status === 'wrong' && r.hint, '適さない角を足したら案内');
  }
  ok(SV.judgeAngles(p, ['']).status === 'empty' && SV.judgeAngles(p, ['200']).status === 'invalid', '空欄・範囲外');
  const L = SV.lines(p);
  ok(noNaN(L), '解説に NaN なし');
  ok(SV.sceneFor(p, 'q') === null, '答えが2つになりうるので，問題のときは図を出さない');
  const sc = SV.sceneFor(p, 'ex');
  ok(!/NaN|undefined/.test(JSON.stringify(sc)), '解説の図');
  ok((sc.svg.match(/<polygon/g) || []).length === p.angles.length, '図の三角形の数 = 答えの数');
}
ok(two > 800 && one > 800 && excluded > 200, `答えが2つ・1つ（適さない角あり）の問題 ${two} ${one} ${excluded}`);

// 4. 出題の割合（ミックスでは余弦定理も出る）
const cnt = {};
for (let i = 0; i < 4000; i++) { const p = SV.generate('solveMix', rng); cnt[p.kind] = (cnt[p.kind] || 0) + 1; ok(noNaN(SV.lines(p)), `解説 ${p.kind}`); }
ok(['sineSide', 'sineR', 'sineAngle', 'cosSide', 'cosAngle'].every(k => cnt[k] > 300), `ミックスの種類 ${JSON.stringify(cnt)}`);
const cs = {};
for (let i = 0; i < 2000; i++) { const p = SV.generate('solveSine', rng); cs[p.kind] = 1; }
ok(cs.sineSide && cs.sineR && cs.sineAngle && !cs.cosSide && !cs.cosAngle, '⑳ は正弦定理だけ');
// どちらの定理かの1行
ok(/正弦定理/.test(SV.whichLine(SV.generateSineSide(rng)).text) && /余弦定理/.test(SV.whichLine(require('../cosrule.js').generateSide(rng)).text), 'どちらの定理か');

if (fails) { console.error(`${fails} 件の失敗`); process.exit(1); }
console.log('solve: ok');
