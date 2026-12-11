// Ten more original games. Uses canvasGame, rand and clamp from more-games.js.

// ---------- Mini Golf: 9 holes ----------
// Each hole: s start, c cup, par, w walls [x,y,w,h], water [x,y,w,h], sand [x,y,w,h]
const GOLF = [
  { s: [240, 420], c: [240, 80], par: 2, w: [], water: [], sand: [] },
  { s: [380, 420], c: [380, 80], par: 3, w: [[140, 230, 340, 20]], water: [], sand: [] },
  { s: [80, 420], c: [400, 80], par: 3, w: [[120, 160, 240, 160]], water: [], sand: [] },
  { s: [60, 420], c: [60, 70], par: 3, w: [[0, 140, 330, 18], [150, 300, 330, 18]], water: [], sand: [] },
  { s: [240, 420], c: [240, 70], par: 2, w: [], water: [[0, 200, 200, 80], [280, 200, 200, 80]], sand: [] },
  { s: [240, 440], c: [240, 60], par: 2, w: [[100, 150, 40, 40], [220, 220, 40, 40], [340, 150, 40, 40], [160, 320, 40, 40], [300, 320, 40, 40]], water: [], sand: [] },
  { s: [50, 430], c: [420, 430], par: 4, w: [[100, 0, 18, 360], [220, 120, 18, 360], [340, 0, 18, 360]], water: [], sand: [] },
  { s: [240, 440], c: [240, 40], par: 3, w: [[0, 240, 140, 18], [340, 240, 140, 18]], water: [], sand: [[140, 140, 200, 200]] },
  { s: [240, 440], c: [240, 100], par: 3, w: [[180, 40, 18, 120], [282, 40, 18, 120], [180, 40, 120, 18]], water: [[0, 300, 170, 60], [310, 300, 170, 60]], sand: [] }
];
const golfIn = (r, x, y, m = 0) => x > r[0] - m && x < r[0] + r[2] + m && y > r[1] - m && y < r[1] + r[3] + m;
// One physics step for the ball. Returns 'cup', 'water' or undefined.
function golfStep(h, b) {
  const sand = h.sand.some(r => golfIn(r, b.x, b.y)); b.x += b.vx; b.y += b.vy; const f = sand ? .9 : .983; b.vx *= f; b.vy *= f;
  if (Math.hypot(b.vx, b.vy) < .06) { b.vx = b.vy = 0; }
  for (const r of [...h.w, [-20, -20, 520, 26], [-20, 474, 520, 26], [-20, -20, 26, 520], [474, -20, 26, 520]]) {
    const cx = clamp(b.x, r[0], r[0] + r[2]), cy = clamp(b.y, r[1], r[1] + r[3]), dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy);
    if (d < 6) { const nx = d ? dx / d : 0, ny = d ? dy / d : -1; b.x = cx + nx * 6; b.y = cy + ny * 6; const v = b.vx * nx + b.vy * ny; if (v < 0) { b.vx -= 1.8 * v * nx; b.vy -= 1.8 * v * ny; } }
  }
  const dc = Math.hypot(b.x - h.c[0], b.y - h.c[1]); if (dc < 9 && Math.hypot(b.vx, b.vy) < 6.5) return 'cup';
  if (dc < 18 && dc > 1) { b.vx += (h.c[0] - b.x) / dc * .06; b.vy += (h.c[1] - b.y) / dc * .06; }
  if (!b.vx && !b.vy && h.water.some(r => golfIn(r, b.x, b.y))) return 'water';
}
GAMES.push({
  id: 'minigolf', title: 'Mini Golf', cat: 'puzzle', emoji: '⛳', color: '#2e7d32',
  howto: 'Drag back from anywhere and let go to putt, like a slingshot. 9 holes. Water costs a stroke, sand slows you down. Fewer strokes = more points.',
  start: canvasGame(a => {
    const { g, W, H } = a; let n = 0, h = GOLF[0], b, strokes = 0, total = 0, from = null, safe, msg = '', mt = 0, sunk = 0;
    const tee = () => { b = { x: h.s[0], y: h.s[1], vx: 0, vy: 0 }; safe = [b.x, b.y]; strokes = 0; };
    tee();
    const pow = () => { let x = (from.x - a.mx) * .09, y = (from.y - a.my) * .09; const m = Math.hypot(x, y); if (m > 13) { x *= 13 / m; y *= 13 / m; } return [x, y]; };
    return {
      down(x, y) { if (!b.vx && !b.vy && !sunk) from = { x, y }; },
      up() { if (!from) return; const [x, y] = pow(); from = null; if (Math.hypot(x, y) < .4) return; safe = [b.x, b.y]; b.vx = x; b.vy = y; strokes++; },
      update() {
        mt--; if (sunk) { if (--sunk === 0) { if (++n === GOLF.length) return a.end(total); h = GOLF[n]; tee(); } return; }
        for (let i = 0; i < 2; i++) { const r = golfStep(h, b); if (r === 'cup') { const d = strokes - h.par; total += Math.max(10, 50 - d * 10 + (strokes === 1 ? 50 : 0)); msg = strokes === 1 ? 'Hole in one!' : ['Eagle!', 'Birdie!', 'Par', 'Bogey', 'Double bogey'][clamp(d + 2, 0, 4)] || 'In!'; mt = 90; sunk = 80; a.score(total); return; } if (r === 'water') { strokes++; b.x = safe[0]; b.y = safe[1]; msg = 'Splash! +1 stroke'; mt = 60; } }
        if (strokes >= 10 && !b.vx && !b.vy) { total += 5; msg = 'Too many strokes, next hole'; mt = 60; sunk = 60; a.score(total); }
      },
      draw() {
        a.rect(0, 0, W, H, '#1b5e20'); for (let y = 0; y < H; y += 32) a.rect(0, y, W, 16, '#2e7d32');
        h.water.forEach(r => a.rect(...r, '#29b6f6')); h.sand.forEach(r => a.rect(...r, '#e6c88a')); h.w.forEach(r => { a.rect(...r, '#6d4c41'); a.rect(r[0], r[1], r[2], 4, '#8d6e63'); });
        a.circle(h.c[0], h.c[1], 10, '#111'); a.line(h.c[0], h.c[1], h.c[0], h.c[1] - 38, '#eee', 2); g.fillStyle = '#e53935'; g.beginPath(); g.moveTo(h.c[0], h.c[1] - 38); g.lineTo(h.c[0] + 18, h.c[1] - 32); g.lineTo(h.c[0], h.c[1] - 26); g.fill();
        if (from) { const [x, y] = pow(), m = Math.hypot(x, y); for (let i = 1; i <= 6; i++) a.circle(b.x + x * i * 4, b.y + y * i * 4, 3, `rgba(255,255,255,${.9 - i * .12})`); a.rect(b.x - 20, b.y + 14, 40, 5, '#333'); a.rect(b.x - 20, b.y + 14, 40 * m / 13, 5, m > 10 ? '#ef5350' : '#ffeb3b'); }
        if (!sunk) { a.circle(b.x + 2, b.y + 2, 6, 'rgba(0,0,0,.3)'); a.circle(b.x, b.y, 6, '#fff'); }
        a.rect(0, 0, W, 26, 'rgba(0,0,0,.4)'); a.text(`Hole ${n + 1}/9   Par ${h.par}   Strokes ${strokes}`, 10, 13, 14); a.text(String(total), W - 10, 13, 14, '#ffeb3b', 'right');
        if (mt > 0) a.text(msg, W / 2, H / 2, 30, '#fff', 'center');
      }
    };
  })
});

