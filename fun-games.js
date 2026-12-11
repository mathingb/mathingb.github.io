// Ten more original games. Uses canvasGame, rand and clamp from more-games.js.

// ---------- Slide Circuit: drifting ----------
GAMES.push({
  id: 'slidecircuit', title: 'Slide Circuit', cat: 'driving', emoji: '🏎️', color: '#c62828',
  howto: 'The car drives itself. ← → steer, hold Space (or touch the bottom) to slide. Long slides on the road score big. Each lap adds 8 seconds.',
  start: canvasGame(a => {
    const { g, W, H } = a, N = 480, ph = rand(0, 6), pts = [];
    for (let i = 0; i < N; i++) { const t = i / N * Math.PI * 2, r = 1 + .22 * Math.sin(2 * t + ph) + .13 * Math.cos(3 * t); pts.push([Math.cos(t) * r * 640, Math.sin(t) * r * 470]); }
    const c = { x: pts[0][0], y: pts[0][1], a: Math.PI / 2, vx: 0, vy: 0 }, skid = [];
    let near = 0, prog = 0, laps = 0, time = 60 * 60, drift = 0, combo = 0, total = 0, off = false, msg = '', mt = 0;
    const score = () => total / 2 + laps * 40;
    return {
      update() {
        if (--time <= 0) return a.end(score());
        let best = 1e9, bi = near; for (let k = -25; k <= 25; k++) { const i = (near + k + N) % N, d = (pts[i][0] - c.x) ** 2 + (pts[i][1] - c.y) ** 2; if (d < best) { best = d; bi = i; } }
        let step = bi - near; if (step > N / 2) step -= N; if (step < -N / 2) step += N; prog += step; near = bi;
        if (prog >= N) { prog -= N; laps++; time += 8 * 60; msg = 'Lap ' + laps + '! +8s'; mt = 90; }
        off = Math.sqrt(best) > 72;
        const fx = Math.cos(c.a), fy = Math.sin(c.a); let vf = c.vx * fx + c.vy * fy, vr = -c.vx * fy + c.vy * fx;
        const hand = a.keys.has(' ') || a.held && a.my > H * .7 && a.mx > W / 3 && a.mx < W * 2 / 3;
        vf = Math.min(off ? 3 : 7.2, vf + (off ? .05 : .13)) * (hand ? .992 : .997); vr *= 1 - (hand ? .025 : .14) * (off ? 2 : 1);
        c.a += ((a.right ? 1 : 0) - (a.left ? 1 : 0)) * .055 * clamp(Math.abs(vf) / 3, 0, 1) * (hand ? 1.25 : 1);
        c.vx = fx * vf - fy * vr; c.vy = fy * vf + fx * vr; c.x += c.vx; c.y += c.vy;
        const slip = Math.abs(vr);
        if (hand && slip > .6 && !off) { combo = Math.min(8, combo + .015); drift += slip * combo; skid.push([c.x - fx * 12, c.y - fy * 12]); if (skid.length > 700) skid.shift(); }
        else if (drift && (slip < .3 || off || !hand)) { if (off) { msg = 'Off the road, slide lost'; mt = 60; } else { total += drift; msg = '+' + Math.round(drift / 2); mt = 60; } drift = 0; combo = 1; }
        if (!combo) combo = 1; mt--; a.score(score() + drift / 2);
      },
      draw() {
        g.fillStyle = '#4caf50'; g.fillRect(0, 0, W, H); g.save(); g.translate(W / 2 - c.x, H / 2 - c.y);
        for (let i = 0; i < 70; i++) { const x = ((i * 397) % 1800) - 900, y = ((i * 263) % 1300) - 650; a.circle(x, y, 14, '#388e3c'); }
        const path = () => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); };
        g.lineJoin = 'round'; path(); g.lineWidth = 158; g.strokeStyle = '#eee'; g.stroke(); g.setLineDash([22, 22]); g.strokeStyle = '#e53935'; g.stroke(); g.setLineDash([]);
        path(); g.lineWidth = 144; g.strokeStyle = '#555b66'; g.stroke(); g.setLineDash([26, 30]); g.lineWidth = 3; g.strokeStyle = '#cfd3da'; g.stroke(); g.setLineDash([]);
        const [sx, sy] = pts[0]; for (let i = 0; i < 8; i++) a.rect(sx - 72 + i * 18, sy - 6 + (i % 2) * 6, 18, 6, i % 2 ? '#111' : '#fff');
        g.fillStyle = 'rgba(20,20,20,.35)'; skid.forEach(([x, y]) => g.fillRect(x - 2, y - 2, 4, 4));
        g.translate(c.x, c.y); g.rotate(c.a); a.rect(-18, -11, 36, 22, '#d32f2f'); a.rect(2, -8, 10, 16, '#90caf9'); a.rect(-16, -9, 6, 18, '#b71c1c'); a.rect(-14, -14, 8, 4, '#111'); a.rect(-14, 10, 8, 4, '#111'); a.rect(8, -14, 8, 4, '#111'); a.rect(8, 10, 8, 4, '#111');
        g.restore();
        a.text('⏱ ' + Math.ceil(time / 60), 14, 22, 18, time < 600 ? '#ffeb3b' : '#fff'); a.text('Lap ' + (laps + 1), W - 14, 22, 18, '#fff', 'right');
        if (drift) a.text(`Sliding ×${combo.toFixed(1)}  ${Math.round(drift / 2)}`, W / 2, 60, 20, '#ffeb3b', 'center');
        if (mt > 0) a.text(msg, W / 2, 95, 20, '#fff', 'center');
      }
    };
  })
});

