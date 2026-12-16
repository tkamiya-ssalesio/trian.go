// 三角形の面積の解説スライド（正弦定理 sine.js・余弦定理 cosine.js と同じ仕組み）．
// 「½ × 底辺 × 高さ」の高さを sin で表すところから入り，プリント「三角形の面積 #01〜#03」の内容につなぐ．
//   1 高さを sin で表す（∠A のスライダー．鈍角でも b sin(180° − A) = b sin A．A と 180° − A で同じ面積）
//   2 3つの形（2辺とその間の角．2つの角がわかるときは 180° からひく）
//   3 3辺から面積（余弦定理 → sin² + cos² = 1 → 面積．コラム：ヘロンの公式）
//   4 多角形は三角形に分ける（正六角形・四角形）
//   5 円に内接する四角形（向かい合う角の和は 180°．sin(180° − θ) = sin θ）
//   6 内接円の半径（S = ½r(a + b + c)．頂点をドラッグして確かめる）
//   7 まとめ
// 横長の画面では左に説明，右に図．レイアウトの CSS（.sn-*）と「1行ずつ表示」の設定は正弦定理と共有する．
// 計算部分は node から読めるようにしてある（tests/area.test.js）．
(function (root) {
  'use strict';

  const S = (typeof module !== 'undefined' && module.exports) ? require('./sine.js') : root.TrianSine;
  const { sub, dist, measure, healthy, fmt } = S;
  const RAD = Math.PI / 180;

  // ---------------- 計算（画面に依存しない） ----------------
  // ½bc sin A
  const areaSAS = (b, c, Adeg) => 0.5 * b * c * Math.sin(Adeg * RAD);
  // 3点の三角形の面積
  const areaPts = (A, B, C) => Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1])) / 2;
  // 内心と内接円の半径
  function incircle(A, B, C) {
    const m = measure(A, B, C), s = m.a + m.b + m.c;
    const I = [(m.a * A[0] + m.b * B[0] + m.c * C[0]) / s, (m.a * A[1] + m.b * B[1] + m.c * C[1]) / s];
    return { I, r: 2 * areaPts(A, B, C) / s };
  }
  // ヘロンの公式
  const heron = (a, b, c) => { const s = (a + b + c) / 2; return Math.sqrt(s * (s - a) * (s - b) * (s - c)); };

  const api = { areaSAS, areaPts, incircle, heron };

  // ---------------- 画面（ブラウザだけ） ----------------
  const STEP_KEY = 'trian.sine.stepMode';
  function loadStepMode() { try { return localStorage.getItem(STEP_KEY) === '1'; } catch (e) { return false; } }
  function saveStepMode(on) { try { localStorage.setItem(STEP_KEY, on ? '1' : '0'); } catch (e) { /* 保存できなくても動く */ } }

  function create(ctx) {
    const T = ctx.T, D = ctx.D;
    const $ = id => document.getElementById(id);

    // --- SVG の部品（sine.js・cosine.js と同じ見た目） ---
    const W = 360;
    const INK = '#0f172a', MUTE = '#94a3b8';
    const C_H = 'var(--theme-accent)';
    const C_BLUE = '#0369a1';
    const C_SIDE = 'var(--theme-primary)';
    const r1 = v => Math.round(v * 10) / 10;
    const P2 = p => `${r1(p[0])},${r1(p[1])}`;
    const line = (a, b, color, w, extra) => `<line x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}" stroke="${color}" stroke-width="${w || 2.5}" stroke-linecap="round" ${extra || ''}/>`;
    const dash = (a, b, color, w) => line(a, b, color, w || 1.8, 'stroke-dasharray="6 5"');
    const dot = (p, color, rr) => `<circle cx="${r1(p[0])}" cy="${r1(p[1])}" r="${rr || 5}" fill="${color || INK}"/>`;
    const handle = p => `<circle cx="${r1(p[0])}" cy="${r1(p[1])}" r="13" fill="rgba(13,148,136,0.14)" stroke="var(--theme-primary)" stroke-width="1.5" stroke-dasharray="3 3"/>` + dot(p, INK, 5);
    const text = (p, s, cls, anchor) => `<text x="${r1(p[0])}" y="${r1(p[1])}" class="${cls || 'ex-t'}" text-anchor="${anchor || 'middle'}" dominant-baseline="middle">${s}</text>`;
    const poly = (pts, fill, stroke, w) => `<polygon points="${pts.map(P2).join(' ')}" fill="${fill || 'none'}" stroke="${stroke || 'none'}" stroke-width="${w || 0}" stroke-linejoin="round"/>`;
    const circle = (O, r, color, w, dashed) => `<circle cx="${r1(O[0])}" cy="${r1(O[1])}" r="${r1(r)}" fill="none" stroke="${color}" stroke-width="${w || 1.8}" ${dashed ? 'stroke-dasharray="6 5"' : ''}/>`;
    const unit = v => { const n = Math.hypot(v[0], v[1]) || 1; return [v[0] / n, v[1] / n]; };
    const add = (p, v, k) => [p[0] + v[0] * (k == null ? 1 : k), p[1] + v[1] * (k == null ? 1 : k)];
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const dirDeg = (P, Q) => Math.atan2(Q[1] - P[1], Q[0] - P[0]) / RAD;
    const centroid = pts => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];

    function angArc(P, Q, R, rad, color, fill) {
      const a1 = dirDeg(P, Q), a2 = dirDeg(P, R);
      let d = a2 - a1; while (d > 180) d -= 360; while (d <= -180) d += 360;
      const s = [P[0] + rad * Math.cos(a1 * RAD), P[1] + rad * Math.sin(a1 * RAD)];
      const e = [P[0] + rad * Math.cos(a2 * RAD), P[1] + rad * Math.sin(a2 * RAD)];
      const sweep = d > 0 ? 1 : 0;
      let out = '';
      if (fill) out += `<path d="M ${P2(P)} L ${P2(s)} A ${rad} ${rad} 0 0 ${sweep} ${P2(e)} Z" fill="${fill}" stroke="none"/>`;
      out += `<path d="M ${P2(s)} A ${rad} ${rad} 0 0 ${sweep} ${P2(e)}" fill="none" stroke="${color || C_H}" stroke-width="2.2"/>`;
      return out;
    }
    function angLabel(P, Q, R, rad, s, cls) {
      const u = unit(add(unit(sub(Q, P)), unit(sub(R, P))));
      return text(add(P, u, rad), s, cls || 'ex-t ex-small');
    }
    function rightMark(F, Q, R, k) {
      const kk = k || 10, u = unit(sub(Q, F)), v = unit(sub(R, F));
      const p1 = add(F, u, kk), p2 = add(p1, v, kk), p3 = add(F, v, kk);
      return `<polyline points="${P2(p1)} ${P2(p2)} ${P2(p3)}" fill="none" stroke="${INK}" stroke-width="1.5"/>`;
    }
    const vLabel = (P, G, s, k) => text(add(P, unit(sub(P, G)), k || 18), s, 'ex-t ex-pt');
    function sideLabel(P, Q, G, s, k, cls) {
      const M = mid(P, Q);
      return text(add(M, unit(sub(M, G)), k || 14), s, cls || 'ex-t ex-var');
    }
    function svgWrap(H, inner, id) {
      return `<div class="figure ex-figure sn-figure" style="aspect-ratio:${W}/${H};--arw:${(W / H).toFixed(4)}"><svg viewBox="0 0 ${W} ${H}" ${id ? `id="${id}"` : ''}>${inner}</svg></div>`;
    }
    // 3辺（数値）から，幅 W・高さ H の枠に収まる三角形（B 左下，C 右下，A 上）
    function fitTri(a, b, c, H, pad) {
      const cosB = (a * a + c * c - b * b) / (2 * a * c), sinB = Math.sqrt(Math.max(0, 1 - cosB * cosB));
      const pts = { B: [0, 0], C: [a, 0], A: [c * cosB, c * sinB] };
      const xs = [0, a, pts.A[0]], minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs);
      const pd = pad || 40;
      const k = Math.min((W - 2 * pd) / (maxX - minX), (H - 2 * pd) / pts.A[1]);
      const ox = (W - k * (maxX - minX)) / 2 - k * minX, oy = (H + k * pts.A[1]) / 2;
      const to = q => [ox + k * q[0], oy - k * q[1]];
      return { A: to(pts.A), B: to(pts.B), C: to(pts.C) };
    }

    // 数学の座標（y は上向き）の点を，幅 W・高さ H の枠に収める
    function fitPts(m, H, pad) {
      const ks = Object.keys(m), xs = ks.map(k => m[k][0]), ys = ks.map(k => m[k][1]);
      const minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs), minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
      const k = Math.min((W - 2 * pad) / (maxX - minX), (H - 2 * pad) / (maxY - minY));
      const ox = (W - k * (maxX - minX)) / 2 - k * minX, oy = (H + k * (maxY - minY)) / 2 + k * minY;
      const out = {};
      ks.forEach(n => { out[n] = [ox + k * m[n][0], oy - k * m[n][1]]; });
      return out;
    }

    // ---------------- ドラッグ ----------------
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
    const nearest = (P, keys, p, r) => {
      let best = null, bd = r || 32;
      keys.forEach(k => { const d = dist(P[k], p); if (d < bd) { bd = d; best = k; } });
      return best;
    };

    const UNIT = 40; // 40 px を長さ 1 とする
    const st = { A1: 60, x2: 'A', poly4: 'hex', p6: { A: [130, 50], B: [40, 232], C: [320, 232] }, stepMode: loadStepMode() };

    // ---------------- 1 高さを sin で表す ----------------
    const H1 = 270, B1 = 3, C1 = 5;
    function pts1() {
      const A = st.A1 * RAD, extra = Math.max(0, -B1 * Math.cos(A)) * UNIT;
      const Ap = [24 + extra + (W - 48 - extra - C1 * UNIT) / 2, 236];
      return { A: Ap, B: [Ap[0] + C1 * UNIT, Ap[1]], C: [Ap[0] + B1 * UNIT * Math.cos(A), Ap[1] - B1 * UNIT * Math.sin(A)] };
    }
    function fig1() {
      const P = pts1(), Hf = [P.C[0], P.A[1]], obtuse = st.A1 > 90, right = st.A1 === 90;
      const G = centroid([P.A, P.B, P.C]);
      let s = poly([P.A, P.B, P.C], 'rgba(13,148,136,0.10)', 'none');
      if (obtuse) s += dash(P.A, Hf, MUTE);
      s += poly([P.A, P.B, P.C], 'none', INK, 2.4);
      s += line(P.C, Hf, C_H, 2.8);
      if (!right) s += rightMark(Hf, obtuse ? P.A : P.B, P.C, 9) + dot(Hf, C_H, 4) + text([Hf[0], Hf[1] + 16], 'H', 'ex-t ex-pt');
      s += angArc(P.A, P.B, P.C, 20, C_SIDE);
      if (obtuse) {
        const out = add(P.A, [-1, 0], 30);
        s += angArc(P.A, out, P.C, 30, C_H, 'rgba(234,88,12,0.16)') + angLabel(P.A, out, P.C, 58, '180°−A', 'ex-t ex-small');
      } else s += angLabel(P.A, P.B, P.C, 36, 'A', 'ex-t ex-small');
      const hm = mid(P.C, Hf), toLeft = obtuse || Hf[0] > W - 80;
      s += text(add(hm, [toLeft ? -1 : 1, 0], 8), 'h', 'ex-t ex-var ex-opp', toLeft ? 'end' : 'start');
      s += sideLabel(P.A, P.B, G, 'c = 5', 18, 'ex-t ex-small') + sideLabel(P.A, P.C, [P.B[0], P.B[1]], 'b = 3', 14, 'ex-t ex-small');
      s += dot(P.A) + dot(P.B) + dot(P.C);
      s += text([P.A[0] - 4, P.A[1] + 16], 'A', 'ex-t ex-pt') + text([P.B[0] + 6, P.B[1] + 16], 'B', 'ex-t ex-pt') + text([P.C[0], P.C[1] - 16], 'C', 'ex-t ex-pt');
      return s;
    }
    function info1() {
      const A = st.A1, h = B1 * Math.sin(A * RAD), Sv = areaSAS(B1, C1, A);
      let note;
      if (A === 90) note = `${T('A = 90^\\circ')}：${T('\\sin 90^\\circ = 1')} で ${T('S = \\frac{1}{2}bc')}．<b>面積がいちばん大きい</b>．`;
      else note = `${T(`A = ${A}^\\circ`)} と ${T(`180^\\circ - A = ${180 - A}^\\circ`)} では，${T('\\sin')} の値が同じなので<b>面積も同じ</b>．`;
      return `<div class="visual-box"><div class="math-line">${D(`h = 3\\sin ${A}^\\circ \\fallingdotseq ${fmt(h)}`)}</div><div class="math-line">${D(`S = \\frac{1}{2} \\cdot 5 \\cdot 3 \\sin ${A}^\\circ \\fallingdotseq ${fmt(Sv)}`)}</div><p class="note">${note}</p></div>`;
    }

    // ---------------- 2 3つの形 ----------------
    const H2 = 250;
    const P2s = fitTri(6, 5, 4.2, H2, 44);
    function fig2() {
      const P = P2s, G = centroid([P.A, P.B, P.C]), X = st.x2;
      const opp = { A: ['B', 'C'], B: ['C', 'A'], C: ['A', 'B'] }[X];
      let s = poly([P.A, P.B, P.C], 'rgba(13,148,136,0.07)', INK, 2.2);
      // 角 X をはさむ2辺を色で
      s += line(P[X], P[opp[0]], C_SIDE, 4.5) + line(P[X], P[opp[1]], C_SIDE, 4.5);
      s += angArc(P[X], P[opp[0]], P[opp[1]], 24, C_H, 'rgba(234,88,12,0.18)');
      s += sideLabel(P.B, P.C, G, 'a') + sideLabel(P.C, P.A, G, 'b') + sideLabel(P.A, P.B, G, 'c');
      s += dot(P.A) + dot(P.B) + dot(P.C) + vLabel(P.A, G, 'A') + vLabel(P.B, G, 'B') + vLabel(P.C, G, 'C');
      return s;
    }
    function info2() {
      const f = { A: 'S = \\frac{1}{2}bc\\sin A', B: 'S = \\frac{1}{2}ca\\sin B', C: 'S = \\frac{1}{2}ab\\sin C' }[st.x2];
      const two = { A: 'b と c', B: 'c と a', C: 'a と b' }[st.x2];
      return `<div class="visual-box"><div class="math-line">${D(f)}</div><p class="note">色をつけた2辺（${two}）と，その<b>間の角</b> ${st.x2}．</p></div>`;
    }

    // ---------------- 3 3辺から ----------------
    const H3 = 210;
    // いちばん長い辺 c = 7 を底辺にする（細長くならないように）
    const P3s = (() => { const cA = 19 / 21, sA = Math.sqrt(1 - cA * cA); return fitPts({ A: [0, 0], B: [7, 0], C: [6 * cA, 6 * sA] }, H3, 46); })();
    function fig3() {
      const P = P3s, G = centroid([P.A, P.B, P.C]);
      let s = poly([P.A, P.B, P.C], 'rgba(13,148,136,0.08)', INK, 2.4);
      s += angArc(P.A, P.B, P.C, 30, C_H, 'rgba(234,88,12,0.16)') + angLabel(P.A, P.B, P.C, 46, 'A', 'ex-t ex-small');
      s += sideLabel(P.B, P.C, G, 'a = 3', 16, 'ex-t ex-small') + sideLabel(P.C, P.A, G, 'b = 6', 16, 'ex-t ex-small') + sideLabel(P.A, P.B, G, 'c = 7', 16, 'ex-t ex-small');
      s += dot(P.A) + dot(P.B) + dot(P.C) + vLabel(P.A, G, 'A') + vLabel(P.B, G, 'B') + vLabel(P.C, G, 'C');
      return s;
    }

    // ---------------- 4 多角形 ----------------
    const H4 = 260;
    function fig4() {
      if (st.poly4 === 'hex') {
        const O = [W / 2, H4 / 2], R = 100;
        const V = []; for (let i = 0; i < 6; i++) { const t = (-90 - 30 + 60 * i) * RAD; V.push([O[0] + R * Math.cos(t), O[1] - R * Math.sin(t)]); }
        let s = circle(O, R, C_BLUE, 1.6, true);
        s += poly([O, V[0], V[1]], 'rgba(234,88,12,0.18)', 'none');
        s += poly(V, 'rgba(13,148,136,0.06)', INK, 2.4);
        V.forEach(v => { s += line(O, v, MUTE, 1.6); });
        s += angArc(O, V[0], V[1], 18, C_H) + angLabel(O, V[0], V[1], 34, '60°', 'ex-t ex-small');
        // 半径の文字は，色をつけた三角形の外側に
        const out = (P, Q) => { const n = unit([-(P[1] - O[1]), P[0] - O[0]]), M = mid(O, P); return (n[0] * (Q[0] - M[0]) + n[1] * (Q[1] - M[1]) > 0) ? add(M, n, -12) : add(M, n, 12); };
        s += text(out(V[0], V[1]), '2', 'ex-t ex-small') + text(out(V[1], V[0]), '2', 'ex-t ex-small');
        s += dot(O, C_BLUE, 4) + text([O[0] + 12, O[1] + 12], 'O', 'ex-t ex-pt');
        return s;
      }
      // 四角形（プリント #01 の 4(1)：AB = 3，AC = 4，∠BAC = 30°，CD = 5，∠ACD = 60°）．数学の座標で作ってから枠に合わせる
      const m = { A: [0, 0], C: [4, 0] };
      m.B = [3 * Math.cos(-30 * RAD), 3 * Math.sin(-30 * RAD)];
      m.D = [4 - 5 * Math.cos(60 * RAD), 5 * Math.sin(60 * RAD)];
      const F = fitPts(m, H4, 40);
      const A = F.A, B = F.B, Cp = F.C, Dp = F.D;
      const G = centroid([A, B, Cp, Dp]);
      let s = poly([A, B, Cp], 'rgba(13,148,136,0.14)', 'none') + poly([A, Cp, Dp], 'rgba(234,88,12,0.12)', 'none');
      s += poly([A, B, Cp, Dp], 'none', INK, 2.4) + line(A, Cp, INK, 2);
      s += angArc(A, B, Cp, 26, C_H) + angLabel(A, B, Cp, 44, '30°') + angArc(Cp, A, Dp, 22, C_H) + angLabel(Cp, A, Dp, 40, '60°');
      s += sideLabel(A, B, G, '3', 14, 'ex-t ex-small') + text(add(mid(A, Cp), [6, -12]), '4', 'ex-t ex-small') + sideLabel(Cp, Dp, G, '5', 14, 'ex-t ex-small');
      s += dot(A) + dot(B) + dot(Cp) + dot(Dp) + vLabel(A, G, 'A') + vLabel(B, G, 'B') + vLabel(Cp, G, 'C') + vLabel(Dp, G, 'D');
      return s;
    }
    function info4() {
      if (st.poly4 === 'hex') return `<div class="visual-box"><p class="note">半径 2 の円に内接する正六角形．中心 O と頂点を結ぶと，2辺が 2，間の角が 60° の三角形が 6 個．</p><div class="math-line">${D('S = 6 \\times \\frac{1}{2} \\cdot 2 \\cdot 2 \\sin 60^\\circ = 6\\sqrt{3}')}</div></div>`;
      return `<div class="visual-box"><p class="note">対角線 AC で2つに分ける．どちらも「2辺とその間の角」がわかる．</p><div class="math-line">${D('\\frac{1}{2} \\cdot 3 \\cdot 4 \\sin 30^\\circ + \\frac{1}{2} \\cdot 4 \\cdot 5 \\sin 60^\\circ = 3 + 5\\sqrt{3}')}</div></div>`;
    }

    // ---------------- 5 円に内接する四角形 ----------------
    // AB = 3，BC = 2，CD = 2，∠B = 60°（プリント #02 の 1）．AC = √7，AD = 1
    const H5 = 270;
    const P5s = (() => {
      const B = [0, 0], A = [3, 0], C = [2 * Math.cos(60 * RAD), 2 * Math.sin(60 * RAD)];
      const cc = S.circumcircle(A, B, C);
      // C を中心とする半径 2 の円と外接円の交点のうち，AC について B と反対側
      const dx = cc.O[0] - C[0], dy = cc.O[1] - C[1], dd = Math.hypot(dx, dy);
      const a = (4 - cc.R * cc.R + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, 4 - a * a));
      const mx = C[0] + a * dx / dd, my = C[1] + a * dy / dd;
      const c1 = [mx + h * dy / dd, my - h * dx / dd], c2 = [mx - h * dy / dd, my + h * dx / dd];
      const side = q => (C[0] - A[0]) * (q[1] - A[1]) - (C[1] - A[1]) * (q[0] - A[0]);
      const Dm = side(c1) * side(B) < 0 ? c1 : c2;
      const k = 64, O = cc.O;
      const to = q => [W / 2 + k * (q[0] - O[0]), H5 / 2 - k * (q[1] - O[1])];
      return { A: to(A), B: to(B), C: to(C), D: to(Dm), O: to(O), R: k * cc.R };
    })();
    function fig5() {
      const P = P5s, G = centroid([P.A, P.B, P.C, P.D]);
      let s = circle(P.O, P.R, C_BLUE, 1.6);
      s += poly([P.A, P.B, P.C], 'rgba(13,148,136,0.12)', 'none') + poly([P.A, P.C, P.D], 'rgba(234,88,12,0.12)', 'none');
      s += poly([P.A, P.B, P.C, P.D], 'none', INK, 2.4) + dash(P.A, P.C, '#64748b', 1.8);
      s += angArc(P.B, P.C, P.A, 22, C_H) + angLabel(P.B, P.C, P.A, 40, '60°');
      s += angArc(P.D, P.A, P.C, 16, C_H) + angLabel(P.D, P.A, P.C, 32, '120°');
      s += sideLabel(P.A, P.B, G, '3', 14, 'ex-t ex-small') + sideLabel(P.B, P.C, G, '2', 14, 'ex-t ex-small') + sideLabel(P.C, P.D, G, '2', 12, 'ex-t ex-small') + sideLabel(P.D, P.A, G, 'x', 12, 'ex-t ex-var');
      s += dot(P.A) + dot(P.B) + dot(P.C) + dot(P.D) + vLabel(P.A, G, 'A') + vLabel(P.B, G, 'B') + vLabel(P.C, G, 'C') + vLabel(P.D, G, 'D');
      return s;
    }

    // ---------------- 6 内接円 ----------------
    const H6 = 270;
    function fig6() {
      const P = st.p6, ic = incircle(P.A, P.B, P.C), G = centroid([P.A, P.B, P.C]);
      let s = poly([ic.I, P.B, P.C], 'rgba(13,148,136,0.14)', 'none') + poly([ic.I, P.C, P.A], 'rgba(234,88,12,0.12)', 'none') + poly([ic.I, P.A, P.B], 'rgba(3,105,161,0.12)', 'none');
      s += poly([P.A, P.B, P.C], 'none', INK, 2.4);
      s += circle(ic.I, ic.r, C_BLUE, 1.8);
      ['A', 'B', 'C'].forEach(k => { s += line(ic.I, P[k], MUTE, 1.4); });
      // I から各辺に垂線（長さ r）
      [['B', 'C'], ['C', 'A'], ['A', 'B']].forEach(([u, v]) => {
        const f = S.foot(ic.I, P[u], P[v]).pt;
        s += line(ic.I, f, C_BLUE, 1.8) + rightMark(f, P[v], ic.I, 7);
      });
      const fb = S.foot(ic.I, P.B, P.C).pt;
      s += text(add(mid(ic.I, fb), [9, 0]), 'r', 'ex-t ex-var ex-tan', 'start');
      s += sideLabel(P.B, P.C, G, 'a') + sideLabel(P.C, P.A, G, 'b') + sideLabel(P.A, P.B, G, 'c');
      s += dot(ic.I, C_BLUE, 4) + text(add(ic.I, [-12, -10]), 'I', 'ex-t ex-pt');
      ['A', 'B', 'C'].forEach(k => { s += handle(P[k]); });
      s += vLabel(P.A, G, 'A', 22) + vLabel(P.B, G, 'B', 22) + vLabel(P.C, G, 'C', 22);
      return s;
    }
    function info6() {
      const P = st.p6, m = measure(P.A, P.B, P.C), ic = incircle(P.A, P.B, P.C);
      const L = v => fmt(v / UNIT);
      const Sv = areaPts(P.A, P.B, P.C) / UNIT / UNIT;
      return `<div class="visual-box"><div class="math-line">${D(`S \\fallingdotseq ${fmt(Sv)}`)}</div><div class="math-line">${D(`\\frac{1}{2}r(a + b + c) \\fallingdotseq \\frac{1}{2} \\cdot ${L(ic.r)} \\cdot (${L(m.a)} + ${L(m.b)} + ${L(m.c)}) \\fallingdotseq ${fmt(0.5 * ic.r * (m.a + m.b + m.c) / UNIT / UNIT)}`)}</div><p class="note">頂点をドラッグしても，2つの値はいつも同じ．</p></div>`;
    }

    // ---------------- 1行ずつ表示（sine.js と同じ） ----------------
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
    const btns = (id, list, cur) => `<div class="ex-btns sn-choose" id="${id}">${list.map(([k, lab]) => `<button type="button" class="${cur === k ? 'primary-btn' : 'secondary-btn'}" data-k="${k}">${lab}</button>`).join('')}</div>`;
    const slide = (lead, stage, side) => {
      const i = stage.search(/<div id="ar\d+-info"/);
      const info = i >= 0 ? stage.slice(i) : '';
      const st2 = i >= 0 ? stage.slice(0, i) : stage;
      return `<div class="tutorial-slide ex-slide sn-slide"><div class="ex-lead">${bar()}${lead}</div><div class="ex-stage">${st2}</div><div class="ex-side">${side}${info}</div></div>`;
    };

    // ---------------- スライド ----------------
    const slides = [
      // 1 高さを sin で表す
      () => slide(
        `<p>三角形の面積は ${T('\\frac{1}{2} \\times \\text{底辺} \\times \\text{高さ}')}．でも，高さはふつう測っていません．${T('b = 3,\\ c = 5')} のまま ∠A を変えてみましょう．</p>`,
        svgWrap(H1, fig1(), 'ar1-svg') + `<div class="slider-row ex-slider"><span class="ex-slabel">∠A = <b id="ar1a-v">${st.A1}</b>°</span><input type="range" id="ar1a" min="15" max="165" step="1" value="${st.A1}"></div><div id="ar1-info" class="ex-info">${info1()}</div>`,
        steps_([
          `底辺を ${T('\\mathrm{AB} = c')} とすると，高さは C から直線 AB に下ろした垂線 CH．`,
          `∠A が鋭角のとき，直角三角形 ACH で ${T('\\sin A = \\frac{\\mathrm{CH}}{b}')} だから　${T('\\mathrm{CH} = b\\sin A')}`,
          `よって${D('S = \\frac{1}{2} \\cdot c \\cdot b\\sin A = \\frac{1}{2}bc\\sin A')}`,
          `∠A が鈍角のとき，H は BA の延長上．${T('\\angle\\mathrm{CAH} = 180^\\circ - A')} だから ${T('\\mathrm{CH} = b\\sin(180^\\circ - A) = b\\sin A')}．<b>同じ式</b>になる（三角比の拡張のおかげ）．`,
          `${T('A = 90^\\circ')} なら ${T('\\sin 90^\\circ = 1')} で ${T('S = \\frac{1}{2}bc')}（直角三角形の面積）．スライダーで，A と 180° − A の面積が同じになることも確かめよう．`
        ])
      ),
      // 2 3つの形
      () => slide(
        `<p>どの角を使っても同じ形の式になります．角を選んでみましょう．</p>`,
        svgWrap(H2, fig2(), 'ar2-svg') + btns('ar2-btns', [['A', '角 A'], ['B', '角 B'], ['C', '角 C']], st.x2) + `<div id="ar2-info" class="ex-info">${info2()}</div>`,
        steps_([
          `${D('S = \\frac{1}{2}bc\\sin A = \\frac{1}{2}ca\\sin B = \\frac{1}{2}ab\\sin C')}`,
          `どれも<b>「2辺とその間の角」</b>．2辺と，その2辺がはさむ角がわかれば面積が出る．`,
          `例：${T('a = 6,\\ b = 5,\\ C = 30^\\circ')} なら ${T('S = \\frac{1}{2} \\cdot 6 \\cdot 5 \\sin 30^\\circ = \\frac{15}{2}')}`,
          `例：${T('b = 2,\\ c = 3,\\ A = 120^\\circ')} なら ${T('S = \\frac{1}{2} \\cdot 2 \\cdot 3 \\sin 120^\\circ = \\frac{3\\sqrt{3}}{2}')}`,
          `2辺の間の角がわかっていないときは，まず ${T('180^\\circ')} からひいて求める．例：${T('b = 2,\\ c = 1 + \\sqrt{3},\\ B = 45^\\circ,\\ C = 105^\\circ')} なら ${T('A = 30^\\circ')} で ${T('S = \\frac{1 + \\sqrt{3}}{2}')}．`
        ])
      ),
      // 3 3辺から
      () => slide(
        `<p><b>3辺</b>だけがわかっているとき．角が1つもわかりませんが，余弦定理で角の cos が求められます．</p>`,
        svgWrap(H3, fig3(), 'ar3-svg') + `<div id="ar3-info" class="ex-info"><div class="visual-box"><p class="note"><b>コラム：ヘロンの公式</b>　${T('s = \\frac{a + b + c}{2}')} とすると ${T('S = \\sqrt{s(s - a)(s - b)(s - c)}')}．この例では ${T('s = 8')} で ${T('S = \\sqrt{8 \\cdot 5 \\cdot 2 \\cdot 1} = 4\\sqrt{5}')}．${T('\\frac{1}{2}bc\\sin A')} を2乗して，余弦定理と因数分解で整理すると出てくる．</p></div></div>`,
        steps_([
          `例：${T('a = 3,\\ b = 6,\\ c = 7')}．余弦定理により${D('\\cos A = \\frac{6^2 + 7^2 - 3^2}{2 \\cdot 6 \\cdot 7} = \\frac{76}{84} = \\frac{19}{21}')}`,
          `${T('0^\\circ < A < 180^\\circ')} なので ${T('\\sin A > 0')}．相互関係 ${T('\\sin^2 A + \\cos^2 A = 1')} から${D('\\sin A = \\sqrt{1 - \\left(\\frac{19}{21}\\right)^2} = \\sqrt{\\frac{80}{441}} = \\frac{4\\sqrt{5}}{21}')}`,
          `したがって${D('S = \\frac{1}{2} \\cdot 6 \\cdot 7 \\cdot \\frac{4\\sqrt{5}}{21} = 4\\sqrt{5}')}`,
          `<b>流れ</b>：余弦定理で cos → ${T('\\sin^2 + \\cos^2 = 1')} で sin → ${T('\\frac{1}{2}bc\\sin A')}．cos が負（鈍角）でも sin は正．`
        ])
      ),
      // 4 多角形
      () => slide(
        `<p><b>多角形</b>は，三角形に分けて面積を足します．図を選んでみましょう．</p>`,
        svgWrap(H4, fig4(), 'ar4-svg') + btns('ar4-btns', [['hex', '正六角形'], ['quad', '四角形']], st.poly4) + `<div id="ar4-info" class="ex-info">${info4()}</div>`,
        steps_([
          `<b>正多角形</b>：外接円の中心 O と各頂点を結ぶ．半径 r の円に内接する正 n 角形は，2辺が r，間の角が ${T('\\frac{360^\\circ}{n}')} の三角形 n 個．`,
          `半径 1 の円に<b>外接</b>する正六角形なら，O から各辺までの距離が 1．O から頂点までは ${T('1 \\div \\cos 30^\\circ = \\frac{2}{\\sqrt{3}}')} で ${T('S = 6 \\times \\frac{1}{2} \\cdot \\left(\\frac{2}{\\sqrt{3}}\\right)^2 \\sin 60^\\circ = 2\\sqrt{3}')}．`,
          `<b>四角形</b>：対角線で2つの三角形に分ける．それぞれ「2辺とその間の角」で面積を求めて足す．`,
          `2辺とその間の角がそろわないときは，先に<b>余弦定理で対角線の長さ</b>を求める．`
        ])
      ),
      // 5 円に内接する四角形
      () => slide(
        `<p><b>円に内接する四角形</b> ABCD で ${T('\\mathrm{AB} = 3,\\ \\mathrm{BC} = 2,\\ \\mathrm{CD} = 2,\\ \\angle\\mathrm{B} = 60^\\circ')} のとき，AD と面積を求めます．</p>`,
        svgWrap(H5, fig5(), 'ar5-svg') + `<div id="ar5-info" class="ex-info"><div class="visual-box"><p class="note">円に内接する四角形の<b>向かい合う角の和は 180°</b>（円周角の定理）．${T('\\sin(180^\\circ - \\theta) = \\sin\\theta')}，${T('\\cos(180^\\circ - \\theta) = -\\cos\\theta')} がここで効く．</p></div></div>`,
        steps_([
          `△ABC に余弦定理：${T('\\mathrm{AC}^2 = 3^2 + 2^2 - 2 \\cdot 3 \\cdot 2\\cos 60^\\circ = 7')}　より　${T('\\mathrm{AC} = \\sqrt{7}')}`,
          `円に内接するから ${T('\\angle\\mathrm{D} = 180^\\circ - 60^\\circ = 120^\\circ')}`,
          `${T('\\mathrm{AD} = x')} として △ACD に余弦定理：${T('7 = 2^2 + x^2 - 2 \\cdot 2 \\cdot x\\cos 120^\\circ')}，つまり ${T('x^2 + 2x - 3 = 0')}`,
          `${T('(x - 1)(x + 3) = 0')}，${T('x > 0')} より ${T('\\mathrm{AD} = 1')}`,
          `${D('S = \\frac{1}{2} \\cdot 3 \\cdot 2\\sin 60^\\circ + \\frac{1}{2} \\cdot 2 \\cdot 1\\sin 120^\\circ = \\frac{3\\sqrt{3}}{2} + \\frac{\\sqrt{3}}{2} = 2\\sqrt{3}')}`
        ])
      ),
      // 6 内接円
      () => slide(
        `<p><b>内接円の半径 r</b>　内接円の中心 I（内心）と3つの頂点を結ぶと，三角形が3つに分かれます．頂点はドラッグで動かせます．</p>`,
        svgWrap(H6, fig6(), 'ar6-svg') + `<div id="ar6-info" class="ex-info">${info6()}</div>`,
        steps_([
          `I から3つの辺までの距離は，どれも半径 r（接点で辺と垂直）．`,
          `3つの三角形は，底辺が a，b，c で，高さがどれも r．${D('S = \\frac{1}{2}ar + \\frac{1}{2}br + \\frac{1}{2}cr = \\frac{1}{2}r(a + b + c)')}`,
          `例：${T('a = 5,\\ b = 6,\\ c = 7')} なら，3辺から ${T('S = 6\\sqrt{6}')}．${T('6\\sqrt{6} = \\frac{1}{2}r(5 + 6 + 7) = 9r')} より ${T('r = \\frac{2\\sqrt{6}}{3}')}`,
          `<b>外接円の半径 R</b> は正弦定理 ${T('\\frac{a}{\\sin A} = 2R')} から．例：${T('a = 7,\\ b = 3,\\ c = 5')} なら ${T('\\cos A = -\\frac{1}{2}')} で ${T('A = 120^\\circ')}，${T('R = \\frac{7}{2\\sin 120^\\circ} = \\frac{7\\sqrt{3}}{3}')}．`
        ])
      ),
      // 7 まとめ
      () => slide(
        `<div class="highlight-box"><p><b>三角形の面積</b>　△ABC の面積を S とすると</p><div class="math-line">${D('S = \\frac{1}{2}bc\\sin A = \\frac{1}{2}ca\\sin B = \\frac{1}{2}ab\\sin C')}</div><p><b>内接円の半径 r</b></p><div class="math-line">${D('S = \\frac{1}{2}r(a + b + c)')}</div></div>`,
        `<div class="visual-box">
          <p><b>わかっているものと手順</b></p>
          <ul class="term-list">
            <li>2辺とその間の角 → そのまま ${T('\\frac{1}{2}bc\\sin A')}</li>
            <li>2つの角 → 180° からひいて間の角</li>
            <li>3辺 → 余弦定理で cos → ${T('\\sin^2 + \\cos^2 = 1')} で sin</li>
            <li>多角形 → 対角線や中心で三角形に分ける</li>
            <li>円に内接する四角形 → 向かい合う角の和が 180°</li>
          </ul>
        </div>`,
        steps_([
          `<b>高さ = b sin A</b> が出発点．鈍角でも ${T('\\sin(180^\\circ - A) = \\sin A')} なので同じ式．`,
          `同じ2辺なら，間の角が 90° のとき面積が最大．A と 180° − A では面積が同じ．`,
          `面積を2通りに表すと，ほかの量が求められる（内接円の半径 r，正弦定理の証明 ④ など）．`
        ])
      )
    ];

    // ---------------- 動き ----------------
    function mount(index) {
      collectSteps();
      const tg = $('sn-stepmode');
      if (tg) tg.addEventListener('change', () => { st.stepMode = tg.checked; saveStepMode(st.stepMode); shown = st.stepMode ? 0 : steps.length; applySteps(); });
      const nx = $('sn-next-line');
      if (nx) nx.addEventListener('click', advance);
      const chooser = (id, cb) => {
        const box = $(id); if (!box) return;
        box.addEventListener('click', e => {
          const b = e.target.closest('button'); if (!b) return;
          cb(b.dataset.k);
          box.querySelectorAll('button').forEach(x => { x.className = x === b ? 'primary-btn' : 'secondary-btn'; });
        });
      };
      if (index === 0) {
        const sl = $('ar1a');
        sl.addEventListener('input', () => {
          let v = parseInt(sl.value, 10);
          if (Math.abs(v - 90) <= 2) v = 90; // 直角に吸いつく
          st.A1 = v; $('ar1a-v').textContent = v;
          $('ar1-svg').innerHTML = fig1(); $('ar1-info').innerHTML = info1();
        });
      } else if (index === 1) {
        chooser('ar2-btns', k => { st.x2 = k; $('ar2-svg').innerHTML = fig2(); $('ar2-info').innerHTML = info2(); });
      } else if (index === 3) {
        chooser('ar4-btns', k => { st.poly4 = k; $('ar4-svg').innerHTML = fig4(); $('ar4-info').innerHTML = info4(); });
      } else if (index === 5) {
        const svg = $('ar6-svg'), P = st.p6;
        bindDrag(svg, p => nearest(P, ['A', 'B', 'C'], p), (k, p) => {
          const q = Object.assign({}, P);
          q[k] = [Math.max(16, Math.min(W - 16, p[0])), Math.max(16, Math.min(H6 - 16, p[1]))];
          if (!healthy(q.A, q.B, q.C)) return;
          P[k] = q[k];
          svg.innerHTML = fig6(); $('ar6-info').innerHTML = info6();
        });
      }
    }

    return { title: '三角形の面積（なぜ ½bc sin A なのか）', slides, mount, advance };
  }

  api.create = create;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TrianAreaSlides = api;
})(typeof window !== 'undefined' ? window : this);
