// node tests/sinelaw.test.js で実行する．失敗があれば exit 1．
const S = require('../sinelaw.js');
const C = require('../core.js');

let fails = 0;
function ok(cond, msg) { if (!cond) { fails++; if (fails <= 30) console.error('NG:', msg); } }
const rad = Math.PI / 180;
const sin = d => Math.sin(d * rad);
const near = (x, y) => Math.abs(x - y) < 1e-9;
const len = v => Math.sqrt(v[0] / v[1]);
// 有理化した形 k√m / D をそのまま入力したとき
const ansOf = v => {
  const q = S.lenParts(v);
  return { a: q.k, b: q.m, c: q.D, d: 1, numRoot: q.m !== 1, frac: q.D !== 1, denRoot: false };
};
const same = (v, k, m, D) => { const q = S.lenParts(v); return q.k === k && q.m === m && q.D === D; };

// 1. プリントの答え（辺・半径）
// 04-09［2］(1) a = 10，A = 30°，B = 45° → b = 10√2　(2) b = 3√2，B = 120°，A = 45° → a = 2√3
ok(same(S.sideValue(100, 30, 45), 10, 2, 1), '04-09［2］(1)');
ok(same(S.sideValue(18, 120, 45), 2, 3, 1), '04-09［2］(2)');
// 04-09［3］(1) b = 4，B = 60°，A = 45° → a = 4√6/3
ok(same(S.sideValue(16, 60, 45), 4, 6, 3), '04-09［3］(1)');
// 04-10［1］b = 8，B = 45°，C = 30° → c = 4√2，R = 4√2
ok(same(S.sideValue(64, 45, 30), 4, 2, 1), '04-10［1］c');
const Rof = (x2, X) => { const s = S.sin2(X); return [x2 * s[1], 4 * s[0]]; };
ok(same(Rof(64, 45), 4, 2, 1), '04-10［1］R');
// 04-10［2］(1) 3√6　(3) a = 8，A = 45°，B = 30° → 4√2　(4) a = 7，A = 135° → R = 7√2/2　(7) a = 6，A = 30° → R = 6
ok(same(S.sideValue(36, 45, 60), 3, 6, 1), '04-10［2］(1)');
ok(same(S.sideValue(64, 45, 30), 4, 2, 1), '04-10［2］(3)');
ok(same(Rof(49, 135), 7, 2, 2), '04-10［2］(4)');
ok(same(Rof(36, 30), 6, 1, 1), '04-10［2］(7)');
// (5) A = 135°，R = 4 → a = 2R sin A = 4√2
{ const s = S.sin2(135); ok(same([64 * s[0], s[1]], 4, 2, 1), '04-10［2］(5)'); }

// 2. プリントの答え（角）：答えになる角の組
ok(S.angleSet(135, 30).join() === '30', '04-09［3］(2) C = 135° → A = 30° だけ');
ok(S.angleSet(30, 45).join() === '45,135', '04-09［3］(3) A = 30° → B = 45°，135°');
ok(S.angleSet(120, 30).join() === '30', '04-10［2］(2) C = 120° → B = 30°');
// 判定
const angP = (sub, X, Y0, answers) => ({ kind: 'sineLaw', sub, X, Y0, lx: 'A', ly: 'B', lz: 'C', answers, rows: [{ key: 'B', tex: 'B', type: 'angle' }] });
{
  const p = angP('ssa', 30, 45, [45, 135]);
  ok(S.judgeAngle(p, ['45', '135']).status === 'correct' && S.judgeAngle(p, ['135', '45']).status === 'correct', '2つとも正解');
  ok(S.judgeAngle(p, ['45']).status === 'form' && /ほかにも/.test(S.judgeAngle(p, ['45']).hint), '1つだけは「ほかにも」');
  ok(S.judgeAngle(p, ['45', '']).status === 'form', '2つ目が空欄');
  ok(S.judgeAngle(p, ['45', '45']).status === 'form', '同じ角を2回');
  ok(S.judgeAngle(p, ['60']).status === 'wrong', 'ちがう角');
  ok(S.judgeAngle(p, ['']).status === 'empty' && S.judgeAngle(p, ['180']).status === 'invalid' && S.judgeAngle(p, ['0']).status === 'invalid' && S.judgeAngle(p, ['4.5']).status === 'invalid', '空欄・範囲外');
  ok(S.judgeAngle(p, ['４５°', '135度']).status === 'correct', '全角と°');
  const q = angP('ssa', 135, 30, [30]);
  ok(S.judgeAngle(q, ['30']).status === 'correct', '1つだけの正解');
  const r = S.judgeAngle(q, ['30', '150']);
  ok(r.status === 'wrong' && /180°/.test(r.hint), '三角形にならない角を足したら不正解と案内');
  ok(S.judgeAngle(angP('angleR', 0, 30, [30, 150]), ['30', '150']).status === 'correct', '04-10［2］(8) c = R → C = 30°，150°');
}
// 長さの判定
{
  const t = S.sideValue(16, 60, 45); // 4√6/3
  ok(S.judgeLen({ a: 4, b: 6, c: 3, d: 1, numRoot: true, frac: true, denRoot: false }, t).status === 'correct', '4√6/3 は正解');
  ok(S.judgeLen({ a: 8, b: null, c: 1, d: 6, numRoot: false, frac: true, denRoot: true }, t).status === 'form', '8/√6 は約分できる → 書き方');
  const un = S.judgeLen({ a: 2, b: null, c: null, d: 3, numRoot: false, frac: true, denRoot: true }, [4, 3]);
  ok(un.status === 'correct' && /2√3\/3/.test(un.note || ''), '2/√3 は正解．有理化をすすめる');
  ok(S.judgeLen({ a: 4, b: 2, c: 1, d: 3, numRoot: true, frac: true, denRoot: true }, t).status === 'correct', '4√2/√3 は正解（有理化をすすめる）');
  ok(S.judgeLen({ a: 8, b: 6, c: 6, d: 1, numRoot: true, frac: true, denRoot: false }, t).status === 'form', '8√6/6 は約分');
  ok(S.judgeLen({ a: 4, b: 6, c: 3, d: 1, numRoot: true, frac: false, denRoot: false }, t).status === 'wrong', '4√6 は不正解');
  ok(S.judgeLen({ a: 4, b: 24, c: 6, d: 1, numRoot: true, frac: true, denRoot: false }, t).status === 'form', '√ の中を簡単に');
}