// ---------- Tunnel Roll: 3D tunnel runner ----------
GAMES.push({
  id: 'tunnelroll', title: 'Tunnel Roll', cat: 'arcade', emoji: '🌈', color: '#00bcd4',
  howto: '← → (or tap the sides) to roll around the tunnel. Space or ↑ to jump. Don’t fall through the holes!',
  start: canvasGame(a => {
    const { g, W, H } = a, N = 12, rows = []; let safe = 0, d = 0, sp = .13, p = 0, jz = 0, jv = 0, fall = 0, hue = rand(0, 360);
    const row = i => {
      while (rows.length <= i) {
        const k = rows.length, hard = Math.min(1, k / 900); safe = (safe + (Math.random() * 3 | 0) - 1 + N) % N;
        const r = Array(N).fill(1);
        if (k > 12) { if (k % 23 === 0 && k > 60) r.fill(0); else for (let c = 0; c < N; c++) { const dc = Math.min((c - safe + N) % N, (safe - c + N) % N); if (dc > 1 && Math.random() < .12 + .45 * hard) r[c] = 0; } }
        rows.push(r);
      } return rows[i];
    };
    const rad = z => 420 / (z + 1.15), CX = W / 2, CY = 190;
    return {
      update() {
        if (fall) { if (++fall > 45) a.end(d / 2); return; }
        sp = Math.min(.34, sp + .00004); d += sp;
        p = (p + ((a.right ? 1 : 0) - (a.left ? 1 : 0)) * .13 + N) % N;
        if (a.up && jz === 0) jv = 5.2; if (jv || jz) { jz += jv; jv -= .55; if (jz <= 0) { jz = 0; jv = 0; } }
        if (jz === 0 && !row(Math.floor(d + 1.6))[Math.floor(p + .5) % N]) fall = 1;
        a.score(d / 2);
      },
      draw() {
        a.rect(0, 0, W, H, '#05030f');
        for (let k = 34; k >= 0; k--) {
          const ri = Math.floor(d) + k, z0 = ri - d, z1 = z0 + 1; if (z1 <= .05) continue; const r = row(ri), R0 = rad(Math.max(z0, .05)), R1 = rad(z1), fade = 1 - k / 36;
          for (let c = 0; c < N; c++) {
            if (!r[c]) continue; const t0 = (c - .5 - p) / N * Math.PI * 2 + Math.PI / 2, t1 = t0 + Math.PI * 2 / N;
            g.fillStyle = `hsla(${(hue + ri * 4 + (c % 2) * 25) % 360},80%,${(c + ri) % 2 ? 52 : 40}%,${fade})`; g.beginPath();
            g.moveTo(CX + Math.cos(t0) * R0, CY + Math.sin(t0) * R0); g.lineTo(CX + Math.cos(t1) * R0, CY + Math.sin(t1) * R0); g.lineTo(CX + Math.cos(t1) * R1, CY + Math.sin(t1) * R1); g.lineTo(CX + Math.cos(t0) * R1, CY + Math.sin(t0) * R1); g.fill();
          }
        }
        const by = CY + rad(1.6) - 16 - jz * 6 + fall * 6, br = 15 * (1 - fall / 60);
        a.circle(CX, CY + rad(1.6) - 2, 14 * (1 - jz / 40) * (fall ? 0 : 1), 'rgba(0,0,0,.35)');
        a.circle(CX, by, br, '#fff'); a.circle(CX - 5, by - 5, br * .35, '#e0f7fa');
        a.text(Math.floor(d) + ' m', W / 2, 26, 18, '#fff', 'center');
      }
    };
  })
});

// ---------- Space Merge: drop-and-merge ----------
GAMES.push({
  id: 'spacemerge', title: 'Space Merge', cat: 'puzzle', emoji: '🪐', color: '#3949ab',
  howto: 'Click (or tap) to drop a planet. Two of the same kind merge into a bigger one. Don’t let the jar overflow past the line!',
  start: canvasGame(a => {
    const { g, W, H } = a, L = 95, R = 385, B = 460, TOP = 125, SZ = [13, 18, 24, 30, 37, 44, 52, 60, 69, 79, 90], CL = ['#ef9a9a', '#ffcc80', '#fff59d', '#a5d6a7', '#80deea', '#90caf9', '#b39ddb', '#f48fb1', '#ffab91', '#ffd54f', '#e1f5fe'];
    let balls = [], next = 0, after = 1, cd = 0, pts = 0, over = 0, t = 0;
    const pick = () => Math.random() * 4 | 0; next = pick(); after = pick();
    const drop = x => { if (cd > 0) return; balls.push({ x: clamp(x, L + SZ[next], R - SZ[next]), y: 90, vx: 0, vy: 0, k: next, age: 0 }); next = after; after = pick(); cd = 32; };
    return {
      down(x) { drop(x) }, key(k) { if (k === ' ' || k === 'arrowdown') drop(a.mx); },
      update() {
        t++; cd--; if (a.left) a.mx = Math.max(L, a.mx - 5); if (a.right) a.mx = Math.min(R, a.mx + 5);
        for (const b of balls) { b.vy += .32; b.x += b.vx; b.y += b.vy; b.vx *= .995; b.age++; }
        for (let it = 0; it < 4; it++) {
          for (const b of balls) { const r = SZ[b.k]; if (b.x < L + r) { b.x = L + r; b.vx = Math.abs(b.vx) * .3; } if (b.x > R - r) { b.x = R - r; b.vx = -Math.abs(b.vx) * .3; } if (b.y > B - r) { b.y = B - r; b.vy = -Math.abs(b.vy) * .2; b.vx *= .96; } }
          for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
            const p = balls[i], q = balls[j], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || .01, ov = SZ[p.k] + SZ[q.k] - d; if (ov <= 0) continue;
            if (p.k === q.k && !p.gone && !q.gone) { p.gone = q.gone = true; const k = p.k + 1; pts += (k + 1) * (k + 2); if (k < SZ.length) balls.push({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, vx: 0, vy: -1, k, age: 60 }); else pts += 500; continue; }
            const mp = SZ[p.k] ** 2, mq = SZ[q.k] ** 2, nx = dx / d, ny = dy / d, sp = mp + mq; p.x -= nx * ov * mq / sp; p.y -= ny * ov * mq / sp; q.x += nx * ov * mp / sp; q.y += ny * ov * mp / sp;
            const rv = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny; if (rv < 0) { const j2 = -1.2 * rv / sp; p.vx -= nx * j2 * mq; p.vy -= ny * j2 * mq; q.vx += nx * j2 * mp; q.vy += ny * j2 * mp; }
          }
          balls = balls.filter(b => !b.gone);
        }
        over = balls.some(b => b.age > 90 && b.y - SZ[b.k] < TOP && Math.abs(b.vy) < 1.5) ? over + 1 : 0;
        a.score(pts); if (over > 100) a.end(pts);
      },
      draw() {
        a.rect(0, 0, W, H, '#0d0b26'); for (let i = 0; i < 40; i++) a.circle((i * 113) % W, (i * 71) % H, i % 4 ? 1 : 2, '#5c6bc0');
        a.rect(L - 8, TOP - 10, 8, B - TOP + 18, '#3949ab'); a.rect(R, TOP - 10, 8, B - TOP + 18, '#3949ab'); a.rect(L - 8, B, R - L + 16, 8, '#3949ab'); a.rect(L, TOP + 10, R - L, B - TOP - 10, 'rgba(92,107,192,.12)');
        g.setLineDash([8, 8]); a.line(L, TOP, R, TOP, over ? (over % 20 < 10 ? '#ff5252' : '#fff') : '#7986cb', 2); g.setLineDash([]);
        const planet = (x, y, k) => { const r = SZ[k]; a.circle(x, y, r, CL[k]); a.circle(x - r * .35, y - r * .35, r * .25, 'rgba(255,255,255,.45)'); if (k > 4) { g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, r * 1.25, r * .3, -.3, 0, 7); g.stroke(); } a.circle(x - r * .3, y + r * .05, Math.max(1.5, r * .08), '#333'); a.circle(x + r * .3, y + r * .05, Math.max(1.5, r * .08), '#333'); };
        balls.forEach(b => planet(b.x, b.y, b.k));
        const px = clamp(a.mx, L + SZ[next], R - SZ[next]); if (cd <= 0) { a.line(px, 90, px, B, 'rgba(255,255,255,.15)', 2); planet(px, 90, next); }
        a.text('Next', 440, 40, 13, '#9fa8da', 'center'); planet(440, 70, after);
        a.text(String(pts), 16, 24, 20);
      }
    };
  })
});