// ---------- Bubble Pop: bubble shooter ----------
GAMES.push({
  id: 'bubblepop', title: 'Bubble Pop', cat: 'puzzle', emoji: '🫧', color: '#0288d1',
  howto: 'Aim with the mouse or a finger and click to shoot. Match 3 or more of the same color to pop them. Every few misses, the ceiling drops a row.',
  start: canvasGame(a => {
    const { g, W, H } = a, R = 20, COLS = 12, DY = R * 1.732, CL = ['#ef5350', '#ffca28', '#66bb6a', '#42a5f5', '#ab47bc', '#ff7043'];
    let grid = [], shift = 0, shot = null, cur, nxt, misses = 0, pts = 0, pops = [], top = 0;
    const cols = r => (r + shift) % 2 ? COLS - 1 : COLS, px = (r, c) => R + c * 2 * R + ((r + shift) % 2 ? R : 0) + 0, py = r => R + r * DY + top;
    const addRow = () => { shift = (shift + 1) % 2; grid.unshift(Array.from({ length: cols(0) }, () => Math.random() * 5 | 0)); };
    for (let i = 0; i < 6; i++) addRow();
    const colors = () => { const s = new Set(); grid.forEach(r => r.forEach(v => v >= 0 && s.add(v))); return [...s]; };
    const pickC = () => { const c = colors(); return c.length ? c[Math.random() * c.length | 0] : Math.random() * 5 | 0; };
    cur = pickC(); nxt = pickC();
    const nb = (r, c) => { const o = (r + shift) % 2, L = [[r, c - 1], [r, c + 1], [r - 1, c - 1 + o], [r - 1, c + o], [r + 1, c - 1 + o], [r + 1, c + o]]; return L.filter(([y, x]) => y >= 0 && grid[y] && x >= 0 && x < cols(y)); };
    const get = (r, c) => grid[r] ? grid[r][c] : undefined;
    const place = (x, y, col) => {
      let best = null, bd = 1e9; const rowsNow = grid.length; for (let r = 0; r <= rowsNow; r++) { if (!grid[r]) grid[r] = Array(cols(r)).fill(-1); for (let c = 0; c < cols(r); c++) { if (grid[r][c] >= 0) continue; const d = Math.hypot(px(r, c) - x, py(r) - y); if (d < bd && (r === 0 || nb(r, c).some(([y2, x2]) => grid[y2][x2] >= 0))) { bd = d; best = [r, c]; } } }
      if (!best) return; const [r, c] = best; grid[r][c] = col;
      const same = [[r, c]], seen = new Set([r + ',' + c]); for (let i = 0; i < same.length; i++) for (const [y2, x2] of nb(...same[i])) if (!seen.has(y2 + ',' + x2) && get(y2, x2) === col) { seen.add(y2 + ',' + x2); same.push([y2, x2]); }
      if (same.length >= 3) {
        same.forEach(([y2, x2]) => { grid[y2][x2] = -1; pops.push({ x: px(y2, x2), y: py(y2), c: CL[col], t: 18 }); }); pts += same.length * 10;
        const keep = new Set(), q = []; grid[0].forEach((v, x2) => { if (v >= 0) { keep.add('0,' + x2); q.push([0, x2]); } });
        while (q.length) { const p = q.pop(); for (const [y2, x2] of nb(...p)) if (!keep.has(y2 + ',' + x2) && get(y2, x2) >= 0) { keep.add(y2 + ',' + x2); q.push([y2, x2]); } }
        let drop = 0; grid.forEach((row, y2) => row.forEach((v, x2) => { if (v >= 0 && !keep.has(y2 + ',' + x2)) { pops.push({ x: px(y2, x2), y: py(y2), c: CL[v], t: 30, fall: 1 }); row[x2] = -1; drop++; } })); pts += drop * 20; a.score(pts);
      } else if (++misses >= 5) { misses = 0; addRow(); }
      while (grid.length && grid[grid.length - 1].every(v => v < 0)) grid.pop();
      if (!grid.length || grid.every(row => row.every(v => v < 0))) { pts += 300; grid = []; for (let i = 0; i < 6; i++) addRow(); a.score(pts); }
      if (grid.some((row, y2) => row.some(v => v >= 0) && py(y2) > 400)) a.end(pts);
    };
    const fire = () => { if (shot) return; const ang = Math.atan2(Math.min(a.my, 400) - 440, a.mx - W / 2); shot = { x: W / 2, y: 440, vx: Math.cos(ang) * 11, vy: Math.sin(ang) * 11, c: cur }; cur = nxt; nxt = pickC(); };
    return {
      down() { fire() }, key(k) { if (k === ' ') fire(); },
      update() {
        pops = pops.filter(p => { if (p.fall) p.y += (30 - p.t) * .6; return --p.t > 0; });
        if (!shot) return; for (let s = 0; s < 2; s++) {
          shot.x += shot.vx / 2; shot.y += shot.vy / 2; if (shot.x < R || shot.x > W - R) { shot.vx = -shot.vx; shot.x = clamp(shot.x, R, W - R); }
          let hit = shot.y < R + top; for (let r = 0; r < grid.length && !hit; r++) for (let c = 0; c < grid[r].length; c++) if (grid[r][c] >= 0 && Math.hypot(px(r, c) - shot.x, py(r) - shot.y) < R * 1.75) { hit = true; break; }
          if (hit) { const s2 = shot; shot = null; place(s2.x, s2.y, s2.c); return; }
        }
      },
      draw() {
        a.rect(0, 0, W, H, '#0b2239'); a.line(0, 400 + R, W, 400 + R, 'rgba(255,255,255,.2)', 2);
        const bub = (x, y, c, s = 1) => { a.circle(x, y, R * s - 1, c); a.circle(x - 6 * s, y - 6 * s, 5 * s, 'rgba(255,255,255,.45)'); };
        grid.forEach((row, r) => row.forEach((v, c) => v >= 0 && bub(px(r, c), py(r), CL[v])));
        pops.forEach(p => bub(p.x, p.y, p.c, p.fall ? 1 : p.t / 18));
        const ang = Math.atan2(Math.min(a.my, 400) - 440, a.mx - W / 2); g.setLineDash([4, 10]); a.line(W / 2, 440, W / 2 + Math.cos(ang) * 140, 440 + Math.sin(ang) * 140, 'rgba(255,255,255,.4)', 2); g.setLineDash([]);
        if (shot) bub(shot.x, shot.y, CL[shot.c]); else bub(W / 2, 440, CL[cur]); bub(W / 2 + 60, 455, CL[nxt], .6);
        for (let i = 0; i < 5; i++) a.circle(20 + i * 14, 460, 4, i < 5 - misses ? '#90caf9' : '#37474f'); a.text(String(pts), W - 14, 460, 18, '#fff', 'right');
      }
    };
  })
});

