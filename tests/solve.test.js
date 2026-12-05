// node tests/solve.test.js で実行する．失敗があれば exit 1．
// ㉓ 三角形を解く（正弦定理・余弦定理のミックス）
const C = require('../core.js');
const SV = require('../solve.js');

let fails = 0;
function ok(cond, msg) { if (!cond) { fails++; if (fails <= 30) console.error('NG:', msg); } }
const rng = C.makeRng(20261205);
const noNaN = L => L.every(l => !/NaN|undefined/.test(String(l.text) + String(l.tex)));

const cnt = {}, subs = {};
for (let i = 0; i < 4000; i++) {
  const p = SV.generate(rng);
  cnt[p.kind] = (cnt[p.kind] || 0) + 1;
  if (p.kind === 'sineLaw') subs[p.sub] = 1;
  const L = SV.lines(p);
  ok(noNaN(L), `解説に NaN など ${p.kind} ${p.sub || ''}`);
  // 1行目でどちらの定理かを示す
  const want = p.kind === 'sineLaw' ? '正弦定理' : '余弦定理';
  ok(L[0].text.indexOf(want) >= 0, `どちらの定理か ${p.kind} ${p.sub || ''}`);
  if (p.kind === 'sineLaw' && ['side', 'ssa'].indexOf(p.sub) >= 0) ok(/組（\$[abc]\$ と \$[ABC]\$）/.test(L[0].text), `組の名前 ${p.sub}`);
}
ok(cnt.sineLaw > 1500 && cnt.cosSide > 700 && cnt.cosAngle > 700, `割合 ${JSON.stringify(cnt)}`);
ok(['side', 'third', 'R', 'fromR', 'ssa', 'angleR'].every(k => subs[k]), `正弦定理の型 ${JSON.stringify(subs)}`);
ok(!cnt.cosKind, '判定（⑲）はミックスに出さない');

if (fails) { console.error(`${fails} 件の失敗`); process.exit(1); }
console.log('solve: ok');