// ---------- Block Drop: fit the shapes ----------
GAMES.push({
  id: 'blockdrop', title: 'Block Drop', cat: 'puzzle', emoji: '🟪', color: '#7b1fa2',
  howto: 'Drag a shape from the bottom onto the board. Fill a whole row or column to clear it. The game ends when nothing fits.',
  start: canvasGame(a => {
    const { g, W } = a, C = 42, OX = 72, OY = 16, N = 8, grid = Array.from({ length: N }, () => Array(N).fill(0)), CL = ['#ef5350', '#ffa726', '#ffee58', '#66bb6a', '#29b6f6', '#ab47bc', '#ec407a'];
    const S = ['1', '11', '1,1', '111', '1,1,1', '1111', '1,1,1,1', '11111', '1,1,1,1,1', '11,11', '111,111,111', '10,11', '01,11', '11,10', '11,01', '100,111', '001,111', '111,100', '111,001', '111,010', '010,111', '110,011', '011,110', '11,11,11'].map(s => s.split(',').map(r => [...r].map(Number)));
    let tray = [], drag = null, pts = 0, combo = 0, flash = [];
    const fits = (s, x, y) => s.every((r, j) => r.every((v, i) => !v || (x + i >= 0 && y + j >= 0 && x + i < N && y + j < N && !grid[y + j][x + i])));
    const anyFit = s => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (fits(s, x, y)) return true; return false; };
    const refill = () => { tray = [0, 1, 2].map(() => ({ s: S[Math.random() * S.length | 0], c: CL[Math.random() * CL.length | 0] })); };
    const cellAt = () => { const s = drag.s; return [Math.round((a.mx - OX) / C - s[0].length / 2), Math.round((a.my - 70 - OY) / C - s.length / 2)]; };
    refill();
    return {
      down(x, y) { if (y > 370) { const i = Math.floor(x / 160); if (tray[i]) { drag = { ...tray[i], i }; } } },
      up() {
        if (!drag) return; const [x, y] = cellAt(), d = drag; drag = null; if (!fits(d.s, x, y)) return;
        let n = 0; d.s.forEach((r, j) => r.forEach((v, i) => { if (v) { grid[y + j][x + i] = d.c; n++; } })); tray[d.i] = null; pts += n;
        const rs = [], cs = []; for (let k = 0; k < N; k++) { if (grid[k].every(v => v)) rs.push(k); if (grid.every(r => r[k])) cs.push(k); }
        const lines = rs.length + cs.length; rs.forEach(k => grid[k].forEach((_, i) => { flash.push([i, k, 20]); grid[k][i] = 0; })); cs.forEach(k => grid.forEach((r, j) => { flash.push([k, j, 20]); r[k] = 0; }));
        if (lines) { combo++; pts += lines * 10 * lines * combo; } else combo = 0;
        if (tray.every(t => !t)) refill(); a.score(pts);
        if (!tray.some(t => t && anyFit(t.s))) a.end(pts);
      },
      update() { flash = flash.filter(f => --f[2] > 0); },
      draw() {
        a.rect(0, 0, W, 480, '#1a1030'); a.rect(OX - 6, OY - 6, C * N + 12, C * N + 12, '#2c1d4d');
        const block = (x, y, s, c) => { a.rect(x + 1, y + 1, s - 2, s - 2, c); a.rect(x + 1, y + 1, s - 2, s * .18, 'rgba(255,255,255,.3)'); a.rect(x + 1, y + s * .8, s - 2, s * .2 - 1, 'rgba(0,0,0,.2)'); };
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) grid[y][x] ? block(OX + x * C, OY + y * C, C, grid[y][x]) : a.rect(OX + x * C + 1, OY + y * C + 1, C - 2, C - 2, '#3a2a5e');
        flash.forEach(([x, y, t]) => a.rect(OX + x * C, OY + y * C, C, C, `rgba(255,255,255,${t / 25})`));
        if (drag) { const [x, y] = cellAt(); if (fits(drag.s, x, y)) drag.s.forEach((r, j) => r.forEach((v, i) => v && a.rect(OX + (x + i) * C + 1, OY + (y + j) * C + 1, C - 2, C - 2, 'rgba(255,255,255,.25)'))); }
        tray.forEach((t, k) => { if (!t || (drag && drag.i === k)) return; const s = 22, w = t.s[0].length * s, h = t.s.length * s, ok = anyFit(t.s); g.globalAlpha = ok ? 1 : .35; t.s.forEach((r, j) => r.forEach((v, i) => v && block(k * 160 + 80 - w / 2 + i * s, 425 - h / 2 + j * s, s, t.c))); g.globalAlpha = 1; });
        if (drag) drag.s.forEach((r, j) => r.forEach((v, i) => v && block(a.mx - drag.s[0].length * C / 2 + i * C, a.my - 70 - drag.s.length * C / 2 + j * C, C, drag.c)));
        a.text(String(pts), 36, 30, 18, '#fff', 'center'); if (combo > 1) a.text('Combo ×' + combo, W - 40, 30, 13, '#ffeb3b', 'center');
      }
    };
  })
});