// ---------- Gem Swap: match-3 ----------
GAMES.push({
  id: 'gemswap', title: 'Gem Swap', cat: 'puzzle', emoji: '💎', color: '#8e24aa',
  howto: 'Swap two neighboring gems (click one, then the other, or drag) to line up 3 or more. Chains score extra. 60 seconds, and big matches add time.',
  start: canvasGame(a => {
    const { g, W, H } = a, N = 8, C = 54, OX = 24, OY = 40, K = ['#ef5350', '#ffca28', '#66bb6a', '#42a5f5', '#ab47bc', '#ff8a65'];
    let b, sel = null, pts = 0, time = 60 * 60, busy = 0, chain = 0, msg = '', mt = 0, fx = [];
    const rnd = () => Math.random() * K.length | 0;
    const matches = () => { const m = new Set(); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = b[y][x].k; if (x < N - 2 && b[y][x + 1].k === v && b[y][x + 2].k === v) [0, 1, 2].forEach(i => m.add(y * N + x + i)); if (y < N - 2 && b[y + 1][x].k === v && b[y + 2][x].k === v) [0, 1, 2].forEach(i => m.add((y + i) * N + x)); } return m; };
    const swap = (p, q) => { const t = b[p[1]][p[0]]; b[p[1]][p[0]] = b[q[1]][q[0]]; b[q[1]][q[0]] = t; };
    const hasMove = () => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (const [dx, dy] of [[1, 0], [0, 1]]) { if (x + dx >= N || y + dy >= N) continue; swap([x, y], [x + dx, y + dy]); const ok = matches().size; swap([x, y], [x + dx, y + dy]); if (ok) return true; } return false; };
    const fill = () => { do { b = Array.from({ length: N }, (_, y) => Array.from({ length: N }, () => ({ k: rnd(), oy: -y * C - 200 }))); while (matches().size) matches().forEach(i => b[i / N | 0][i % N].k = rnd()); } while (!hasMove()); };
    fill();
    const resolve = () => {
      const m = matches(); if (!m.size) { chain = 0; if (!hasMove()) { fill(); msg = 'No moves, new board!'; mt = 60; } return false; }
      chain++; pts += m.size * 10 * chain; if (m.size >= 5) { time += 5 * 60; msg = '+5 seconds!'; mt = 60; } else if (chain > 1) { msg = 'Chain ×' + chain; mt = 40; }
      m.forEach(i => { b[i / N | 0][i % N].k = -1; fx.push({ x: OX + (i % N) * C + C / 2, y: OY + (i / N | 0) * C + C / 2, t: 15 }); });
      for (let x = 0; x < N; x++) { const col = []; for (let y = N - 1; y >= 0; y--) if (b[y][x].k >= 0) col.push(b[y][x]); let y = N - 1; for (const gem of col) { gem.oy += (y - b.findIndex(r => r[x] === gem)) * -C; b[y][x] = gem; y--; } let k = 1; for (; y >= 0; y--, k++) b[y][x] = { k: rnd(), oy: -k * C - 60 }; }
      a.score(pts); return true;
    };
    const cell = (x, y) => { const c = Math.floor((x - OX) / C), r = Math.floor((y - OY) / C); return c >= 0 && r >= 0 && c < N && r < N ? [c, r] : null; };
    const trySwap = (p, q) => { if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) !== 1) return false; swap(p, q); [p, q].forEach(([x, y], i) => { const o = i ? p : q; b[y][x].ox = (o[0] - x) * C; b[y][x].oy += (o[1] - y) * C; }); if (!matches().size) { swap(p, q); [p, q].forEach(([x, y]) => { b[y][x].ox = 0; b[y][x].oy = 0; }); msg = 'No match'; mt = 30; } else busy = 12; return true; };
    return {
      down(x, y) { const c = cell(x, y); if (!c || busy) return; if (sel && trySwap(sel, c)) sel = null; else sel = c; },
      up(x, y) { const c = cell(x, y); if (sel && c && !busy && (c[0] !== sel[0] || c[1] !== sel[1])) { if (trySwap(sel, c)) sel = null; } },
      update() {
        if (--time <= 0) return a.end(pts); mt--; fx = fx.filter(f => --f.t > 0);
        let moving = false; b.forEach(r => r.forEach(gem => { gem.oy = (gem.oy || 0) * .78; gem.ox = (gem.ox || 0) * .7; if (Math.abs(gem.oy) > .5 || Math.abs(gem.ox) > .5) moving = true; else { gem.oy = 0; gem.ox = 0; } }));
        if (busy) busy--; else if (!moving && resolve()) busy = 10;
      },
      draw() {
        a.rect(0, 0, W, H, '#1d1033'); a.rect(OX - 4, OY - 4, C * N + 8, C * N + 8, '#2d1b4e');
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          const gem = b[y][x], cx = OX + x * C + C / 2 + (gem.ox || 0), cy = OY + y * C + C / 2 + gem.oy; if ((x + y) % 2) a.rect(OX + x * C, OY + y * C, C, C, '#25163f'); if (gem.k < 0) continue;
          g.fillStyle = K[gem.k]; g.beginPath(); const n = 3 + gem.k; for (let i = 0; i < n; i++) { const t = i / n * 6.283 - Math.PI / 2; g.lineTo(cx + Math.cos(t) * 21, cy + Math.sin(t) * 21); } g.fill(); a.circle(cx - 6, cy - 7, 5, 'rgba(255,255,255,.5)');
        }
        if (sel) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(OX + sel[0] * C + 2, OY + sel[1] * C + 2, C - 4, C - 4); }
        fx.forEach(f => a.circle(f.x, f.y, (15 - f.t) * 2.5, `rgba(255,255,255,${f.t / 18})`));
        a.text('⏱ ' + Math.ceil(time / 60), 24, 20, 18, time < 600 ? '#ef5350' : '#fff'); a.text(String(pts), W - 24, 20, 18, '#ffeb3b', 'right'); if (mt > 0) a.text(msg, W / 2, 20, 16, '#ce93d8', 'center');
      }
    };
  })
});

