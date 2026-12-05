// いろいろな証明（三平方の定理・余弦定理・正弦定理を別の道で）．
// 「やり方を学ぶ」の「いろいろな証明」の欄から開く．1つの証明は1〜2枚．レイアウトは正弦定理・余弦定理と同じ
// （横長の画面では左に説明，右に図．CSS の .sn-* と「1行ずつ表示」の設定を共有）．
//   pfPyArr   三平方①：並べかえる（面積）．大きい正方形の中の4つの直角三角形／バースカラの図
//   pfPySim   三平方②：相似（直角の頂点から斜辺に垂線）
//   pfPyEuc   三平方③：ユークリッド（等積変形と回転で，正方形 = 長方形）
//   pfCosEuc  余弦定理：ユークリッドの図を広げる（長方形 = bc cos A など）と第一余弦定理
//   pfSinArea 正弦定理：面積を3通りに表す
//   pfCompare 証明を比べる（使う道具・場合分け・循環論法）
// 計算部分は node から読めるようにしてある（tests/proofs.test.js）．
(function (root) {
  'use strict';

  const S = (typeof module !== 'undefined' && module.exports) ? require('./sine.js') : root.TrianSine;
  const { sub, dist, foot, measure, healthy, fmt } = S;
  const RAD = Math.PI / 180;

  // ---------------- 計算（画面に依存しない） ----------------
  const lerp = (P, Q, t) => [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t];
  // O のまわりに deg 度回す（座標の向きはそのまま．SVG では y が下向き）
  function rot(P, O, deg) {
    const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD), v = sub(P, O);
    return [O[0] + v[0] * c - v[1] * s, O[1] + v[0] * s + v[1] * c];
  }
  function polyArea(pts) {
    let s = 0;
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; s += p[0] * q[1] - q[0] * p[1]; });
    return Math.abs(s) / 2;
  }
  // 辺 PQ に垂直で，X と反対側を向く長さ len のベクトル
  function outward(P, Q, X, len) {
    const d = sub(Q, P), n = [d[1], -d[0]], m = Math.hypot(n[0], n[1]) || 1;
    const u = [n[0] / m, n[1] / m];
    const side = (X[0] - P[0]) * u[0] + (X[1] - P[1]) * u[1];
    return side > 0 ? [-u[0] * len, -u[1] * len] : [u[0] * len, u[1] * len];
  }
  const addv = (P, v) => [P[0] + v[0], P[1] + v[1]];

  // 三平方①：1辺 a + b の正方形の中の4つの直角三角形（y は上向き，左下が原点）．
  // t = 0：中に1辺 c の正方形が残る．t = 1：1辺 a と b の2つの正方形が残る（三角形は平行移動だけ）
  function rearrange(a, b, t) {
    const s = a + b;
    const mv = (T, dx, dy) => T.map(p => [p[0] + dx * t, p[1] + dy * t]);
    return [
      mv([[0, 0], [a, 0], [0, b]], 0, a),
      [[s, 0], [s, a], [a, 0]],
      mv([[s, s], [b, s], [s, a]], -b, 0),
      mv([[0, s], [0, b], [b, s]], a, -b)
    ];
  }
  // バースカラの図：1辺 c の正方形の中に4つの直角三角形，真ん中に1辺 b − a の正方形（y は上向き）
  function bhaskara(a, b) {
    const c = Math.hypot(a, b), th = Math.asin(a / c);
    const P = [[0, 0], [c, 0], [c, c], [0, c]];
    return P.map((p, i) => {
      const q = P[(i + 1) % 4], d = [(q[0] - p[0]) / c, (q[1] - p[1]) / c], n = [-d[1], d[0]];
      const R = [p[0] + b * (Math.cos(th) * d[0] + Math.sin(th) * n[0]), p[1] + b * (Math.cos(th) * d[1] + Math.sin(th) * n[1])];
      return [p, q, R];
    });
  }
  // 三平方③：∠C = 90° の △ABC に外向きの正方形．Q（BC の正方形で B のとなり），K（AB の正方形で B のとなり）など
  function euclidParts(A, B, C) {
    const a = dist(B, C), b = dist(C, A), c = dist(A, B);
    const nBC = outward(B, C, A, a), nCA = outward(C, A, B, b), nAB = outward(A, B, C, c);
    const H = foot(C, A, B).pt;
    return {
      a, b, c, H, H2: addv(H, nAB),
      sqA: [B, C, addv(C, nBC), addv(B, nBC)], Q: addv(B, nBC),
      sqB: [C, A, addv(A, nCA), addv(C, nCA)], R: addv(A, nCA),
      sqC: [A, B, addv(B, nAB), addv(A, nAB)], K: addv(B, nAB), L: addv(A, nAB)
    };
  }
  // 三平方③のアニメーション：s = 0〜3 のときの三角形
  //   0〜1 頂点を C から A へ（QB に平行）→ 1〜2 B のまわりに回す → 2〜3 頂点を C から H へ（BK に平行）
  function euclidTri(A, B, C, s) {
    const e = euclidParts(A, B, C);
    // Q を C に重ねる向き（+90° か −90°）
    const sign = dist(rot(e.Q, B, 90), C) < dist(rot(e.Q, B, -90), C) ? 1 : -1;
    if (s <= 1) return [e.Q, B, lerp(C, A, s)];
    if (s <= 2) { const phi = sign * 90 * (s - 1); return [rot(e.Q, B, phi), B, rot(A, B, phi)]; }
    return [lerp(C, e.H, s - 2), B, e.K];
  }
  // 余弦定理（ユークリッドを広げる）：3つの正方形を，3本の垂線で2つずつの長方形に分ける
  //   rect[X] は頂点 X のとなりの2つの長方形（面積はどちらも，X をはさむ2辺の積 × cos X）
  function cosParts(A, B, C) {
    const P = { A, B, C };
    const sides = [['B', 'C', 'A'], ['C', 'A', 'B'], ['A', 'B', 'C']]; // 辺 XY と向かいの頂点 Z
    const out = { squares: {}, rect: { A: [], B: [], C: [] }, feet: {} };
    sides.forEach(([X, Y, Z]) => {
      const len = dist(P[X], P[Y]), n = outward(P[X], P[Y], P[Z], len);
      const M = foot(P[Z], P[X], P[Y]).pt;
      out.feet[Z] = M;
      out.squares[Z.toLowerCase()] = [P[X], P[Y], addv(P[Y], n), addv(P[X], n)];
      out.rect[X].push([P[X], M, addv(M, n), addv(P[X], n)]);
      out.rect[Y].push([M, P[Y], addv(P[Y], n), addv(M, n)]);
    });
    return out;
  }

  const api = { lerp, rot, polyArea, outward, rearrange, bhaskara, euclidParts, euclidTri, cosParts };

  // ---------------- 画面（ブラウザだけ） ----------------
  const STEP_KEY = 'trian.sine.stepMode'; // 正弦定理・余弦定理と共有
  function loadStepMode() { try { return localStorage.getItem(STEP_KEY) === '1'; } catch (e) { return false; } }
  function saveStepMode(on) { try { localStorage.setItem(STEP_KEY, on ? '1' : '0'); } catch (e) { /* 保存できなくても動く */ } }

  function create(ctx) {
    const T = ctx.T, D = ctx.D;
    const $ = id => document.getElementById(id);

    // --- SVG の部品 ---
    const W = 360;
    const INK = '#0f172a', MUTE = '#94a3b8';
    const C_H = 'var(--theme-accent)', C_CIR = '#0369a1', C_SIDE = 'var(--theme-primary)';
    const F_A = 'rgba(234,88,12,0.22)', F_B = 'rgba(13,148,136,0.24)', F_C = 'rgba(124,58,237,0.20)';
    const unit = v => { const n = Math.hypot(v[0], v[1]) || 1; return [v[0] / n, v[1] / n]; };
    const add = (p, v, k) => [p[0] + v[0] * (k == null ? 1 : k), p[1] + v[1] * (k == null ? 1 : k)];
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const f1 = v => (Math.round(v * 10) / 10).toString();
    const line = (a, b, color, w, extra) => `<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="${color}" stroke-width="${w || 2.5}" stroke-linecap="round" ${extra || ''}/>`;
    const dash = (a, b, color, w) => line(a, b, color, w || 1.8, 'stroke-dasharray="6 5"');
    const dot = (p, color, rr) => `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${rr || 4.5}" fill="${color || INK}"/>`;
    const handle = p => `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="13" fill="rgba(13,148,136,0.14)" stroke="var(--theme-primary)" stroke-width="1.5" stroke-dasharray="3 3"/>` + dot(p, INK, 5);
    const text = (p, s, cls, anchor) => `<text x="${f1(p[0])}" y="${f1(p[1])}" class="${cls || 'ex-t'}" text-anchor="${anchor || 'middle'}" dominant-baseline="middle">${s}</text>`;
    const poly = (pts, fill, stroke, w) => `<polygon points="${pts.map(p => f1(p[0]) + ',' + f1(p[1])).join(' ')}" fill="${fill || 'none'}" stroke="${stroke || 'none'}" stroke-width="${w || 0}" stroke-linejoin="round"/>`;
    const centroidOf = pts => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
    const dirDeg = (P, Q) => Math.atan2(Q[1] - P[1], Q[0] - P[0]) / RAD;
    function angArc(P, Q, R, rad, color, fill) {
      const a1 = dirDeg(P, Q), a2 = dirDeg(P, R);
      let d = a2 - a1; while (d > 180) d -= 360; while (d <= -180) d += 360;
      const s = [P[0] + rad * Math.cos(a1 * RAD), P[1] + rad * Math.sin(a1 * RAD)];
      const e = [P[0] + rad * Math.cos(a2 * RAD), P[1] + rad * Math.sin(a2 * RAD)];
      let out = '';
      if (fill) out += `<path d="M ${f1(P[0])} ${f1(P[1])} L ${f1(s[0])} ${f1(s[1])} A ${rad} ${rad} 0 0 ${d > 0 ? 1 : 0} ${f1(e[0])} ${f1(e[1])} Z" fill="${fill}" stroke="none"/>`;
      return out + `<path d="M ${f1(s[0])} ${f1(s[1])} A ${rad} ${rad} 0 0 ${d > 0 ? 1 : 0} ${f1(e[0])} ${f1(e[1])}" fill="none" stroke="${color || C_H}" stroke-width="2.2"/>`;
    }
    function rightMark(F, Q, R, k) {
      const kk = k || 10, u = unit(sub(Q, F)), v = unit(sub(R, F));
      const p1 = add(F, u, kk), p2 = add(p1, v, kk), p3 = add(F, v, kk);
      return `<polyline points="${p1.map(f1).join(',')} ${p2.map(f1).join(',')} ${p3.map(f1).join(',')}" fill="none" stroke="${INK}" stroke-width="1.5"/>`;
    }
    // 頂点の名前（重心から外向き）
    const vLabel = (P, G, s, k) => text(add(P, unit(sub(P, G)), k || 18), s, 'ex-t ex-pt');
    function sideLabel(P, Q, G, s, k, cls) {
      const M = mid(P, Q);
      return text(add(M, unit(sub(M, G)), k || 14), s, cls || 'ex-t ex-var');
    }
    function svgWrap(H, inner, id) {
      return `<div class="figure ex-figure sn-figure" style="aspect-ratio:${W}/${H};--arw:${(W / H).toFixed(4)}"><svg viewBox="0 0 ${W} ${H}" ${id ? `id="${id}"` : ''}>${inner}</svg></div>`;
    }
    function bindDrag(svg, pick, move) {
      let cur = null;
      const toSvg = ev => {
        const m = svg.getScreenCTM();
        if (!m) return null;
        const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
        return [p.x, p.y];
      };
      svg.addEventListener('pointerdown', ev => {
        const p = toSvg(ev); if (!p) return;
        cur = pick(p);
        if (cur) { svg.setPointerCapture(ev.pointerId); move(cur, p); ev.preventDefault(); }
      });
      svg.addEventListener('pointermove', ev => { if (!cur) return; const p = toSvg(ev); if (p) move(cur, p); });
      const end = () => { cur = null; };
      svg.addEventListener('pointerup', end);
      svg.addEventListener('pointercancel', end);
    }
    const UNIT = 40;
    const L = v => fmt(v / UNIT);
    const L2 = v => fmt(v / UNIT / UNIT);
    const slider = (id, label, min, max, step, val, unitTxt) => `<div class="slider-row ex-slider"><span class="ex-slabel">${label} <b id="${id}-v">${val}</b>${unitTxt || ''}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></div>`;
    const btns = (id, list, cur) => `<div class="ex-btns sn-choose" id="${id}">${list.map(([k, lab]) => `<button type="button" class="${cur === k ? 'primary-btn' : 'secondary-btn'}" data-k="${k}">${lab}</button>`).join('')}</div>`;
    const tags = list => `<p class="pf-tags">${list.map(t => `<span class="pf-tag">${t}</span>`).join('')}</p>`;

    // ---------------- 1行ずつ表示 ----------------
    const st = {
      stepMode: loadStepMode(),
      arrT: 0, arrR: 35, bhR: 40,
      simPhi: 62, simMode: 'CBH',
      eucS: 0, eucBoth: false,
      cosA: 64,
      projA: [150, 70],
      sinP: { A: [120, 66], B: [56, 236], C: [310, 236] }, sinBase: 'c',
      scB: 170, scC: [-60, 120]
    };
    let steps = [], shown = 0;
    function collectSteps() {
      steps = Array.prototype.slice.call(document.querySelectorAll('#tutorial-content .sn-step'));
      shown = st.stepMode ? 0 : steps.length;
      applySteps();
    }
    function applySteps() {
      steps.forEach((el, i) => el.classList.toggle('sn-hidden', i >= shown));
      const btn = $('sn-next-line');
      if (btn) {
        btn.classList.toggle('hidden', !st.stepMode);
        btn.disabled = shown >= steps.length;
        btn.textContent = shown >= steps.length ? 'すべて表示しました' : `▼ 次の行（あと ${steps.length - shown}）`;
      }
    }
    function advance() {
      if (!st.stepMode || shown >= steps.length) return false;
      shown++; applySteps();
      return true;
    }
    const bar = () => `
      <div class="sn-bar">
        <label class="sn-toggle"><input type="checkbox" id="sn-stepmode" ${st.stepMode ? 'checked' : ''}> 1行ずつ表示</label>
        <button type="button" class="secondary-btn sn-next ${st.stepMode ? '' : 'hidden'}" id="sn-next-line">▼ 次の行</button>
      </div>`;
    const steps_ = items => `<ol class="term-list sn-steps">${items.map(s => `<li class="sn-step">${s}</li>`).join('')}</ol>`;
    // 横長の画面：左に説明，右に図．図の下の数値の説明（id="pf-…-info"）は左の列の最後へ
    const slide = (lead, stage, side) => {
      const i = stage.search(/<div id="pf-[\w-]+-info"/);
      const info = i >= 0 ? stage.slice(i) : '';
      const st2 = i >= 0 ? stage.slice(0, i) : stage;
      return `<div class="tutorial-slide ex-slide sn-slide"><div class="ex-lead">${bar()}${lead}</div><div class="ex-stage">${st2}</div><div class="ex-side">${side}${info}</div></div>`;
    };
    function baseMount() {
      collectSteps();
      const tg = $('sn-stepmode');
      if (tg) tg.addEventListener('change', () => { st.stepMode = tg.checked; saveStepMode(st.stepMode); shown = st.stepMode ? 0 : steps.length; applySteps(); });
      const nx = $('sn-next-line');
      if (nx) nx.addEventListener('click', advance);
    }
    const chooser = (id, cb) => {
      const box = $(id); if (!box) return;
      box.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        cb(b.dataset.k);
        box.querySelectorAll('button').forEach(x => { x.className = x === b ? 'primary-btn' : 'secondary-btn'; });
      });
    };
    const onSlider = (id, cb) => {
      const sl = $(id); if (!sl) return;
      sl.addEventListener('input', () => { const v = parseFloat(sl.value); const shownV = cb(v); $(id + '-v').textContent = shownV == null ? v : shownV; });
    };

    // =====================================================================
    // 三平方①：並べかえる
    // =====================================================================
    const ARR = { side: 280, ox: 40, oy: 306, H: 330 };
    const arrTo = p => [ARR.ox + p[0], ARR.oy - p[1]];
    function figArr() {
      const a = ARR.side * st.arrR / 100, b = ARR.side - a, s = ARR.side, t = st.arrT;
      let out = poly([[0, 0], [s, 0], [s, s], [0, s]].map(arrTo), 'rgba(234,88,12,0.16)', INK, 2.2);
      rearrange(a, b, t).forEach(Tr => { out += poly(Tr.map(arrTo), 'rgba(148,163,184,0.45)', INK, 1.6); });
      if (t < 0.02) out += text(arrTo([s / 2, s / 2]), 'c²', 'ex-t ex-var ex-opp');
      if (t > 0.98) { out += text(arrTo([a / 2, a / 2]), 'a²', 'ex-t ex-var ex-opp') + text(arrTo([a + b / 2, a + b / 2]), 'b²', 'ex-t ex-var ex-opp'); }
      // 辺の長さ：下の辺はいつも a，b の順．左の辺は並べ方で変わる
      const lab = (p, q, sTxt, off) => text(add(mid(arrTo(p), arrTo(q)), off), sTxt, 'ex-t ex-var');
      out += lab([0, 0], [a, 0], 'a', [0, 14]) + lab([a, 0], [s, 0], 'b', [0, 14]);
      if (t < 0.02) out += lab([0, 0], [0, b], 'b', [-14, 0]) + lab([0, b], [0, s], 'a', [-14, 0]) + text(add(mid(arrTo([a, 0]), arrTo([0, b])), unit([b, -a]), 14), 'c', 'ex-t ex-var ex-tan');
      if (t > 0.98) out += lab([0, 0], [0, a], 'a', [-14, 0]) + lab([0, a], [0, s], 'b', [-14, 0]);
      return out;
    }
    function infoArr() {
      const t = st.arrT;
      const body = t < 0.02 ? `残っている部分（オレンジ）は1辺 c の正方形：面積 ${T('c^2')}`
        : t > 0.98 ? `残っている部分は1辺 a と1辺 b の2つの正方形：面積 ${T('a^2 + b^2')}`
          : '三角形を平行移動しています（向きは変えない）';
      return `<div class="visual-box"><p>${body}</p></div>`;
    }
    const BH = { side: 230, ox: 65, oy: 268, H: 290 };
    const bhTo = p => [BH.ox + p[0], BH.oy - p[1]];
    function figBh() {
      const r = st.bhR / 100; // a : b
      const b0 = BH.side / Math.hypot(r, 1), a0 = r * b0;
      const tris = bhaskara(a0, b0), c = BH.side;
      let out = poly([[0, 0], [c, 0], [c, c], [0, c]].map(bhTo), 'rgba(234,88,12,0.16)', INK, 2.2);
      tris.forEach(Tr => { out += poly(Tr.map(bhTo), 'rgba(148,163,184,0.45)', INK, 1.6); });
      out += text(bhTo([c / 2, c / 2]), '(b−a)²', 'ex-t ex-small ex-opp');
      // 1つの三角形に a，b，c
      const [p, q, R] = tris[0];
      out += text(add(mid(bhTo(p), bhTo(q)), [0, 14]), 'c', 'ex-t ex-var');
      out += text(add(mid(bhTo(p), bhTo(R)), [-6, -10]), 'b', 'ex-t ex-var ex-tan');
      out += text(add(mid(bhTo(R), bhTo(q)), [10, -8]), 'a', 'ex-t ex-var ex-tan');
      return out;
    }

    const pfPyArr = {
      title: '三平方の定理 ①：並べかえる（面積）',
      slides: [
        () => slide(
          `<p><b>三平方の定理</b>　∠C = 90° の直角三角形 ABC で，${T('a = \\mathrm{BC},\\ b = \\mathrm{CA},\\ c = \\mathrm{AB}')} とすると ${T('a^2 + b^2 = c^2')}．</p>
           <p>1辺 ${T('a + b')} の正方形の中に，この三角形を4つ置きます．<b>4つの三角形を動かす</b>と，残りの部分はどうなるでしょう？</p>${tags(['面積', '場合分けなし', '中学'])}`,
          svgWrap(ARR.H, figArr(), 'pf-arr-svg') + slider('pf-arr-t', '並べかえ', 0, 1, 0.01, st.arrT) + slider('pf-arr-r', 'a ÷ (a + b) =', 20, 45, 1, st.arrR, '%') + `<div id="pf-arr-info" class="ex-info">${infoArr()}</div>`,
          steps_([
            `大きい正方形（1辺 ${T('a + b')}）も，4つの直角三角形も，動かす前と後で同じ．よって<b>残りの部分の面積も同じ</b>．`,
            `動かす前の残りは，4辺が c の四角形．その1つの角は，大きい正方形の1辺の上で，となりの2つの三角形の鋭角（∠A と ∠B）と並んでいる．${T('\\angle A + \\angle B = 90^\\circ')} なので，その角は ${T('180^\\circ - 90^\\circ = 90^\\circ')}．4つの角がすべて 90° で4辺が c なので<b>正方形</b>．面積は ${T('c^2')}．`,
            `動かした後の残りは，1辺 a と1辺 b の2つの正方形．面積は ${T('a^2 + b^2')}．`,
            `よって ${T('c^2 = a^2 + b^2')}．`
          ])
        ),
        () => slide(
          `<p><b>別の並べ方</b>　1辺 c の正方形の<b>中に</b>，同じ三角形を4つ置きます．真ん中に小さい正方形が残ります（a &lt; b とします）．</p>${tags(['面積', '式の計算', '中学'])}`,
          svgWrap(BH.H, figBh(), 'pf-bh-svg') + slider('pf-bh-r', 'a ÷ b =', 15, 80, 1, st.bhR, '%'),
          steps_([
            `真ん中の四角形は，4つの角が三角形の直角のとなりで 90°，1辺が ${T('b - a')}（長い方の辺から短い方の辺をひいた長さ）の正方形．`,
            `大きい正方形の面積 = 4つの三角形 + 真ん中の正方形 なので${D('c^2 = 4 \\times \\frac{1}{2}ab + (b - a)^2')}`,
            `右辺を展開すると ${T('2ab + b^2 - 2ab + a^2 = a^2 + b^2')}．よって ${T('c^2 = a^2 + b^2')}．`,
            `12世紀インドのバースカラの本にある証明として知られる（同じ図は，それより前の中国の書物にもある）．①は面積を<b>比べ</b>，こちらは面積を<b>計算</b>しています．`
          ])
        )
      ],
      mount(index) {
        baseMount();
        if (index === 0) {
          const redraw = () => { $('pf-arr-svg').innerHTML = figArr(); $('pf-arr-info').innerHTML = infoArr(); };
          onSlider('pf-arr-t', v => { st.arrT = v; redraw(); return v.toFixed(2); });
          onSlider('pf-arr-r', v => { st.arrR = v; redraw(); });
        } else {
          onSlider('pf-bh-r', v => { st.bhR = v; $('pf-bh-svg').innerHTML = figBh(); });
        }
      },
      advance
    };

    // =====================================================================
    // 三平方②：相似
    // =====================================================================
    const SIM = { A: [40, 236], B: [320, 236], O: [180, 236], R: 140, H: 280 };
    function simPts() {
      const C = [SIM.O[0] + SIM.R * Math.cos(st.simPhi * RAD), SIM.O[1] - SIM.R * Math.sin(st.simPhi * RAD)];
      return { A: SIM.A, B: SIM.B, C, H: [C[0], SIM.A[1]] };
    }
    function figSim() {
      const { A, B, C, H } = simPts(), G = centroidOf([A, B, C]), m = st.simMode;
      let s = `<path d="M ${SIM.A[0]} ${SIM.A[1]} A ${SIM.R} ${SIM.R} 0 0 1 ${SIM.B[0]} ${SIM.B[1]}" fill="none" stroke="${MUTE}" stroke-width="1.3" stroke-dasharray="5 4"/>`;
      if (m === 'CBH') s += poly([C, B, H], F_A) + angArc(B, A, C, 24, C_H);
      if (m === 'ACH') s += poly([A, C, H], 'rgba(3,105,161,0.20)') + angArc(A, B, C, 24, C_CIR);
      s += poly([A, B, C], 'none', INK, 2.4) + line(C, H, C_H, 2.2);
      s += rightMark(C, A, B, 10) + rightMark(H, B, C, 8);
      s += sideLabel(B, C, G, 'a') + sideLabel(C, A, G, 'b');
      s += text([(A[0] + B[0]) / 2, A[1] + 34], 'c', 'ex-t ex-var');
      s += text([(A[0] + H[0]) / 2, A[1] + 14], 'AH', 'ex-t ex-small ex-tan') + text([(H[0] + B[0]) / 2, A[1] + 14], 'BH', 'ex-t ex-small ex-opp');
      s += dot(A) + dot(B) + handle(C) + dot(H, C_H, 3.5);
      s += text([A[0] - 12, A[1] + 2], 'A', 'ex-t ex-pt', 'end') + text([B[0] + 12, B[1] + 2], 'B', 'ex-t ex-pt', 'start') + text([C[0], C[1] - 20], 'C', 'ex-t ex-pt') + text([H[0] + 10, H[1] - 10], 'H', 'ex-t ex-pt', 'start');
      return s;
    }
    function infoSim() {
      const { A, B, C, H } = simPts();
      const a = dist(B, C), b = dist(C, A), c = dist(A, B), bh = dist(B, H), ah = dist(A, H);
      return `<div class="visual-box">
        <div class="math-line">${D(`a^2 \\fallingdotseq ${L2(a * a)},\\quad c \\cdot \\mathrm{BH} \\fallingdotseq ${L(c)} \\times ${L(bh)} \\fallingdotseq ${L2(c * bh)}`)}</div>
        <div class="math-line">${D(`b^2 \\fallingdotseq ${L2(b * b)},\\quad c \\cdot \\mathrm{AH} \\fallingdotseq ${L(c)} \\times ${L(ah)} \\fallingdotseq ${L2(c * ah)}`)}</div>
        <p class="note">C は半円の上を動く（∠C はいつも 90°）．小数第3位を四捨五入．</p>
      </div>`;
    }
    const pfPySim = {
      title: '三平方の定理 ②：相似',
      slides: [
        () => slide(
          `<p>直角の頂点 C から斜辺 AB に垂線 CH を下ろすと，<b>相似な三角形が3つ</b>できます．C はドラッグで動かせます．</p>${tags(['相似', '場合分けなし', '中学3年'])}`,
          svgWrap(SIM.H, figSim(), 'pf-sim-svg') + btns('pf-sim-btns', [['CBH', '△CBH を見る'], ['ACH', '△ACH を見る']], st.simMode) + `<div id="pfsim-info" class="ex-info">${infoSim()}</div>`,
          steps_([
            `△ABC と △CBH：∠B が共通，${T('\\angle\\mathrm{ACB} = \\angle\\mathrm{CHB} = 90^\\circ')}．2組の角が等しいので相似．`,
            `対応する辺の比は ${T('\\mathrm{AB} : \\mathrm{CB} = \\mathrm{CB} : \\mathrm{HB}')}，つまり ${T('c : a = a : \\mathrm{BH}')}．よって ${T('a^2 = c \\cdot \\mathrm{BH}')}．`,
            `△ABC と △ACH：∠A が共通，${T('\\angle\\mathrm{ACB} = \\angle\\mathrm{AHC} = 90^\\circ')}．同じように ${T('b^2 = c \\cdot \\mathrm{AH}')}．`,
            `∠A，∠B は鋭角なので H は辺 AB の上にあり，${T('\\mathrm{BH} + \\mathrm{AH} = c')}．たすと ${T('a^2 + b^2 = c(\\mathrm{BH} + \\mathrm{AH}) = c \\cdot c = c^2')}．`,
            `${T('a^2 = c \\cdot \\mathrm{BH}')} は「1辺 a の正方形 = 縦 c，横 BH の長方形」ということ．これを相似を使わずに図で示すのが ③ ユークリッドの証明．`
          ])
        )
      ],
      mount() {
        baseMount();
        const svg = $('pf-sim-svg');
        const redraw = () => { svg.innerHTML = figSim(); $('pfsim-info').innerHTML = infoSim(); };
        bindDrag(svg, p => (dist(p, simPts().C) < 36 ? 'C' : null), (k, p) => {
          let phi = Math.atan2(SIM.O[1] - p[1], p[0] - SIM.O[0]) / RAD;
          phi = Math.max(25, Math.min(155, phi));
          st.simPhi = phi; redraw();
        });
        chooser('pf-sim-btns', k => { st.simMode = k; redraw(); });
      },
      advance
    };

    // =====================================================================
    // 三平方③：ユークリッド
    // =====================================================================
    const EU = { A: [120, 184], B: [270, 184], C: [216, 112], H: 362 }; // 3 : 4 : 5（a = 90，b = 120，c = 150）
    function figEuc() {
      const { A, B, C } = EU, e = euclidParts(A, B, C), s = st.eucS;
      let out = '';
      out += poly(e.sqA, F_B, INK, 1.6) + poly(e.sqB, st.eucBoth ? F_C : 'rgba(148,163,184,0.10)', INK, 1.6) + poly(e.sqC, 'rgba(148,163,184,0.10)', INK, 1.6);
      // 正方形 c² を2つの長方形に分ける線
      out += dash(C, e.H, MUTE, 1.6) + line(e.H, e.H2, INK, 1.6);
      // 長方形（BHH′K）
      out += poly([e.H, B, e.K, e.H2], s >= 2.98 ? F_B : 'none', C_SIDE, s >= 2.98 ? 2.2 : 1.2);
      if (st.eucBoth) out += poly([A, e.H, e.H2, e.L], F_C, '#7c3aed', 2);
      out += poly([A, B, C], '#ffffff', INK, 2.4);
      // 動く三角形
      const tri = euclidTri(A, B, C, s);
      out += poly(tri, 'rgba(234,88,12,0.35)', C_H, 2.2);
      out += rightMark(C, A, B, 9);
      // 文字
      const G = centroidOf([A, B, C]);
      out += text(centroidOf(e.sqA), 'a²', 'ex-t ex-var') + text(centroidOf(e.sqB), 'b²', 'ex-t ex-var');
      out += text(add(centroidOf(e.sqC), [0, 52]), 'c²', 'ex-t ex-var');
      out += vLabel(A, G, 'A') + vLabel(B, G, 'B', 14) + text([C[0] - 4, C[1] - 14], 'C', 'ex-t ex-pt');
      out += text(add(e.Q, [12, 6]), 'Q', 'ex-t ex-pt') + text(add(e.K, [12, 10]), 'K', 'ex-t ex-pt') + text(add(e.L, [-12, 10]), 'L', 'ex-t ex-pt');
      out += text([e.H[0] - 10, e.H[1] + 14], 'H', 'ex-t ex-pt') + text([e.H2[0], e.H2[1] + 12], 'H′', 'ex-t ex-pt');
      return out;
    }
    function infoEuc() {
      const s = st.eucS;
      const msg = s < 0.01 ? '△QBC は正方形 a² のちょうど半分．'
        : s <= 1 ? '頂点を QB に平行な直線 CA の上で動かしている：底辺 QB と高さが変わらないので面積も同じ．'
          : s < 2 ? 'B のまわりに回している：形も面積も変わらない．'
            : s < 2.99 ? '頂点を BK に平行な直線 CH の上で動かしている：面積は同じ．'
              : '△HBK は長方形 BHH′K の半分．よって a² = 長方形 BHH′K．';
      return `<div class="visual-box"><p>${msg}</p></div>`;
    }
    const pfPyEuc = {
      title: '三平方の定理 ③：ユークリッド',
      slides: [
        () => slide(
          `<p>各辺に正方形をかき，C から AB に垂線を下ろして正方形 c² の中までのばします．c² は2つの長方形に分かれます．<b>正方形 a² が長方形 BHH′K と同じ面積</b>であることを，三角形を動かして確かめます．</p>${tags(['等積変形', '合同', '場合分けなし', '中学'])}`,
          svgWrap(EU.H, figEuc(), 'pf-euc-svg') + slider('pf-euc-s', '動かす', 0, 3, 0.01, st.eucS) +
            `<div class="ex-checks"><label><input type="checkbox" id="pf-euc-both" ${st.eucBoth ? 'checked' : ''}> 反対側（b² と長方形 AHH′L）も表示</label></div><div id="pfeuc-info" class="ex-info">${infoEuc()}</div>`,
          steps_([
            `0 → 1：△QBC は正方形 a² の半分．頂点 C を，QB に平行な直線 CA（QB も CA も BC に垂直なので平行）にそって A まで動かす．底辺 QB と高さが変わらないので，面積は同じ（等積変形）．`,
            `1 → 2：△QBA を B のまわりに 90° 回すと △CBK に重なる．${T('\\mathrm{QB} = \\mathrm{CB}')}，${T('\\mathrm{BA} = \\mathrm{BK}')}，${T('\\angle\\mathrm{QBA} = \\angle\\mathrm{QBC} + \\angle\\mathrm{CBA} = 90^\\circ + \\angle\\mathrm{B}')}，${T('\\angle\\mathrm{CBK} = \\angle\\mathrm{CBA} + \\angle\\mathrm{ABK} = \\angle\\mathrm{B} + 90^\\circ')}（2辺とその間の角が等しいので合同）．`,
            `2 → 3：頂点 C を，BK に平行な直線 CH（BK も CH も AB に垂直なので平行）にそって H まで動かす．△HBK は長方形 BHH′K の半分．`,
            `よって ${T('a^2')} = 長方形 BHH′K．同じように ${T('b^2')} = 長方形 AHH′L．`,
            `2つの長方形を合わせると正方形 c² なので ${T('a^2 + b^2 = c^2')}．ユークリッドの『原論』（紀元前300年ごろ）第1巻 命題47 の証明をもとにしたもの．`
          ])
        )
      ],
      mount() {
        baseMount();
        const redraw = () => { $('pf-euc-svg').innerHTML = figEuc(); $('pfeuc-info').innerHTML = infoEuc(); };
        onSlider('pf-euc-s', v => {
          // 区切り（1，2，3）に吸いつく
          const r = Math.round(v); if (Math.abs(v - r) < 0.04) v = r;
          st.eucS = v; redraw(); return v.toFixed(2);
        });
        const cb = $('pf-euc-both');
        cb.addEventListener('change', () => { st.eucBoth = cb.checked; redraw(); });
      },
      advance
    };

    // =====================================================================
    // 余弦定理：ユークリッドの図を広げる ＋ 第一余弦定理
    // =====================================================================
    const CE = { b: 4, c: 4.5, H: 360 };
    // ∠A の三角形（y は上向きの座標．A が原点，B は x 軸の正の向き）
    const ceTri = Ad => ({ A: [0, 0], B: [CE.c, 0], C: [CE.b * Math.cos(Ad * RAD), CE.b * Math.sin(Ad * RAD)] });
    // 図の大きさは ∠A を動かしても変えない（範囲全体が入る大きさに決める）
    const CE_FIT = (() => {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (let Ad = 40; Ad <= 90; Ad += 1) {
        const P = ceTri(Ad), q = cosParts(P.A, P.B, P.C);
        Object.values(q.squares).forEach(sq => sq.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }));
      }
      const k = Math.min((W - 56) / (x1 - x0), (CE.H - 56) / (y1 - y0)); // 正方形の名前を外側に書く余白
      return { k, ox: (W - k * (x1 + x0)) / 2, oy: (CE.H + k * (y1 + y0)) / 2 };
    })();
    const ceTo = p => [CE_FIT.ox + CE_FIT.k * p[0], CE_FIT.oy - CE_FIT.k * p[1]];
    function figCos() {
      const P = ceTri(st.cosA), q = cosParts(P.A, P.B, P.C);
      const Ps = { A: ceTo(P.A), B: ceTo(P.B), C: ceTo(P.C) };
      const fills = { A: F_A, B: F_B, C: F_C };
      const names = { A: 'bc cos A', B: 'ca cos B', C: 'ab cos C' };
      let s = '';
      ['A', 'B', 'C'].forEach(X => q.rect[X].forEach(r => {
        const rs = r.map(ceTo);
        s += poly(rs, fills[X], 'none');
        // 細すぎる長方形には文字を書かない
        if (Math.min(dist(rs[0], rs[1]), dist(rs[1], rs[2])) > 46) s += text(centroidOf(rs), names[X], 'ex-t ex-small'); // 文字の幅より細い長方形には書かない（色で区別できる）
      }));
      Object.keys(q.squares).forEach(k => { s += poly(q.squares[k].map(ceTo), 'none', INK, 1.6); });
      // 垂線と，正方形の中までのばした線
      ['A', 'B', 'C'].forEach(Z => {
        const M = ceTo(q.feet[Z]);
        const sq = q.squares[Z.toLowerCase()].map(ceTo);
        const far = add(M, sub(sq[3], sq[0]));
        s += dash(Ps[Z], M, MUTE, 1.4) + line(M, far, INK, 1.2);
      });
      s += poly([Ps.A, Ps.B, Ps.C], '#ffffff', INK, 2.4);
      if (Math.abs(st.cosA - 90) < 0.5) s += rightMark(Ps.A, Ps.B, Ps.C, 10);
      else s += angArc(Ps.A, Ps.B, Ps.C, 16, C_H);
      const G = centroidOf([Ps.A, Ps.B, Ps.C]);
      s += vLabel(Ps.A, G, 'A', 14) + vLabel(Ps.B, G, 'B', 14) + vLabel(Ps.C, G, 'C', 14);
      // 垂線の足（A から D，B から E，C から F）．∠A = 90° のとき E，F は A に重なるので書かない
      [['A', 'D'], ['B', 'E'], ['C', 'F']].forEach(([Z, nm]) => {
        const M = ceTo(q.feet[Z]);
        if (Z !== 'A' && Math.abs(st.cosA - 90) < 0.5) return;
        s += dot(M, C_H, 3) + text(add(M, unit(sub(G, M)), 11), nm, 'ex-t ex-small');
      });
      // 正方形の名前（外側の辺の近く）
      Object.keys(q.squares).forEach(k => {
        const sq = q.squares[k].map(ceTo), o = mid(sq[2], sq[3]), c = centroidOf(sq);
        s += text(add(o, unit(sub(o, c)), 13), `${k}²`, 'ex-t ex-var');
      });
      return s;
    }
    function infoCos() {
      const P = ceTri(st.cosA), m = measure(P.A, P.B, P.C);
      const cA = Math.cos(m.A * RAD), cB = Math.cos(m.B * RAD), cC = Math.cos(m.C * RAD);
      const isRight = Math.abs(st.cosA - 90) < 0.5;
      return `<div class="visual-box">
        <div class="math-line">${D(isRight
          ? `a^2 = ${fmt(m.a * m.a)},\\quad ca\\cos B + ab\\cos C = ${fmt(m.c * m.a * cB)} + ${fmt(m.a * m.b * cC)},\\quad bc\\cos A = 0`
          : `a^2 \\fallingdotseq ${fmt(m.a * m.a)},\\quad ca\\cos B + ab\\cos C \\fallingdotseq ${fmt(m.c * m.a * cB)} + ${fmt(m.a * m.b * cC)},\\quad bc\\cos A \\fallingdotseq ${fmt(m.b * m.c * cA)}`)}</div>
        <p class="note">b = 4，c = 4.5．数値は小数第3位を四捨五入．</p>
      </div>`;
    }
    // 第一余弦定理の図：BC は固定，A をドラッグ
    const PJ = { B: [70, 214], C: [290, 214], H: 280 };
    function dimLine(P1, P2, off, label, cls, color) {
      if (Math.abs(P2[0] - P1[0]) < 4) return '';
      const y = P1[1] + off, a = [P1[0], y], b = [P2[0], y];
      return line(a, b, color || MUTE, 1.4) + line([a[0], y - 4], [a[0], y + 4], color || MUTE, 1.4) + line([b[0], y - 4], [b[0], y + 4], color || MUTE, 1.4) +
        text([(a[0] + b[0]) / 2, y + 12], label, `ex-t ex-small ${cls || ''}`);
    }
    function figProj() {
      const A = st.projA, B = PJ.B, C = PJ.C, f = foot(A, B, C), Dp = f.pt, t = f.t, m = measure(A, B, C);
      let s = poly([A, B, C], 'rgba(13,148,136,0.06)', 'none');
      if (t < 0) s += dash(B, Dp, MUTE);
      if (t > 1) s += dash(C, Dp, MUTE);
      s += poly([A, B, C], 'none', INK, 2.4) + line(A, Dp, C_H, 2.4);
      const kB = Math.abs(m.B - 90) < 0.5 ? 'right' : m.B > 90 ? 'obtuse' : 'acute';
      const kC = Math.abs(m.C - 90) < 0.5 ? 'right' : m.C > 90 ? 'obtuse' : 'acute';
      if (kB !== 'right' && kC !== 'right') s += rightMark(Dp, t > 0.5 ? B : C, A, 9);
      s += angArc(B, C, A, 18, C_CIR) + angArc(C, A, B, 18, '#7c3aed');
      if (t < 0) {
        s += dimLine(Dp, B, 10, '−c cos B', 'ex-tan', C_CIR) + dimLine(B, C, 10, 'a') + dimLine(Dp, C, 34, 'b cos C', 'ex-adj', '#7c3aed');
      } else if (t > 1) {
        s += dimLine(B, C, 10, 'a') + dimLine(C, Dp, 10, '−b cos C', 'ex-adj', '#7c3aed') + dimLine(B, Dp, 34, 'c cos B', 'ex-tan', C_CIR);
      } else {
        if (kB !== 'right') s += dimLine(B, Dp, 10, 'c cos B', 'ex-tan', C_CIR);
        if (kC !== 'right') s += dimLine(Dp, C, 10, 'b cos C', 'ex-adj', '#7c3aed');
        s += dimLine(B, C, 34, 'a');
      }
      const G = centroidOf([A, B, C]);
      s += sideLabel(A, B, G, 'c') + sideLabel(C, A, G, 'b');
      s += dot(Dp, C_H, 3.5) + text([Dp[0] + (t > 0.5 ? -10 : 10), Dp[1] - 12], 'D', 'ex-t ex-pt');
      s += handle(A) + dot(B) + dot(C) + text([A[0], A[1] - 20], 'A', 'ex-t ex-pt') + text([B[0] - 10, B[1] - 12], 'B', 'ex-t ex-pt', 'end') + text([C[0] + 10, C[1] - 12], 'C', 'ex-t ex-pt', 'start');
      return s;
    }
    function infoProj() {
      const m = measure(st.projA, PJ.B, PJ.C);
      const v = m.b * Math.cos(m.C * RAD) + m.c * Math.cos(m.B * RAD);
      return `<div class="visual-box"><div class="math-line">${D(`a = ${L(m.a)},\\quad b\\cos C + c\\cos B \\fallingdotseq ${L(v)}`)}</div>
        <p class="note">∠B，∠C を鈍角にしても同じ（数値は小数第3位を四捨五入）．</p></div>`;
    }
    const pfCosEuc = {
      title: '余弦定理：ユークリッドの図を広げる',
      slides: [
        () => slide(
          `<p>三平方の定理③（ユークリッド）と同じように，<b>3つの角がすべて鋭角の三角形</b>でも各辺に正方形をかき，3本の垂線をのばして，正方形をそれぞれ2つの長方形に分けます．∠A を動かしてみましょう．</p>${tags(['面積', '三角比（cos）', '鋭角三角形', '数学Ⅰ'])}`,
          svgWrap(CE.H, figCos(), 'pf-cos-svg') + slider('pf-cos-a', '∠A =', 40, 90, 1, st.cosA, '°') + `<div id="pfcos-info" class="ex-info">${infoCos()}</div>`,
          steps_([
            `B のとなりの2つ（緑）：辺 BC の上は ${T('\\mathrm{BD} \\times a')}，辺 AB の上は ${T('\\mathrm{BF} \\times c')}（D，F は垂線の足）．${T('\\mathrm{BD} = c\\cos B')}，${T('\\mathrm{BF} = a\\cos B')} なので，どちらも ${T('ca\\cos B')}．<b>等しい</b>．`,
            `同じように，C のとなりの2つ（紫）は ${T('ab\\cos C')}，A のとなりの2つ（オレンジ）は ${T('bc\\cos A')}．`,
            `正方形 = 2つの長方形 なので ${T('a^2 = ca\\cos B + ab\\cos C')}，${T('b^2 = ab\\cos C + bc\\cos A')}，${T('c^2 = bc\\cos A + ca\\cos B')}．よって ${T('b^2 + c^2 - a^2 = 2bc\\cos A')}（余弦定理）．（ここまでは3つの角が鋭角か直角のとき．鈍角があると垂線の足が辺の外に出て，長方形が正方形からはみ出す．鈍角の場合は次のスライドの式で示す）`,
            `∠A = 90° にすると A のとなりの長方形がなくなり ${T('a^2 = b^2 + c^2')}（ユークリッドの図．ここでは直角が A なので斜辺は a）．${T('-2bc\\cos A')} は「A のとなりの2つの長方形」の分．`
          ])
        ),
        () => slide(
          `<p><b>式で見る</b>　前のスライドの長方形の縦の長さは，垂線の足までの長さでした．A から BC に垂線 AD を下ろします．A はドラッグで動かせます．</p>${tags(['三角比（cos）', '鈍角は cos(180° − θ)', '数学Ⅰ'])}`,
          svgWrap(PJ.H, figProj(), 'pf-proj-svg') + `<div id="pfproj-info" class="ex-info">${infoProj()}</div>`,
          steps_([
            `∠B，∠C が鋭角なら ${T('\\mathrm{BD} = c\\cos B')}，${T('\\mathrm{DC} = b\\cos C')} なので${D('a = b\\cos C + c\\cos B')}（第一余弦定理とよばれる．発展）`,
            `∠B が鈍角なら D は B の外側．${T('\\mathrm{BD} = c\\cos(180^\\circ - B) = -c\\cos B')} で ${T('a = \\mathrm{DC} - \\mathrm{BD} = b\\cos C + c\\cos B')}（同じ式）．∠B = 90° なら D = B，${T('\\cos 90^\\circ = 0')} でやはり同じ．∠C が鈍角・直角のときも同じ（B と C を入れかえる）．`,
            `同じように ${T('b = c\\cos A + a\\cos C')}，${T('c = a\\cos B + b\\cos A')}．`,
            `それぞれ a，b，c 倍すると，前のスライドの長方形の式になる．${T('b^2 + c^2 - a^2 = 2bc\\cos A')}．<b>鈍角でも成り立つ</b>（D の位置による場合分けは第一余弦定理のところで済み，${T('\\cos(180^\\circ - \\theta) = -\\cos\\theta')} のおかげで式は1つになる．その後の計算に場合分けはいらない）．`,
            `この証明は ${T('\\sin^2 A + \\cos^2 A = 1')} も三平方の定理も使っていない．`
          ])
        )
      ],
      mount(index) {
        baseMount();
        if (index === 0) {
          onSlider('pf-cos-a', v => {
            if (Math.abs(v - 90) <= 1) v = 90;
            st.cosA = v; $('pf-cos-svg').innerHTML = figCos(); $('pfcos-info').innerHTML = infoCos(); return v;
          });
        } else {
          const svg = $('pf-proj-svg');
          bindDrag(svg, p => (dist(p, st.projA) < 34 ? 'A' : null), (k, p) => {
            const q = [Math.max(16, Math.min(W - 16, p[0])), Math.max(16, Math.min(PJ.B[1] - 24, p[1]))];
            if (!healthy(q, PJ.B, PJ.C)) return;
            st.projA = q; svg.innerHTML = figProj(); $('pfproj-info').innerHTML = infoProj();
          });
        }
      },
      advance
    };

    // =====================================================================
    // 正弦定理：面積から
    // =====================================================================
    const SA = { H: 290 };
    const BASE = { c: { from: 'C', on: ['A', 'B'], h: 'b sin A', S: 'S = \\frac{1}{2}bc\\sin A' }, a: { from: 'A', on: ['B', 'C'], h: 'c sin B', S: 'S = \\frac{1}{2}ca\\sin B' }, b: { from: 'B', on: ['C', 'A'], h: 'a sin C', S: 'S = \\frac{1}{2}ab\\sin C' } };
    function figSin() {
      const P = st.sinP, bs = BASE[st.sinBase], G = centroidOf([P.A, P.B, P.C]);
      const X = P[bs.from], Q = P[bs.on[0]], R = P[bs.on[1]], f = foot(X, Q, R), Hp = f.pt;
      let s = poly([P.A, P.B, P.C], 'rgba(13,148,136,0.08)', 'none');
      if (f.t < 0) s += dash(Q, Hp, MUTE);
      if (f.t > 1) s += dash(R, Hp, MUTE);
      s += line(Q, R, C_SIDE, 5, 'stroke-opacity="0.5"');
      s += poly([P.A, P.B, P.C], 'none', INK, 2.4) + line(X, Hp, C_H, 2.6);
      const toward = f.t > 0.5 ? Q : R;
      if (dist(Hp, toward) > 12 && dist(Hp, X) > 12) s += rightMark(Hp, toward, X, 9);
      const cm = mid(X, Hp), u = unit(sub(R, Q));
      s += text(add(cm, u, 10), bs.h, 'ex-t ex-small ex-opp', 'start');
      s += sideLabel(P.B, P.C, G, 'a') + sideLabel(P.C, P.A, G, 'b') + sideLabel(P.A, P.B, G, 'c');
      ['A', 'B', 'C'].forEach(k => { s += handle(P[k]); });
      s += vLabel(P.A, G, 'A') + vLabel(P.B, G, 'B') + vLabel(P.C, G, 'C');
      return s;
    }
    function infoSin() {
      const P = st.sinP, m = measure(P.A, P.B, P.C), sn = d => Math.sin(d * RAD);
      const v = [m.b * m.c * sn(m.A), m.c * m.a * sn(m.B), m.a * m.b * sn(m.C)].map(x => L2(x / 2));
      return `<div class="visual-box"><div class="math-line">${D(`\\tfrac{1}{2}bc\\sin A \\fallingdotseq ${v[0]},\\quad \\tfrac{1}{2}ca\\sin B \\fallingdotseq ${v[1]},\\quad \\tfrac{1}{2}ab\\sin C \\fallingdotseq ${v[2]}`)}</div>
        <p class="note">頂点はドラッグで動かせます（数値は小数第3位を四捨五入）．</p></div>`;
    }
    const pfSinArea = {
      title: '正弦定理 ④：面積から',
      slides: [
        () => slide(
          `<p>△ABC の面積 S を，<b>底辺を変えて3通り</b>に表します．</p>${tags(['面積', '三角比（sin）', '鈍角は sin(180° − θ)', '数学Ⅰ'])}`,
          svgWrap(SA.H, figSin(), 'pf-sin-svg') + btns('pf-sin-btns', [['c', '底辺 AB'], ['a', '底辺 BC'], ['b', '底辺 CA']], st.sinBase) + `<div id="pf-sin-info" class="ex-info">${infoSin()}</div>`,
          steps_([
            `底辺を AB（長さ c）にすると，高さは C から AB に下ろした垂線の長さで ${T('b\\sin A')}．∠A が鈍角でも ${T('b\\sin(180^\\circ - A) = b\\sin A')}，∠A = 90° なら高さは ${T('b = b\\sin 90^\\circ')}．`,
            `よって ${T('S = \\tfrac{1}{2}bc\\sin A')}．底辺を BC，CA にすると ${T('S = \\tfrac{1}{2}ca\\sin B')}，${T('S = \\tfrac{1}{2}ab\\sin C')}．`,
            `同じ面積を3通りに表したので${D('\\frac{1}{2}bc\\sin A = \\frac{1}{2}ca\\sin B = \\frac{1}{2}ab\\sin C')}`
          ])
        ),
        () => slide(
          `<p>3つの式を ${T('\\tfrac{1}{2}abc')} でわります．</p>${tags(['面積', '三角比（sin）', '鈍角は sin(180° − θ)', '数学Ⅰ'])}`,
          `<div class="visual-box">
            <div class="math-line">${D('\\frac{1}{2}bc\\sin A = \\frac{1}{2}ca\\sin B = \\frac{1}{2}ab\\sin C')}</div>
            <div class="math-line">${D('\\frac{\\sin A}{a} = \\frac{\\sin B}{b} = \\frac{\\sin C}{c}')}</div>
            <div class="math-line">${D('\\frac{a}{\\sin A} = \\frac{b}{\\sin B} = \\frac{c}{\\sin C}')}</div>
          </div>`,
          steps_([
            `3つの式をそれぞれ ${T('\\tfrac{1}{2}abc')}（0 でない）でわると ${T('\\frac{\\sin A}{a} = \\frac{\\sin B}{b} = \\frac{\\sin C}{c}')}．`,
            `${T('0^\\circ < A < 180^\\circ')} なので ${T('\\sin A > 0')}（B，C も同じ）．逆数をとると ${T('\\frac{a}{\\sin A} = \\frac{b}{\\sin B} = \\frac{c}{\\sin C}')}．<b>3行で正弦定理</b>．`,
            `ただし，この証明からは<b>比の値が 2R</b>（外接円の直径）であることはわからない．それには円が必要（「正弦定理（なぜ成り立つのか）」）．`,
            `面積の公式 ${T('S = \\tfrac{1}{2}bc\\sin A')} は，教科書では正弦定理のあとに学ぶ．ここでは高さから導いたので，正弦定理を使っていない（順番が前後しても証明として正しい）．`
          ])
        )
      ],
      mount(index) {
        baseMount();
        if (index !== 0) return;
        const svg = $('pf-sin-svg');
        const redraw = () => { svg.innerHTML = figSin(); $('pf-sin-info').innerHTML = infoSin(); };
        bindDrag(svg, p => {
          let best = null, bd = 32;
          ['A', 'B', 'C'].forEach(k => { const d = dist(st.sinP[k], p); if (d < bd) { bd = d; best = k; } });
          return best;
        }, (k, p) => {
          const q = Object.assign({}, st.sinP); q[k] = [Math.max(16, Math.min(W - 16, p[0])), Math.max(16, Math.min(SA.H - 16, p[1]))];
          if (!healthy(q.A, q.B, q.C)) return;
          st.sinP = q; redraw();
        });
        chooser('pf-sin-btns', k => { st.sinBase = k; redraw(); });
      },
      advance
    };

    // =====================================================================
    // 正弦定理 ⑤：座標で（C の y 座標を2通りに）
    // =====================================================================
    const SC = { O: [110, 214], H: 280 };
    const scTo = q => [SC.O[0] + q[0], SC.O[1] - q[1]];
    function scPts() { return { A: SC.O, B: scTo([st.scB, 0]), C: scTo(st.scC) }; }
    function figSinCoord() {
      const { A, B, C } = scPts(), m = measure(A, B, C), F = [C[0], SC.O[1]];
      let s = '';
      s += line([10, SC.O[1]], [W - 8, SC.O[1]], MUTE, 1.4) + line([SC.O[0], SC.H - 8], [SC.O[0], 14], MUTE, 1.4);
      s += text([W - 12, SC.O[1] - 12], 'x', 'ex-t ex-var ex-mute') + text([SC.O[0] + 12, 18], 'y', 'ex-t ex-var ex-mute');
      // 拡張の定義で使う円（A を中心に半径 b，B を中心に半径 a）
      s += `<circle cx="${f1(A[0])}" cy="${f1(A[1])}" r="${f1(m.b)}" fill="none" stroke="${C_CIR}" stroke-opacity="0.35" stroke-dasharray="5 4"/>`;
      s += `<circle cx="${f1(B[0])}" cy="${f1(B[1])}" r="${f1(m.a)}" fill="none" stroke="${C_H}" stroke-opacity="0.35" stroke-dasharray="5 4"/>`;
      s += poly([A, B, C], 'rgba(13,148,136,0.08)', INK, 2.4);
      s += dash(C, F, '#7c3aed', 2.2) + text(add(mid(C, F), [C[0] < SC.O[0] ? -8 : 8, 0]), 'y 座標', 'ex-t ex-small ex-adj', C[0] < SC.O[0] ? 'end' : 'start');
      s += angArc(A, add(A, [30, 0]), C, 20, C_CIR, 'rgba(3,105,161,0.14)') + text(add(A, unit(add(unit([1, 0]), unit(sub(C, A)))), 34), 'A', 'ex-t ex-small ex-tan');
      // B では，x 軸の正の向きから BC までの角 180° − B
      const Bx = add(B, [30, 0]);
      s += angArc(B, Bx, C, 18, C_H, 'rgba(234,88,12,0.14)');
      s += text(add(B, unit(add(unit([1, 0]), unit(sub(C, B)))), 40), '180°−B', 'ex-t ex-small');
      s += sideLabel(A, C, centroidOf([A, B, C]), 'b') + sideLabel(B, C, centroidOf([A, B, C]), 'a');
      s += handle(C) + handle(B) + dot(A, INK, 4.5);
      s += text([A[0] - 10, A[1] + 14], 'A', 'ex-t ex-pt', 'end') + text([B[0], B[1] + 24], 'B', 'ex-t ex-pt') + text([C[0], C[1] - 20], 'C', 'ex-t ex-pt');
      return s;
    }
    function infoSinCoord() {
      const { A, B, C } = scPts(), m = measure(A, B, C), sn = d => Math.sin(d * RAD);
      return `<div class="visual-box"><div class="math-line">${D(`y \\fallingdotseq ${L(SC.O[1] - C[1])},\\quad b\\sin A \\fallingdotseq ${L(m.b * sn(m.A))},\\quad a\\sin B \\fallingdotseq ${L(m.a * sn(m.B))}`)}</div>
        <p class="note">∠A や ∠B を鈍角にしても同じ（小数第3位を四捨五入）．</p></div>`;
    }
    const pfSinCoord = {
      title: '正弦定理 ⑤：座標で',
      slides: [
        () => slide(
          `<p>A を原点，AB を x 軸の正の向きにとり，C は x 軸の上側に置きます．<b>C の y 座標を2通りに</b>表します．B と C はドラッグで動かせます．</p>${tags(['座標', '三角比の拡張', '場合分けなし', '数学Ⅰ'])}`,
          svgWrap(SC.H, figSinCoord(), 'pf-sc-svg') + `<div id="pfsc-info" class="ex-info">${infoSinCoord()}</div>`,
          steps_([
            `A を中心に半径 b の円で見る．AC が x 軸の正の向きとなす角は A なので，拡張の定義から C の y 座標は ${T('b\\sin A')}．`,
            `B は x 軸上にあるので，B が原点に来るように図を横にずらしても，C の y 座標は変わらない．BA は x 軸の負の向きなので，BC が x 軸の正の向きとなす角は ${T('180^\\circ - B')}．よって B を中心とする半径 a の円で拡張の定義を使うと，C の y 座標は ${T('a\\sin(180^\\circ - B) = a\\sin B')}．`,
            `同じ点の y 座標なので ${T('b\\sin A = a\\sin B')}．よって ${T('\\frac{a}{\\sin A} = \\frac{b}{\\sin B}')}（${T('\\sin A,\\ \\sin B > 0')}）．`,
            `B を原点，BC を x 軸の正の向きにとり直し，A の y 座標を ${T('c\\sin B')} と ${T('b\\sin(180^\\circ - C)')} の2通りに表すと ${T('\\frac{b}{\\sin B} = \\frac{c}{\\sin C}')}．`,
            `①（高さを2通りに）を座標で書いたもの．∠A，∠B が鈍角でも，AC，BC が x 軸の正の向きとなす角（A と ${T('180^\\circ - B')}）は 0°〜180° に入るので，拡張の定義がそのまま使え，<b>場合分けがいらない</b>．`
          ])
        )
      ],
      mount() {
        baseMount();
        const svg = $('pf-sc-svg');
        const redraw = () => { svg.innerHTML = figSinCoord(); $('pfsc-info').innerHTML = infoSinCoord(); };
        bindDrag(svg, p => {
          const P = scPts();
          return dist(p, P.C) < 32 ? 'C' : dist(p, P.B) < 32 ? 'B' : null;
        }, (k, p) => {
          const next = { b: st.scB, c: st.scC.slice() };
          if (k === 'B') next.b = Math.max(UNIT, Math.min(W - 16 - SC.O[0], p[0] - SC.O[0]));
          else next.c = [Math.max(16, Math.min(W - 16, p[0])) - SC.O[0], SC.O[1] - Math.max(16, Math.min(SC.O[1] - 24, p[1]))];
          if (!healthy(SC.O, scTo([next.b, 0]), scTo(next.c))) return;
          st.scB = next.b; st.scC = next.c; redraw();
        });
      },
      advance
    };

    // =====================================================================
    // 正弦定理 ⑥：余弦定理から計算で
    // =====================================================================
    const pfSinCos = {
      title: '正弦定理 ⑥：余弦定理から計算で',
      slides: [
        () => slide(
          `<p>図を使わず，<b>余弦定理と相互関係だけ</b>で ${T('\\frac{\\sin^2 A}{a^2}')} を計算してみます．</p>${tags(['余弦定理', '相互関係', '式の計算', '数学Ⅰ'])}`,
          `<div class="visual-box">
            <div class="math-line">${D('\\sin^2 A = 1 - \\cos^2 A = 1 - \\left(\\frac{b^2 + c^2 - a^2}{2bc}\\right)^2')}</div>
            <div class="math-line">${D('= \\frac{4b^2c^2 - (b^2 + c^2 - a^2)^2}{4b^2c^2}')}</div>
            <div class="math-line">${D('N = 4b^2c^2 - (b^2 + c^2 - a^2)^2')}</div>
            <div class="math-line">${D('= 2a^2b^2 + 2b^2c^2 + 2c^2a^2 - a^4 - b^4 - c^4')}</div>
            <div class="math-line">${D('\\frac{\\sin^2 A}{a^2} = \\frac{N}{4a^2b^2c^2}')}</div>
          </div>`,
          steps_([
            `余弦定理から ${T('\\cos A = \\frac{b^2 + c^2 - a^2}{2bc}')}．相互関係 ${T('\\sin^2 A = 1 - \\cos^2 A')} に入れて通分する．`,
            `分子を展開して整理したものを N とおく．N は <b>a，b，c をどう入れかえても変わらない</b>（対称式）．分母の ${T('4a^2b^2c^2')} も同じ．`,
            `B，C の式は，A の式で文字を入れかえたもの．N も ${T('4a^2b^2c^2')} も入れかえで変わらないので，計算し直さなくても ${T('\\frac{\\sin^2 B}{b^2}')}，${T('\\frac{\\sin^2 C}{c^2}')} は ${T('\\frac{N}{4a^2b^2c^2}')} になる．`,
            `${T('\\frac{\\sin A}{a},\\ \\frac{\\sin B}{b},\\ \\frac{\\sin C}{c}')} はどれも正で，2乗が等しいので，それ自体も等しい．逆数をとって正弦定理．`
          ])
        ),
        () => slide(
          `<p><b>数で確かめる</b>　余弦定理の解説の三角形 ${T('a = 7,\\ b = 5,\\ c = 8')} で計算します．</p>${tags(['余弦定理', '相互関係', '式の計算', '数学Ⅰ'])}`,
          `<table class="ex-table sn-table pf-table">
            <tr><th></th><th>cos</th><th>sin²</th><th>sin² ÷ 辺²</th></tr>
            <tr><td>A</td><td>${T('\\frac{25 + 64 - 49}{80} = \\frac{1}{2}')}</td><td>${T('\\frac{3}{4}')}</td><td>${T('\\frac{3}{4} \\div 49 = \\frac{3}{196}')}</td></tr>
            <tr><td>B</td><td>${T('\\frac{49 + 64 - 25}{112} = \\frac{11}{14}')}</td><td>${T('\\frac{75}{196}')}</td><td>${T('\\frac{75}{196} \\div 25 = \\frac{3}{196}')}</td></tr>
            <tr><td>C</td><td>${T('\\frac{49 + 25 - 64}{70} = \\frac{1}{7}')}</td><td>${T('\\frac{48}{49}')}</td><td>${T('\\frac{48}{49} \\div 64 = \\frac{3}{196}')}</td></tr>
          </table>
          <div class="visual-box"><div class="math-line">${D('N = 2(1225 + 1600 + 3136) - (2401 + 625 + 4096) = 4800')}</div><div class="math-line">${D('\\frac{N}{4a^2b^2c^2} = \\frac{4800}{313600} = \\frac{3}{196}')}</div></div>`,
          steps_([
            `3つとも ${T('\\frac{3}{196}')}．だから ${T('\\frac{a}{\\sin A} = \\frac{b}{\\sin B} = \\frac{c}{\\sin C} = \\sqrt{\\frac{196}{3}} = \\frac{14}{\\sqrt{3}} = \\frac{14\\sqrt{3}}{3}')}（${T('7 \\div \\frac{\\sqrt{3}}{2}')} と同じ）．`,
            `<b>長所</b>：図も場合分けもいらない．計算だけで正弦定理が出る．<b>短所</b>：計算が長く，2R（外接円）が見えない．`,
            `循環しないか：余弦定理の証明（垂線・座標・第一余弦定理）は，どれも正弦定理を使っていない．だから正弦定理を余弦定理から出してよい．`,
            `じつは ${T('N = 16S^2')}（④の ${T('S = \\tfrac{1}{2}bc\\sin A')} から ${T('\\sin^2 A = \\frac{4S^2}{b^2c^2}')}）．N は ${T('(a+b+c)(-a+b+c)(a-b+c)(a+b-c)')} と因数分解でき，3辺から面積を求める「ヘロンの公式」につながる．`
          ])
        )
      ],
      mount() { baseMount(); },
      advance
    };

    // =====================================================================
    // 証明を比べる
    // =====================================================================
    // 何を使って何を示したか（矢印）
    function figDeps() {
      const box = (x, y, w, label, fill) => `<rect x="${x}" y="${y}" width="${w}" height="30" rx="8" fill="${fill || '#ffffff'}" stroke="${INK}" stroke-width="1.4"/>` + text([x + w / 2, y + 15], label, 'ex-t ex-small');
      const arrow = (p, q, color, dashed) => `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${color || INK}" stroke-width="1.6" ${dashed ? 'stroke-dasharray="5 4"' : ''} marker-end="url(#pf-arrow)"/>`;
      let s = `<defs><marker id="pf-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="${INK}"/></marker></defs>`;
      const curve = (d, color, dashed) => `<path d="${d}" fill="none" stroke="${color || INK}" stroke-width="1.7" ${dashed ? 'stroke-dasharray="5 4"' : ''} marker-end="url(#pf-arrow)"/>`;
      s += box(4, 10, 130, '三角比の定義', 'rgba(3,105,161,0.10)') + box(226, 10, 130, '三平方の定理', 'rgba(234,88,12,0.14)');
      s += box(196, 100, 140, 'sin²θ + cos²θ = 1');
      // 同じ「余弦定理」でも，どう示したかで2つの箱に分ける
      s += box(4, 210, 172, '余弦定理（第一余弦定理で）', 'rgba(13,148,136,0.14)') + box(184, 210, 172, '余弦定理（垂線で）', 'rgba(148,163,184,0.18)');
      s += arrow([60, 40], [60, 208]) + text([66, 120], '第一余弦定理', 'ex-t ex-small', 'start');
      s += arrow([134, 32], [194, 108]);                  // 三角比の定義 → 相互関係
      s += arrow([285, 40], [285, 98]);                   // 三平方 → 相互関係
      s += arrow([270, 130], [270, 208]) + text([264, 170], '垂線の証明', 'ex-t ex-small', 'end');
      s += curve('M 342 40 C 356 100, 356 170, 342 208');  // 三平方 → 垂線の証明（△BCH で直接使う）
      // 第一余弦定理で示した余弦定理から ∠A = 90° → 三平方（循環しない）
      s += curve('M 150 208 C 160 150, 190 90, 228 42', C_SIDE, true);
      s += text([150, 184], '∠A = 90°', 'ex-t ex-small ex-tan', 'end') + text([150, 199], '（循環しない）', 'ex-t ex-small ex-tan', 'end');
      s += text([270, 258], '∠A = 90° として三平方を', 'ex-t ex-small ex-opp') + text([270, 273], '出すと循環', 'ex-t ex-small ex-opp');
      s += text([180, 300], '矢印は「…を使って…を示す」', 'ex-t ex-small ex-mute');
      return s;
    }
    const pfCompare = {
      title: '証明を比べる',
      slides: [
        () => slide(
          `<p>同じ定理でも，<b>何を使うか</b>で証明の姿が変わります．</p>`,
          `<table class="ex-table sn-table pf-table">
            <tr><th>定理</th><th>証明</th><th>使うもの</th><th>鈍角の扱い</th></tr>
            <tr><td rowspan="3">三平方</td><td>① 並べかえ</td><td>面積</td><td>—（直角三角形）</td></tr>
            <tr><td>② 相似</td><td>相似</td><td>—（直角三角形）</td></tr>
            <tr><td>③ ユークリッド</td><td>等積変形・合同</td><td>—（直角三角形）</td></tr>
            <tr><td rowspan="6">正弦定理</td><td>① 高さ</td><td>三角比</td><td>${T('\\sin(180^\\circ - \\theta) = \\sin\\theta')}</td></tr>
            <tr><td>② 外接円の直径</td><td>円周角・三角比</td><td>鋭角・直角・鈍角の3つ</td></tr>
            <tr><td>③ 中心から弦</td><td>円周角・三角比</td><td>鋭角・鈍角の2つ（${T('\\sin(180^\\circ - \\theta) = \\sin\\theta')} でまとめる）</td></tr>
            <tr><td>④ 面積</td><td>面積・三角比</td><td>高さで ${T('\\sin(180^\\circ - A) = \\sin A')}</td></tr>
            <tr><td>⑤ 座標</td><td>座標（拡張の定義）・${T('\\sin(180^\\circ - \\theta) = \\sin\\theta')}</td><td>なし（角が 0°〜180° に入る）</td></tr>
            <tr><td>⑥ 余弦定理から</td><td>余弦定理・相互関係</td><td>なし（鈍角でも成り立つ余弦定理を使う）</td></tr>
            <tr><td rowspan="3">余弦定理</td><td>垂線 + 三平方</td><td>三平方・相互関係</td><td>図を3つに分ける</td></tr>
            <tr><td>座標</td><td>座標・三平方・相互関係</td><td>なし（座標の符号に入る）</td></tr>
            <tr><td>第一余弦定理</td><td>三角比（cos）</td><td>D の位置を分け，${T('\\cos(180^\\circ - \\theta) = -\\cos\\theta')} で1つの式に</td></tr>
          </table>`,
          steps_([
            `<b>場合分けを1か所に閉じこめた証明</b>は，鈍角でも同じ式が使える道具（座標，${T('\\sin(180^\\circ - \\theta) = \\sin\\theta')}，${T('\\cos(180^\\circ - \\theta) = -\\cos\\theta')}）に場合分けをまかせている．`,
            `<b>短い証明</b>は，わかることが少ないこともある（面積の証明では 2R が出てこない）．`,
            `<b>図の証明</b>（並べかえ，ユークリッド）は，式の意味（${T('a^2')} は正方形の面積）が見える．`
          ])
        ),
        () => slide(
          `<p><b>循環論法に注意</b>　証明に使ってよいのは，<b>それより前に正しいと示したこと</b>だけです．</p>`,
          svgWrap(312, figDeps(), 'pf-dep-svg'),
          steps_([
            `垂線の証明は，△BCH で三平方の定理を直接使い，さらに ${T('\\sin^2\\theta + \\cos^2\\theta = 1')}（これも三平方の定理から導いた）も使う．`,
            `その余弦定理で ∠A = 90° として「三平方の定理が証明できた」と言うと，<b>示したいことを使って示している</b>（循環論法）．`,
            `一方，第一余弦定理からの証明（ユークリッドの図を広げた証明も同じ）が使うのは，三角比の定義（直角三角形の辺の比と，座標による 0°〜180° への拡張）だけ．鈍角の ${T('\\cos(180^\\circ - \\theta) = -\\cos\\theta')} も座標の左右対称から出るので，三平方の定理はいらない．よって ∠A = 90° として三平方の定理を出しても循環しない．`,
            `同じ「余弦定理」でも，<b>どう証明したか</b>で，そこから何を導いてよいかが変わる．`
          ])
        )
      ],
      mount() { baseMount(); },
      advance
    };

    return { pfPyArr, pfPySim, pfPyEuc, pfCosEuc, pfSinArea, pfSinCoord, pfSinCos, pfCompare };
  }

  api.create = create;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TrianProofs = api;
})(typeof window !== 'undefined' ? window : this);