// ---------- Wobble Ball: 2-player floppy soccer ----------
GAMES.push({
  id: 'wobbleball', title: 'Wobble Ball', cat: 'arcade', emoji: '⚽', color: '#2e7d32',
  howto: '2 players, one button each! Blue: W. Red: ↑ (the computer plays red until someone presses ↑). Tap the left or right half on a phone. Jump and kick the ball into the other goal. First to 5.',
  start: canvasGame(a => {
    const { g, W, H } = a, GY = 420, BAR = 300; let human = false, sc = [0, 0], pl, ball, wait, msg = '', t = 0;
    const reset = () => { wait = 60; ball = { x: W / 2, y: 140, vx: rand(-1, 1), vy: 0 }; pl = [{ x: 110, y: GY - 22, vx: 0, vy: 0, a: 0, av: 0, kick: 0, f: 1, c: '#1e88e5' }, { x: W - 110, y: GY - 22, vx: 0, vy: 0, a: 0, av: 0, kick: 0, f: -1, c: '#e53935' }]; };
    reset();
    const press = p => { if (p.y >= GY - 23) { p.vy = -9.5; p.vx = p.f * 3.2; p.av += rand(-.05, .05) + p.f * .04; } p.kick = 16; };
    const foot = p => { const sw = p.kick > 0 ? Math.sin((16 - p.kick) / 16 * Math.PI) * 1.4 * p.f : 0, ang = p.a + Math.PI / 2 - sw; return [p.x + Math.cos(ang) * 40, p.y + Math.sin(ang) * 40]; };
    return {
      key(k) { if (k === 'arrowup') human = true; if (k === 'w') press(pl[0]); if (k === 'arrowup' && human) press(pl[1]); },
      down(x) { if (x < W / 2) press(pl[0]); else { human = true; press(pl[1]); } },
      update() {
        t++; if (wait > 0) { wait--; return; }
        if (!human) { const p = pl[1], dx = ball.x - p.x; if (Math.abs(dx) < 95 && ball.x < p.x + 20 && Math.random() < .09) press(p); if (Math.random() < .004) press(p); }
        for (const p of pl) {
          p.vy += .5; p.x += p.vx; p.y += p.vy; p.kick--; p.av += Math.sin(t / 30 + p.f) * .0015 - p.a * .004; p.a += p.av; p.av *= .97;
          if (p.y > GY - 22) { p.y = GY - 22; p.vy = 0; p.vx *= .8; p.a *= .9; } if (p.x < 40) { p.x = 40; p.vx = 0; } if (p.x > W - 40) { p.x = W - 40; p.vx = 0; }
          p.a = clamp(p.a, -1.2, 1.2);
        }
        const b = ball; b.vy += .38; b.x += b.vx; b.y += b.vy; b.vx *= .995;
        if (b.y > GY - 14) { b.y = GY - 14; b.vy *= -.65; b.vx *= .95; } if (b.y < 14) { b.y = 14; b.vy = Math.abs(b.vy); }
        for (const s of [-1, 1]) { const bx = s < 0 ? 0 : W; if (Math.abs(b.x - bx) < 44 && Math.abs(b.y - BAR) < 14) { b.y = b.y < BAR ? BAR - 14 : BAR + 14; b.vy *= -.6; } }
        if (b.x < 14 && b.y < BAR) { b.x = 14; b.vx = Math.abs(b.vx) * .7; } if (b.x > W - 14 && b.y < BAR) { b.x = W - 14; b.vx = -Math.abs(b.vx) * .7; }
        for (const p of pl) {
          let dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy) || 1; if (d < 36) { b.x = p.x + dx / d * 36; b.y = p.y + dy / d * 36; const v = Math.hypot(b.vx, b.vy) * .6 + 3; b.vx = dx / d * v + p.vx * .5; b.vy = dy / d * v + p.vy * .5; }
          const [fx, fy] = foot(p); dx = b.x - fx; dy = b.y - fy; d = Math.hypot(dx, dy) || 1; if (d < 22) { const k = p.kick > 0 ? 11 : 4; b.vx = dx / d * k + p.f * (p.kick > 0 ? 3 : 0); b.vy = dy / d * k - (p.kick > 0 ? 4 : 0); b.x = fx + dx / d * 22; b.y = fy + dy / d * 22; }
        }
        if (b.y > BAR && (b.x < 30 || b.x > W - 30)) { const w = b.x < 30 ? 1 : 0; sc[w]++; msg = w ? 'Red scores!' : 'Blue scores!'; a.score(sc[0] * 10); if (sc[w] === 5) return a.end(sc[0] * 10 + (w ? 0 : (5 - sc[1]) * 10)); reset(); }
        if (wait <= 0 && t % 120 === 0) msg = '';
      },
      draw() {
        a.rect(0, 0, W, H, '#81d4fa'); a.rect(0, GY, W, H - GY, '#43a047'); for (let i = 0; i < 8; i++) a.rect(i * 60, GY, 30, H - GY, '#388e3c');
        for (const s of [0, 1]) { const x = s ? W - 30 : 0; a.rect(x, BAR, 30, GY - BAR, 'rgba(255,255,255,.35)'); a.rect(s ? W - 44 : 0, BAR - 4, 44, 8, '#fff'); for (let i = 1; i < 5; i++) a.line(x, BAR + i * 24, x + 30, BAR + i * 24, 'rgba(255,255,255,.6)', 1); }
        for (const p of pl) { const [fx, fy] = foot(p); a.line(p.x, p.y + 10, fx, fy, '#37474f', 9); a.circle(fx, fy, 7, '#212121'); g.save(); g.translate(p.x, p.y); g.rotate(p.a); a.rect(-14, -24, 28, 40, p.c); a.circle(0, -34, 14, '#ffcc80'); a.circle(p.f * 6, -36, 3, '#000'); a.rect(-14, -46, 28, 8, p.c); g.restore(); }
        a.circle(ball.x, ball.y, 14, '#fff'); a.circle(ball.x, ball.y, 5, '#222'); for (let i = 0; i < 5; i++) a.circle(ball.x + Math.cos(i * 1.26 + ball.x / 14) * 10, ball.y + Math.sin(i * 1.26 + ball.x / 14) * 10, 3, '#222');
        a.text(sc[0] + '  :  ' + sc[1], W / 2, 30, 30, '#0d47a1', 'center'); a.text(human ? '2 players' : 'vs computer', W / 2, 58, 13, '#01579b', 'center'); if (msg) a.text(msg, W / 2, 110, 28, '#fff', 'center');
      }
    };
  })
});