// ---------- Sky Hopper: bounce up forever ----------
GAMES.push({
  id: 'skyhopper', title: 'Sky Hopper', cat: 'arcade', emoji: '🐸', color: '#7cb342',
  howto: '← → or A D (or hold the left/right side) to steer. You bounce by yourself. Springs launch you high, cracked clouds break. Go off one side to come back on the other.',
  start: canvasGame(a => {
    const { g, W, H } = a, p = { x: W / 2, y: 400, vx: 0, vy: -11 }, plats = []; let top = 480, cam = 0, best = 0, face = 1;
    const add = y => { const h = Math.min(1, -y / 20000), r = Math.random(), kind = r < .08 ? 'spring' : r < .08 + .25 * h ? 'break' : r < .1 + .45 * h ? 'move' : 'plain'; plats.push({ x: rand(10, W - 80), y, kind, d: rand(-1.5, 1.5) || 1, gone: false }); };
    plats.push({ x: W / 2 - 35, y: 440, kind: 'plain', d: 0 }); for (let y = 380; y > -600; y -= 60) add(y);
    return {
      update() {
        const want = (a.right ? 1 : 0) - (a.left ? 1 : 0); if (want) face = want; p.vx += (want * 6 - p.vx) * .2; p.x += p.vx; if (p.x < -15) p.x = W + 15; if (p.x > W + 15) p.x = -15;
        p.vy = Math.min(12, p.vy + .34); const py = p.y; p.y += p.vy;
        for (const q of plats) {
          if (q.kind === 'move') { q.x += q.d; if (q.x < 0 || q.x > W - 70) q.d = -q.d; }
          if (p.vy > 0 && !q.gone && py + 18 <= q.y && p.y + 18 >= q.y && p.x > q.x - 10 && p.x < q.x + 80) { if (q.kind === 'break') { q.gone = true; continue; } p.vy = q.kind === 'spring' ? -18 : -11; p.y = q.y - 18; }
        }
        cam = Math.min(cam, p.y - 220); best = Math.max(best, -cam); while (top > cam - 100) { const last = plats[plats.length - 1].y; add(last - rand(55, 70 + Math.min(45, best / 300))); top = plats[plats.length - 1].y; }
        for (let i = plats.length; i--;) if (plats[i].y > cam + H + 60) plats.splice(i, 1);
        a.score(best / 10); if (p.y > cam + H + 40) a.end(best / 10);
      },
      draw() {
        const sky = g.createLinearGradient(0, 0, 0, H), k = Math.min(1, best / 15000); sky.addColorStop(0, `hsl(${210 - k * 160},70%,${70 - k * 50}%)`); sky.addColorStop(1, `hsl(${200 - k * 150},70%,${85 - k * 50}%)`); g.fillStyle = sky; g.fillRect(0, 0, W, H);
        for (let i = 0; i < 8; i++) { const y = ((i * 170 - cam * .3) % 680) - 100; a.circle((i * 131) % W, y, 30, 'rgba(255,255,255,.25)'); a.circle((i * 131) % W + 28, y + 8, 22, 'rgba(255,255,255,.25)'); }
        for (const q of plats) { if (q.gone) continue; const y = q.y - cam, c = { plain: '#fff', move: '#b3e5fc', break: '#bcaaa4', spring: '#fff' }[q.kind]; g.fillStyle = c; g.beginPath(); g.roundRect(q.x, y, 70, 12, 6); g.fill(); if (q.kind === 'break') a.line(q.x + 30, y, q.x + 38, y + 12, '#6d4c41', 2); if (q.kind === 'spring') { a.rect(q.x + 28, y - 10, 14, 10, '#9e9e9e'); a.rect(q.x + 25, y - 13, 20, 4, '#e53935'); } }
        const x = p.x, y = p.y - cam; a.circle(x, y, 16, '#8bc34a'); a.circle(x - 6 + face * 2, y - 10, 6, '#fff'); a.circle(x + 6 + face * 2, y - 10, 6, '#fff'); a.circle(x - 5 + face * 3, y - 10, 2.5, '#111'); a.circle(x + 7 + face * 3, y - 10, 2.5, '#111'); a.line(x - 6, y + 5, x + 6, y + 5, '#33691e', 2);
        a.text(Math.floor(best / 10) + ' m', 14, 22, 18, '#fff');
      }
    };
  })
});

