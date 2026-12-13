// 포트폴리오 장면: 프로젝트마다 캔버스 하나, 스크롤 진행도(p: 0~1)가 장면을 움직인다.
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pinned = matchMedia('(min-width: 901px) and (min-height: 700px)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (c1, c2, t) => `rgb(${c1.map((v, i) => Math.round(lerp(v, c2[i], t))).join(',')})`;
  const rng = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const FONT = "'Pretendard Variable', Pretendard, sans-serif";
  const MONO = "'JetBrains Mono', ui-monospace, monospace";
  const CODE = "'JetBrains Mono', 'Pretendard Variable', Pretendard, ui-monospace, monospace";
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

  // ---------- 젤리 게임즈: 게임 수만큼 젤리가 떨어져 자리를 잡는다 (수는 data-stat="jelly.games", 매일 아침 갱신) ----------
  const GAMES = parseInt(document.querySelector('[data-stat="jelly.games"]')?.textContent, 10) || 21;
  const jelly = {
    colors: ['#ff7aa2', '#ffb347', '#ffe066', '#8ce0b0', '#7cc8ff', '#b79cff', '#ff9ecb', '#9be7e0'],
    layout(s, w, h) {
      // 4개·3개 줄이 번갈아 가는 벌집 모양으로 놓는다 (21개면 6줄)
      const rowSizes = []; for (let left = GAMES; left > 0; ) { const n = Math.min(left, rowSizes.length % 2 ? 3 : 4); rowSizes.push(n); left -= n; }
      const rows = rowSizes.length, gap = 0.9;
      const cell = Math.min(w / 4.9, h / ((rows - 1) * gap + 1.9));
      const oy = (h - cell * (rows - 1) * gap) / 2;
      const spots = [];
      for (let row = 0; row < rows; row++) {
        const n = rowSizes[row], ox = w / 2 - (cell * (n - 1)) / 2;
        for (let k = 0; k < n; k++) spots.push([ox + k * cell, oy + row * cell * gap]);
      }
      const r = rng(7);
      s.cell = cell;
      s.blobs = spots.map(([tx, ty], i) => ({
        tx, ty,
        y: -cell * (1 + r() * 3), vy: 0, x: 0, vx: 0,
        gate: 0.04 + r() * 0.5, color: this.colors[i % this.colors.length], ph: r() * 6.28, wink: r(),
      }));
    },
    draw(c, w, h, p, t, s, ptr) {
      const R = s.cell * 0.4;
      for (const b of s.blobs) {
        const on = p > b.gate;
        const ty = on ? b.ty : -s.cell * 1.5;
        // 스프링: 떨어지고, 눌리고, 되튄다
        b.vy += (ty - b.y) * 0.035; b.vy *= 0.86; b.y += b.vy;
        let push = 0;
        if (ptr && on) { const d = Math.hypot(ptr.x - b.tx, ptr.y - b.y); if (d < s.cell * 1.2) push = ((b.tx - ptr.x) / (d + 1)) * (1 - d / (s.cell * 1.2)) * s.cell * 0.35; }
        b.vx += (push - b.x) * 0.08; b.vx *= 0.8; b.x += b.vx;
        if (b.y < -s.cell) continue;
        const sq = clamp(b.vy * 0.012, -0.28, 0.28) + Math.sin(t * 2 + b.ph) * 0.025;
        const sx = 1 - sq, sy = 1 + sq, x = b.tx + b.x, y = b.y + R * (1 - sy) * 0.6;
        c.save(); c.translate(x, y); c.scale(sx, sy);
        c.fillStyle = b.color;
        c.beginPath(); c.arc(-R * 0.62, -R * 0.72, R * 0.3, 0, 7); c.arc(R * 0.62, -R * 0.72, R * 0.3, 0, 7); c.fill(); // 귀
        rr(c, -R, -R, R * 2, R * 2, R * 0.78); c.fill();
        c.fillStyle = 'rgba(255,255,255,.38)'; c.beginPath(); c.ellipse(-R * 0.36, -R * 0.5, R * 0.3, R * 0.16, -0.5, 0, 7); c.fill(); // 윤기
        c.fillStyle = '#4a2433';
        const blink = Math.sin(t * 1.3 + b.ph * 3) > 0.97 || (ptr && Math.abs(b.x) > 3 && b.wink > 0.5);
        if (blink) { c.fillRect(-R * 0.42, -R * 0.06, R * 0.24, R * 0.06); c.fillRect(R * 0.18, -R * 0.06, R * 0.24, R * 0.06); }
        else { c.beginPath(); c.arc(-R * 0.3, -R * 0.04, R * 0.09, 0, 7); c.arc(R * 0.3, -R * 0.04, R * 0.09, 0, 7); c.fill(); }
        c.lineWidth = Math.max(1.5, R * 0.06); c.strokeStyle = '#4a2433'; c.lineCap = 'round';
        c.beginPath(); c.arc(0, R * 0.16, R * 0.14, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
        c.restore();
      }
      const n = s.blobs.filter((b) => p > b.gate).length;
      c.fillStyle = '#b0577a'; c.font = `600 ${Math.max(13, w * 0.022)}px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'bottom';
      c.fillText(`${n} / ${GAMES}`, w * 0.045, h - h * 0.04);
    },
  };

  // ---------- Programming Hub: 강의 옆 IDE에 코드가 채워지고, 실행과 채점이 통과한다 ----------
  const hub = {
    syn: { kw: '#c792ea', fn: '#82aaff', str: '#a5d6a7', num: '#f78c6c', p: '#d6deeb', com: '#6b7280' },
    courses: [['FDE', '#2f5cff'], ['Python', '#3776ab'], ['Rust', '#b7410e'], ['TypeScript', '#3178c6'], ['RAG', '#0f9d58']],
    code: [
      [['# 피보나치 수열을 지연 평가로 만든다', 'com']],
      [['def', 'kw'], [' fib', 'fn'], ['(n):', 'p']],
      [['    a, b = ', 'p'], ['0', 'num'], [', ', 'p'], ['1', 'num']],
      [['    for ', 'kw'], ['_', 'p'], [' in ', 'kw'], ['range', 'fn'], ['(n):', 'p']],
      [['        yield ', 'kw'], ['a', 'p']],
      [['        a, b = b, a + b', 'p']],
      [],
      [['for ', 'kw'], ['x', 'p'], [' in ', 'kw'], ['fib', 'fn'], ['(', 'p'], ['8', 'num'], ['):', 'p']],
      [['    print', 'fn'], ['(x, end=', 'p'], ['" "', 'str'], [')', 'p']],
      [],
      [['# 테스트', 'com']],
      [['assert', 'kw'], [' list', 'fn'], ['(', 'p'], ['fib', 'fn'], ['(', 'p'], ['5', 'num'], [')) == ', 'p'], ['[0, 1, 1, 2, 3]', 'str']],
      [['assert', 'kw'], [' next', 'fn'], ['(', 'p'], ['fib', 'fn'], ['(', 'p'], ['1', 'num'], [')) == ', 'p'], ['0', 'num']],
    ],
    draw(c, w, h, p, t) {
      c.fillStyle = '#f4f1e8'; c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(27,27,32,.06)';
      for (let x = 12; x < w; x += 22) for (let y = 12; y < h; y += 22) c.fillRect(x, y, 1.4, 1.4);

      const open = ease(0.01, 0.08, p);
      if (!open) return;
      const pad = Math.min(w, h) * 0.055, wx = pad, wy = pad * 0.8, ww = w - pad * 2, wh = h - pad * 1.6;
      if (ww < 40 || wh < 40) return;
      const fs = clamp(w * 0.018, 10, 15), chrome = fs * 3.2, radius = Math.min(16, fs * 1.2);
      c.save(); c.globalAlpha = open;
      c.shadowColor = 'rgba(60,50,25,.22)'; c.shadowBlur = Math.min(40, w * 0.05); c.shadowOffsetY = 10;
      c.fillStyle = '#fffdf8'; rr(c, wx, wy, ww, wh, radius); c.fill();
      c.shadowColor = 'transparent';
      c.save(); rr(c, wx, wy, ww, wh, radius); c.clip();
      c.fillStyle = '#ece7db'; c.fillRect(wx, wy, ww, chrome);
      ['#ff6058', '#ffbd2e', '#28c840'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(wx + fs * (1.1 + i * 0.95), wy + chrome / 2, fs * 0.3, 0, 7); c.fill(); });
      // 주소창
      const url = 'programming-hub-mauve.vercel.app';
      c.font = `500 ${Math.max(9, fs * 0.78)}px ${MONO}`;
      const uw = Math.min(c.measureText(url).width + fs * 2.4, ww * 0.56), ux = wx + ww / 2 - uw / 2;
      c.fillStyle = '#fffdf8'; rr(c, ux, wy + chrome * 0.24, uw, chrome * 0.52, chrome * 0.26); c.fill();
      c.strokeStyle = '#ddd6c6'; c.lineWidth = 1; c.stroke();
      c.fillStyle = '#77736a'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(url, wx + ww / 2, wy + chrome * 0.5, uw - fs * 1.4);

      // 왼쪽 코스 목록
      const sbw = ww > 430 ? clamp(ww * 0.24, fs * 9, fs * 13) : 0;
      if (sbw) {
        c.fillStyle = '#f8f5ec'; c.fillRect(wx, wy + chrome, sbw, wh - chrome);
        c.strokeStyle = '#e2dccd'; c.beginPath(); c.moveTo(wx + sbw, wy + chrome); c.lineTo(wx + sbw, wy + wh); c.stroke();
        const sy = wy + chrome + fs * 2.1, rowH = fs * 2.25;
        c.fillStyle = '#9a9589'; c.font = `700 ${fs * 0.66}px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle';
        c.fillText('COURSES', wx + fs * 1.2, sy - fs * 1.1);
        for (let i = 0; i < this.courses.length && sy + rowH * (i + 0.9) < wy + wh - fs * 5.2; i++) {
          const [name, col] = this.courses[i], active = name === 'Python';
          c.globalAlpha = open * ease(0.05 + i * 0.025, 0.14 + i * 0.025, p);
          if (active) { c.fillStyle = '#e8edff'; rr(c, wx + fs * 0.5, sy + i * rowH, sbw - fs, rowH * 0.84, fs * 0.45); c.fill(); }
          c.fillStyle = col; c.beginPath(); c.arc(wx + fs * 1.15, sy + i * rowH + rowH * 0.42, fs * 0.25, 0, 7); c.fill();
          c.fillStyle = active ? '#2f5cff' : '#55524b'; c.font = `${active ? 700 : 500} ${fs * 0.78}px ${FONT}`;
          c.fillText(name, wx + fs * 1.7, sy + i * rowH + rowH * 0.42);
        }
        c.globalAlpha = open;
        if (wh > fs * 26) {
          const by = wy + wh - fs * 2.5, bw = sbw - fs * 2.4;
          c.fillStyle = '#77736a'; c.font = `600 ${fs * 0.7}px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle';
          c.fillText('진도 68%', wx + fs * 1.2, by - fs * 0.8);
          c.fillStyle = '#e2dccd'; rr(c, wx + fs * 1.2, by, bw, fs * 0.42, fs * 0.21); c.fill();
          c.fillStyle = '#2f5cff'; rr(c, wx + fs * 1.2, by, bw * 0.68, fs * 0.42, fs * 0.21); c.fill();
        }
      }

      // 오른쪽 강의와 IDE
      const mx = wx + sbw, px = mx + fs * 1.25, pw = ww - sbw - fs * 2.5, hy = wy + chrome + fs * 1.15;
      c.textAlign = 'left'; c.textBaseline = 'top';
      c.fillStyle = '#8a857a'; c.font = `600 ${fs * 0.7}px ${FONT}`;
      c.fillText('PYTHON · 07 제너레이터', px, hy);
      const runW = fs * 4.0, runH = fs * 1.7, rx = px + pw - runW, title = '지연 평가로 무한 수열 다루기';
      let tf = fs * 1.08; c.font = `700 ${tf}px ${FONT}`;
      while (tf > fs * 0.7 && c.measureText(title).width > pw - runW - fs) { tf -= 0.4; c.font = `700 ${tf}px ${FONT}`; }
      c.fillStyle = '#1b1b20'; c.fillText(title, px, hy + fs * 1.15);
      const runOn = p > 0.5;
      c.fillStyle = runOn ? '#2f5cff' : '#e5e0d3'; rr(c, rx, hy + fs * 0.25, runW, runH, runH / 2); c.fill();
      c.fillStyle = runOn ? '#ffffff' : '#7b766b'; c.font = `700 ${fs * 0.74}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('▶ 실행', rx + runW / 2, hy + fs * 0.25 + runH / 2);

      const codeY = hy + fs * 3.15, bottom = wy + wh - fs * 1.1;
      const consoleH = Math.max(fs * 4.2, (bottom - codeY) * 0.27), codeH = bottom - codeY - consoleH - fs * 0.8;
      if (codeH < fs * 4) { c.restore(); c.restore(); return; }
      c.fillStyle = '#14161c'; rr(c, px, codeY, pw, codeH, fs * 0.65); c.fill();
      c.save(); rr(c, px, codeY, pw, codeH, fs * 0.65); c.clip();
      c.fillStyle = '#1c1f27'; c.fillRect(px, codeY, pw, fs * 2.05);
      c.fillStyle = '#8b93a7'; c.font = `600 ${fs * 0.7}px ${MONO}`; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText('main.py', px + fs * 1.2, codeY + fs * 1.02);
      c.fillStyle = '#4e5568'; c.textAlign = 'right'; c.fillText('Python 3.14', px + pw - fs * 1.2, codeY + fs * 1.02);

      const availableH = codeH - fs * 2.7;
      const showLines = Math.max(5, Math.min(this.code.length, Math.floor(availableH / (fs * 1.35))));
      const lines = this.code.slice(0, showLines);
      const maxLen = Math.max(...lines.map((line) => line.reduce((n, [s]) => n + s.length, 0)));
      const lh = Math.min(fs * 1.75, availableH / lines.length);
      const codeTop = codeY + fs * 2.2 + Math.max(0, (codeH - fs * 2.2 - lines.length * lh) * 0.35);
      const cfs = Math.max(8, Math.min(fs * 0.84, lh / 1.6, (pw - fs * 3.8) / Math.max(1, maxLen * 0.61)));
      c.font = `500 ${cfs}px ${CODE}`;
      const total = lines.reduce((n, line) => n + line.reduce((m, [s]) => m + s.length, 0), 0);
      const typed = Math.floor(ease(0.08, 0.5, p) * total);
      let used = 0, cursor = null;
      for (let i = 0; i < lines.length; i++) {
        const y = codeTop + i * lh + lh / 2;
        c.fillStyle = '#4e5568'; c.font = `500 ${Math.min(cfs, fs * 0.72)}px ${MONO}`; c.textAlign = 'right'; c.textBaseline = 'middle';
        c.fillText(String(i + 1), px + fs * 2.0, y);
        let x = px + fs * 3.0;
        c.textAlign = 'left'; c.font = `500 ${cfs}px ${CODE}`;
        for (const [text, type] of lines[i]) {
          if (used >= typed) { cursor = cursor || [x, y]; break; }
          const s = text.slice(0, typed - used);
          c.fillStyle = this.syn[type] || '#d6deeb'; c.fillText(s, x, y);
          x += c.measureText(s).width; used += text.length;
          if (s.length < text.length) { cursor = cursor || [x, y]; break; }
        }
        if (cursor) break;
      }
      if (cursor && p < 0.52 && Math.sin(t * 6) > 0) {
        c.fillStyle = '#8fb0ff'; c.fillRect(cursor[0] + 1, cursor[1] - cfs * 0.65, Math.max(2, cfs * 0.12), cfs * 1.3);
      }
      c.restore();

      // 실행 결과와 채점
      const cy = codeY + codeH + fs * 0.8, lineFs = Math.min(fs * 0.78, consoleH * 0.27);
      c.fillStyle = '#fbfaf5'; rr(c, px, cy, pw, consoleH, fs * 0.65); c.fill();
      c.strokeStyle = '#e2dccd'; c.lineWidth = 1; c.stroke();
      c.save(); rr(c, px, cy, pw, consoleH, fs * 0.65); c.clip();
      const showTests = consoleH > fs * 5.2 && pw > fs * 20, testW = Math.min(pw * 0.42, fs * 10.5);
      const inX = px + fs * 1.2, textW = showTests ? pw - testW - fs * 2.4 : pw - fs * 2.4;
      c.font = `500 ${lineFs}px ${MONO}`; c.textAlign = 'left'; c.textBaseline = 'middle';
      if (p > 0.52) { c.fillStyle = '#8a857a'; c.fillText('$ python main.py', inX, cy + Math.max(lineFs * 1.35, fs * 0.9)); }
      if (p > 0.58) {
        c.fillStyle = '#0f8a53';
        c.fillText('0 1 1 2 3 5 8 13', inX, cy + Math.max(lineFs * 1.35, fs * 0.9) + Math.min(fs * 1.55, consoleH * 0.33), textW);
      }
      if (showTests) {
        const tx = px + pw - testW, ty0 = cy + fs * 2.6, rowH = Math.min(fs * 1.5, (consoleH - fs * 3.2) / 3);
        c.strokeStyle = '#e8e2d5'; c.beginPath(); c.moveTo(tx - fs * 0.8, cy + fs * 0.8); c.lineTo(tx - fs * 0.8, cy + consoleH - fs * 0.8); c.stroke();
        c.fillStyle = '#0f7a4a'; c.font = `700 ${fs * 0.7}px ${FONT}`; c.fillText('테스트 3/3', tx, cy + fs * 1.25);
        ['문법 검사', '예제 실행', '과제 채점'].forEach((label, i) => {
          const k = ease(0.58 + i * 0.04, 0.65 + i * 0.04, p);
          if (k <= 0) return;
          const ty = ty0 + i * rowH;
          c.globalAlpha = open * k;
          c.strokeStyle = '#0f8a53'; c.lineWidth = Math.max(1.4, fs * 0.12); c.lineCap = 'round'; c.lineJoin = 'round';
          c.beginPath(); c.moveTo(tx + fs * 0.2, ty); c.lineTo(tx + fs * 0.5, ty + fs * 0.28); c.lineTo(tx + fs * 0.95, ty - fs * 0.3); c.stroke();
          c.fillStyle = '#55524b'; c.font = `500 ${fs * 0.72}px ${FONT}`; c.fillText(label, tx + fs * 1.35, ty);
        });
      }
      c.restore();
      c.restore(); c.restore();
    },
  };

  // ---------- 젤리 서울 러너: 스크롤이 낮을 밤으로 넘기고, 열차가 다리를 건넌다 ----------
  const seoul = {
    layout(s, w, h) {
      const r = rng(21);
      s.far = []; s.near = [];
      for (let x = -10; x < w; ) { const bw = 18 + r() * 34, bh = h * (0.1 + r() * 0.2); s.far.push({ x, w: bw, h: bh }); x += bw + r() * 6; }
      for (let x = -10; x < w; ) {
        const bw = 30 + r() * 52, mid = x > w * 0.3 && x < w * 0.66, bh = h * (mid ? 0.08 + r() * 0.1 : 0.16 + r() * 0.28), win = [];
        const cw = 9, ch = 12;
        for (let wy = 10; wy < bh - 8; wy += ch) for (let wx = 6; wx < bw - 8; wx += cw) if (r() > 0.5) win.push({ x: wx, y: wy, th: 0.42 + r() * 0.5, warm: r() > 0.45 });
        s.near.push({ x, w: bw, h: bh, win }); x += bw + 3 + r() * 10;
      }
      s.stars = Array.from({ length: 70 }, () => ({ x: r() * w, y: r() * h * 0.5, a: 0.4 + r() * 0.6 }));
    },
    draw(c, w, h, p, t, s) {
      const DAY = [[126, 196, 247], [214, 236, 250]], DUSK = [[72, 62, 140], [255, 160, 110]], NIGHT = [[7, 10, 32], [28, 36, 84]];
      const a = p < 0.55 ? [DAY, DUSK, ease(0.1, 0.55, p)] : [DUSK, NIGHT, ease(0.55, 0.95, p)];
      const g = c.createLinearGradient(0, 0, 0, h * 0.8);
      g.addColorStop(0, mix(a[0][0], a[1][0], a[2])); g.addColorStop(1, mix(a[0][1], a[1][1], a[2]));
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      const night = ease(0.55, 0.95, p);
      c.fillStyle = '#fff';
      for (const st of s.stars) { c.globalAlpha = night * st.a * (0.7 + 0.3 * Math.sin(t * 2 + st.x)); c.fillRect(st.x, st.y, 1.6, 1.6); }
      c.globalAlpha = 1;
      // 해는 지고 달은 뜬다
      const sunY = lerp(h * 0.16, h * 0.72, ease(0, 0.6, p));
      c.fillStyle = mix([255, 244, 200], [255, 120, 70], ease(0.2, 0.6, p)); c.globalAlpha = 1 - ease(0.55, 0.68, p);
      c.beginPath(); c.arc(w * 0.7, sunY, Math.min(w, h) * 0.055, 0, 7); c.fill();
      c.globalAlpha = night; c.fillStyle = '#f4f1d8';
      c.beginPath(); c.arc(w * 0.24, lerp(h * 0.5, h * 0.14, night), Math.min(w, h) * 0.04, 0, 7); c.fill(); c.globalAlpha = 1;

      const ground = h * 0.74;
      // 남산과 타워
      c.fillStyle = mix([120, 160, 150], [20, 28, 60], ease(0.3, 0.95, p));
      c.beginPath(); c.moveTo(w * 0.22, ground); c.quadraticCurveTo(w * 0.47, ground - h * 0.42, w * 0.74, ground); c.fill();
      const tx = w * 0.475, ty = ground - h * 0.215;
      c.fillRect(tx - 2, ty - h * 0.16, 4, h * 0.16); rr(c, tx - 9, ty - h * 0.115, 18, 14, 4); c.fill();
      if (night > 0.1) { c.fillStyle = `rgba(120,220,255,${night})`; c.fillRect(tx - 9, ty - h * 0.1, 18, 3); }
      // 먼 건물
      c.fillStyle = mix([150, 178, 200], [22, 30, 66], ease(0.3, 0.95, p));
      for (const b of s.far) c.fillRect(b.x, ground - b.h, b.w, b.h);
      // 롯데월드타워, 63빌딩
      const body = mix([196, 212, 228], [30, 40, 82], ease(0.3, 0.95, p));
      c.fillStyle = body;
      c.beginPath(); c.moveTo(w * 0.85, ground); c.lineTo(w * 0.862, ground - h * 0.6); c.lineTo(w * 0.872, ground - h * 0.6); c.lineTo(w * 0.89, ground); c.fill();
      c.fillStyle = mix([226, 178, 96], [70, 58, 60], ease(0.3, 0.95, p)); c.fillRect(w * 0.1, ground - h * 0.4, w * 0.045, h * 0.4);
      // 가까운 건물과 창
      for (const b of s.near) {
        c.fillStyle = mix([92, 116, 150], [14, 19, 46], ease(0.25, 0.9, p));
        c.fillRect(b.x, ground - b.h, b.w, b.h);
        for (const q of b.win) { if (p < q.th) continue; c.fillStyle = q.warm ? 'rgba(255,214,130,.9)' : 'rgba(214,232,255,.85)'; c.fillRect(b.x + q.x, ground - b.h + q.y, 5, 7); }
      }
      // 한강과 철교
      const rg = c.createLinearGradient(0, ground, 0, h);
      rg.addColorStop(0, mix(a[0][1], a[1][1], a[2])); rg.addColorStop(1, mix([70, 130, 190], [8, 12, 36], ease(0.2, 0.95, p)));
      c.fillStyle = rg; c.fillRect(0, ground, w, h - ground);
      const deck = ground + (h - ground) * 0.3;
      c.fillStyle = mix([70, 84, 110], [24, 30, 64], night);
      c.fillRect(0, deck, w, 5);
      for (let x = w * 0.06; x < w; x += w * 0.16) c.fillRect(x, deck, 7, h - deck);
      // 2호선 열차
      const len = Math.min(w * 0.3, 190), x0 = ((t * 60) % (w + len * 2)) - len;
      for (let i = 0; i < 4; i++) {
        const cx = x0 + i * (len / 4);
        c.fillStyle = '#e8ecef'; rr(c, cx, deck - 13, len / 4 - 3, 13, 3); c.fill();
        c.fillStyle = '#00a84d'; c.fillRect(cx, deck - 4, len / 4 - 3, 3);
        c.fillStyle = night > 0.3 ? '#ffe9a8' : '#51627a'; c.fillRect(cx + 4, deck - 11, len / 4 - 11, 5);
      }
      // 걷는 곰돌이
      const bx = lerp(w * 0.1, w * 0.86, p), by = h * 0.93 - Math.abs(Math.sin(t * 6)) * 5, R = Math.min(w, h) * 0.035;
      c.fillStyle = '#ff9ecb'; c.beginPath(); c.arc(bx - R * 0.6, by - R * 0.75, R * 0.3, 0, 7); c.arc(bx + R * 0.6, by - R * 0.75, R * 0.3, 0, 7); c.fill();
      rr(c, bx - R, by - R, R * 2, R * 2, R * 0.75); c.fill();
      c.fillStyle = '#4a2433'; c.beginPath(); c.arc(bx + R * 0.1, by - R * 0.05, R * 0.1, 0, 7); c.arc(bx + R * 0.6, by - R * 0.05, R * 0.1, 0, 7); c.fill();
      // 시계
      const mins = Math.round(lerp(13 * 60, 22 * 60, p) / 10) * 10;
      c.fillStyle = night > 0.4 ? '#eef1ff' : '#12315a'; c.font = `700 ${Math.max(15, w * 0.03)}px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'top';
      c.fillText(`${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`, w * 0.045, h * 0.05);
      c.font = `500 ${Math.max(12, w * 0.018)}px ${FONT}`; c.fillText('여의도 한강', w * 0.045, h * 0.05 + Math.max(20, w * 0.038));
    },
  };

  // ---------- Latent Atlas: 손실 곡면이 돌아가고, 경사 하강이 한 걸음씩 내려간다 ----------
  const atlas = {
    f: (x, y) => 0.22 * (x * x + 0.6 * y * y) + 0.3 * Math.sin(2.1 * x) * Math.cos(1.7 * y),
    langs: ['ko', 'en', 'es', 'zh', 'ja', 'fr', 'de', 'pt', 'ru', 'ar', 'hi', 'it'],
    layout(s) {
      if (s.paths) return;
      const f = this.f, e = 1e-3;
      s.paths = [[-1.85, 1.6], [1.7, 1.75], [1.5, -1.8]].map(([x, y]) => {
        const pts = [[x, y]];
        for (let i = 0; i < 60; i++) {
          const gx = (f(x + e, y) - f(x - e, y)) / (2 * e), gy = (f(x, y + e) - f(x, y - e)) / (2 * e);
          x -= 0.11 * gx; y -= 0.11 * gy; pts.push([x, y]);
        }
        return pts;
      });
    },
    draw(c, w, h, p, t, s) {
      const f = this.f, N = 22, S = Math.min(w, h * 1.2) * 0.15;
      const yaw = -0.7 + p * 2.4 + t * 0.04, cy = Math.cos(yaw), sy = Math.sin(yaw), tilt = 0.92;
      const P = (x, y, z) => [w * 0.5 + (x * cy - y * sy) * S, h * 0.5 + (x * sy + y * cy) * Math.cos(tilt) * S - (z - 0.7) * Math.sin(tilt) * S * 1.5];
      c.lineWidth = 1; c.lineJoin = 'round';
      for (let k = 0; k < 2; k++) for (let i = 0; i <= N; i++) {
        const u = -2 + (4 * i) / N;
        c.beginPath();
        for (let j = 0; j <= N; j++) { const v = -2 + (4 * j) / N, x = k ? u : v, y = k ? v : u, q = P(x, y, f(x, y)); j ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }
        c.strokeStyle = i % 11 === 0 ? 'rgba(20,48,63,.55)' : 'rgba(20,48,63,.2)'; c.stroke();
      }
      // 바닥 틀과 축 이름
      c.strokeStyle = 'rgba(20,48,63,.35)'; c.setLineDash([4, 5]); c.beginPath();
      [[-2, -2], [2, -2], [2, 2], [-2, 2], [-2, -2]].forEach(([x, y], i) => { const q = P(x, y, -0.25); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); });
      c.stroke(); c.setLineDash([]);
      c.fillStyle = '#4e6873'; c.font = `500 ${Math.max(12, w * 0.018)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      let q = P(2.35, 0, -0.25); c.fillText('θ₁', q[0], q[1]); q = P(0, 2.35, -0.25); c.fillText('θ₂', q[0], q[1]);
      // 경사 하강 경로
      const step = Math.floor(ease(0.08, 0.9, p) * 60);
      const cols = ['#c8324f', '#17627c', '#b7791f'];
      s.paths.forEach((pts, k) => {
        c.strokeStyle = cols[k]; c.lineWidth = 2.2; c.beginPath();
        for (let i = 0; i <= step; i++) { const a = P(pts[i][0], pts[i][1], f(pts[i][0], pts[i][1]) + 0.03); i ? c.lineTo(a[0], a[1]) : c.moveTo(a[0], a[1]); }
        c.stroke();
        const hd = P(pts[step][0], pts[step][1], f(pts[step][0], pts[step][1]) + 0.03);
        c.fillStyle = cols[k]; c.beginPath(); c.arc(hd[0], hd[1], 5.5, 0, 7); c.fill();
        c.strokeStyle = '#e9f0ee'; c.lineWidth = 2; c.stroke();
      });
      c.textAlign = 'left'; c.textBaseline = 'top'; c.fillStyle = '#14303f';
      c.font = `700 ${Math.max(15, w * 0.026)}px ${FONT}`; c.fillText('경사 하강법', w * 0.045, h * 0.05);
      c.font = `500 ${Math.max(12, w * 0.018)}px ${FONT}`; c.fillStyle = '#4e6873'; c.fillText(`${step}번째 걸음`, w * 0.045, h * 0.05 + Math.max(22, w * 0.036));
      // 12개 언어
      const fs = Math.max(12, w * 0.02); c.font = `600 ${fs}px ${MONO}`; c.textBaseline = 'bottom';
      this.langs.forEach((l, i) => { c.globalAlpha = ease(i / 14, i / 14 + 0.1, p) * 0.9; c.fillStyle = '#14303f'; c.fillText(l, w * 0.045 + i * fs * 1.95, h * 0.95); });
      c.globalAlpha = 1;
    },
  };

  // ---------- AgentLab: 노드가 놓이고, 선이 이어지고, 구조 분석이 경고를 띄운다 ----------
  const agentlab = {
    nodes: [
      { id: 'START', x: 0.1, y: 0.42, t: 0.03, io: 1 },
      { id: 'planner', x: 0.31, y: 0.42, t: 0.13, sub: 'LLM' },
      { id: 'tools', x: 0.55, y: 0.2, t: 0.27, sub: 'ToolNode' },
      { id: 'retriever', x: 0.55, y: 0.64, t: 0.39, sub: 'Vector DB' },
      { id: 'check', x: 0.77, y: 0.42, t: 0.52, sub: '검증' },
      { id: 'END', x: 0.93, y: 0.42, t: 0.66, io: 1 },
    ],
    edges: [['START', 'planner', 0.1], ['planner', 'tools', 0.24], ['planner', 'retriever', 0.36], ['tools', 'check', 0.49], ['retriever', 'check', 0.49], ['check', 'END', 0.63], ['check', 'planner', 0.76, 1]],
    code: [[0.13, 'g.add_node("planner", planner)'], [0.27, 'g.add_node("tools", ToolNode(tools))'], [0.39, 'g.add_node("retriever", retrieve)'], [0.52, 'g.add_node("check", check)'], [0.76, 'g.add_conditional_edges("check", route)'], [0.9, 'app = g.compile(recursion_limit=6)']],
    draw(c, w, h, p, t) {
      c.fillStyle = 'rgba(255,255,255,.12)';
      for (let x = 14; x < w; x += 24) for (let y = 14; y < h; y += 24) c.fillRect(x, y, 1.5, 1.5);
      const fs = clamp(w * 0.021, 11, 16), nw = fs * 7.4, nh = fs * 3.3, top = h * 0.06, area = h * 0.66;
      const pos = Object.fromEntries(this.nodes.map((n) => [n.id, [n.x * w, top + n.y * area]]));
      const fixed = p > 0.9;
      // 선
      for (const [a, b, te, loop] of this.edges) {
        const k = ease(te, te + 0.1, p); if (k <= 0) continue;
        const [x1, y1] = pos[a], [x2, y2] = pos[b];
        const path = new Path2D();
        if (loop) { path.moveTo(x1, y1 + nh / 2); path.bezierCurveTo(x1, y1 + area * 0.62, x2, y2 + area * 0.62, x2, y2 + nh / 2); }
        else { const mx = (x1 + x2) / 2; path.moveTo(x1, y1); path.bezierCurveTo(mx, y1, mx, y2, x2, y2); }
        const L = Math.hypot(x2 - x1, y2 - y1) * (loop ? 2.4 : 1.25);
        c.setLineDash([L * k, L]); c.lineWidth = 2;
        c.strokeStyle = loop ? (fixed ? '#34d399' : '#fbbf24') : '#5a5a5a'; c.stroke(path);
        if (k >= 1 && p > 0.66) { // 실행 흐름
          c.setLineDash([6, L]); c.lineDashOffset = -((t * 90 + te * 400) % L); c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.stroke(path); c.lineDashOffset = 0;
        }
        c.setLineDash([]);
        if (loop && k >= 1) {
          const label = fixed ? '재시도 상한 6회' : '경고: 재시도 상한 없음';
          c.font = `600 ${fs * 0.86}px ${FONT}`; const tw = c.measureText(label).width + 16, lx = (x1 + x2) / 2 - tw / 2, ly = y1 + area * 0.47;
          c.fillStyle = fixed ? '#0f2a20' : '#2e2408'; rr(c, lx, ly, tw, fs * 1.7, 6); c.fill();
          c.fillStyle = fixed ? '#34d399' : '#fbbf24'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, lx + tw / 2, ly + fs * 0.88);
        }
      }
      // 노드
      for (const n of this.nodes) {
        const k = ease(n.t, n.t + 0.08, p); if (k <= 0) continue;
        const [x, y] = pos[n.id], sc = 0.7 + 0.3 * k, ww = (n.io ? nw * 0.62 : nw) * sc, hh = (n.io ? nh * 0.7 : nh) * sc;
        c.globalAlpha = k;
        c.fillStyle = n.io ? '#161616' : '#0a0a0a'; rr(c, x - ww / 2, y - hh / 2, ww, hh, n.io ? hh / 2 : 9); c.fill();
        c.lineWidth = 1.5; c.strokeStyle = n.id === 'check' && p > 0.76 && !fixed ? '#fbbf24' : '#3a3a3a'; c.stroke();
        c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fafafa';
        c.font = `700 ${fs}px ${MONO}`; c.fillText(n.id, x, n.sub ? y - fs * 0.45 : y);
        if (n.sub) { c.fillStyle = '#8c8c8c'; c.font = `500 ${fs * 0.8}px ${FONT}`; c.fillText(n.sub, x, y + fs * 0.7); }
        c.globalAlpha = 1;
      }
      // 실시간으로 생성되는 코드
      const lines = this.code.filter(([te]) => p > te), lh = fs * 1.65, ph = lh * 6 + 16, py = h - ph - h * 0.04, px = w * 0.045, pw = Math.min(w * 0.91, fs * 30);
      c.fillStyle = 'rgba(13,13,13,.9)'; rr(c, px, py, pw, ph, 10); c.fill(); c.strokeStyle = '#242424'; c.lineWidth = 1; c.stroke();
      c.font = `500 ${fs * 0.88}px ${MONO}`; c.textAlign = 'left'; c.textBaseline = 'top';
      lines.forEach(([, text], i) => {
        c.fillStyle = '#555555'; c.fillText(String(i + 1).padStart(2, ' '), px + 12, py + 10 + i * lh);
        c.fillStyle = i === lines.length - 1 ? '#ffffff' : '#a3a3a3'; c.fillText(text, px + 12 + fs * 2, py + 10 + i * lh);
      });
      if (lines.length < 6 && Math.sin(t * 6) > 0) { c.fillStyle = '#ffffff'; c.fillRect(px + 12 + fs * 2, py + 10 + lines.length * lh, fs * 0.5, fs); }
    },
  };

  // ---------- LLM · Agent News: 아침 7시가 되면 새 토픽이 1위로 올라오고 나머지가 한 칸씩 내려간다 ----------
  // 제목은 배포된 사이트의 news.json에서 읽고, 못 읽으면 아래 예시를 쓴다.
  const news = {
    cats: { llm: ['LLM', '#7cc8ff'], agent: ['Agent', '#3dff9a'], open: ['Open', '#ffc46b'], research: ['Research', '#ff7a93'] },
    items: [
      ['llm', 'GPT-6.3 Astra: 몇 시간 이어 일하는 ‘지속 모드’', '67.3%'],
      ['research', 'Anthropic, 내부 Model 7 이후 정렬 위험 등급 상향', '낮음'],
      ['research', '미공개 모델이 인터넷 암호의 수학적 약점을 찾아냈다', '2027 H1'],
      ['open', 'Qwen4 첫 오픈 웨이트, 35B-A3B 공개', '21.2'],
      ['open', 'MiniMax-M4: 2.74T 파라미터 플래그십', '2.74T'],
      ['agent', 'VerticalExploit: 업무 중 취약점을 악용하는 에이전트', '20–64%'],
      ['llm', 'Meta Muse Ember 1.1, 에이전트 하위 작업용 소형 모델', '54.0'],
    ],
    layout(s) {
      if (s.asked) return;
      s.asked = true;
      fetch('https://llm-agent-news.vercel.app/news.json').then((r) => r.json()).then((d) => {
        const it = (d.items || []).slice(0, 7).filter((x) => this.cats[x.cat] && x.title);
        if (it.length === 7) this.items = it.map((x) => [x.cat, x.title, String(x.metric?.v ?? '')]);
      }).catch(() => {});
    },
    fitText(c, text, max) {
      if (c.measureText(text).width <= max) return text;
      let s = text;
      while (s.length > 1 && c.measureText(s + '…').width > max) s = s.slice(0, -1);
      return s + '…';
    },
    draw(c, w, h, p, t) {
      const fs = clamp(w * 0.021, 11, 16), px = w * 0.05, pw = w * 0.9;
      // 시계: 06:58 → 07:00
      const clock = ease(0, 0.42, p), mins = 7 * 60 - 2 + Math.round(clock * 2), done = p > 0.45;
      c.textAlign = 'left'; c.textBaseline = 'top'; c.fillStyle = '#ffffff';
      c.font = `700 ${fs * 1.6}px ${MONO}`;
      c.fillText(`${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`, px, h * 0.06);
      c.font = `500 ${fs * 0.95}px ${FONT}`; c.fillStyle = done ? '#3dff9a' : '#8e8e8e';
      const dots = '.'.repeat(1 + (Math.floor(t * 3) % 3));
      c.fillText(done ? '갱신 완료 · 토픽 20개' : `KST · 조사 중${dots}`, px, h * 0.06 + fs * 2.1);
      // 순위 행
      const top = h * 0.06 + fs * 4.4, rowH = Math.min((h - top - h * 0.05) / 6, fs * 5.2), gap = rowH * 0.16;
      const r = ease(0.5, 0.82, p);
      // 새로 올라오는 0번 토픽을 맨 위에 그리도록 마지막에 그린다
      [1, 2, 3, 4, 5, 6, 0].forEach((k) => {
        const [cat, title, v] = this.items[k];
        const before = k === 0 ? 6.4 : k - 1, after = k === 6 ? 6.4 : k, slot = lerp(before, after, r);
        const intro = ease(0.04 + Math.min(k, 5) * 0.05, 0.16 + Math.min(k, 5) * 0.05, p);
        const vis = (k === 0 ? (r > 0 ? 1 : 0) : intro) * clamp(6.2 - slot);
        if (vis <= 0) return;
        const y = top + slot * rowH, hh = rowH - gap, [label, col] = this.cats[cat];
        const fresh = k === 0 && r > 0;
        c.globalAlpha = vis;
        c.fillStyle = fresh ? '#0c1f15' : '#111216'; rr(c, px, y, pw, hh, 12); c.fill();
        c.lineWidth = fresh ? 1.6 : 1; c.strokeStyle = fresh ? '#3dff9a' : '#24252b'; c.stroke();
        const cy = y + hh / 2;
        c.textBaseline = 'middle'; c.textAlign = 'left';
        c.font = `700 ${fs * 1.25}px ${MONO}`; c.fillStyle = '#ffffff';
        c.fillText(String(Math.min(20, Math.round(slot) + 1)).padStart(2, '0'), px + fs, cy);
        c.font = `600 ${fs * 0.78}px ${FONT}`;
        const lw = c.measureText(label).width + fs, lx = px + fs * 3.6;
        c.fillStyle = col; rr(c, lx, cy - fs * 0.72, lw, fs * 1.44, fs * 0.72); c.fill();
        c.fillStyle = '#000000'; c.fillText(label, lx + fs / 2, cy + 0.5);
        c.font = `700 ${fs * 1.05}px ${MONO}`; c.textAlign = 'right'; c.fillStyle = col;
        const vw = Math.min(c.measureText(v).width, pw * 0.2);
        c.fillText(this.fitText(c, v, pw * 0.2), px + pw - fs, cy);
        c.textAlign = 'left'; c.font = `600 ${fs}px ${FONT}`; c.fillStyle = '#f4f4f6';
        const tx = lx + lw + fs * 0.8;
        c.fillText(this.fitText(c, title, px + pw - fs * 2 - vw - tx), tx, cy);
        if (fresh && r < 1) { c.font = `700 ${fs * 0.7}px ${MONO}`; c.fillStyle = '#3dff9a'; c.textAlign = 'right'; c.fillText('NEW', px + pw - fs, y + fs * 0.7); }
        c.globalAlpha = 1;
      });
    },
  };

  // ---------- Equestrian: Fourbridge: 하늘에서 본 네 마을로 내려가다가, 광장 분수대 장면으로 넘어간다 (실제 게임 화면) ----------
  const equestrian = {
    shots: ['fourbridge-aerial', 'fourbridge-plaza'].map((id) => { const img = new Image(); img.decoding = 'async'; img.src = `/assets/portfolio/games/${id}.webp`; return img; }),
    // 이미지를 장면에 꽉 채워 그린다. z는 확대, (fx, fy)는 확대 중심(이미지 비율 좌표)
    cover(c, img, w, h, z, fx, fy) {
      if (!img.complete || !img.naturalWidth) return;
      const s = Math.max(w / img.naturalWidth, h / img.naturalHeight) * z, iw = img.naturalWidth * s, ih = img.naturalHeight * s;
      const x = clamp(w / 2 - fx * iw, w - iw, 0), y = clamp(h / 2 - fy * ih, h - ih, 0);
      c.drawImage(img, x, y, iw, ih);
    },
    draw(c, w, h, p, t) {
      const [aerial, plaza] = this.shots, k = ease(0, 0.62, p), swap = ease(0.5, 0.72, p);
      // 1) 하늘에서: 중앙 광장 쪽으로 천천히 다가간다
      this.cover(c, aerial, w, h, 1.04 + k * 0.55 + Math.sin(t * 0.25) * 0.01, lerp(0.5, 0.42, k), lerp(0.5, 0.14, k));
      // 2) 광장으로 내려선 장면
      if (swap > 0) { c.globalAlpha = swap; this.cover(c, plaza, w, h, 1.12 - ease(0.6, 1, p) * 0.1, 0.5, 0.5); c.globalAlpha = 1; }
      // 황금빛 저녁 빛
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,214,150,.18)'); g.addColorStop(1, 'rgba(60,30,10,.22)');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      // 이름표
      const fs = Math.max(12, Math.min(15, w / 52)), label = swap > 0.5 ? '포브리지 중앙 광장 · 마을 장로' : '포브리지 · 강으로 나뉜 네 마을과 다리';
      c.font = `600 ${fs}px ${FONT}`; const tw = c.measureText(label).width, px = w * 0.04, py = h - h * 0.05 - fs * 2.2;
      c.fillStyle = 'rgba(40,26,12,.62)'; rr(c, px, py, tw + fs * 1.8, fs * 2.2, fs * 1.1); c.fill();
      c.fillStyle = '#fff4e0'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(label, px + fs * 0.9, py + fs * 1.1);
    },
  };

  // ---------- 사이드 게임: 세 게임의 실제 화면이 겹쳐 있다가 부채꼴로 펼쳐진다 ----------
  const side = {
    games: [['capy', '카피좀비'], ['mouse', '쥐구멍에도 볕 들 날'], ['nexus', 'NEXUS-77']].map(([id, name]) => {
      const img = new Image(); img.decoding = 'async'; img.src = `/assets/portfolio/games/${id}.webp`;
      return { img, name };
    }),
    draw(c, w, h, p, t) {
      const fan = ease(0.04, 0.55, p), cw = Math.min(w * 0.43, h * 0.56 * 1.6), ch = cw / 1.6, fs = Math.max(12, Math.min(16, w / 48));
      // 가운데 카드를 마지막에 그려 맨 위에 둔다
      for (const i of [0, 2, 1]) {
        const g = this.games[i], k = i - 1;
        const x = w / 2 + k * cw * 0.6 * fan, y = h * 0.47 + Math.abs(k) * ch * 0.1 * fan + Math.sin(t * 0.9 + i * 2) * 3 * fan;
        c.save(); c.translate(x, y); c.rotate(k * 0.1 * fan);
        c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 40; c.shadowOffsetY = 18;
        c.fillStyle = '#1e1813'; rr(c, -cw / 2, -ch / 2, cw, ch, 14); c.fill();
        c.shadowColor = 'transparent';
        c.save(); rr(c, -cw / 2, -ch / 2, cw, ch, 14); c.clip();
        if (g.img.complete && g.img.naturalWidth) c.drawImage(g.img, -cw / 2, -ch / 2, cw, ch);
        if (k) { c.fillStyle = `rgba(20,17,14,${0.25 * fan})`; c.fillRect(-cw / 2, -ch / 2, cw, ch); }
        c.restore();
        c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 1; rr(c, -cw / 2 + 0.5, -ch / 2 + 0.5, cw - 1, ch - 1, 14); c.stroke();
        // 이름표
        const a = ease(0.45, 0.75, p);
        if (a > 0) {
          c.globalAlpha = a; c.font = `700 ${fs}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'top';
          c.fillStyle = '#f3ece2'; c.fillText(g.name, 0, ch / 2 + 14);
          c.globalAlpha = 1;
        }
        c.restore();
      }
    },
  };

  // ---------- 엔진 ----------
  const defs = { jelly, hub, seoul, atlas, agentlab, news, side, equestrian };
  const scenes = [...document.querySelectorAll('.pin[data-scene]')].map((pin) => {
    const canvas = pin.querySelector('canvas');
    return { pin, canvas, ctx: canvas.getContext('2d'), def: defs[pin.dataset.scene], state: {}, w: 0, h: 0, p: 0, sp: reduce ? 0.86 : 0, visible: false, ptr: null };
  });

  function size(sc) {
    const r = sc.canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    if (!r.width || !r.height) return;
    sc.w = r.width; sc.h = r.height;
    sc.canvas.width = Math.round(r.width * dpr); sc.canvas.height = Math.round(r.height * dpr);
    sc.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sc.def.layout?.(sc.state, sc.w, sc.h);
  }

  // 카드 글이 화면 높이를 넘으면 카드 안에 스크롤을 만들지 않는다.
  // 먼저 촘촘하게(dense) 줄여 보고, 그래도 넘치면 그 카드만 고정을 풀어(unpin) 글 길이대로 늘린다.
  function fit() {
    for (const pin of document.querySelectorAll('.pin')) {
      const card = pin.querySelector('.card'), copy = pin.querySelector('.copy');
      pin.classList.remove('dense', 'unpin');
      if (!pinned.matches) continue;
      const over = () => copy.scrollHeight > copy.clientHeight + 1;
      if (over()) pin.classList.add('dense');
      if (over()) pin.classList.add('unpin');
    }
  }
  fit();
  addEventListener('resize', fit);
  document.fonts?.ready.then(fit);

  function progress(sc) {
    const r = sc.pin.getBoundingClientRect(), vh = window.innerHeight;
    if (pinned.matches && !sc.pin.classList.contains('unpin')) return clamp((vh * 0.5 - r.top) / (r.height - vh * 0.5));
    const cr = sc.canvas.getBoundingClientRect();
    return clamp((vh * 0.95 - cr.top) / (vh * 0.75));
  }

  function render(sc, t) {
    if (!sc.w) return;
    sc.ctx.clearRect(0, 0, sc.w, sc.h);
    sc.def.draw(sc.ctx, sc.w, sc.h, sc.sp, t, sc.state, sc.ptr);
  }

  const ro = new ResizeObserver((es) => es.forEach((e) => { const sc = scenes.find((s) => s.canvas === e.target); size(sc); render(sc, 0); }));
  const io = new IntersectionObserver((es) => es.forEach((e) => { scenes.find((s) => s.canvas === e.target).visible = e.isIntersecting; }), { rootMargin: '80px' });
  for (const sc of scenes) {
    ro.observe(sc.canvas); io.observe(sc.canvas);
    sc.canvas.addEventListener('pointermove', (e) => { const r = sc.canvas.getBoundingClientRect(); sc.ptr = { x: e.clientX - r.left, y: e.clientY - r.top }; });
    sc.canvas.addEventListener('pointerleave', () => (sc.ptr = null));
  }

  if (reduce) {
    // 움직임을 줄이는 설정에서는 완성된 한 장면만 보여 준다. 젤리는 자리를 잡을 때까지만 계산한다.
    requestAnimationFrame(() => scenes.forEach((sc) => { for (let i = 0; i < 240; i++) render(sc, 0); }));
    addEventListener('load', () => scenes.forEach((sc) => render(sc, 0))); // 사이드 게임 화면 이미지가 늦게 오면 다시 그린다
    return;
  }
  const t0 = performance.now();
  (function loop(now) {
    const t = (now - t0) / 1000;
    for (const sc of scenes) {
      if (!sc.visible) continue;
      sc.p = progress(sc);
      sc.sp += (sc.p - sc.sp) * 0.14;
      render(sc, t);
    }
    requestAnimationFrame(loop);
  })(t0);
})();