// ---------- Roof Duel: 2-player wobbly shoot-out ----------
GAMES.push({
  id: 'roofduel', title: 'Roof Duel', cat: 'arcade', emoji: '🤠', color: '#5d4037',
  howto: '2 players! Blue: W jump, S shoot. Red: ↑ jump, ↓ shoot (the computer plays red until someone presses ↑ or ↓). Knock the other one off the roof or onto their back. First to 5.',
  start: canvasGame(a => {
    const { g, W, H } = a, RY = 360, RL = 50, RR = 430; let human = false, sc = [0, 0], pl, shots, wait, msg = '', t = 0;
    const reset = () => { wait = 70; shots = []; pl = [{ x: 120, f: 1, c: '#1e88e5' }, { x: 360, f: -1, c: '#e53935' }].map(p => ({ ...p, y: RY, vx: 0, vy: 0, a: 0, av: 0, cd: 30, ph: rand(0, 6) })); };
    reset();
    const aim = p => p.a - Math.PI / 2 + p.f * (Math.PI / 2 + Math.sin(t * .05 + p.ph) * .55 - .25);
    const hand = p => [p.x + Math.sin(p.a) * 52, p.y - Math.cos(p.a) * 52];
    const jump = p => { if (p.y >= RY && wait <= 0) { p.vy = -8.5; p.av += rand(-.03, .03); } };
    const fire = p => { if (p.cd > 0 || wait > 0) return; const [hx, hy] = hand(p), r = aim(p); shots.push({ x: hx + Math.cos(r) * 22, y: hy + Math.sin(r) * 22, vx: Math.cos(r) * 13, vy: Math.sin(r) * 13, o: p }); p.cd = 55; p.av -= p.f * .03; };
    return {
      key(k) { if (k === 'arrowup' || k === 'arrowdown') human = true; if (k === 'w') jump(pl[0]); if (k === 's') fire(pl[0]); if (human && k === 'arrowup') jump(pl[1]); if (human && k === 'arrowdown') fire(pl[1]); },
      down(x, y) { const p = x < W / 2 ? pl[0] : (human = true, pl[1]); y < H / 2 ? jump(p) : fire(p); },
      update() {
        t++; if (wait > 0) wait--;
        if (!human && wait <= 0) { const p = pl[1], o = pl[0], r = aim(p), [hx, hy] = hand(p), want = Math.atan2(o.y - 35 - hy, o.x - hx); if (Math.abs(((r - want + 9.42) % 6.283) - 3.14) < .12 && Math.random() < .3) fire(p); if (Math.abs(p.a) > .55 && Math.random() < .05) jump(p); if (Math.random() < .004) jump(p); }
        for (const p of pl) {
          p.cd--; p.vy += .45; p.x += p.vx; p.y += p.vy; p.a += p.av;
          const onRoof = p.x > RL && p.x < RR;
          if (onRoof && p.y >= RY && p.vy >= 0) { p.y = RY; p.vy = 0; p.vx *= .85; p.av += Math.sin(p.a) * .006 - p.a * .012; p.av *= .93; } else p.av *= .995;
          if (wait <= 0 && p.y > H + 40 || (p.y >= RY && onRoof && Math.abs(p.a) > 1.3)) { const w = p === pl[0] ? 1 : 0; sc[w]++; msg = w ? 'Red wins the round!' : 'Blue wins the round!'; a.score(sc[0] * 10); if (sc[w] === 5) return a.end(sc[0] * 10 + (w ? 0 : (5 - sc[1]) * 10)); reset(); return; }
        }
        for (const s of shots) { s.x += s.vx; s.y += s.vy; for (const p of pl) { if (p === s.o || s.hit) continue; const hx = p.x + Math.sin(p.a) * 30, hy = p.y - Math.cos(p.a) * 30; if (Math.hypot(s.x - hx, s.y - hy) < 26 || Math.hypot(s.x - (p.x + Math.sin(p.a) * 60), s.y - (p.y - Math.cos(p.a) * 60)) < 14) { s.hit = true; p.vx += Math.sign(s.vx) * 3.2; p.vy -= 3; p.av += Math.sign(s.vx) * .07; } } }
        shots = shots.filter(s => !s.hit && s.x > -20 && s.x < W + 20 && s.y > -20 && s.y < H + 20);
      },
      draw() {
        const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#ff7043'); sky.addColorStop(1, '#ffcc80'); g.fillStyle = sky; g.fillRect(0, 0, W, H); a.circle(W / 2, 330, 90, '#ffe082');
        for (let i = 0; i < 9; i++) a.rect(i * 56 - 10, 300 + (i * 37) % 70, 50, 200, '#6d4c41');
        a.rect(RL, RY, RR - RL, H - RY, '#4e342e'); a.rect(RL - 6, RY, RR - RL + 12, 10, '#3e2723'); for (let i = 0; i < 6; i++) a.rect(RL + 22 + i * 62, RY + 34, 24, 30, '#ffd54f');
        for (const p of pl) {
          g.save(); g.translate(p.x, p.y); g.rotate(p.a); a.rect(-9, -16, 7, 16, '#3e2723'); a.rect(2, -16, 7, 16, '#3e2723'); a.rect(-11, -50, 22, 36, p.c); a.circle(0, -60, 11, '#ffcc80'); a.rect(-16, -72, 32, 5, '#5d4037'); a.rect(-9, -84, 18, 13, '#5d4037'); g.restore();
          const [hx, hy] = hand(p), r = aim(p); a.line(hx, hy, hx + Math.cos(r) * 24, hy + Math.sin(r) * 24, '#263238', 6); if (p.cd <= 0) a.circle(hx + Math.cos(r) * 26, hy + Math.sin(r) * 26, 3, '#ffeb3b');
        }
        shots.forEach(s => a.line(s.x, s.y, s.x - s.vx, s.y - s.vy, '#fff176', 4));
        a.text('🔵 ' + sc[0], 16, 26, 22); a.text(sc[1] + ' 🔴', W - 16, 26, 22, '#fff', 'right'); a.text(human ? '2 players' : 'vs computer', W / 2, 22, 13, '#5d4037', 'center'); if (msg && wait > 0) a.text(msg, W / 2, 80, 24, '#fff', 'center');
      }
    };
  })
});