// ---------- Road Hopper: cross roads and rivers ----------
GAMES.push({
  id: 'roadhopper', title: 'Road Hopper', cat: 'arcade', emoji: '🐔', color: '#f9a825',
  howto: 'Arrow keys / WASD to hop (or tap above, left or right of the chicken). Dodge cars, ride the logs across rivers, and don’t fall behind!',
  start: canvasGame(a => {
    const { g, W, H } = a, C = 40, COLS = 12, lanes = []; let px = 6, py = 0, hop = 0, ride = 0, best = 0, cam = -9, dead = 0, fromX = 6, fromY = 0;
    const lane = i => { while (lanes.length <= i + 20) { const k = lanes.length, prev = lanes[k - 1]?.t; let t = k < 3 ? 'grass' : Math.random() < .35 ? 'grass' : Math.random() < .6 ? 'road' : 'river'; if (t === 'river' && prev === 'river' && lanes[k - 2]?.t === 'river') t = 'grass'; const L = { t, d: Math.random() < .5 ? 1 : -1, sp: 0, things: [] }, hard = Math.min(1, k / 250);
      if (t === 'grass') { for (let c = 0; c < COLS; c++) if (k > 2 && Math.random() < .22 && c !== 6) L.things.push({ x: c * C, w: C }); }
      else if (t === 'road') { L.sp = rand(1.2, 2.2 + hard * 2.2) * L.d; const n = 2 + (Math.random() < .3 + hard * .4); for (let i = 0; i < n; i++) L.things.push({ x: i * (W + 120) / n + rand(0, 60), w: Math.random() < .25 ? 100 : 56 }); }
      else { L.sp = rand(.8, 1.6 + hard) * L.d; const n = 3; for (let i = 0; i < n; i++) L.things.push({ x: i * (W + 160) / n + rand(0, 40), w: rand(110, 160 - hard * 30) }); }
      lanes.push(L); } return lanes[i]; };
    lane(0);
    const blocked = (x, y) => x < 0 || x >= COLS || lane(y).t === 'grass' && lane(y).things.some(t => Math.round(t.x / C) === x) || y < best - 4;
    const go = (dx, dy) => { if (hop || dead) return; const nx = px + dx, ny = py + dy; if (blocked(nx, ny)) return; fromX = px + ride / C; fromY = py; px = nx; py = ny; ride = 0; hop = 8; };
    return {
      key(k) { const m = { arrowup: [0, 1], w: [0, 1], arrowdown: [0, -1], s: [0, -1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] }[k]; if (m) go(...m); },
      down(x, y) { const sx = (px + .5) * C + ride, sy = H - ((py - cam) * C) - C / 2; if (Math.abs(y - sy) > Math.abs(x - sx)) go(0, y < sy ? 1 : -1); else go(x < sx ? -1 : 1, 0); },
      update() {
        for (let i = Math.max(0, Math.floor(cam) - 2); i < cam + 16; i++) { const L = lane(i); for (const t of L.things) if (L.sp) { t.x += L.sp; if (L.sp > 0 && t.x > W + 40) t.x -= W + t.w + 120; if (L.sp < 0 && t.x < -t.w - 40) t.x += W + t.w + 120; } }
        if (dead) { if (++dead > 40) a.end(best); return; }
        if (hop) { hop--; return; }
        const L = lane(py), x = (px + .5) * C + ride;
        if (L.t === 'road' && L.things.some(t => x > t.x - 12 && x < t.x + t.w + 12)) dead = 1;
        if (L.t === 'river') { const log = L.things.find(t => x > t.x + 4 && x < t.x + t.w - 4); if (log) { ride += L.sp; if (x + L.sp < 0 || x + L.sp > W) dead = 1; } else dead = 1; } else if (ride) { px = clamp(Math.round(px + ride / C), 0, COLS - 1); ride = 0; }
        best = Math.max(best, py); cam += Math.max(.008 + Math.min(.02, best / 6000), (py - 4 - cam) * .05);
        if (py < cam - 1) dead = 1; a.score(best);
      },
      draw() {
        for (let i = Math.floor(cam) - 1; i < cam + 13; i++) {
          const L = lane(Math.max(0, i)), y = H - (i - cam + 1) * C;
          a.rect(0, y, W, C, { grass: i % 2 ? '#8bc34a' : '#7cb342', road: '#455a64', river: '#29b6f6' }[L.t]);
          if (L.t === 'road') for (let x = 0; x < W; x += 50) a.rect(x, y + C / 2 - 1, 24, 2, '#cfd8dc');
          for (const t of L.things) {
            if (L.t === 'grass') { a.circle(t.x + C / 2, y + C / 2 - 4, 15, '#2e7d32'); a.rect(t.x + C / 2 - 4, y + C / 2 + 8, 8, 10, '#5d4037'); }
            else if (L.t === 'road') { g.fillStyle = t.w > 60 ? '#ff7043' : ['#e53935', '#fdd835', '#1e88e5', '#8e24aa'][Math.abs(Math.round(t.x * 0 + i)) % 4]; g.beginPath(); g.roundRect(t.x, y + 6, t.w, C - 12, 6); g.fill(); a.rect(t.x + (L.sp > 0 ? t.w - 16 : 6), y + 10, 10, C - 20, '#b3e5fc'); }
            else { g.fillStyle = '#8d6e63'; g.beginPath(); g.roundRect(t.x, y + 7, t.w, C - 14, 12); g.fill(); a.line(t.x + 10, y + C / 2, t.x + t.w - 10, y + C / 2, '#6d4c41', 2); }
          }
        }
        const k = hop / 8, cx = ((px + (fromX - px) * k) + .5) * C + (hop ? 0 : ride), cy = H - (((py + (fromY - py) * k)) - cam + .5) * C - Math.sin(k * Math.PI) * 14;
        if (dead) { a.text('💥', cx, cy, 34, '#fff', 'center'); } else { a.rect(cx - 12, cy - 12, 24, 24, '#fff'); a.rect(cx - 3, cy - 18, 6, 6, '#e53935'); a.rect(cx + 2, cy - 8, 4, 4, '#111'); a.rect(cx + 8, cy - 4, 7, 5, '#ffb300'); }
        a.text(String(best), 14, 24, 22, '#fff');
      }
    };
  })
});

