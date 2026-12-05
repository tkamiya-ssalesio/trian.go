// trian.go ㉓ 三角形を解く（正弦定理・余弦定理のミックス）
//   正弦定理の問題は sinelaw.js（⑳〜㉒ と同じ），余弦定理の問題は cosrule.js（⑰ 辺，⑱ 角）から出す．
//   解説の最初の1行で，どちらの定理を使うか（向かい合う辺と角の組があるか）を示す．
// ブラウザでは window.TrianSolve，Node では require('./solve.js')
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(() => require('./sinelaw.js'), require('./cosrule.js'));
  // sinelaw.js は読み込む順に関係なく使えるよう，使うときに取りにいく
  else root.TrianSolve = factory(() => root.TrianSineLaw, root.TrianCosRule);
}(typeof self !== 'undefined' ? self : this, function (getSL, CR) {
  'use strict';

  const tx = t => '$' + t + '$';
  // 出題の割合：正弦定理（sinelaw の ⑳㉑ のどれか）と余弦定理（辺・角）
  const MIX_W = [['sine', 0.5], ['cosSide', 0.25], ['cosAngle', 0.25]];
  function generate(rng) {
    rng = rng || Math.random;
    let t = rng(), kind = MIX_W[MIX_W.length - 1][0];
    for (const [k, w] of MIX_W) { if (t < w) { kind = k; break; } t -= w; }
    if (kind === 'sine') return getSL().generate('sineMix', rng);
    return kind === 'cosSide' ? CR.generateSide(rng) : CR.generateAngle(rng);
  }

  // どちらの定理を使うか（解説の最初の1行）
  function whichLine(p) {
    if (p.kind === 'cosSide') return { text: '<b>2辺とその間の角</b>がわかっている．向かい合う辺と角の組がないので<b>余弦定理</b>．', tex: '' };
    if (p.kind === 'cosAngle') return { text: '<b>3辺</b>がわかっていて，角が1つもわからない．<b>余弦定理</b>で角を求める．', tex: '' };
    const L = p.lx; // 与えた辺とその向かいの角の頂点（大文字）
    const R2 = `外接円の半径 R が関わるので<b>正弦定理</b>（${tx('\\frac{a}{\\sin A} = 2R')}）．`;
    if (p.sub === 'R' && p.hide) return { text: `2つの角から残りの角 ${tx(L)} がわかり，${tx(L.toLowerCase())} と ${tx(L)} の組ができる．${R2}`, tex: '' };
    if (p.sub === 'R' || p.sub === 'fromR' || p.sub === 'angleR') return { text: R2, tex: '' };
    if (p.sub === 'third' && p.hide === 'X') return { text: `${tx(L.toLowerCase())} の向かいの角 ${tx(L)} は残りの2角からわかる．向かい合う辺と角の組ができるので<b>正弦定理</b>．`, tex: '' };
    if (p.sub === 'third') return { text: `向かい合う辺と角の組（${tx(L.toLowerCase())} と ${tx(L)}）がわかるので<b>正弦定理</b>．求める辺の向かいの角 ${tx(p.ly)} は，先に残りの2角から求める．`, tex: '' };
    if (L) return { text: `向かい合う辺と角の組（${tx(L.toLowerCase())} と ${tx(L)}）がわかるので<b>正弦定理</b>．`, tex: '' };
    return { text: '向かい合う辺と角の組がわかるので<b>正弦定理</b>．', tex: '' };
  }
  // 解説の行（どちらの定理かの1行を先頭に）
  function lines(p) {
    const body = p.kind === 'sineLaw' ? getSL().lines(p) : { cosSide: CR.sideLines, cosAngle: CR.angleLines }[p.kind](p);
    return [whichLine(p)].concat(body);
  }

  return { generate, whichLine, lines };
}));