// ---------- Pin Spin: throw pins into a spinning target ----------
GAMES.push({
  id: 'pinspin', title: 'Pin Spin', cat: 'arcade', emoji: '📍', color: '#ad1457',
  howto: 'Click, tap or press Space to throw a pin. Don’t hit another pin! Throw all your pins to clear the level. Stars are worth bonus points.',
  start: canvasGame(a => {
    const { g, W, H } = a, CX = W / 2, CY = 175, R = 72; let lvl = 0, pins, left, stars, rot, sp, t, fly, pts = 0, bounce = null, clear = 0;
    const build = () => { lvl++; left = 5 + Math.min(7, lvl); pins = []; stars = []; rot = 0; t = 0; fly = null; for (let i = 0; i < Math.min(5, Math.floor(lvl / 2)); i++) pins.push(rand(0, 6.28)); for (let i = 0; i < 2; i++) stars.push(rand(0, 6.28)); };
    const near = (x, y) => Math.abs(((x - y) % 6.283 + 9.425) % 6.283 - 3.1416);
    build();
    const speed = () => { const k = lvl % 4; return k === 0 ? .035 + lvl * .002 : k === 1 ? .045 * Math.sin(t / 70) : k === 2 ? (Math.sin(t / 45) > 0 ? .06 : -.025) : .03 + .03 * Math.sin(t / 25); };
    const throwPin = () => { if (!fly && !bounce && !clear && left > 0) fly = { y: 440 }; };
    return {
      down() { throwPin() }, key(k) { if (k === ' ' || k === 'arrowup') throwPin(); },
      update() {
        t++; rot += speed() + (lvl > 3 ? .01 : 0);
        if (clear && --clear === 0) build();
        if (bounce) { bounce.y += bounce.vy; bounce.vy += .6; bounce.r += .2; if (bounce.y > H + 40) a.end(pts); return; }
        if (fly) { fly.y -= 22; if (fly.y <= CY + R) { const ang = Math.PI / 2 - rot; if (pins.some(p => near(p, ang) < .17)) { bounce = { y: CY + R + 40, vy: -6, r: 0 }; fly = null; return; } pins.push(ang); left--; pts += 1; const s = stars.findIndex(s => near(s, ang) < .25); if (s >= 0) { stars.splice(s, 1); pts += 5; } fly = null; if (!left) { pts += lvl * 10; clear = 50; } a.score(pts); } }
      },
      draw() {
        a.rect(0, 0, W, H, '#1c1027');
        for (const p of pins) { const r = p + rot, x = CX + Math.cos(r) * R, y = CY + Math.sin(r) * R; a.line(x, y, CX + Math.cos(r) * (R + 52), CY + Math.sin(r) * (R + 52), '#eceff1', 3); a.circle(CX + Math.cos(r) * (R + 56), CY + Math.sin(r) * (R + 56), 7, '#f06292'); }
        for (const s of stars) { const r = s + rot; a.text('⭐', CX + Math.cos(r) * (R + 14), CY + Math.sin(r) * (R + 14), 18, '#fff', 'center'); }
        a.circle(CX, CY, R, clear ? '#66bb6a' : '#8d6e63'); a.circle(CX, CY, R * .7, '#a1887f'); a.circle(CX, CY, R * .35, '#d7ccc8'); for (let i = 0; i < 8; i++) { const r = i * .785 + rot; a.line(CX + Math.cos(r) * 20, CY + Math.sin(r) * 20, CX + Math.cos(r) * (R - 4), CY + Math.sin(r) * (R - 4), 'rgba(0,0,0,.15)', 2); }
        a.text(String(lvl), CX, CY, 28, '#3e2723', 'center');
        const pin = (y, rr = 0) => { g.save(); g.translate(CX, y); g.rotate(rr); a.line(0, 0, 0, 52, '#eceff1', 3); a.circle(0, 56, 7, '#f06292'); g.restore(); };
        if (fly) pin(fly.y); else if (!bounce && left > 0 && !clear) pin(440); if (bounce) pin(bounce.y, bounce.r);
        for (let i = 0; i < left; i++) a.circle(24, H - 24 - i * 18, 6, i === 0 ? '#f06292' : '#6d4c7d');
        a.text(String(pts), W - 20, 26, 22, '#fff', 'right'); if (clear) a.text('Level clear!', CX, 330, 26, '#a5d6a7', 'center');
      }
    };
  })
});

// ---------- Spiral Drop: bounce down a spinning tower ----------
GAMES.push({
  id: 'spiraldrop', title: 'Spiral Drop', cat: 'arcade', emoji: '🌀', color: '#f4511e',
  howto: 'Drag sideways (or use ← →) to spin the tower so the ball falls through the gaps. Avoid the red parts. Drop 3 floors in a row to smash through anything!',
  start: canvasGame(a => {
    const { g, W, H } = a, N = 12, GAP = 120, CX = W / 2, RX = 150, RY = 46, rings = []; let rot = 0, lastX = null, ball = { y: -60, vy: 0 }, fallen = 0, pts = 0, smash = [], hue = rand(0, 360);
    const ring = i => { while (rings.length <= i) { const k = rings.length, r = Array(N).fill(1), s = Math.random() * N | 0, gw = k < 10 ? 3 : 2; for (let j = 0; j < gw; j++) r[(s + j) % N] = 0; const red = Math.min(5, Math.floor(k / 6) + (k > 2 ? 1 : 0)); for (let j = 0; j < red; j++) { const c = Math.random() * N | 0; if (r[c] === 1 && Math.abs(c - s) > 0) r[c] = 2; } rings.push(r); } return rings[i]; };
    const under = () => Math.floor((((Math.PI / 2 - rot) % 6.283 + 6.283) % 6.283) / (6.283 / N));
    return {
      update() {
        if (a.held) { if (lastX !== null) rot += (a.mx - lastX) * .012; lastX = a.mx; } else lastX = null;
        rot += ((a.right ? 1 : 0) - (a.left ? 1 : 0)) * .06;
        const py = ball.y; ball.vy = Math.min(9, ball.vy + .38); ball.y += ball.vy;
        const k = Math.floor(ball.y / GAP); if (k >= 0 && Math.floor(py / GAP) < k) {
          const r = ring(k), c = under();
          if (r.every(v => v === -1) || r[c] === 0) { fallen++; pts += fallen; a.score(pts); }
          else if (fallen >= 3) { smash.push({ y: k * GAP, t: 25 }); r.fill(-1); fallen = 0; pts += 5; a.score(pts); }
          else if (r[c] === 2) return a.end(pts);
          else if (r[c] === 1) { ball.y = k * GAP; ball.vy = -8.2; fallen = 0; }
        }
        smash = smash.filter(s => --s.t > 0);
      },
      draw() {
        a.rect(0, 0, W, H, `hsl(${hue},45%,90%)`); const cam = ball.y - 170;
        a.rect(CX - 30, 0, 60, H, `hsl(${hue},40%,75%)`);
        for (let k = Math.max(0, Math.floor(cam / GAP)); k * GAP < cam + H + 60; k++) {
          const r = ring(k), y = k * GAP - cam - RY; if (r.every(v => v === -1)) continue;
          for (const front of [false, true]) for (let c = 0; c < N; c++) {
            const v = r[c]; if (!v || v < 0) continue; const t0 = c * 6.283 / N + rot, t1 = t0 + 6.283 / N, mid = Math.sin((t0 + t1) / 2); if ((mid > 0) !== front) continue;
            g.fillStyle = v === 2 ? '#e53935' : `hsl(${(hue + k * 9) % 360},70%,${front ? 55 : 42}%)`; g.beginPath();
            for (let s = 0; s <= 6; s++) { const tt = t0 + (t1 - t0) * s / 6; g.lineTo(CX + Math.cos(tt) * RX, y + Math.sin(tt) * RY); }
            for (let s = 6; s >= 0; s--) { const tt = t0 + (t1 - t0) * s / 6; g.lineTo(CX + Math.cos(tt) * RX, y + Math.sin(tt) * RY + 16); }
            for (let s = 6; s >= 0; s--) { const tt = t0 + (t1 - t0) * s / 6; g.lineTo(CX + Math.cos(tt) * 34, y + Math.sin(tt) * 10); }
            g.fill();
          }
        }
        smash.forEach(s => a.circle(CX, s.y - cam, (25 - s.t) * 7, `rgba(255,255,255,${s.t / 30})`));
        const by = ball.y - cam - 12; a.circle(CX, by, 12, fallen >= 3 ? '#ffeb3b' : '#fff'); a.circle(CX - 4, by - 4, 4, 'rgba(255,255,255,.8)');
        a.text(String(pts), W / 2, 36, 28, '#333', 'center'); if (fallen >= 3) a.text('SMASH ready!', W / 2, 66, 16, '#e65100', 'center');
      }
    };
  })
});