// ---------- Piano Rush: tap the dark tiles ----------
GAMES.push({
  id: 'pianorush', title: 'Piano Rush', cat: 'arcade', emoji: '🎹', color: '#212121',
  howto: 'Tap only the dark tiles, lowest first. Keys D F J K, or click/tap. Miss one or hit a white space and it’s over. It keeps speeding up!',
  start: canvasGame(a => {
    const { g, W, H } = a, CW = W / 4, TH = 120; let tiles = [], sp = 3.2, hits = 0, bad = null, t = 0, ctx;
    for (let i = 0; i < 6; i++) tiles.push({ c: Math.random() * 4 | 0, y: 260 - i * TH, hit: false });
    const note = n => { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); const o = ctx.createOscillator(), v = ctx.createGain(); o.frequency.value = 262 * Math.pow(2, [0, 2, 4, 5, 7, 9, 11, 12][n % 8] / 12); v.gain.setValueAtTime(.15, ctx.currentTime); v.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + .35); o.connect(v).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + .4); } catch (e) {} };
    const press = c => { const low = tiles.find(x => !x.hit); if (!low) return; if (low.c === c) { low.hit = true; hits++; note(hits); a.score(hits); } else { bad = { c, y: low.y }; a.end(hits); } };
    return {
      key(k) { const c = 'dfjk'.indexOf(k); if (c >= 0) press(c); }, down(x) { press(clamp(Math.floor(x / CW), 0, 3)); },
      update() {
        t++; if (hits) sp = Math.min(11, 3.2 + hits * .045); else return;
        tiles.forEach(x => x.y += sp);
        if (tiles.some(x => !x.hit && x.y > H)) { const m = tiles.find(x => !x.hit && x.y > H); m.y = H - TH; bad = { c: m.c, y: H - TH, miss: 1 }; return a.end(hits); }
        while (tiles[tiles.length - 1].y > -TH) { const last = tiles[tiles.length - 1]; tiles.push({ c: Math.random() * 4 | 0, y: last.y - TH, hit: false }); }
        tiles = tiles.filter(x => x.y < H + TH);
      },
      draw() {
        a.rect(0, 0, W, H, '#fafafa'); for (let i = 1; i < 4; i++) a.line(i * CW, 0, i * CW, H, '#ddd', 1);
        tiles.forEach(x => { a.rect(x.c * CW + 1, x.y + 1, CW - 2, TH - 2, x.hit ? '#cfd8dc' : '#111'); });
        if (bad) a.rect(bad.c * CW + 1, bad.y + 1, CW - 2, TH - 2, bad.miss ? 'rgba(229,57,53,.6)' : '#e53935');
        if (!hits) { const low = tiles[0]; a.text('START', low.c * CW + CW / 2, low.y + TH / 2, 20, '#fff', 'center'); }
        ['D', 'F', 'J', 'K'].forEach((k, i) => a.text(k, i * CW + CW / 2, H - 16, 14, '#9e9e9e', 'center'));
        a.text(String(hits), W / 2, 34, 32, '#e53935', 'center');
      }
    };
  })
});

// ---------- Fruit Slice: swipe to slice ----------
GAMES.push({
  id: 'fruitslice', title: 'Fruit Slice', cat: 'arcade', emoji: '🍉', color: '#43a047',
  howto: 'Hold the mouse button (or your finger) and swipe across fruit to slice it. Don’t slice the bombs! Dropping 3 fruit ends the game.',
  start: canvasGame(a => {
    const { g, W, H } = a, F = ['🍉', '🍊', '🍎', '🍋', '🍇', '🍑', '🥝', '🍍']; let items = [], halves = [], trail = [], lives = 3, pts = 0, t = 0, next = 40, combo = 0, ct = 0, msg = '', mt = 0, lastX = null, lastY = null;
    const toss = () => { const n = 1 + (Math.random() * Math.min(5, 1 + t / 1200) | 0); for (let i = 0; i < n; i++) { const bomb = Math.random() < Math.min(.25, .06 + t / 12000); items.push({ x: rand(80, W - 80), y: H + 30, vx: rand(-2.2, 2.2), vy: -rand(11.5, 14.5), r: 28, e: bomb ? '💣' : F[Math.random() * F.length | 0], bomb, rot: 0, vr: rand(-.1, .1) }); } };
    const segHit = (x1, y1, x2, y2, it) => { const dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy || 1, k = clamp(((it.x - x1) * dx + (it.y - y1) * dy) / L, 0, 1); return Math.hypot(x1 + dx * k - it.x, y1 + dy * k - it.y) < it.r; };
    return {
      update() {
        t++; mt--; if (--next <= 0) { toss(); next = Math.max(38, 95 - t / 60); }
        if (a.held) { if (lastX !== null) { for (const it of items) if (!it.cut && Math.hypot(a.mx - lastX, a.my - lastY) > 4 && segHit(lastX, lastY, a.mx, a.my, it)) { it.cut = true; if (it.bomb) { msg = '💥'; return a.end(pts); } pts += 1; combo++; ct = 12; const ang = Math.atan2(a.my - lastY, a.mx - lastX) + Math.PI / 2; for (const s of [-1, 1]) halves.push({ x: it.x, y: it.y, vx: it.vx + Math.cos(ang) * s * 2.5, vy: it.vy + Math.sin(ang) * s * 2.5, e: it.e, rot: it.rot, vr: s * .12, s }); } trail.push([a.mx, a.my, 10]); } lastX = a.mx; lastY = a.my; } else { lastX = lastY = null; }
        if (ct > 0 && --ct === 0) { if (combo >= 3) { pts += combo; msg = combo + ' fruit combo! +' + combo; mt = 60; } combo = 0; }
        for (const it of items) { it.x += it.vx; it.y += it.vy; it.vy += .22; it.rot += it.vr; if (!it.cut && !it.bomb && it.vy > 0 && it.y > H + 40) { it.cut = true; if (--lives <= 0) return a.end(pts); } }
        halves.forEach(h => { h.x += h.vx; h.y += h.vy; h.vy += .3; h.rot += h.vr; });
        items = items.filter(i => !i.cut && i.y < H + 60); halves = halves.filter(h => h.y < H + 60); trail = trail.filter(p => --p[2] > 0); a.score(pts);
      },
      draw() {
        const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#5d4037'); bg.addColorStop(1, '#3e2723'); g.fillStyle = bg; g.fillRect(0, 0, W, H); for (let i = 0; i < 6; i++) a.rect(0, i * 80 + 38, W, 3, '#4e342e');
        const emo = (x, y, e, r, clip) => { g.save(); g.translate(x, y); g.rotate(r); if (clip) { g.beginPath(); g.rect(clip < 0 ? -40 : 0, -40, 40, 80); g.clip(); } g.font = '52px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, 0, 0); g.restore(); };
        halves.forEach(h => emo(h.x, h.y, h.e, h.rot, h.s)); items.forEach(i => emo(i.x, i.y, i.e, i.rot));
        if (trail.length > 1) { g.lineCap = 'round'; for (let i = 1; i < trail.length; i++) a.line(trail[i - 1][0], trail[i - 1][1], trail[i][0], trail[i][1], `rgba(255,255,255,${trail[i][2] / 10})`, trail[i][2] * 1.2); }
        a.text(String(pts), 16, 26, 26, '#ffeb3b'); a.text('❌'.repeat(3 - lives) + '⚪'.repeat(Math.max(0, lives)), W - 14, 24, 16, '#fff', 'right'); if (mt > 0) a.text(msg, W / 2, 90, 22, '#fff', 'center');
        if (t < 150) a.text('Hold and swipe to slice!', W / 2, H / 2, 20, '#fff', 'center');
      }
    };
  })
});

// ---------- Cave Copter: hold to fly ----------
GAMES.push({
  id: 'cavecopter', title: 'Cave Copter', cat: 'arcade', emoji: '🚁', color: '#6d4c41',
  howto: 'Hold the mouse, a finger or Space to fly up. Let go to drop. Don’t touch the cave walls or the rocks!',
  start: canvasGame(a => {
    const { g, W, H } = a, X = 110; let y = 240, vy = 0, d = 0, sp = 3.2, rocks = [], smoke = [], seed = rand(0, 99), started = false;
    const gap = x => Math.max(150, 330 - x / 60), mid = x => 240 + Math.sin(x / 260 + seed) * 70 + Math.sin(x / 97 + seed * 2) * 30 * Math.min(1, x / 3000);
    const topY = x => mid(x) - gap(x) / 2, botY = x => mid(x) + gap(x) / 2;
    return {
      update() {
        const up = a.held || a.keys.has(' ') || a.keys.has('arrowup'); if (up) started = true; if (!started) return;
        vy += up ? -.42 : .38; vy = clamp(vy, -6, 7); y += vy; d += sp; sp = Math.min(7, sp + .0012);
        if (!rocks.length || rocks[rocks.length - 1].x < d + W - 260) { const x = d + W + 40, h = rand(50, 70 + Math.min(40, d / 200)); rocks.push({ x, y: rand(topY(x) + 10, botY(x) - h - 10), h }); }
        rocks = rocks.filter(r => r.x > d - 60); if (Math.random() < .5) smoke.push({ x: d + X - 26, y, t: 25 }); smoke = smoke.filter(s => --s.t > 0);
        const wx = d + X; if (y - 9 < topY(wx) || y + 9 > botY(wx) || rocks.some(r => wx + 18 > r.x && wx - 18 < r.x + 26 && y + 9 > r.y && y - 9 < r.y + r.h)) a.end(d / 10);
        a.score(d / 10);
      },
      draw() {
        a.rect(0, 0, W, H, '#1a1208'); g.fillStyle = '#795548';
        g.beginPath(); g.moveTo(0, 0); for (let x = 0; x <= W; x += 8) g.lineTo(x, topY(d + x)); g.lineTo(W, 0); g.fill();
        g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, botY(d + x)); g.lineTo(W, H); g.fill();
        g.fillStyle = '#5d4037'; for (let x = 0; x <= W; x += 8) { g.fillRect(x, topY(d + x) - 6, 8, 6); g.fillRect(x, botY(d + x), 8, 6); }
        rocks.forEach(r => { a.rect(r.x - d, r.y, 26, r.h, '#8d6e63'); a.rect(r.x - d, r.y, 6, r.h, '#a1887f'); });
        smoke.forEach(s => a.circle(s.x - d, s.y, (25 - s.t) * .5, `rgba(200,200,200,${s.t / 60})`));
        g.save(); g.translate(X, y); g.rotate(vy * .05); a.rect(-18, -9, 30, 18, '#fdd835'); a.rect(4, -6, 10, 10, '#b3e5fc'); a.rect(-34, -3, 18, 5, '#fbc02d'); a.line(-22, -16, 22, -16, '#ddd', 3); a.line(0, -16, 0, -9, '#999', 2); a.line(-20, 13, 12, 13, '#555', 2); g.restore();
        a.text(Math.floor(d / 10) + ' m', 14, 24, 18, '#fff'); if (!started) a.text('Hold to fly', W / 2, 330, 22, '#fff', 'center');
      }
    };
  })
});

