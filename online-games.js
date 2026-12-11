// Multiplayer games: 2 players on one keyboard, or 2-4 players online with a room code.
// Online play links browsers directly with PeerJS (free public connection server). The host's browser runs the game.
const PEER_LIB = 'https://cdnjs.cloudflare.com/ajax/libs/peerjs/1.5.4/peerjs.min.js';
const NET_COLORS = ['#29b6f6', '#ef5350', '#66bb6a', '#ffca28'], NET_NAMES = ['Blue', 'Red', 'Green', 'Yellow'];
const loadPeer = () => window.Peer ? Promise.resolve() : new Promise((ok, bad) => { const s = document.createElement('script'); s.src = PEER_LIB; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = () => bad(new Error('blocked')); document.head.append(s); });

// def: { maxP, init(n), step(s, inputs) (sets s.done = winner index when the match ends), draw(a, s, me), help }
const netGame = def => canvasGame(a => {
  const { W, H } = a, roomId = c => 'popcorn-mathingb-' + c.toLowerCase();
  let mode = 'menu', s = null, peer = null, conns = [], host = null, code = '', status = '', me = 0, remote = [], sent = '', t = 0, starting = false;
  const keysOf = m => ({ u: m.u.some(k => a.keys.has(k)), d: m.d.some(k => a.keys.has(k)), l: m.l.some(k => a.keys.has(k)), r: m.r.some(k => a.keys.has(k)), f: m.f.some(k => a.keys.has(k)) });
  const P1 = { u: ['w'], d: ['s'], l: ['a'], r: ['d'], f: [' ', 'f'] }, P2 = { u: ['arrowup'], d: ['arrowdown'], l: ['arrowleft'], r: ['arrowright'], f: ['enter', '/'] };
  const anyIn = () => { const x = keysOf(P1), y = keysOf(P2), touchFire = a.held && a.my > H * .75 && a.mx > W / 3 && a.mx < W * 2 / 3; return { u: x.u || y.u || (a.up && !touchFire), d: x.d || y.d, l: x.l || y.l || (a.left && !touchFire), r: x.r || y.r || (a.right && !touchFire), f: x.f || y.f || touchFire }; };
  const myScore = () => s ? (s.pts ? s.pts[me] || 0 : 0) * 10 + (s.done === me ? 50 : 0) : 0;
  const send = (c, m) => { try { if (c && c.open) c.send(m); } catch (e) {} };
  const fail = e => { const k = e && e.type; status = k === 'peer-unavailable' ? 'No game with that code. Check it and try again.' : k === 'unavailable-id' ? 'That room code is taken, try again.' : 'Could not reach the online server. It may be blocked on this network.'; mode = 'menu'; if (peer) { try { peer.destroy(); } catch (x) {} peer = null; } };
  const local = () => { mode = 'local'; s = def.init(2); me = 0; status = ''; };
  const hostGame = async () => {
    status = 'Connecting…'; mode = 'wait';
    try { await loadPeer(); } catch (e) { return fail(); }
    code = Array.from({ length: 4 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ'[Math.random() * 23 | 0]).join('');
    peer = new Peer(roomId(code)); peer.on('error', fail);
    peer.on('open', () => { mode = 'lobby'; status = ''; window.popcornRoom = code; });
    peer.on('connection', c => {
      c.on('open', () => { if (mode !== 'lobby' || conns.length >= def.maxP - 1) { send(c, { full: 1 }); setTimeout(() => c.close(), 300); return; } conns.push(c); remote[conns.length] = {}; conns.forEach((x, i) => send(x, { you: i + 1, n: conns.length + 1 })); });
      c.on('data', m => { const i = conns.indexOf(c) + 1; if (i > 0 && m && m.in) remote[i] = m.in; });
      c.on('close', () => { const i = conns.indexOf(c); if (i < 0) return; if (mode === 'lobby') { conns.splice(i, 1); remote.splice(i + 1, 1); conns.forEach((x, j) => send(x, { you: j + 1, n: conns.length + 1 })); } else remote[i + 1] = {}; });
    });
  };
  const joinGame = async () => {
    const c = (prompt('Type the 4-letter room code:') || '').trim().toUpperCase(); if (!/^[A-Z]{4}$/.test(c)) { status = c ? 'Room codes are 4 letters.' : ''; return; }
    status = 'Connecting…'; mode = 'wait'; code = c;
    try { await loadPeer(); } catch (e) { return fail(); }
    peer = new Peer(); peer.on('error', fail);
    peer.on('open', () => {
      host = peer.connect(roomId(code), { reliable: true });
      host.on('open', () => { mode = 'joined'; status = 'Joined! Waiting for the host to start…'; });
      host.on('data', m => { if (m.full) { status = 'That game is full or already started.'; mode = 'menu'; } if (m.you) { me = m.you; status = `You are ${NET_NAMES[me]}. ${m.n} players in the room. Waiting for the host…`; } if (m.s) { s = m.s; if (mode !== 'client') mode = 'client'; if (s.done >= 0 && s.done !== undefined) a.end(myScore()); } });
      host.on('close', () => { if (!(s && s.done >= 0)) { status = 'The host left the game.'; mode = 'menu'; s = null; } });
    });
  };
  const startOnline = () => { if (conns.length < 1 || starting) return; starting = true; mode = 'host'; s = def.init(conns.length + 1); me = 0; };
  const pick = i => { if (mode === 'menu') { if (i === 0) local(); if (i === 1) hostGame(); if (i === 2) joinGame(); } else if (mode === 'lobby' && i === 3) startOnline(); };
  return {
    stop() { if (peer) { try { peer.destroy(); } catch (e) {} peer = null; } if (window.popcornRoom === code) window.popcornRoom = null; },
    key(k) { if (mode === 'menu' && '123'.includes(k)) pick(k - 1); if (mode === 'lobby' && k === 'enter') pick(3); },
    down(x, y) { if (mode === 'menu' && x > 90 && x < 390) { const i = Math.floor((y - 170) / 74); if (i >= 0 && i < 3 && (y - 170) % 74 < 60) pick(i); } if (mode === 'lobby' && y > 380 && y < 440 && x > 140 && x < 340) pick(3); },
    update() {
      t++;
      if (mode === 'local') { def.step(s, [keysOf(P1), keysOf(P2)]); a.score((s.pts[0] || 0) * 10); if (s.done >= 0) a.end((s.pts[0] || 0) * 10 + (s.done === 0 ? 50 : 0)); }
      if (mode === 'host') { def.step(s, [anyIn(), ...remote.slice(1)]); if (t % 3 === 0 || s.done >= 0) { const m = { s }; conns.forEach(c => send(c, m)); } a.score(myScore()); if (s.done >= 0) a.end(myScore()); }
      if (mode === 'client' || mode === 'joined') { const i = JSON.stringify(anyIn()); if (i !== sent || t % 20 === 0) { sent = i; send(host, { in: JSON.parse(i) }); } if (s) a.score(myScore()); }
    },
    draw() {
      if (s && (mode === 'local' || mode === 'host' || mode === 'client')) return def.draw(a, s, mode === 'local' ? -1 : me);
      a.rect(0, 0, W, H, '#12161f'); a.text(def.title, W / 2, 60, 30, '#fff', 'center'); a.text(def.help, W / 2, 100, 13, '#90a4ae', 'center');
      if (mode === 'menu') {
        [['1  Same keyboard (2 players)', 'P1: WASD + Space   P2: arrows + Enter'], ['2  Host an online game', `2–${def.maxP} players, each on their own device`], ['3  Join an online game', 'Type the room code from the host']].forEach(([l, d], i) => { const y = 170 + i * 74; a.rect(90, y, 300, 60, i ? '#1e3a5f' : '#2e5d34'); a.text(l, 106, y + 22, 17); a.text(d, 106, y + 44, 12, '#b0bec5'); });
      } else if (mode === 'lobby') {
        a.text('Room code', W / 2, 150, 16, '#90a4ae', 'center'); a.text(code, W / 2, 195, 54, '#ffeb3b', 'center'); a.text('Friends: open this game, pick “Join”, and type the code', W / 2, 240, 13, '#b0bec5', 'center');
        for (let i = 0; i <= conns.length; i++) a.text(`${NET_NAMES[i]}${i === 0 ? ' (you, host)' : ''}`, W / 2, 280 + i * 22, 16, NET_COLORS[i], 'center');
        a.rect(140, 380, 200, 60, conns.length ? '#2e7d32' : '#37474f'); a.text(conns.length ? 'Start! (Enter)' : 'Waiting for players…', W / 2, 410, 17, '#fff', 'center');
      }
      if (status) a.text(status, W / 2, mode === 'menu' ? 420 : 340, 13, '#ffcc80', 'center');
      if (mode === 'menu') a.text('Online uses a free connection service (PeerJS). Only people with your code can join.', W / 2, 460, 11, '#607d8b', 'center');
    }
  };
});
const netBanner = (a, s, me, text) => { a.rect(0, 0, a.W, 24, 'rgba(0,0,0,.55)'); s.pts.forEach((p, i) => a.text(`${NET_NAMES[i]} ${p}`, 10 + i * 82, 12, 13, NET_COLORS[i])); if (me >= 0) a.text('You: ' + NET_NAMES[me], a.W - 10, 12, 13, NET_COLORS[me], 'right'); if (text) a.text(text, a.W / 2, a.H / 2 - 40, 26, '#fff', 'center'); };
const netRound = (s, alive, win) => { // call when a round ends; alive = index of the winner or -1
  if (alive >= 0) s.pts[alive]++; s.msg = alive >= 0 ? NET_NAMES[alive] + ' wins the round!' : 'Draw!'; s.pause = 120; s.next = 1;
  if (alive >= 0 && s.pts[alive] >= win) { s.msg = NET_NAMES[alive] + ' wins the match!'; s.done = alive; }
};

// ---------- Tank Arena ----------
const TANK_WALLS = [[100, 100, 70, 16], [310, 100, 70, 16], [100, 364, 70, 16], [310, 364, 70, 16], [232, 170, 16, 140], [170, 232, 140, 16], [40, 232, 50, 16], [390, 232, 50, 16]];
const tankHit = (x, y, r) => x < r || y < r + 24 || x > 480 - r || y > 480 - r || TANK_WALLS.some(w => x + r > w[0] && x - r < w[0] + w[2] && y + r > w[1] && y - r < w[1] + w[3]);
GAMES.push({
  id: 'tankarena', title: 'Tank Arena', cat: 'arcade', emoji: '🪖', color: '#558b2f',
  howto: '2–4 players. Turn with left/right, drive with up/down, fire with Space (Player 2: Enter). Bullets bounce off walls, and yours can hit you too! First to 5 rounds.',
  start: netGame({
    title: 'Tank Arena', maxP: 4, help: 'Bouncing bullets · last tank standing wins the round · first to 5',
    init(n) { const sp = [[60, 70, .785], [420, 420, -2.356], [420, 70, 2.356], [60, 420, -.785]]; return { n, pts: Array(n).fill(0), done: -1, pause: 90, msg: 'Get ready!', b: [], k: sp.slice(0, n).map(([x, y, a]) => ({ x, y, a, alive: 1, cd: 0 })) }; },
    step(s, inp) {
      if (s.done >= 0) return; if (s.pause > 0) { if (--s.pause === 0) { if (s.next) { const f = this.init(s.n); s.k = f.k; s.b = []; s.next = 0; } s.msg = ''; } return; }
      s.k.forEach((k, i) => { const c = inp[i] || {}; if (!k.alive) return; k.cd--; k.a += ((c.r ? 1 : 0) - (c.l ? 1 : 0)) * .055; const v = c.u ? 2.1 : c.d ? -1.5 : 0, nx = k.x + Math.cos(k.a) * v, ny = k.y + Math.sin(k.a) * v; if (!tankHit(nx, k.y, 13)) k.x = nx; if (!tankHit(k.x, ny, 13)) k.y = ny;
        if (c.f && k.cd <= 0 && s.b.filter(b => b.o === i).length < 4) { s.b.push({ x: k.x + Math.cos(k.a) * 20, y: k.y + Math.sin(k.a) * 20, vx: Math.cos(k.a) * 4.4, vy: Math.sin(k.a) * 4.4, o: i, age: 0, n: 0 }); k.cd = 20; } });
      for (const b of s.b) { b.age++; b.x += b.vx; if (tankHit(b.x, b.y, 3)) { b.x -= b.vx; b.vx = -b.vx; b.n++; } b.y += b.vy; if (tankHit(b.x, b.y, 3)) { b.y -= b.vy; b.vy = -b.vy; b.n++; }
        s.k.forEach((k, i) => { if (k.alive && !b.gone && (i !== b.o || b.age > 15) && Math.hypot(k.x - b.x, k.y - b.y) < 14) { k.alive = 0; b.gone = 1; } }); if (b.n > 4 || b.age > 420) b.gone = 1; }
      s.b = s.b.filter(b => !b.gone); s.b.forEach(b => { b.x = Math.round(b.x * 10) / 10; b.y = Math.round(b.y * 10) / 10; });
      const alive = s.k.map((k, i) => k.alive ? i : -1).filter(i => i >= 0); if (alive.length <= 1) netRound(s, alive.length ? alive[0] : -1, 5);
    },
    draw(a, s, me) {
      const { g } = a; a.rect(0, 0, 480, 480, '#c5b78a'); for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) if ((i + j) % 2) a.rect(i * 40, j * 40, 40, 40, '#bfb183');
      TANK_WALLS.forEach(w => { a.rect(...w, '#6d4c41'); a.rect(w[0], w[1], w[2], 4, '#8d6e63'); });
      s.k.forEach((k, i) => { if (!k.alive) { a.text('💥', k.x, k.y, 26, '#fff', 'center'); return; } g.save(); g.translate(k.x, k.y); g.rotate(k.a); a.rect(-14, -12, 28, 24, NET_COLORS[i]); a.rect(-14, -14, 28, 4, '#333'); a.rect(-14, 10, 28, 4, '#333'); a.circle(0, 0, 7, 'rgba(0,0,0,.3)'); a.rect(0, -3, 20, 6, '#37474f'); g.restore(); if (i === me) a.text('▼', k.x, k.y - 24, 12, '#fff', 'center'); });
      s.b.forEach(b => a.circle(b.x, b.y, 3.5, '#212121'));
      netBanner(a, s, me, s.pause > 0 ? s.msg : '');
    }
  })
});

// ---------- Neon Trails ----------
GAMES.push({
  id: 'neontrails', title: 'Neon Trails', cat: 'arcade', emoji: '🏍️', color: '#00bcd4',
  howto: '2–4 players. Steer with the arrow keys or WASD. Your bike leaves a wall behind it. Don’t crash into any wall, and be the last one riding. First to 5 rounds.',
  start: netGame({
    title: 'Neon Trails', maxP: 4, help: 'Leave a trail · trap the others · last one riding wins the round',
    init(n) { const sp = [[10, 30, 0], [49, 29, 2], [30, 10, 1], [29, 49, 3]]; return { n, pts: Array(n).fill(0), done: -1, pause: 90, msg: 'Get ready!', t: 0, g: '0'.repeat(3600), p: sp.slice(0, n).map(([x, y, d]) => ({ x, y, d, nd: d, alive: 1 })) }; },
    step(s, inp) {
      if (s.done >= 0) return; if (s.pause > 0) { if (--s.pause === 0) { if (s.next) { const f = this.init(s.n); s.g = f.g; s.p = f.p; s.next = 0; } s.msg = ''; } return; }
      const D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
      s.p.forEach((p, i) => { const c = inp[i] || {}, w = c.r ? 0 : c.d ? 1 : c.l ? 2 : c.u ? 3 : -1; if (w >= 0 && w !== (p.d + 2) % 4) p.nd = w; });
      if (++s.t % 4) return;
      const next = s.p.map(p => { if (!p.alive) return null; p.d = p.nd; return [p.x + D[p.d][0], p.y + D[p.d][1]]; });
      s.p.forEach((p, i) => { const q = next[i]; if (!q) return; const [x, y] = q, k = y * 60 + x; if (x < 0 || y < 3 || x >= 60 || y >= 60 || s.g[k] !== '0' || next.some((o, j) => j !== i && o && o[0] === x && o[1] === y)) p.alive = 0; });
      s.p.forEach((p, i) => { if (!p.alive) return; p.x = next[i][0]; p.y = next[i][1]; const k = p.y * 60 + p.x; s.g = s.g.slice(0, k) + (i + 1) + s.g.slice(k + 1); });
      const alive = s.p.map((p, i) => p.alive ? i : -1).filter(i => i >= 0); if (alive.length <= 1) netRound(s, alive.length ? alive[0] : -1, 5);
    },
    draw(a, s, me) {
      a.rect(0, 0, 480, 480, '#060914'); for (let i = 0; i < 60; i += 5) { a.line(i * 8, 24, i * 8, 480, '#0d1630', 1); a.line(0, i * 8, 480, i * 8, '#0d1630', 1); }
      for (let k = 0; k < 3600; k++) { const v = s.g.charCodeAt(k) - 48; if (v) a.rect(k % 60 * 8, (k / 60 | 0) * 8, 8, 8, NET_COLORS[v - 1]); }
      s.p.forEach((p, i) => { a.rect(p.x * 8 - 2, p.y * 8 - 2, 12, 12, p.alive ? '#fff' : '#555'); if (i === me && s.pause > 0) a.text('YOU', p.x * 8 + 4, p.y * 8 - 12, 12, NET_COLORS[i], 'center'); });
      netBanner(a, s, me, s.pause > 0 ? s.msg : '');
    }
  })
});

// ---------- Paint Party ----------
GAMES.push({
  id: 'paintparty', title: 'Paint Party', cat: 'arcade', emoji: '🖌️', color: '#e91e63',
  howto: '2–4 players. Move with the arrow keys or WASD and paint the floor your color. Space (Player 2: Enter) to dash. Most floor painted after 45 seconds wins!',
  start: netGame({
    title: 'Paint Party', maxP: 4, help: 'Paint the most floor in 45 seconds · dash to bump others',
    init(n) { const sp = [[60, 84], [420, 440], [420, 84], [60, 440]]; return { n, pts: Array(n).fill(0), done: -1, pause: 90, msg: 'Paint!', time: 45 * 60, g: '0'.repeat(552), p: sp.slice(0, n).map(([x, y]) => ({ x, y, vx: 0, vy: 0, dash: 0, cd: 0 })) }; },
    step(s, inp) {
      if (s.done >= 0) return; if (s.pause > 0) { s.pause--; return; }
      s.p.forEach((p, i) => { const c = inp[i] || {}; let x = (c.r ? 1 : 0) - (c.l ? 1 : 0), y = (c.d ? 1 : 0) - (c.u ? 1 : 0); const n = Math.hypot(x, y) || 1; p.cd--; if (c.f && p.cd <= 0 && (x || y)) { p.dash = 12; p.cd = 80; } const sp = p.dash-- > 0 ? 6.5 : 2.8;
        p.vx += (x / n * sp - p.vx) * .3; p.vy += (y / n * sp - p.vy) * .3; p.x = clamp(p.x + p.vx, 14, 466); p.y = clamp(p.y + p.vy, 38, 466);
        const k = Math.floor((p.y - 24) / 19.2) * 24 + Math.floor(p.x / 20); if (k >= 0 && k < 552 && s.g[k] !== String(i + 1)) s.g = s.g.slice(0, k) + (i + 1) + s.g.slice(k + 1); });
      for (let i = 0; i < s.p.length; i++) for (let j = i + 1; j < s.p.length; j++) { const p = s.p[i], q = s.p[j], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1; if (d < 28) { const push = (28 - d) / 2 + ((p.dash > 0) + (q.dash > 0)) * 4; p.x -= dx / d * push; p.y -= dy / d * push; q.x += dx / d * push; q.y += dy / d * push; } }
      s.pts = s.pts.map((_, i) => s.g.split(String(i + 1)).length - 1);
      if (--s.time <= 0) { const best = Math.max(...s.pts), w = s.pts.indexOf(best); s.msg = s.pts.filter(v => v === best).length > 1 ? 'Draw!' : NET_NAMES[w] + ' wins!'; s.done = w; s.pause = 1; }
    },
    draw(a, s, me) {
      a.rect(0, 0, 480, 480, '#eceff1'); for (let k = 0; k < 552; k++) { const v = +s.g[k]; a.rect(k % 24 * 20, 24 + (k / 24 | 0) * 19.2, 20, 19.2, v ? NET_COLORS[v - 1] : ((k + (k / 24 | 0)) % 2 ? '#e3e7ea' : '#eceff1')); }
      s.p.forEach((p, i) => { a.circle(p.x, p.y + 3, 14, 'rgba(0,0,0,.25)'); a.circle(p.x, p.y, 14, '#fff'); a.circle(p.x, p.y, 10, NET_COLORS[i]); if (i === me) a.circle(p.x, p.y, 4, '#fff'); });
      netBanner(a, s, me, s.pause > 0 ? s.msg : ''); a.text('⏱ ' + Math.ceil(s.time / 60), 240, 12, 13, '#fff', 'center');
    }
  })
});

// ---------- Air Hockey ----------
GAMES.push({
  id: 'airhockey', title: 'Air Hockey', cat: 'arcade', emoji: '🏒', color: '#1565c0',
  howto: '2 players. Blue (bottom): WASD. Red (top): arrow keys. Online, the host is Blue. Hit the puck into the other goal. First to 7!',
  start: netGame({
    title: 'Air Hockey', maxP: 2, help: 'Blue defends the bottom goal, Red the top · first to 7',
    init() { return { n: 2, pts: [0, 0], done: -1, pause: 60, msg: 'Face off!', k: { x: 240, y: 252, vx: 0, vy: 0 }, p: [{ x: 240, y: 420, vx: 0, vy: 0 }, { x: 240, y: 84, vx: 0, vy: 0 }] }; },
    step(s, inp) {
      if (s.done >= 0) return; if (s.pause > 0) { s.pause--; return; }
      s.p.forEach((p, i) => { const c = inp[i] || {}; const x = (c.r ? 1 : 0) - (c.l ? 1 : 0), y = (c.d ? 1 : 0) - (c.u ? 1 : 0), n = Math.hypot(x, y) || 1, ox = p.x, oy = p.y; p.x = clamp(p.x + x / n * 6, 24, 456); p.y = i ? clamp(p.y + y / n * 6, 48, 244) : clamp(p.y + y / n * 6, 260, 456); p.vx = p.x - ox; p.vy = p.y - oy; });
      const k = s.k; for (let it = 0; it < 2; it++) { k.x += k.vx / 2; k.y += k.vy / 2;
        if (k.x < 13 || k.x > 467) { k.x = clamp(k.x, 13, 467); k.vx = -k.vx * .9; }
        const inGoal = Math.abs(k.x - 240) < 70; if (k.y < 37 && !inGoal || k.y > 467 && !inGoal) { k.y = clamp(k.y, 37, 467); k.vy = -k.vy * .9; }
        if (k.y < 18 || k.y > 486) { const w = k.y < 18 ? 0 : 1; s.pts[w]++; const f = this.init(); s.p = f.p; s.k = { x: 240, y: w ? 170 : 334, vx: 0, vy: 0 }; s.msg = NET_NAMES[w] + ' scores!'; s.pause = 70; if (s.pts[w] >= 7) { s.msg = NET_NAMES[w] + ' wins!'; s.done = w; } return; }
        for (const p of s.p) { const dx = k.x - p.x, dy = k.y - p.y, d = Math.hypot(dx, dy) || 1; if (d < 35) { const nx = dx / d, ny = dy / d; k.x = p.x + nx * 35; k.y = p.y + ny * 35; const rv = (k.vx - p.vx) * nx + (k.vy - p.vy) * ny; if (rv < 0) { k.vx -= 1.9 * rv * nx; k.vy -= 1.9 * rv * ny; } const sp = Math.hypot(k.vx, k.vy); if (sp > 14) { k.vx *= 14 / sp; k.vy *= 14 / sp; } } } }
      k.vx *= .996; k.vy *= .996; ['x', 'y', 'vx', 'vy'].forEach(f => k[f] = Math.round(k[f] * 100) / 100);
    },
    draw(a, s, me) {
      a.rect(0, 24, 480, 456, '#e3f2fd'); a.line(0, 252, 480, 252, '#ef9a9a', 3); a.circle(240, 252, 50, '#ef9a9a'); a.circle(240, 252, 47, '#e3f2fd');
      a.rect(170, 24, 140, 8, '#37474f'); a.rect(170, 472, 140, 8, '#37474f'); a.rect(0, 24, 4, 456, '#90a4ae'); a.rect(476, 24, 4, 456, '#90a4ae');
      a.circle(s.k.x, s.k.y + 3, 13, 'rgba(0,0,0,.2)'); a.circle(s.k.x, s.k.y, 13, '#263238'); a.circle(s.k.x, s.k.y, 8, '#455a64');
      s.p.forEach((p, i) => { a.circle(p.x, p.y + 3, 22, 'rgba(0,0,0,.2)'); a.circle(p.x, p.y, 22, NET_COLORS[i]); a.circle(p.x, p.y, 10, 'rgba(255,255,255,.6)'); if (i === me) a.text('YOU', p.x, p.y - 32, 11, NET_COLORS[i], 'center'); });
      netBanner(a, s, me, s.pause > 0 ? s.msg : '');
    }
  })
});