// ---------- Turf Claim: grab territory ----------
GAMES.push({
  id: 'turfclaim', title: 'Turf Claim', cat: 'arcade', emoji: '🟩', color: '#00897b',
  howto: 'Arrow keys / WASD, or hold the mouse or a finger where you want to go. Leave your land, draw a loop and come back to claim it. If anyone crosses your trail, you lose!',
  start: canvasGame(a => {
    const { g, W, H } = a, N = 64, C = 12, own = new Int8Array(N * N), trail = new Int8Array(N * N), D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    const COL = [null, ['#4fc3f7', '#0288d1', '#01579b'], ['#ef9a9a', '#e53935', '#b71c1c'], ['#ffe082', '#ffb300', '#ff6f00'], ['#ce93d8', '#8e24aa', '#4a148c']];
    const ents = []; let t = 0, best = 0;
    const base = (e, x, y) => { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) own[(y + j) * N + x + i] = e.id; Object.assign(e, { x, y, d: Math.random() * 4 | 0, alive: true, path: [], hx: x, hy: y, out: 0, turn: 6 + Math.random() * 8 | 0 }); };
    const kill = e => { e.alive = false; e.dead = 180; e.path.forEach(i => trail[i] = 0); e.path = []; if (e.id !== 1) for (let i = 0; i < N * N; i++) if (own[i] === e.id) own[i] = 0; };
    const claim = e => {
      e.path.forEach(i => { own[i] = e.id; trail[i] = 0; }); e.path = [];
      const seen = new Uint8Array(N * N), q = []; for (let i = 0; i < N; i++) for (const c of [i, (N - 1) * N + i, i * N, i * N + N - 1]) if (own[c] !== e.id && !seen[c]) { seen[c] = 1; q.push(c); }
      while (q.length) { const c = q.pop(), x = c % N, y = c / N | 0; for (const [dx, dy] of D) { const u = x + dx, v = y + dy, n = v * N + u; if (u >= 0 && v >= 0 && u < N && v < N && !seen[n] && own[n] !== e.id) { seen[n] = 1; q.push(n); } } }
      for (let i = 0; i < N * N; i++) if (!seen[i] && own[i] !== e.id) { if (trail[i] && trail[i] !== e.id) { const o = ents.find(o => o.id === trail[i]); if (o) kill(o); } own[i] = e.id; }
    };
    for (let id = 1; id <= 4; id++) { const e = { id }; ents.push(e); base(e, [32, 10, 53, 32][id - 1], [32, 12, 18, 54][id - 1]); }
    ents[0].d = 0;
    const me = ents[0], share = id => { let n = 0; for (let i = 0; i < N * N; i++) if (own[i] === id) n++; return n / (N * N) * 100; };
    const think = e => {
      const at = own[e.y * N + e.x] === e.id; if (at) e.out = 0; else e.out++;
      let want = e.d; if (!at && e.out >= e.turn) want = Math.abs(e.hx - e.x) > Math.abs(e.hy - e.y) ? (e.hx > e.x ? 0 : 2) : (e.hy > e.y ? 1 : 3); else if (Math.random() < .12) want = (e.d + (Math.random() < .5 ? 1 : 3)) % 4;
      const okd = d => { const x = e.x + D[d][0], y = e.y + D[d][1]; return x >= 0 && y >= 0 && x < N && y < N && trail[y * N + x] !== e.id && d !== (e.d + 2) % 4; };
      if (at && e.out === 0 && Math.random() < .3) e.turn = 6 + Math.random() * 12 | 0;
      if (!okd(want)) want = [0, 1, 2, 3].find(okd) ?? want; e.d = want;
    };
    const move = e => {
      if (!e.alive) { if (e.id !== 1 && --e.dead <= 0) { let x, y; do { x = 6 + Math.random() * 52 | 0; y = 6 + Math.random() * 52 | 0; } while (own[y * N + x] || trail[y * N + x]); base(e, x, y); } return; }
      e.x += D[e.d][0]; e.y += D[e.d][1]; if (e.x < 0 || e.y < 0 || e.x >= N || e.y >= N) { e.x = clamp(e.x, 0, N - 1); e.y = clamp(e.y, 0, N - 1); return kill(e); }
      const i = e.y * N + e.x, tr = trail[i];
      if (tr === e.id) return kill(e); if (tr) { const o = ents.find(o => o.id === tr); kill(o); }
      if (own[i] === e.id) { if (e.path.length) claim(e); } else { trail[i] = e.id; e.path.push(i); }
    };
    return {
      key(k) { const d = { arrowright: 0, d: 0, arrowdown: 1, s: 1, arrowleft: 2, a: 2, arrowup: 3, w: 3 }[k]; if (d !== undefined) me.nd = d; },
      update() {
        t++; if (a.held) { const dx = a.mx - W / 2, dy = a.my - H / 2, d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3); if (d !== (me.d + 2) % 4) me.nd = d; }
        if (t % 6 === 0) { if (me.nd !== undefined && me.nd !== (me.d + 2) % 4) me.d = me.nd; ents.slice(1).forEach(e => e.alive && think(e)); ents.forEach(move); }
        const s = share(1); best = Math.max(best, s); a.score(best * 10);
        if (!me.alive) a.end(best * 10);
      },
      draw() {
        const ox = W / 2 - (me.x + .5) * C, oy = H / 2 - (me.y + .5) * C; a.rect(0, 0, W, H, '#263238'); a.rect(ox, oy, N * C, N * C, '#eceff1');
        const x0 = Math.max(0, Math.floor(-ox / C)), y0 = Math.max(0, Math.floor(-oy / C));
        for (let y = y0; y < Math.min(N, y0 + 42); y++) for (let x = x0; x < Math.min(N, x0 + 42); x++) { const i = y * N + x; if (own[i]) a.rect(ox + x * C, oy + y * C, C, C, COL[own[i]][0]); if (trail[i]) a.rect(ox + x * C + 2, oy + y * C + 2, C - 4, C - 4, COL[trail[i]][1]); }
        ents.forEach(e => { if (e.alive) { a.rect(ox + e.x * C - 2, oy + e.y * C - 2, C + 4, C + 4, COL[e.id][2]); a.rect(ox + e.x * C + 2, oy + e.y * C + 2, C - 4, C - 4, '#fff'); } });
        a.rect(8, 8, 150, 26, 'rgba(0,0,0,.55)'); a.text('You: ' + share(1).toFixed(1) + '%', 16, 21, 15);
        ents.slice(1).forEach((e, k) => a.text((e.alive ? share(e.id).toFixed(1) : '—') + '%', W - 16, 21 + k * 20, 14, COL[e.id][1], 'right'));
      }
    };
  })
});