// ---------- Color Gate: pass through matching colors ----------
GAMES.push({
  id: 'colorgate', title: 'Color Gate', cat: 'arcade', emoji: '🎨', color: '#ec407a',
  howto: 'Tap, click or press Space to hop up. Only pass through the part of each ring that matches your ball’s color. Stars give points, swirls change your color.',
  start: canvasGame(a => {
    const { g, W, H } = a, CX = W / 2, CL = ['#00e5ff', '#ffea00', '#ff4081', '#7c4dff'], obs = []; let by = 380, vy = 0, col = 0, cam = 0, pts = 0, started = false, t = 0, next = 160;
    const add = () => { const y = next, k = obs.length; obs.push({ y, R: 75 + (k % 3) * 8, sp: (.018 + Math.min(.03, k * .0015)) * (k % 2 ? -1 : 1), rot: rand(0, 6), star: true }); obs.push({ y: y - 130, sw: true }); next -= 260; };
    for (let i = 0; i < 4; i++) add();
    const segAt = (o, ang) => Math.floor((((ang - o.rot) % 6.283) + 6.283) % 6.283 / (Math.PI / 2));
    const hop = () => { started = true; vy = -7.2; };
    return {
      down() { hop() }, key(k) { if (k === ' ' || k === 'arrowup' || k === 'w') hop(); },
      update() {
        t++; if (!started) return; vy = Math.min(9, vy + .38); const py = by; by += vy; cam = Math.min(cam, by - 300);
        for (const o of obs) {
          if (o.sw) { if (!o.used && Math.abs(by - o.y) < 16) { o.used = true; let c; do c = Math.random() * 4 | 0; while (c === col); col = c; } continue; }
          o.rot += o.sp; if (o.star && Math.abs(by - o.y) < 14) { o.star = false; pts++; a.score(pts); }
          for (const [ey, ang] of [[o.y + o.R, Math.PI / 2], [o.y - o.R, -Math.PI / 2]]) { const lo = Math.min(py, by) - 10, hi = Math.max(py, by) + 10; if (ey + 8 > lo && ey - 8 < hi && segAt(o, ang) !== col) return a.end(pts); }
        }
        if (obs[obs.length - 1].y > cam - 300) add(); while (obs.length && obs[0].y > cam + H + 200) obs.shift();
        if (by > cam + H + 20) a.end(pts);
      },
      draw() {
        a.rect(0, 0, W, H, '#141018');
        for (const o of obs) { const y = o.y - cam; if (y < -150 || y > H + 150) continue;
          if (o.sw) { if (!o.used) for (let i = 0; i < 4; i++) { g.fillStyle = CL[i]; g.beginPath(); g.moveTo(CX, y); g.arc(CX, y, 12, i * 1.571 + t * .05, (i + 1) * 1.571 + t * .05); g.fill(); } continue; }
          for (let i = 0; i < 4; i++) { g.strokeStyle = CL[i]; g.lineWidth = 16; g.beginPath(); g.arc(CX, y, o.R, o.rot + i * 1.571 + .02, o.rot + (i + 1) * 1.571 - .02); g.stroke(); }
          if (o.star) a.text('★', CX, y, 26, '#fff', 'center'); }
        a.circle(CX, by - cam, 10, CL[col]); a.text(String(pts), 20, 30, 26, '#fff'); if (!started) a.text('Tap to start', CX, 450, 18, '#aaa', 'center');
      }
    };
  })
});