// 3. 乱数で作った問題を総当たり
const inBox = sc => sc.labels.every(l => l.p[0] >= 0 && l.p[0] <= sc.W && l.p[1] >= 0 && l.p[1] <= sc.H) && !/NaN|undefined/.test(sc.svg + sc.labels.map(l => l.tex).join());
{
  const rng = C.makeRng(2026), cnt = {}, two = { 1: 0, 2: 0 };
  for (let i = 0; i < 6000; i++) {
    const cat = ['sideL', 'angleL', 'sineMix'][i % 3];
    const p = S.generate(cat, rng);
    ok(p, '問題ができない ' + cat);
    if (!p) continue;
    cnt[p.sub] = (cnt[p.sub] || 0) + 1;
    ok(!/undefined|NaN/.test(p.text), '問題文 ' + p.text);
    const L = S.lines(p);
    ok(L.length && L.every(l => !/undefined|NaN/.test(l.text + l.tex)), '解説 ' + p.text);
    ok(inBox(S.sceneFor(p, true)) && inBox(S.sceneFor(p, false)), '図のラベルが枠外 ' + p.text);
    if (p.sub === 'ssa' || p.sub === 'angleR') {
      two[p.answers.length]++;
      // 答えの角は sin が同じで，三角形の角になれる
      p.answers.forEach(y => {
        ok(near(sin(y), sin(p.Y0)), 'sin の値 ' + p.text);
        if (p.sub === 'ssa') {
          ok(p.X + y < 180, '角の和 ' + p.text);
          // 正弦定理：y / sin Y = x / sin X
          ok(near(Math.sqrt(p.y2) / sin(y), Math.sqrt(p.x2) / sin(p.X)), '正弦定理（角） ' + p.text);
        } else if (!p.symbolic) ok(near(Math.sqrt(p.y2) / sin(y), 2 * Math.sqrt(p.r2)), '2R ' + p.text);
      });
      if (p.sub === 'ssa') {
        const other = 180 - p.Y0;
        if (p.answers.indexOf(other) < 0) ok(p.X + other >= 180, '除いた角は三角形にならない ' + p.text);
      }
      ok(S.sceneFor(p, false).labels.filter(l => l.tex === '?').length === 1, '解く前の図は三角形1つで ? が1つ ' + p.text);
      ok(S.judgeAngle(p, p.answers.map(String)).status === 'correct', '角：正解 ' + p.text);
      ok(new RegExp(p.answers.map(d => d + '\\^\\\\circ').join(',\\\\ ') + '$').test(L.filter(l => l.tex).pop().tex), '解説の結論 ' + p.text);
      continue;
    }
    // 長さ：数値で正弦定理を確かめる
    const A = p.angles;
    if (A) ok(A.A + A.B + A.C === 180 && A.A > 0 && A.B > 0 && A.C > 0, '角の和 ' + p.text);
    p.rows.forEach(r => {
      const v = len(r.target);
      if (r.key === 'R' && p.sub !== 'fromR') ok(near(v, Math.sqrt(p.x2) / (2 * sin(p.X))), 'R ' + p.text);
      else if (p.sub === 'fromR') ok(near(v, 2 * Math.sqrt(p.r2) * sin(p.X)), '2R sin ' + p.text);
      else ok(near(v / sin(p.Y), Math.sqrt(p.x2) / sin(p.X)), '正弦定理（辺） ' + p.text);
      ok(S.judgeLen(ansOf(r.target), r.target).status === 'correct', '辺：正解 ' + p.text);
      ok(L.some(l => l.tex.indexOf('= ' + S.lenTex(r.target)) >= 0), '解説に答え ' + p.text);
    });
    // 隠した角は問題文に出ない／与えた角は出る
    if (p.sub === 'third') {
      const hid = p.hide === 'X' ? p.lx : p.ly;
      ok(p.text.indexOf('$' + hid + ' = ') < 0, '隠した角が問題文にある ' + p.text);
      ok(/180\^\\circ - \(/.test(L[0].tex), '残りの角を求める行 ' + p.text);
    }
  }
  ['side', 'third', 'R', 'fromR', 'ssa', 'angleR'].forEach(k => ok(cnt[k] > 200, '型の割合 ' + JSON.stringify(cnt)));
  ok(two[1] > 800 && two[2] > 800, '答えが1つ・2つの割合 ' + JSON.stringify(two));
}

console.log(`checked sine-law problems; ${fails} failures`);
process.exit(fails ? 1 : 0);