// ---------- Sun & Moon: 2-player co-op platformer ----------
// Each level is 20x18 tiles. # wall, F fire floor (only Sun can stand on it), W water floor (only Moon), X poison (nobody),
// S/M where Sun and Moon start, s/m their doors. Both must reach their own doors.
const DUO = [
  ['####################', '#..................#', '#s................m#', '####............####', '#..................#', '#..................#', '#.....########.....#', '#..................#', '#..................#', '##WW#..........#FF##', '#..................#', '#..................#', '#......######......#', '#..................#', '#..###........###..#', '#..................#', '#S................M#', '#####WWW##FFF#######'],
  ['####################', '#..................#', '#..................#', '#..................#', '#........ms........#', '#.......######.....#', '#..................#', '#..................#', '#..####......####..#', '#..................#', '#..................#', '#......FFFWWW......#', '#..................#', '#..................#', '#.###..........###.#', '#..................#', '#S................M#', '#####WWW##FFF#######'],
  ['####################', '#..................#', '#..................#', '#..................#', '#s................m#', '####............####', '#..................#', '#..................#', '#...##........##...#', '#..................#', '#..................#', '#....WWW#XX#FFF....#', '#..................#', '#..................#', '#...###......###...#', '#..................#', '#S................M#', '####XXXX####XXXX####']
];
const duoTile = (L, c, r) => (L[r] || '#')[c] || '#';
const duoSolid = (L, c, r) => '#WFX'.includes(duoTile(L, c, r));
// One physics step for one character ('S' or 'M'). Returns 'dead' or 'door' or undefined.
function duoStep(L, p, left, right, jump, who) {
  p.x += ((right ? 1 : 0) - (left ? 1 : 0)) * 3;
  const rows = () => [Math.floor(p.y / 24), Math.floor((p.y + 19.99) / 24)], cols = () => [Math.floor(p.x / 24), Math.floor((p.x + 15.99) / 24)];
  if (right && rows().some(r => duoSolid(L, cols()[1], r))) p.x = cols()[1] * 24 - 16;
  if (left && rows().some(r => duoSolid(L, cols()[0], r))) p.x = (cols()[0] + 1) * 24;
  if (jump && p.on) p.vy = -9.5;
  p.vy = Math.min(10, p.vy + .5); p.y += p.vy; p.on = false;
  if (p.vy > 0 && cols().some(c => duoSolid(L, c, rows()[1]))) { const r = rows()[1]; p.y = r * 24 - 20; p.vy = 0; p.on = true; const bad = who === 'S' ? 'WX' : 'FX'; if (cols().some(c => bad.includes(duoTile(L, c, r)))) return 'dead'; }
  else if (p.vy < 0 && cols().some(c => duoSolid(L, c, rows()[0]))) { p.y = (rows()[0] + 1) * 24; p.vy = 0; }
  const door = who.toLowerCase(); for (let r = 0; r < 18; r++) for (let c = 0; c < 20; c++) if (L[r][c] === door && p.x + 16 > c * 24 + 4 && p.x < c * 24 + 20 && p.y + 20 > r * 24 && p.y < r * 24 + 24) return 'door';
}
const duoStart = (L, who) => { for (let r = 0; r < 18; r++) { const c = L[r].indexOf(who); if (c >= 0) return { x: c * 24 + 4, y: r * 24 + 4, vy: 0, on: true }; } };
GAMES.push({
  id: 'sunmoon', title: 'Sun & Moon', cat: 'puzzle', emoji: '🌗', color: '#ff8f00',
  howto: '2 players on one keyboard (or one player using both hands). Sun: A D to move, W to jump. Moon: ← → to move, ↑ to jump. Sun can walk on fire 🔥, Moon on water 💧, nobody on green poison. Get both to their doors!',
  start: canvasGame(a => {
    const { g, W } = a; let lv = 0, L = DUO[0], s, m, deaths = 0, t = 0, banked = 0, inS = false, inM = false;
    const restart = () => { s = duoStart(L, 'S'); m = duoStart(L, 'M'); inS = inM = false; }; restart();
    const score = () => Math.max(0, banked - deaths * 5);
    return {
      update() {
        t++; const K = a.keys;
        const rs = duoStep(L, s, K.has('a'), K.has('d'), K.has('w'), 'S'), rm = duoStep(L, m, K.has('arrowleft'), K.has('arrowright'), K.has('arrowup'), 'M');
        if (rs === 'dead' || rm === 'dead' || s.y > 440 || m.y > 440) { deaths++; restart(); return; }
        inS = rs === 'door'; inM = rm === 'door';
        if (inS && inM) { banked += 100 + Math.max(0, 60 - Math.floor(t / 60)) * 2; t = 0; if (++lv === DUO.length) { lv--; return a.end(score()); } L = DUO[lv]; restart(); }
        a.score(score());
      },
      draw() {
        a.rect(0, 0, W, 480, '#1b2433');
        for (let r = 0; r < 18; r++) for (let c = 0; c < 20; c++) {
          const ch = L[r][c], x = c * 24, y = r * 24;
          if (ch === '#') { a.rect(x, y, 24, 24, '#4b5a73'); a.rect(x, y, 24, 3, '#62748f'); }
          else if (ch === 'F' || ch === 'W' || ch === 'X') { a.rect(x, y, 24, 24, '#4b5a73'); a.rect(x, y, 24, 9 + Math.sin(t / 10 + c) * 2, { F: '#ff7043', W: '#29b6f6', X: '#76ff03' }[ch]); }
          else if (ch === 's' || ch === 'm') { const sun = ch === 's', ok = sun ? inS : inM; a.rect(x + 1, y - 10, 22, 34, ok ? '#fff59d' : '#2c3a50'); g.strokeStyle = sun ? '#ffb300' : '#4fc3f7'; g.lineWidth = 3; g.strokeRect(x + 1, y - 10, 22, 34); a.text(sun ? '☀' : '☾', x + 12, y + 6, 14, sun ? '#ffb300' : '#4fc3f7', 'center'); }
        }
        const hero = (p, sun) => { a.circle(p.x + 8, p.y + 10, 16, sun ? 'rgba(255,179,0,.18)' : 'rgba(79,195,247,.18)'); a.rect(p.x, p.y + 4, 16, 16, sun ? '#ffb300' : '#4fc3f7'); a.circle(p.x + 8, p.y + 2, 8, sun ? '#ffca28' : '#b3e5fc'); a.circle(p.x + 5, p.y + 2, 1.6, '#222'); a.circle(p.x + 11, p.y + 2, 1.6, '#222'); };
        hero(s, true); hero(m, false);
        a.rect(0, 432, W, 48, '#101722'); a.text(`Level ${lv + 1}/${DUO.length}`, 14, 456); a.text('☀ A D W     ☾ ← → ↑', W / 2, 456, 14, '#90a4ae', 'center'); a.text('Restarts ' + deaths, W - 14, 456, 14, '#ef9a9a', 'right');
      }
    };
  })
});
