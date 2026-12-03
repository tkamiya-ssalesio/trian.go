// 余弦定理の導出の解説スライド（正弦定理 sine.js と同じ仕組み）．
// 正弦定理では解けない問題（2辺とその間の角）から入り，垂線と三平方の定理で導く．
//   1 測量の問題（池をはさんだ2点．2辺とその間の角 → 決まるはず．でも正弦定理は使えない）
//   2 既習で解く（垂線を下ろして三平方の定理．どこから下ろす？）
//   3 文字で一般化（CH = b sin A，HB = c − b cos A → 三平方 → sin²A + cos²A = 1）
//   4 鈍角でも成り立つ（cos(180° − θ) = −cos θ ＝ 三角比の拡張の出番）
//   5 別の見方：座標で（C(b cos A, b sin A) は拡張の定義そのもの → 場合分けがいらない）
//   6 三平方の定理の拡張（∠A のスライダー．a² と b² + c² の比べ方，−2bc cos A は直角からのずれ）
//   7 3つの形と，3辺から角を求める式（cos A = (b² + c² − a²)/2bc）
//   8 鋭角・直角・鈍角の判定（最大の辺だけ調べればよい．最大の辺を直径とする円）
//   9 正弦定理か余弦定理か（わかっているものから選ぶ）
//  10 まとめ（測量の答え，「余弦」の名前）
// 横長の画面では正弦定理と同じく左に説明，右に図．レイアウトの CSS（.sn-*）も共有する．
// 「1行ずつ表示」の設定も正弦定理と共有する（授業での見せ方の好みなので）．
// 計算部分は node から読めるようにしてある（tests/cosine.test.js）．
(function (root) {
  'use strict';

  // 点・角の計算は正弦定理（sine.js）のものを使う．sine.js を先に読み込むこと
  const S = (typeof module !== 'undefined' && module.exports) ? require('./sine.js') : root.TrianSine;
  const { sub, dist, angleAt, foot, measure, healthy, fmt } = S;
  const RAD = Math.PI / 180;

  // ---------------- 計算（画面に依存しない） ----------------
  // 余弦定理の右辺 b² + c² − 2bc cos A
  const lawRhs = (b, c, Adeg) => b * b + c * c - 2 * b * c * Math.cos(Adeg * RAD);
  // 3辺から cos A（a は A の向かいの辺）
  const cosFromSides = (a, b, c) => (b * b + c * c - a * a) / (2 * b * c);
  // a の向かいの角の種類（b² + c² − a² の符号）
  function kindBySides(a, b, c) {
    const d = b * b + c * c - a * a;
    return d > 0 ? 'acute' : d < 0 ? 'obtuse' : 'right';
  }
  // 画面に出す角度（度）の種類．90° から 0.5° 以内は直角とみなす
  const kindByAngle = deg => (Math.abs(deg - 90) < 0.5 ? 'right' : deg < 90 ? 'acute' : 'obtuse');
  // 座標での証明：A を原点，B(c, 0)，C(b cos A, b sin A)
  function coord(b, c, Adeg) {
    const C = [b * Math.cos(Adeg * RAD), b * Math.sin(Adeg * RAD)], B = [c, 0];
    return { B, C, dx: C[0] - B[0], dy: C[1], a: dist(B, C) };
  }

  // 測量の問題（AB = 80 m，AC = 50 m，∠A = 60° → BC = 70 m）
  const SURVEY = { c: 80, b: 50, A: 60 };
  SURVEY.a = Math.sqrt(lawRhs(SURVEY.b, SURVEY.c, SURVEY.A));

  const api = { lawRhs, cosFromSides, kindBySides, kindByAngle, coord, SURVEY };

  // ---------------- 画面（ブラウザだけ） ----------------
  // 1行ずつ表示の設定（正弦定理と共有．端末が覚える）
  const STEP_KEY = 'trian.sine.stepMode';
  function loadStepMode() { try { return localStorage.getItem(STEP_KEY) === '1'; } catch (e) { return false; } }
  function saveStepMode(on) { try { localStorage.setItem(STEP_KEY, on ? '1' : '0'); } catch (e) { /* 保存できなくても動く */ } }

  function create(ctx) {
    const T = ctx.T, D = ctx.D;
    const $ = id => document.getElementById(id);

    // --- SVG の部品（sine.js と同じ見た目） ---
    const W = 360;
    const INK = '#0f172a', MUTE = '#94a3b8';
    const C_H = 'var(--theme-accent)';        // 高さ（垂線）
    const C_CIR = '#0369a1';                  // AH（cos の部分）・円
    const C_SIDE = 'var(--theme-primary)';    // 注目する辺
    const C_REST = 'var(--c-adj)';            // 残りの部分 HB
    const line = (a, b, color, w, extra) => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${color}" stroke-width="${w || 2.5}" stroke-linecap="round" ${extra || ''}/>`;
    const dash = (a, b, color, w) => line(a, b, color, w || 1.8, 'stroke-dasharray="6 5"');
    const dot = (p, color, rr) => `<circle cx="${p[0]}" cy="${p[1]}" r="${rr || 5}" fill="${color || INK}"/>`;
    const handle = p => `<circle cx="${p[0]}" cy="${p[1]}" r="13" fill="rgba(13,148,136,0.14)" stroke="var(--theme-primary)" stroke-width="1.5" stroke-dasharray="3 3"/>` + dot(p, INK, 5);
    const text = (p, s, cls, anchor) => `<text x="${p[0]}" y="${p[1]}" class="${cls || 'ex-t'}" text-anchor="${anchor || 'middle'}" dominant-baseline="middle">${s}</text>`;
    const poly = (pts, fill, stroke, w) => `<polygon points="${pts.map(p => p.join(',')).join(' ')}" fill="${fill || 'none'}" stroke="${stroke || 'none'}" stroke-width="${w || 0}" stroke-linejoin="round"/>`;
    const circle = (O, r, color, w, dashed) => `<circle cx="${O[0]}" cy="${O[1]}" r="${r}" fill="none" stroke="${color}" stroke-width="${w || 1.8}" ${dashed ? 'stroke-dasharray="6 5"' : ''}/>`;
    const unit = v => { const n = Math.hypot(v[0], v[1]) || 1; return [v[0] / n, v[1] / n]; };
    const add = (p, v, k) => [p[0] + v[0] * (k == null ? 1 : k), p[1] + v[1] * (k == null ? 1 : k)];
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const dirDeg = (P, Q) => Math.atan2(Q[1] - P[1], Q[0] - P[0]) / RAD;

    function angArc(P, Q, R, rad, color, fill) {
      const a1 = dirDeg(P, Q), a2 = dirDeg(P, R);
      let d = a2 - a1; while (d > 180) d -= 360; while (d <= -180) d += 360;
      const s = [P[0] + rad * Math.cos(a1 * RAD), P[1] + rad * Math.sin(a1 * RAD)];
      const e = [P[0] + rad * Math.cos(a2 * RAD), P[1] + rad * Math.sin(a2 * RAD)];
      const sweep = d > 0 ? 1 : 0;
      let out = '';
      if (fill) out += `<path d="M ${P[0]} ${P[1]} L ${s[0]} ${s[1]} A ${rad} ${rad} 0 0 ${sweep} ${e[0]} ${e[1]} Z" fill="${fill}" stroke="none"/>`;
      out += `<path d="M ${s[0]} ${s[1]} A ${rad} ${rad} 0 0 ${sweep} ${e[0]} ${e[1]}" fill="none" stroke="${color || C_H}" stroke-width="2.2"/>`;
      return out;
    }
    function angLabel(P, Q, R, rad, s, cls) {
      const u = unit(add(unit(sub(Q, P)), unit(sub(R, P))));
      return text(add(P, u, rad), s, cls || 'ex-t ex-small');
    }
    function rightMark(F, Q, R, k) {
      const kk = k || 10, u = unit(sub(Q, F)), v = unit(sub(R, F));
      const p1 = add(F, u, kk), p2 = add(p1, v, kk), p3 = add(F, v, kk);
      return `<polyline points="${p1.join(',')} ${p2.join(',')} ${p3.join(',')}" fill="none" stroke="${INK}" stroke-width="1.5"/>`;
    }
    const centroid = (A, B, C) => [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3];
    const vLabel = (P, G, s, k) => text(add(P, unit(sub(P, G)), k || 20), s, 'ex-t ex-pt');
    function sideLabel(P, Q, G, s, k, cls) {
      const M = mid(P, Q);
      return text(add(M, unit(sub(M, G)), k || 14), s, cls || 'ex-t ex-var');
    }
    function svgWrap(H, inner, id) {
      return `<div class="figure ex-figure sn-figure" style="aspect-ratio:${W}/${H};--arw:${(W / H).toFixed(4)}"><svg viewBox="0 0 ${W} ${H}" ${id ? `id="${id}"` : ''}>${inner}</svg></div>`;
    }
    function vertices(P, drag) {
      const G = centroid(P.A, P.B, P.C);
      let s = '';
      ['A', 'B', 'C'].forEach(k => { s += (drag && drag.indexOf(k) >= 0) ? handle(P[k]) : dot(P[k]); });
      return s + vLabel(P.A, G, 'A') + vLabel(P.B, G, 'B') + vLabel(P.C, G, 'C');
    }
    // 頂点 X から対辺（の延長）に下ろす垂線（正弦定理と同じ描き方）
    function altitude(P, X) {
      const others = { A: ['B', 'C'], B: ['C', 'A'], C: ['A', 'B'] }[X];
      const Q = P[others[0]], R = P[others[1]];
      const f = foot(P[X], Q, R);
      let s = '';
      if (f.t < 0) s += dash(Q, f.pt, MUTE);
      if (f.t > 1) s += dash(R, f.pt, MUTE);
      s += line(P[X], f.pt, C_H, 2.6);
      const toward = (f.t > 0.5) ? Q : R;
      if (dist(f.pt, toward) > 12 && dist(f.pt, P[X]) > 12) s += rightMark(f.pt, toward, P[X], 9);
      s += dot(f.pt, C_H, 4) + text(add(f.pt, unit(sub(f.pt, P[X])), 16), 'H', 'ex-t ex-pt');
      return { svg: s, H: f.pt, t: f.t };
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
    const clampBox = (p, H) => [Math.max(16, Math.min(W - 16, p[0])), Math.max(16, Math.min(H - 16, p[1]))];
    function tryMove(P, k, p, H) {
      const q = Object.assign({}, P); q[k] = clampBox(p, H);
      if (!healthy(q.A, q.B, q.C)) return false;
      P[k] = q[k];
      return true;
    }

    // ---------------- 長さの表示 ----------------
    const UNIT = 40; // 40 px を長さ 1 とする
    const L = v => fmt(v / UNIT);
    const L2 = v => fmt(v / UNIT / UNIT);  // 長さの2乗
    const cosv = deg => Math.cos(deg * RAD);
    const degTex = deg => `${Math.round(deg)}^\\circ`;

    // ---------------- 1・2 測量 ----------------
    const H1 = 300;
    const SV = (() => {
      const A = [50, 262], s = 3; // 1 m = 3 px
      const B = [A[0] + SURVEY.c * s, A[1]];
      const C = [A[0] + SURVEY.b * s * Math.cos(SURVEY.A * RAD), A[1] - SURVEY.b * s * Math.sin(SURVEY.A * RAD)];
      return { A, B, C };
    })();
    function surveyBase(hideQ) {
      const { A, B, C } = SV, M = mid(B, C), rot = dirDeg(C, B);
      const nOut = unit([B[1] - C[1], -(B[0] - C[0])]); // BC の，A と反対側
      let s = `<ellipse cx="${M[0]}" cy="${M[1]}" rx="84" ry="30" transform="rotate(${rot} ${M[0]} ${M[1]})" fill="rgba(3,105,161,0.14)" stroke="rgba(3,105,161,0.45)" stroke-width="1.5"/>`;
      s += text(add(M, nOut, 16), '池', 'ex-t ex-small ex-tan');
      s += poly([A, B, C], 'rgba(13,148,136,0.05)', 'none');
      s += line(A, B, INK, 2.6) + line(A, C, INK, 2.6) + dash(B, C, C_SIDE, 2.4);
      s += angArc(A, B, C, 26, C_H, 'rgba(234,88,12,0.14)') + angLabel(A, B, C, 42, '60°', 'ex-t ex-small');
      s += text([(A[0] + B[0]) / 2, A[1] + 18], '80 m', 'ex-t ex-small');
      s += text(add(mid(A, C), [-0.87, -0.5], 22), '50 m', 'ex-t ex-small');
      if (!hideQ) s += text(add(M, nOut, -18), '?', 'ex-t ex-var ex-opp');
      return s;
    }
    function surveyLabels() {
      const { A, B, C } = SV;
      return dot(A) + dot(B) + dot(C) + text([A[0] - 12, A[1] + 12], 'A', 'ex-t ex-pt') +
        text([B[0] + 12, B[1] + 12], 'B', 'ex-t ex-pt') + text([C[0] - 4, C[1] - 18], 'C', 'ex-t ex-pt');
    }
    function fig1() { return surveyBase(false) + surveyLabels(); }
    function fig2(from) {
      let s = surveyBase(!!from);
      if (from) {
        const P = { A: SV.A, B: SV.B, C: SV.C };
        const al = altitude(P, from);
        const others = { A: ['B', 'C'], B: ['C', 'A'], C: ['A', 'B'] }[from];
        s += poly([P[from], P[others[0]], al.H], 'rgba(234,88,12,0.10)') + poly([P[from], P[others[1]], al.H], 'rgba(3,105,161,0.10)');
        s += al.svg;
      }
      return s + surveyLabels();
    }
    function info2(from) {
      if (!from) return `<p class="note">上のボタンで，垂線を下ろす頂点を選んでみよう．</p>`;
      if (from === 'A') return `<p><b>A から BC へ</b>：BC は求めたい辺なので，H の位置も，∠A が2つにどう分かれるかもわからない．<b>この垂線ではすすめない</b>．</p>`;
      if (from === 'B') return `<p><b>B から AC へ</b>：${T('\\mathrm{BH} = 80\\sin 60^\\circ = 40\\sqrt{3}')}，${T('\\mathrm{AH} = 80\\cos 60^\\circ = 40')}，${T('\\mathrm{HC} = 50 - 40 = 10')}．${T('\\mathrm{BC}^2 = 4800 + 100 = 4900')}．<b>これでも求められる</b>（C からと同じ答え）．</p>`;
      return `<p><b>C から AB へ</b>：△ACH は斜辺 AC = 50 と ∠A がわかる．<span class="highlight">CH と AH が出て，残りの HB = 80 − AH もわかる</span>．あとは △BCH で三平方の定理．</p>`;
    }

    // ---------------- 3・4 文字で（A は固定，B は横だけ，C は自由） ----------------
    const H3 = 290;
    const st = {
      p3: { A: [80, 214], B: [300, 214], C: [178, 62] },
      p4: { A: [150, 214], B: [306, 214], C: [58, 92] },
      p5: { b: 120, c: 160, A: 58 },
      A6: 60, from2: null, x7: 'A',
      p7: { A: [66, 230], B: [300, 230], C: [196, 66] },
      p8: { A: [62, 232], B: [300, 232], C: [118, 96] }, circ8: false,
      case9: 'SAS', stepMode: loadStepMode()
    };
    function moveBase(P, k, p) {
      const q = Object.assign({}, P);
      if (k === 'B') q.B = [Math.max(P.A[0] + 40, Math.min(W - 16, p[0])), P.A[1]];
      else q.C = [Math.max(16, Math.min(W - 16, p[0])), Math.max(16, Math.min(P.A[1] - 24, p[1]))];
      if (!healthy(q.A, q.B, q.C)) return false;
      P[k] = q[k];
      return true;
    }
    // 底辺 AB の下に寸法線（off：AB からの距離）
    function dimLine(P1, P2, off, label, cls, color) {
      if (Math.abs(P2[0] - P1[0]) < 4) return '';
      const y = P1[1] + off, a = [P1[0], y], b = [P2[0], y];
      return line(a, b, color || MUTE, 1.4) + line([a[0], y - 4], [a[0], y + 4], color || MUTE, 1.4) + line([b[0], y - 4], [b[0], y + 4], color || MUTE, 1.4) +
        text([(a[0] + b[0]) / 2, y + 12], label, `ex-t ex-small ${cls || ''}`);
    }
    // C から AB（の延長）に垂線を下ろした図．AH（cos の部分），HB（残り），CH（sin の部分）に色をつける
    function figBase(P) {
      const f = foot(P.C, P.A, P.B), Hp = f.pt, t = f.t, m = measure(P.A, P.B, P.C);
      const G = centroid(P.A, P.B, P.C);
      const kA = kindByAngle(m.A), kB = kindByAngle(m.B);
      let s = poly([P.A, P.B, P.C], 'rgba(13,148,136,0.06)', 'none');
      if (t < 0) s += dash(P.A, Hp, MUTE);
      if (t > 1) s += dash(P.B, Hp, MUTE);
      // 底辺の上の AH と HB を色の帯で
      if (kA !== 'right') s += line(P.A, Hp, C_CIR, 6, 'stroke-opacity="0.35"');
      if (kB !== 'right') s += line(Hp, P.B, C_REST, 6, 'stroke-opacity="0.3"');
      s += poly([P.A, P.B, P.C], 'none', INK, 2.4);
      // ∠A．鈍角なら外側の角 180° − A も
      s += angArc(P.A, P.B, P.C, 20, C_SIDE);
      if (kA === 'obtuse') {
        const out = add(P.A, unit(sub(P.A, P.B)), 30);
        s += angArc(P.A, out, P.C, 28, C_H, 'rgba(234,88,12,0.16)') + angLabel(P.A, out, P.C, 62, '180°−A', 'ex-t ex-small');
      }
      // 垂線 CH
      s += line(P.C, Hp, C_H, 2.6);
      // 直角の印をつける向き．H と CH の文字はその反対側に
      const tw = (kA === 'right') ? P.B : (kB === 'right') ? P.A : (t > 0.5 ? P.A : P.B);
      s += rightMark(Hp, tw, P.C, kA === 'right' || kB === 'right' ? 11 : 9);
      const cm = add(P.C, sub(Hp, P.C), 0.62), hLeft = tw[0] > Hp[0]; // 辺 a の文字（中点）と重ならないよう少し下に
      // CH の文字は図の端からはみ出さない側に
      const left = cm[0] > W - 70 ? true : cm[0] < 70 ? false : hLeft;
      s += text(add(cm, [left ? -1 : 1, 0], 8), 'b sin A', 'ex-t ex-small ex-opp', left ? 'end' : 'start');
      s += dot(Hp, C_H, 4) + text([Hp[0] + (hLeft ? -11 : 11), Hp[1] - 12], 'H', 'ex-t ex-pt');
      // 寸法：上の段は隣り合う部分，下の段は全体
      const cosA = kA === 'obtuse' ? '−b cos A' : 'b cos A';
      if (t < 0) {
        s += dimLine(Hp, P.A, 10, cosA, 'ex-tan', C_CIR) + dimLine(P.A, P.B, 10, 'c');
        s += dimLine(Hp, P.B, 34, 'c − b cos A', 'ex-adj', C_REST);
      } else if (t > 1) {
        s += dimLine(P.A, P.B, 10, 'c') + dimLine(P.B, Hp, 10, 'b cos A − c', 'ex-adj', C_REST);
        s += dimLine(P.A, Hp, 34, cosA, 'ex-tan', C_CIR);
      } else {
        if (kA !== 'right') s += dimLine(P.A, Hp, 10, cosA, 'ex-tan', C_CIR);
        if (kB !== 'right') s += dimLine(Hp, P.B, 10, 'c − b cos A', 'ex-adj', C_REST);
        s += dimLine(P.A, P.B, 34, 'c');
      }
      s += sideLabel(P.B, P.C, G, 'a') + sideLabel(P.C, P.A, G, 'b');
      s += handle(P.B) + handle(P.C) + dot(P.A);
      // A の文字：鈍角のときは外側の角の文字と重ならないよう，∠A の中（真上）に
      s += (kA === 'obtuse' ? text([P.A[0] + 4, P.A[1] - 30], 'A', 'ex-t ex-pt') : text([P.A[0] - 10, P.A[1] - 14], 'A', 'ex-t ex-pt', 'end')) + text([P.B[0] + 10, P.B[1] - 14], 'B', 'ex-t ex-pt', 'start') + text([P.C[0], P.C[1] - 20], 'C', 'ex-t ex-pt');
      return s;
    }
    // 数値で確かめる（CH² + HB² と b² + c² − 2bc cos A と a²）
    function checkBox(P) {
      const m = measure(P.A, P.B, P.C);
      const ch = m.b * Math.sin(m.A * RAD), hb = m.c - m.b * cosv(m.A);
      return `<div class="math-line">${D(`\\mathrm{CH}^2 + \\mathrm{HB}^2 \\fallingdotseq ${L(ch)}^2 + ${L(Math.abs(hb))}^2 \\fallingdotseq ${L2(ch * ch + hb * hb)}`)}</div>
        <div class="math-line">${D(`a^2 \\fallingdotseq ${L(m.a)}^2 \\fallingdotseq ${L2(m.a * m.a)}`)}</div>`;
    }
    function info3() {
      const m = measure(st.p3.A, st.p3.B, st.p3.C);
      let s = `<div class="visual-box">${checkBox(st.p3)}</div>`;
      if (m.A >= 89.5 || m.B >= 89.5) s += `<p class="note">∠A か ∠B が直角なら H は A か B に重なり，鈍角なら H は辺 AB の外に出ます．このときも同じ式でよいかは，次のスライドで確かめます．</p>`;
      else s += `<p class="note">B（横だけ）と C をドラッグしても，2つの値はいつも同じ．</p>`;
      return s;
    }
    function info4() {
      const m = measure(st.p4.A, st.p4.B, st.p4.C);
      const kA = kindByAngle(m.A), kB = kindByAngle(m.B);
      let row;
      if (kA === 'right') row = `∠A ≒ 90°（<b>直角</b>とみなす）：H = A．${T('\\cos 90^\\circ = 0')} なので ${T('a^2 = b^2 + c^2')}（三平方の定理）`;
      else if (kA === 'obtuse') row = `∠A が<b>鈍角</b>（約 ${T(degTex(m.A))}）：${T('\\mathrm{HB} = c - b\\cos A')}`;
      else if (kB === 'obtuse') row = `∠B が<b>鈍角</b>（約 ${T(degTex(m.B))}）：${T('\\mathrm{BH} = b\\cos A - c')}．2乗すると ${T('(c - b\\cos A)^2')} と同じ`;
      else if (kB === 'right') row = `∠B が<b>直角</b>：H = B，${T('c - b\\cos A = 0')}`;
      else row = `∠A，∠B とも鋭角：3枚目と同じ（${T('\\mathrm{HB} = c - b\\cos A')}）`;
      return `<div class="visual-box"><p class="note">${row}</p>${checkBox(st.p4)}</div>`;
    }

    // ---------------- 5 座標で ----------------
    const H5 = 280, O5 = [150, 214];
    const toSvg5 = q => [O5[0] + q[0], O5[1] - q[1]];
    function pts5() {
      const p = st.p5, c = coord(p.b, p.c, p.A);
      return { A: O5, B: toSvg5(c.B), C: toSvg5(c.C), F: toSvg5([c.C[0], 0]), c };
    }
    function fig5() {
      const { A, B, C, F, c } = pts5(), p = st.p5;
      let s = '';
      // 目盛り（1 = 40 px）
      for (let x = O5[0] - 3 * UNIT; x <= W - 10; x += UNIT) if (x !== O5[0]) s += line([x, O5[1] - 4], [x, O5[1] + 4], MUTE, 1.2) + text([x, O5[1] + 14], fmt((x - O5[0]) / UNIT, 0), 'ex-t ex-small ex-mute');
      s += line([10, O5[1]], [W - 8, O5[1]], MUTE, 1.4) + line([O5[0], H5 - 8], [O5[0], 14], MUTE, 1.4);
      s += text([W - 12, O5[1] - 12], 'x', 'ex-t ex-var ex-mute') + text([O5[0] + 12, 18], 'y', 'ex-t ex-var ex-mute');
      s += circle(O5, p.b, MUTE, 1.4, true);
      s += poly([A, B, C], 'rgba(13,148,136,0.07)', INK, 2.4);
      s += line(B, C, C_SIDE, 3.4);
      // 横の差（F から B）と縦（CF）
      s += line(F, B, C_REST, 6, 'stroke-opacity="0.35"') + dash(C, F, C_H, 2.2);
      if (Math.abs(c.dx) > 12 && c.dy > 12) s += rightMark(F, B, C, 8);
      s += angArc(A, B, C, 22, C_H, 'rgba(234,88,12,0.16)') + angLabel(A, B, C, 36, 'A', 'ex-t ex-small');
      s += sideLabel(A, C, centroid(A, B, C), 'b') + sideLabel(B, C, centroid(A, B, C), 'a', 14, 'ex-t ex-var');
      s += text([Math.max(76, Math.min(W - 76, C[0])), Math.max(12, C[1] - 24)], 'C(b cos A, b sin A)', 'ex-t ex-small');
      s += handle(C) + handle(B) + dot(A, INK, 4.5);
      s += text([A[0] - 10, A[1] + 14], 'A', 'ex-t ex-pt', 'end') + text([B[0], B[1] + 30], 'B(c, 0)', 'ex-t ex-small');
      return s;
    }
    function info5() {
      const p = st.p5, c = coord(p.b, p.c, p.A);
      return `<div class="visual-box">
        <div class="math-line">${D(`\\mathrm{C}(${L(c.C[0])},\\ ${L(c.C[1])}),\\quad \\mathrm{B}(${L(c.B[0])},\\ 0),\\quad \\angle\\mathrm{A} = ${degTex(p.A)}`)}</div>
        <div class="math-line">${D(`a^2 \\fallingdotseq (${L(c.C[0])} - ${L(c.B[0])})^2 + ${L(c.C[1])}^2 \\fallingdotseq ${L2(c.a * c.a)}`)}</div>
        <div class="math-line">${D(`b^2 + c^2 - 2bc\\cos A \\fallingdotseq ${L2(lawRhs(p.b, p.c, p.A))}`)}</div>
        <p class="note">（座標は小数第3位を四捨五入）</p>
      </div>`;
    }

    // ---------------- 6 三平方の定理の拡張 ----------------
    const H6 = 300, A6 = [130, 150], B6 = [290, 150], b6 = 120, c6 = 160; // b = 3，c = 4
    const BX = 24, BK = 6.4; // 帯グラフ：1（長さの2乗）= 6.4 px
    function fig6() {
      const Ad = st.A6, C = [A6[0] + b6 * cosv(Ad), A6[1] - b6 * Math.sin(Ad * RAD)];
      const P = { A: A6, B: B6, C }, G = centroid(A6, B6, C);
      let s = poly([A6, B6, C], 'rgba(13,148,136,0.06)', INK, 2.4) + line(B6, C, C_H, 3.6);
      if (kindByAngle(Ad) === 'right') s += rightMark(A6, B6, C, 12);
      else s += angArc(A6, B6, C, 22, C_SIDE, 'rgba(13,148,136,0.14)');
      s += angLabel(A6, B6, C, 40, `${Ad}°`, 'ex-t ex-small');
      s += sideLabel(B6, C, G, 'a', 14, 'ex-t ex-var ex-opp') + sideLabel(C, A6, G, 'b = 3', 18, 'ex-t ex-small') + sideLabel(A6, B6, G, 'c = 4', 14, 'ex-t ex-small');
      s += vertices(P);
      // 帯グラフ
      const a2 = lawRhs(3, 4, Ad), ref = BX + 25 * BK, end = BX + a2 * BK;
      const y1 = 200, y2 = 250, h = 22;
      s += text([BX, y1 - 9], 'b² + c²', 'ex-t ex-small', 'start');
      s += `<rect x="${BX}" y="${y1}" width="${9 * BK}" height="${h}" fill="rgba(3,105,161,0.28)"/>` + text([BX + 4.5 * BK, y1 + h / 2], 'b² = 9', 'ex-t ex-small');
      s += `<rect x="${BX + 9 * BK}" y="${y1}" width="${16 * BK}" height="${h}" fill="rgba(13,148,136,0.28)"/>` + text([BX + 17 * BK, y1 + h / 2], 'c² = 16', 'ex-t ex-small');
      s += text([BX, y2 - 9], 'a²', 'ex-t ex-small', 'start');
      s += `<rect x="${BX}" y="${y2}" width="${a2 * BK}" height="${h}" fill="rgba(234,88,12,0.30)"/>`;
      if (a2 * BK > 60) s += text([BX + a2 * BK / 2, y2 + h / 2], `a² ≒ ${fmt(a2, 1)}`, 'ex-t ex-small');
      s += line([ref, y1 - 6], [ref, y2 + h + 6], INK, 1.2, 'stroke-dasharray="3 3"');
      const diff = 25 - a2;
      if (Math.abs(diff) * BK > 3) {
        const x0 = Math.min(ref, end), wd = Math.abs(end - ref);
        s += `<rect x="${x0}" y="${y2}" width="${wd}" height="${h}" fill="none" stroke="${diff > 0 ? C_CIR : C_H}" stroke-width="1.6" stroke-dasharray="4 3"/>`;
        const lab = diff > 0 ? `−2bc cos A ≒ −${fmt(diff, 1)}` : `−2bc cos A ≒ +${fmt(-diff, 1)}`;
        const lx = Math.max(110, Math.min(W - 70, x0 + wd / 2));
        s += text([lx, y2 + h + 14], lab, `ex-t ex-small ${diff > 0 ? 'ex-tan' : 'ex-opp'}`);
      }
      return s;
    }
    function info6() {
      const Ad = st.A6, a2 = lawRhs(3, 4, Ad), k = kindByAngle(Ad);
      const cmp = k === 'right' ? 'a^2 = b^2 + c^2' : k === 'acute' ? 'a^2 < b^2 + c^2' : 'a^2 > b^2 + c^2';
      const word = k === 'right' ? '直角' : k === 'acute' ? '鋭角' : '鈍角';
      // cos が正確にわかる角（60°，90°，120°）は「＝」，それ以外は小数で「≒」
      const EXACT = { 60: ['\\frac{1}{2}', 13], 90: ['0', 25], 120: ['\\left(-\\frac{1}{2}\\right)', 37] };
      const cv = cosv(Ad), cvTex = cv < 0 ? `(${fmt(cv, 3)})` : fmt(cv, 3);
      const calc = EXACT[Ad] ? `a^2 = 25 - 24 \\cos ${Ad}^\\circ = 25 - 24 \\times ${EXACT[Ad][0]} = ${EXACT[Ad][1]}`
        : `a^2 = 25 - 24 \\cos ${Ad}^\\circ \\fallingdotseq 25 - 24 \\times ${cvTex} \\fallingdotseq ${fmt(a2, 2)}`;
      return `<div class="visual-box">
        <div class="math-line">${D(calc)}</div>
        <p>∠A が<b>${word}</b>：${T(`\\cos A ${k === 'right' ? '= 0' : k === 'acute' ? '> 0' : '< 0'}`)} なので ${T(cmp)}</p>
      </div>`;
    }

    // ---------------- 7 3つの形と，3辺から角 ----------------
    const H7 = 290;
    const SIDES = { A: ['a', 'b', 'c'], B: ['b', 'c', 'a'], C: ['c', 'a', 'b'] }; // 向かいの辺，はさむ2辺
    const VERT = { A: ['B', 'C'], B: ['C', 'A'], C: ['A', 'B'] };            // 向かいの辺の両端
    function fig7() {
      const P = st.p7, X = st.x7, [Q, R] = VERT[X];
      let s = poly([P.A, P.B, P.C], 'rgba(13,148,136,0.06)', INK, 2.2);
      s += line(P[Q], P[R], C_H, 4.2);                  // 向かいの辺
      s += line(P[X], P[Q], C_CIR, 3.4, 'stroke-opacity="0.75"') + line(P[X], P[R], C_CIR, 3.4, 'stroke-opacity="0.75"'); // はさむ2辺
      s += angArc(P[X], P[Q], P[R], 22, C_H, 'rgba(234,88,12,0.18)');
      const G = centroid(P.A, P.B, P.C);
      s += sideLabel(P.B, P.C, G, 'a', 14, `ex-t ex-var ${X === 'A' ? 'ex-opp' : 'ex-tan'}`) +
        sideLabel(P.C, P.A, G, 'b', 14, `ex-t ex-var ${X === 'B' ? 'ex-opp' : 'ex-tan'}`) +
        sideLabel(P.A, P.B, G, 'c', 14, `ex-t ex-var ${X === 'C' ? 'ex-opp' : 'ex-tan'}`);
      return s + vertices(P, ['A', 'B', 'C']);
    }
    function info7() {
      const P = st.p7, X = st.x7, m = measure(P.A, P.B, P.C);
      const [o, p, q] = SIDES[X];
      const v = { a: m.a / UNIT, b: m.b / UNIT, c: m.c / UNIT };
      // 分数の中に書く丸めた値で計算する（生徒が計算し直しても合うように）
      const r2 = w => +fmt(w);
      const cs = cosFromSides(r2(v[o]), r2(v[p]), r2(v[q]));
      return `<div class="visual-box">
        <div class="math-line">${D(`\\cos ${X} \\fallingdotseq \\frac{${fmt(v[p])}^2 + ${fmt(v[q])}^2 - ${fmt(v[o])}^2}{2 \\times ${fmt(v[p])} \\times ${fmt(v[q])}} \\fallingdotseq ${fmt(cs, 3)}`)}</div>
        <p class="note" style="text-align:center">分度器で測ると ${X} ≒ ${Math.round(m[X])}°</p>
      </div>`;
    }

    // ---------------- 8 鋭角・直角・鈍角の判定 ----------------
    const H8 = 290;
    function longest(m) { return m.a >= m.b && m.a >= m.c ? 'A' : m.b >= m.c ? 'B' : 'C'; }
    function fig8() {
      const P = st.p8, m = measure(P.A, P.B, P.C), X = longest(m), [Q, R] = VERT[X];
      const k = kindByAngle(m[X]);
      let s = '';
      if (st.circ8) { const O = mid(P[Q], P[R]); s += circle(O, dist(P[Q], P[R]) / 2, C_CIR, 1.6, true) + dot(O, C_CIR, 3); }
      s += poly([P.A, P.B, P.C], 'rgba(13,148,136,0.06)', INK, 2.2);
      s += line(P[Q], P[R], C_H, 4.2);
      const col = k === 'obtuse' ? C_H : C_CIR;
      if (k === 'right') s += rightMark(P[X], P[Q], P[R], 14);
      else s += angArc(P[X], P[Q], P[R], 22, col, k === 'obtuse' ? 'rgba(234,88,12,0.18)' : 'rgba(3,105,161,0.14)');
      s += angLabel(P[X], P[Q], P[R], 40, `${Math.round(m[X])}°`, 'ex-t ex-small');
      const G = centroid(P.A, P.B, P.C);
      s += sideLabel(P.B, P.C, G, 'a') + sideLabel(P.C, P.A, G, 'b') + sideLabel(P.A, P.B, G, 'c');
      return s + vertices(P, ['A', 'B', 'C']);
    }
    function info8() {
      const P = st.p8, m = measure(P.A, P.B, P.C), X = longest(m);
      const v = { a: m.a / UNIT, b: m.b / UNIT, c: m.c / UNIT };
      const [o, p, q] = SIDES[X];
      const k = kindByAngle(m[X]);
      const lhs = v[o] * v[o], rhs = v[p] * v[p] + v[q] * v[q];
      const rel = k === 'right' ? '\\fallingdotseq' : k === 'acute' ? '<' : '>';
      const word = { acute: '鋭角三角形', right: '直角三角形（とみなす）', obtuse: '鈍角三角形' }[k];
      const angWord = { acute: '鋭角', right: 'ほぼ直角', obtuse: '鈍角' }[k];
      return `<div class="visual-box">
        <div class="math-line">${D(`${o}^2 \\fallingdotseq ${fmt(lhs)}\\ ${rel}\\ ${p}^2 + ${q}^2 \\fallingdotseq ${fmt(rhs)}`)}</div>
        <p>最大の辺は ${T(o)}．${T(X)} は<b>${angWord}</b>，△ABC は<b>${word}</b></p>
      </div>`;
    }

    // ---------------- 9 正弦定理か余弦定理か ----------------
    const H9 = 280;
    const P9 = { A: [60, 236], B: [304, 236], C: [196, 66] };
    const CASES = {
      ASA: { sides: ['c'], angles: ['A', 'B'] },
      SAS: { sides: ['b', 'c'], angles: ['A'] },
      SSS: { sides: ['a', 'b', 'c'], angles: [] },
      SSA: { sides: ['a', 'b'], angles: ['A'] }
    };
    function fig9() {
      const P = P9, cs = CASES[st.case9], G = centroid(P.A, P.B, P.C);
      const ends = { a: ['B', 'C'], b: ['C', 'A'], c: ['A', 'B'] };
      let s = poly([P.A, P.B, P.C], 'rgba(13,148,136,0.05)', 'none');
      ['a', 'b', 'c'].forEach(x => {
        const known = cs.sides.indexOf(x) >= 0, [Q, R] = ends[x];
        s += known ? line(P[Q], P[R], C_SIDE, 4.4) : line(P[Q], P[R], MUTE, 2, 'stroke-dasharray="6 5"');
        s += sideLabel(P[Q], P[R], G, known ? x : `${x} = ?`, 16, known ? 'ex-t ex-var' : 'ex-t ex-small ex-mute');
      });
      ['A', 'B', 'C'].forEach(X => {
        const [Q, R] = VERT[X];
        if (cs.angles.indexOf(X) >= 0) s += angArc(P[X], P[Q], P[R], 24, C_H, 'rgba(234,88,12,0.22)');
        else s += angArc(P[X], P[Q], P[R], 20, MUTE) + angLabel(P[X], P[Q], P[R], 36, '?', 'ex-t ex-small ex-mute');
      });
      return s + vertices(P);
    }
    function info9() {
      const k = st.case9;
      if (k === 'ASA') return `<div class="visual-box"><p><b>2角と1辺</b> → まず ${T('C = 180^\\circ - (A + B)')}．向かい合う組（${T('c')} と ${T('C')}）ができるので<b>正弦定理</b></p><div class="math-line">${D('\\frac{a}{\\sin A} = \\frac{c}{\\sin C}')}</div></div>`;
      if (k === 'SAS') return `<div class="visual-box"><p><b>2辺とその間の角</b> → 向かい合う組がない．<b>余弦定理</b>で残りの辺</p><div class="math-line">${D('a^2 = b^2 + c^2 - 2bc\\cos A')}</div></div>`;
      if (k === 'SSS') return `<div class="visual-box"><p><b>3辺</b> → 角が1つもわからない．<b>余弦定理</b>で角</p><div class="math-line">${D('\\cos A = \\frac{b^2 + c^2 - a^2}{2bc}')}</div></div>`;
      return `<div class="visual-box"><p><b>2辺と，その間にない角</b> → ${T('a')} と ${T('A')} が向かい合う組．<b>正弦定理</b>で ${T('B')}</p><div class="math-line">${D('\\frac{a}{\\sin A} = \\frac{b}{\\sin B}')}</div><p class="note">${T('\\sin B = k\\ (0 < k < 1)')} を満たす B は鋭角と鈍角の2つ．どちらも ${T('A + B < 180^\\circ')} なら<b>三角形が2つできる</b>（三角方程式で学んだ）．</p></div>`;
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
    // 横長の画面：左に説明，右に図と操作．図の下の数値の説明（id="csN-info"）は左の列の最後へ
    const slide = (lead, stage, side) => {
      const i = stage.search(/<div id="cs\d+-info"/);
      const info = i >= 0 ? stage.slice(i) : '';
      const st2 = i >= 0 ? stage.slice(0, i) : stage;
      return `<div class="tutorial-slide ex-slide sn-slide"><div class="ex-lead">${bar()}${lead}</div><div class="ex-stage">${st2}</div><div class="ex-side">${side}${info}</div></div>`;
    };

    // ---------------- スライド ----------------
    const slides = [
      // 1 測量の問題
      () => slide(
        `<p class="highlight-box"><b>測量の問題</b>　池をはさんだ2点 B，C の距離を知りたい．池は渡れないので，見通しのよい地点 A から測ります．</p>`,
        svgWrap(H1, fig1(), 'cs1-svg'),
        steps_([
          `測れたのは ${T('\\mathrm{AB} = 80\\ \\mathrm{m}')}，${T('\\mathrm{AC} = 50\\ \\mathrm{m}')}，${T('\\angle\\mathrm{A} = 60^\\circ')}．`,
          `求めたいのは BC．でも池があるので，巻き尺では測れない．`,
          `<b>2辺とその間の角</b>がわかると，三角形は1つに決まる（合同条件）．<b>決まるのだから，BC は計算で求められるはず</b>．`,
          `正弦定理を使おうとすると ${T('\\frac{\\mathrm{BC}}{\\sin 60^\\circ} = \\frac{50}{\\sin B}')} … BC も ∠B もわからない．<b>向かい合う辺と角の組</b>が1つもそろっていない．`,
          `正弦定理では求められない．新しい道具が必要．まずは正弦定理のときと同じく，<b>垂線</b>を下ろしてみよう．`
        ])
      ),
      // 2 垂線で解く
      () => slide(
        `<p><b>垂線を下ろして直角三角形をつくる</b>．どの頂点から下ろすとよいでしょう？</p>`,
        svgWrap(H1, fig2(st.from2), 'cs2-svg') + btns('cs2-btns', [['A', 'A から BC へ'], ['B', 'B から AC へ'], ['C', 'C から AB へ']], st.from2) + `<div id="cs2-info" class="ex-info">${info2(st.from2)}</div>`,
        steps_([
          `ボタンで3通り試してみよう．C から AB に下ろすと，△ACH で斜辺と ∠A がわかる．`,
          `△ACH：斜辺 AC = 50，∠A = 60° だから　${T('\\mathrm{CH} = 50\\sin 60^\\circ = 25\\sqrt{3}')}，${T('\\mathrm{AH} = 50\\cos 60^\\circ = 25')}`,
          `残りの部分は　${T('\\mathrm{HB} = 80 - 25 = 55')}`,
          `△BCH で三平方の定理：${T('\\mathrm{BC}^2 = (25\\sqrt{3})^2 + 55^2 = 1875 + 3025 = 4900')}　より　${T('\\mathrm{BC} = 70\\ (\\mathrm{m})')}`,
          `<b>ポイント</b>：<span class="highlight">高さ CH と残りの HB を，三平方の定理でつないだ</span>．正弦定理は「高さを2通りに表す」だったが，今度は三平方の定理．`
        ])
      ),
      // 3 文字で一般化
      () => slide(
        `<p>この手順を<b>文字のまま</b>やってみます．${T('a = \\mathrm{BC},\\ b = \\mathrm{CA},\\ c = \\mathrm{AB}')}．A は固定，B（横だけ）と C はドラッグで動かせます．</p>`,
        svgWrap(H3, figBase(st.p3), 'cs3-svg') + `<div id="cs3-info" class="ex-info">${info3()}</div>`,
        steps_([
          `C から直線 AB に垂線 CH を下ろす．`,
          `まず ∠A，∠B が鋭角の場合．△ACH で　${T('\\mathrm{CH} = b\\sin A')}，${T('\\mathrm{AH} = b\\cos A')}`,
          `残りの部分は　${T('\\mathrm{HB} = c - b\\cos A')}`,
          `△BCH で三平方の定理：${T('a^2 = (b\\sin A)^2 + (c - b\\cos A)^2')}`,
          `展開して整理すると${D('a^2 = b^2(\\sin^2 A + \\cos^2 A) + c^2 - 2bc\\cos A')}`,
          `相互関係 ${T('\\sin^2 A + \\cos^2 A = 1')} を使うと${D('a^2 = b^2 + c^2 - 2bc\\cos A')}`
        ])
      ),
      // 4 鈍角でも
      () => slide(
        `<p>∠A を<b>鈍角</b>にすると，H は辺 AB の<b>外</b>（BA の延長上）に出ます．それでも同じ式になるでしょうか？ ∠B を鈍角にしても試してみよう．</p>`,
        svgWrap(H3, figBase(st.p4), 'cs4-svg') + `<div id="cs4-info" class="ex-info">${info4()}</div>`,
        steps_([
          `∠A が鈍角：△ACH は直角三角形で，${T('\\angle\\mathrm{CAH} = 180^\\circ - A')}`,
          `${T('\\mathrm{CH} = b\\sin(180^\\circ - A) = b\\sin A')}，${T('\\mathrm{AH} = b\\cos(180^\\circ - A) = -b\\cos A')}（${T('\\cos A < 0')} なので，${T('-b\\cos A')} は正の長さ）`,
          `${T('\\mathrm{HB} = \\mathrm{AH} + c = c - b\\cos A')}（<b>鋭角のときと同じ式</b>）．あとは3枚目と同じ計算．`,
          `∠B が鈍角：H は AB を B の先にのばしたところ．∠A は鋭角なので ${T('\\mathrm{AH} = b\\cos A')}，${T('\\mathrm{BH} = \\mathrm{AH} - c = b\\cos A - c')}．2乗すると ${T('(c - b\\cos A)^2')} と同じ．`,
          `∠A = 90° なら ${T('\\cos 90^\\circ = 0')} で ${T('a^2 = b^2 + c^2')}．∠B = 90° なら H = B で ${T('c - b\\cos A = 0')}．<b>どんな三角形でも</b>同じ式．${T('0^\\circ \\leqq \\theta \\leqq 180^\\circ')} に拡張しておいたおかげ．`
        ])
      ),
      // 5 座標で
      () => slide(
        `<p><b>別の見方</b>　三角比の拡張では，座標で sin・cos を決めました．A を原点に置くと，<b>場合分けがいらなく</b>なります．B と C はドラッグで動かせます．</p>`,
        svgWrap(H5, fig5(), 'cs5-svg') + `<div id="cs5-info" class="ex-info">${info5()}</div>`,
        steps_([
          `A を原点，AB を x 軸の正の向きにとると　B(c, 0)`,
          `C は x 軸の上側にとる．原点から距離 b，x 軸の正の向きとの角が A だから，拡張の定義（半径 r の円で ${T('x = r\\cos\\theta,\\ y = r\\sin\\theta')}）から　C(b cos A, b sin A)`,
          `C から x 軸に垂線を下ろすと，横の長さは ${T('|b\\cos A - c|')}，縦の長さは ${T('b\\sin A')}（C が B の真上なら横の長さは 0 で，式はそのまま成り立つ）．三平方の定理で${D('a^2 = (b\\cos A - c)^2 + (b\\sin A)^2')}`,
          `展開して ${T('\\sin^2 A + \\cos^2 A = 1')} を使うと　${T('a^2 = b^2 + c^2 - 2bc\\cos A')}`,
          `∠A が鈍角なら ${T('b\\cos A < 0')} で，C は y 軸の左に来るだけ．<b>同じ計算</b>で済む．座標で決めておいたおかげ．`
        ])
      ),
      // 6 三平方の定理の拡張
      () => slide(
        `<p>${T('b = 3,\\ c = 4')} のまま ∠A を変えて，${T('a^2')} と ${T('b^2 + c^2')} を比べてみましょう．</p>`,
        svgWrap(H6, fig6(), 'cs6-svg') + `<div class="slider-row ex-slider"><span class="ex-slabel">∠A = <b id="cs6a-v">${st.A6}</b>°</span><input type="range" id="cs6a" min="20" max="160" step="1" value="${st.A6}"></div><div id="cs6-info" class="ex-info">${info6()}</div>`,
        steps_([
          `∠A = 90° のとき ${T('\\cos 90^\\circ = 0')} なので ${T('a^2 = b^2 + c^2')}．<b>三平方の定理そのもの</b>．`,
          `余弦定理は，三平方の定理を<b>直角でない三角形にも使えるように広げたもの</b>．${T('-2bc\\cos A')} は直角からのずれを直す項．`,
          `∠A が鋭角 → ${T('\\cos A > 0')} → ${T('a^2')} は ${T('b^2 + c^2')} より<b>小さい</b>（角が閉じると向かいの辺は短くなる）．`,
          `∠A が鈍角 → ${T('\\cos A < 0')} → ${T('a^2')} は ${T('b^2 + c^2')} より<b>大きい</b>（角が開くと向かいの辺は長くなる）．`
        ])
      ),
      // 7 3つの形と，3辺から角
      () => slide(
        `<p>どの角を使っても同じ形の式ができます．角を選んでみましょう．頂点はドラッグで動かせます．</p>`,
        svgWrap(H7, fig7(), 'cs7-svg') + btns('cs7-btns', [['A', '角 A'], ['B', '角 B'], ['C', '角 C']], st.x7) + `<div id="cs7-info" class="ex-info">${info7()}</div>`,
        steps_([
          `${T('a^2 = b^2 + c^2 - 2bc\\cos A')}，${T('b^2 = c^2 + a^2 - 2ca\\cos B')}，${T('c^2 = a^2 + b^2 - 2ab\\cos C')}（文字を入れかえるだけ）`,
          `<b>左辺の辺と cos の角は向かい合う</b>．右辺の2辺は，その角をはさむ2辺．`,
          `式を ${T('\\cos A')} について解くと${D('\\cos A = \\frac{b^2 + c^2 - a^2}{2bc}')}<b>3辺がわかれば角がわかる</b>．`,
          `例：${T('a = 7,\\ b = 5,\\ c = 8')}（1枚目の三角形を ${T('\\frac{1}{10}')} にしたもの）なら ${T('\\cos A = \\frac{25 + 64 - 49}{2 \\cdot 5 \\cdot 8} = \\frac{1}{2}')}．${T('0^\\circ < A < 180^\\circ')} より ${T('A = 60^\\circ')}`
        ])
      ),
      // 8 鋭角・直角・鈍角の判定
      () => slide(
        `<p>3辺の長さだけで，三角形が鋭角三角形か，直角三角形か，鈍角三角形かがわかります．頂点を動かしてみましょう．</p>`,
        svgWrap(H8, fig8(), 'cs8-svg') + `<div class="ex-checks"><label><input type="checkbox" id="cs8-circ" ${st.circ8 ? 'checked' : ''}> 最大の辺を直径とする円</label></div><div id="cs8-info" class="ex-info">${info8()}</div>`,
        steps_([
          `${T('\\cos A = \\frac{b^2 + c^2 - a^2}{2bc}')} の分母は正．だから ${T('\\cos A')} の符号は ${T('b^2 + c^2 - a^2')} の符号と同じ．`,
          `${T('a^2 < b^2 + c^2 \\iff A')} は鋭角，${T('a^2 = b^2 + c^2 \\iff A = 90^\\circ')}，${T('a^2 > b^2 + c^2 \\iff A')} は鈍角`,
          `a が最大の辺なら ${T('b^2 < a^2 + c^2')}，${T('c^2 < a^2 + b^2')} はいつも成り立つ．だから B，C はいつも鋭角で，鈍角・直角になれるのは A だけ．<b>最大の辺だけ調べればよい</b>．`,
          `例：4，5，6 → ${T('6^2 < 4^2 + 5^2')}（36 < 41）で鋭角三角形．3，5，7 → ${T('7^2 > 3^2 + 5^2')}（49 > 34）で鈍角三角形．`,
          `円を表示すると：向かいの頂点が円の<b>内側</b>なら鈍角，<b>円の上</b>なら直角（直径の円周角），<b>外側</b>なら鋭角．`
        ])
      ),
      // 9 使い分け
      () => slide(
        `<p><b>正弦定理か，余弦定理か</b>　わかっているものを選んでみましょう．</p>`,
        svgWrap(H9, fig9(), 'cs9-svg') + btns('cs9-btns', [['ASA', '2角と1辺'], ['SAS', '2辺と間の角'], ['SSS', '3辺'], ['SSA', '2辺と間にない角']], st.case9) + `<div id="cs9-info" class="ex-info">${info9()}</div>`,
        steps_([
          `三角形が1つに決まるだけの情報（合同条件）があれば，残りは計算で求められる．`,
          `<b>目安</b>：向かい合う「辺と角」の組がそろっていれば<b>正弦定理</b>．そろっていなければ<b>余弦定理</b>．`,
          `2辺とその間の角 → 余弦定理で残りの辺．3辺 → 余弦定理で角．`,
          `2角と1辺 → 残りの角を 180° から出せば組ができる → 正弦定理．`
        ])
      ),
      // 10 まとめ
      () => slide(
        `<div class="highlight-box"><p><b>余弦定理</b>　△ABC において</p><div class="math-line">${D('a^2 = b^2 + c^2 - 2bc\\cos A')}</div><div class="math-line">${D('\\cos A = \\frac{b^2 + c^2 - a^2}{2bc}')}</div></div>`,
        `<div class="visual-box">
          <p><b>測量の答え</b>（1枚目）</p>
          <div class="math-line">${D('\\mathrm{BC}^2 = 80^2 + 50^2 - 2 \\cdot 80 \\cdot 50 \\cos 60^\\circ')}</div>
          <div class="math-line">${D('= 6400 + 2500 - 4000 = 4900')}</div>
          <div class="math-line">${D('\\mathrm{BC} > 0\\ \\text{より}\\ \\mathrm{BC} = 70\\ (\\mathrm{m})')}</div>
          <p class="note">垂線を引かなくても，1行で求められる．</p>
        </div>`,
        steps_([
          `<b>流れ</b>：向かい合う組がない → 垂線で直角三角形をつくる → 高さと残りの部分を三平方の定理でつなぐ → ${T('\\sin^2 A + \\cos^2 A = 1')} で整理．`,
          `<b>三平方の定理の拡張</b>：∠A = 90° なら ${T('a^2 = b^2 + c^2')}．${T('-2bc\\cos A')} が直角からのずれを直す．`,
          `<b>鈍角でも成り立つ</b>のは，${T('\\cos(180^\\circ - \\theta) = -\\cos\\theta')}（三角比の拡張）のおかげ．座標で考えれば場合分けもいらない．`,
          `<b>なぜ「余弦」定理？</b>　cos を「余弦」（余角の正弦）とよぶから．${T('0^\\circ \\leqq \\theta \\leqq 90^\\circ')} のとき ${T('\\cos\\theta = \\sin(90^\\circ - \\theta)')}（余角の公式）．英語の cosine も「余角（<b>co</b>mplement）の <b>sine</b>」を縮めた語に由来するといわれる．`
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
      const baseTri = (id, P, info) => {
        const svg = $(id + '-svg');
        bindDrag(svg, p => nearest(P, ['B', 'C'], p), (k, p) => {
          if (moveBase(P, k, p)) { svg.innerHTML = figBase(P); $(id + '-info').innerHTML = info(); }
        });
      };
      const freeTri = (id, P, H, fig, info) => {
        const svg = $(id + '-svg');
        bindDrag(svg, p => nearest(P, ['A', 'B', 'C'], p), (k, p) => {
          if (tryMove(P, k, p, H)) { svg.innerHTML = fig(); $(id + '-info').innerHTML = info(); }
        });
      };

      if (index === 1) {
        chooser('cs2-btns', k => { st.from2 = k; $('cs2-svg').innerHTML = fig2(k); $('cs2-info').innerHTML = info2(k); });
      } else if (index === 2) {
        baseTri('cs3', st.p3, info3);
      } else if (index === 3) {
        baseTri('cs4', st.p4, info4);
      } else if (index === 4) {
        const svg = $('cs5-svg');
        const redraw = () => { svg.innerHTML = fig5(); $('cs5-info').innerHTML = info5(); };
        bindDrag(svg, p => { const q = pts5(); return nearest(q, ['B', 'C'], p); }, (k, p) => {
          const P = Object.assign({}, st.p5);
          if (k === 'B') {
            P.c = Math.max(UNIT, Math.min(W - 16 - O5[0], p[0] - O5[0]));
          } else {
            const x = Math.max(16, Math.min(W - 16, p[0])) - O5[0], y = O5[1] - Math.max(16, Math.min(O5[1] - 16, p[1]));
            const b = Math.hypot(x, y), A = Math.atan2(y, x) / RAD;
            if (b < UNIT || A < 8 || A > 172) return;
            P.b = b; P.A = Math.round(A);
          }
          if (coord(P.b, P.c, P.A).a < UNIT) return; // 辺 a がつぶれないように
          st.p5 = P;
          redraw();
        });
      } else if (index === 5) {
        const sl = $('cs6a');
        sl.addEventListener('input', () => {
          let v = parseInt(sl.value, 10);
          if (Math.abs(v - 90) <= 2) v = 90; // 直角に吸いつく
          st.A6 = v; $('cs6a-v').textContent = v;
          $('cs6-svg').innerHTML = fig6(); $('cs6-info').innerHTML = info6();
        });
      } else if (index === 6) {
        freeTri('cs7', st.p7, H7, fig7, info7);
        chooser('cs7-btns', k => { st.x7 = k; $('cs7-svg').innerHTML = fig7(); $('cs7-info').innerHTML = info7(); });
      } else if (index === 7) {
        freeTri('cs8', st.p8, H8, fig8, info8);
        const cc = $('cs8-circ');
        cc.addEventListener('change', () => { st.circ8 = cc.checked; $('cs8-svg').innerHTML = fig8(); });
      } else if (index === 8) {
        chooser('cs9-btns', k => { st.case9 = k; $('cs9-svg').innerHTML = fig9(); $('cs9-info').innerHTML = info9(); });
      }
    }

    return { title: '余弦定理（なぜ成り立つのか）', slides, mount, advance };
  }

  api.create = create;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TrianCosine = api;
})(typeof window !== 'undefined' ? window : this);