// ---------- Box Push: push crates onto targets ----------
// # wall, $ box, . target, @ you, * box on target, + you on target
const BOXES = [
  ['#######', '#@ $ .#', '#######'],
  ['######', '#    #', '# $$ #', '#.@ .#', '######'],
  ['########', '#  .  ##', '# $#$  #', '#  @ . #', '########'],
  ['#######', '#.  # #', '# $   #', '## #$ #', '# . @ #', '#######'],
  ['  ####', '###  #', '#. $ #', '#.$@ ##', '#. $  #', '#  #  #', '#######'],
  ['########', '#   .  #', '# $$#  #', '# .  @ #', '###  $.#', '  ######']
];
const boxParse = L => { const w = new Set(), goals = new Set(), boxes = new Set(); let p; L.forEach((r, y) => [...r].forEach((ch, x) => { const k = x + ',' + y; if (ch === '#') w.add(k); if ('.*+'.includes(ch)) goals.add(k); if ('$*'.includes(ch)) boxes.add(k); if ('@+'.includes(ch)) p = [x, y]; })); return { w, goals, boxes, p, wd: Math.max(...L.map(r => r.length)), ht: L.length }; };
GAMES.push({
  id: 'boxpush', title: 'Box Push', cat: 'puzzle', emoji: '📦', color: '#8d6e63',
  howto: 'Arrow keys / WASD (or tap next to yourself) to walk. Push every box onto a ★. You can’t pull boxes! Z undoes a move, R restarts the level.',
  start: canvasGame(a => {
    const { g, W, H } = a; let n = 0, s, hist = [], moves = 0, pts = 0, done = 0;
    const load = () => { s = boxParse(BOXES[n]); hist = []; moves = 0; s.floor = new Set(); const q = [s.p]; s.floor.add(s.p.join()); while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (x + dx) + ',' + (y + dy); if (!s.w.has(k) && !s.floor.has(k) && x + dx >= 0 && y + dy >= 0 && x + dx < s.wd && y + dy < s.ht) { s.floor.add(k); q.push([x + dx, y + dy]); } } } }; load();
    const go = (dx, dy) => {
      if (done) return; const [x, y] = s.p, nk = (x + dx) + ',' + (y + dy), bk = (x + 2 * dx) + ',' + (y + 2 * dy);
      if (s.w.has(nk)) return; if (s.boxes.has(nk)) { if (s.w.has(bk) || s.boxes.has(bk)) return; hist.push([s.p, new Set(s.boxes)]); s.boxes.delete(nk); s.boxes.add(bk); } else hist.push([s.p, new Set(s.boxes)]);
      s.p = [x + dx, y + dy]; moves++;
      if ([...s.boxes].every(b => s.goals.has(b))) { pts += Math.max(20, 100 - moves); a.score(pts); done = 60; }
    };
    return {
      key(k) { const m = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] }[k]; if (m) go(...m); if (k === 'z' && hist.length) { const h = hist.pop(); s.p = h[0]; s.boxes = h[1]; moves++; } if (k === 'r') load(); },
      down(x, y) { const C = Math.min(56, Math.floor(420 / Math.max(s.wd, s.ht))), ox = (W - s.wd * C) / 2, oy = (440 - s.ht * C) / 2, px = ox + (s.p[0] + .5) * C, py = oy + (s.p[1] + .5) * C, dx = x - px, dy = y - py; if (Math.abs(dx) > Math.abs(dy)) go(Math.sign(dx), 0); else go(0, Math.sign(dy)); },
      update() { if (done && --done === 0) { if (++n === BOXES.length) { n--; return a.end(pts); } load(); } },
      draw() {
        a.rect(0, 0, W, H, '#3e2f28'); const C = Math.min(56, Math.floor(420 / Math.max(s.wd, s.ht))), ox = (W - s.wd * C) / 2, oy = (440 - s.ht * C) / 2;
        for (let y = 0; y < s.ht; y++) for (let x = 0; x < s.wd; x++) { const k = x + ',' + y, X = ox + x * C, Y = oy + y * C; if (s.w.has(k)) { a.rect(X, Y, C, C, '#795548'); a.rect(X + 2, Y + 2, C - 4, C / 2 - 3, '#8d6e63'); a.rect(X + 2, Y + C / 2 + 1, C - 4, C / 2 - 3, '#8d6e63'); } else if (s.floor.has(k)) a.rect(X, Y, C, C, (x + y) % 2 ? '#d7ccc8' : '#cfc3bd'); if (s.goals.has(k)) a.text('★', X + C / 2, Y + C / 2, C * .5, '#ff7043', 'center'); }
        for (let y = 0; y < s.ht; y++) for (let x = 0; x < s.wd; x++) { const k = x + ',' + y; if (s.boxes.has(k)) { const X = ox + x * C, Y = oy + y * C, on = s.goals.has(k); a.rect(X + 4, Y + 4, C - 8, C - 8, on ? '#66bb6a' : '#ffb74d'); g.strokeStyle = on ? '#2e7d32' : '#e65100'; g.lineWidth = 3; g.strokeRect(X + 8, Y + 8, C - 16, C - 16); a.line(X + 8, Y + 8, X + C - 8, Y + C - 8, g.strokeStyle, 3); } }
        const X = ox + (s.p[0] + .5) * C, Y = oy + (s.p[1] + .5) * C; a.circle(X, Y, C * .33, '#42a5f5'); a.circle(X - C * .1, Y - C * .07, C * .06, '#fff'); a.circle(X + C * .1, Y - C * .07, C * .06, '#fff');
        a.text(`Level ${n + 1}/${BOXES.length}   Moves ${moves}`, 14, 462, 15); a.text('Z undo · R restart', W - 14, 462, 13, '#bcaaa4', 'right'); if (done) a.text('Solved!', W / 2, 30, 26, '#a5d6a7', 'center');
      }
    };
  })
});
