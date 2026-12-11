// Ten original games. Loaded after games.js, which defines GAMES.

// Shared engine: 60 steps a second on any screen, keyboard + mouse + touch, click/Enter to replay.
// make(api) returns {update(), draw(), key?(k), down?(x,y), up?(x,y)}
const canvasGame = make => ({ cv, g, setScore, over }) => {
  const W = cv.width, H = cv.height, keys = new Set(), touches = new Map();
  let game, raf, prev = 0, acc = 0, done = false, doneAt = 0, shown = 0, speed = +localStorage.getItem('popcorn-speed') || 1;
  const SPEEDS = [1, 1.25, 1.5, 2], sb = document.createElement('button'), label = () => { sb.textContent = '⚡ Speed ' + speed + '×'; };
  sb.className = 'chip'; sb.id = 'speed'; sb.style.marginLeft = '10px'; label();
  sb.onclick = () => { speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]; localStorage.setItem('popcorn-speed', speed); label(); sb.blur(); };
  const rb = document.getElementById('restart'); if (rb) { document.getElementById('speed')?.remove(); rb.after(sb); }
  const touching = f => [...touches.values()].some(f);
  const api = {
    g, W, H, keys, mx: W / 2, my: H / 2, held: false,
    get left() { return keys.has('arrowleft') || keys.has('a') || touching(p => p.x < W / 3); },
    get right() { return keys.has('arrowright') || keys.has('d') || touching(p => p.x > W * 2 / 3); },
    get up() { return keys.has('arrowup') || keys.has('w') || keys.has(' ') || touching(p => p.y < H / 2); },
    score(n) { n = Math.floor(n); if (n !== shown) { shown = n; setScore(n); } },
    end(n) { if (done) return; done = true; doneAt = Date.now(); n = Math.floor(n); shown = n; setScore(n); over(n); },
    text(s, x, y, size = 16, color = '#fff', align = 'left') { g.font = `bold ${size}px system-ui,sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(s, x, y); },
    circle(x, y, r, color) { g.fillStyle = color; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); g.fill(); },
    rect(x, y, w, h, color) { g.fillStyle = color; g.fillRect(x, y, w, h); },
    line(a, b, c, d, color, w = 2) { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
  };
  const begin = () => { if (game && game.stop) game.stop(); done = false; shown = 0; setScore(0); game = make(api); };
  const again = () => { if (done && Date.now() - doneAt > 600) { begin(); return true; } return done; };
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
  const kd = e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k.startsWith('arrow') || k === ' ' || k === 'enter') e.preventDefault();
    if (done) { if (k === 'enter' && !e.repeat) again(); return; }
    keys.add(k); if (!e.repeat && game.key) game.key(k);
  };
  const ku = e => keys.delete(e.key.toLowerCase());
  const pd = e => { const p = pos(e); api.mx = p.x; api.my = p.y; if (again()) return; api.held = true; if (e.pointerType !== 'mouse') touches.set(e.pointerId, p); if (game.down) game.down(p.x, p.y); };
  const pm = e => { const p = pos(e); api.mx = p.x; api.my = p.y; if (touches.has(e.pointerId)) touches.set(e.pointerId, p); };
  const pu = e => { touches.delete(e.pointerId); if (!api.held) return; api.held = false; const p = pos(e); if (!done && game.up) game.up(p.x, p.y); };
  const clear = () => { keys.clear(); touches.clear(); api.held = false; };
  addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', clear);
  cv.addEventListener('pointerdown', pd); addEventListener('pointermove', pm); addEventListener('pointerup', pu); addEventListener('pointercancel', pu);
  if (document.activeElement) document.activeElement.blur();
  begin();
  const loop = t => {
    raf = requestAnimationFrame(loop);
    acc += Math.min(t - (prev || t), 100); prev = t;
    while (acc >= 1000 / 60 / speed) { acc -= 1000 / 60 / speed; if (!done) game.update(); }
    g.save(); game.draw();
    if (done) { api.rect(0, H / 2 - 45, W, 90, 'rgba(0,0,0,.75)'); api.text('Score: ' + shown, W / 2, H / 2 - 14, 26, '#ffd54f', 'center'); api.text('Click or press Enter to play again', W / 2, H / 2 + 20, 16, '#fff', 'center'); }
    g.restore();
  };
  raf = requestAnimationFrame(loop);
  return () => {
    cancelAnimationFrame(raf); if (game && game.stop) game.stop(); sb.remove();
    removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', clear);
    cv.removeEventListener('pointerdown', pd); removeEventListener('pointermove', pm); removeEventListener('pointerup', pu); removeEventListener('pointercancel', pu);
  };
};
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- Kernel Truck: hill driving ----------
GAMES.push({
  id: 'kerneltruck', title: 'Kernel Truck', cat: 'driving', emoji: '🚚', color: '#f9a825',
  howto: '→ gas, ← brake. In the air they tilt the truck. Grab fuel cans and coins, and don’t land on your roof.',
  start: canvasGame(a => {
    const { g, W, H } = a, R = 11, L = 46, s1 = rand(0, 6), s2 = rand(0, 6);
    const hill = x => { const k = clamp((x - 200) / 1600, 0, 1), f = clamp((x - 150) / 250, 0, 1); return 330 + f * (Math.sin(x / 170 + s1) * (30 + 40 * k) + Math.sin(x / 73 + s2) * (7 + 13 * k) + Math.max(0, Math.sin(x / 45 + s1)) ** 6 * 13 * k); };
    const wheel = x => ({ x, y: hill(x) - R, vx: 0, vy: 0, on: false });
    const b = wheel(90), f = wheel(90 + L), items = new Map();
    let fuel = 100, coins = 0, far = 0, stuck = 0;
    const item = i => { if (!items.has(i)) items.set(i, { x: 400 + i * 150, fuel: i % 8 === 7, got: false }); return items.get(i); };
    const score = () => far / 10 + coins * 10;
    return {
      update() {
        const gas = fuel > 0 ? (a.right ? 1 : 0) - (a.left ? 1 : 0) : 0;
        if (gas) fuel = Math.max(0, fuel - .2); else fuel = Math.max(0, fuel - .03);
        for (const w of [b, f]) {
          w.vy += .25; w.x += w.vx; w.y += w.vy; w.on = false;
          const gy = hill(w.x) - R;
          if (w.y >= gy) {
            const s = (hill(w.x + 1) - hill(w.x - 1)) / 2, n = Math.hypot(1, s), tx = 1 / n, ty = s / n;
            let vt = w.vx * tx + w.vy * ty; const vn = w.vx * ty - w.vy * tx;
            vt = clamp(vt + gas * .21, -4, 8.5) * .994;
            w.y = gy; w.on = true;
            if (vn < 0) { w.vx = vt * tx; w.vy = vt * ty; } else { w.vx += gas * .21 * tx; w.vy += gas * .21 * ty; }
          }
        }
        let dx = f.x - b.x, dy = f.y - b.y, d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
        const e = (d - L) / 2; b.x += dx * e; b.y += dy * e; f.x -= dx * e; f.y -= dy * e;
        const rel = ((f.vx - b.vx) * dx + (f.vy - b.vy) * dy) / 2;
        b.vx += dx * rel; b.vy += dy * rel; f.vx -= dx * rel; f.vy -= dy * rel;
        if (!b.on && !f.on && gas) { const t = -gas * .09; f.vx -= dy * t; f.vy += dx * t; b.vx += dy * t; b.vy -= dx * t; }
        const x = (b.x + f.x) / 2, y = (b.y + f.y) / 2;
        if (b.x < 20) { b.vx = Math.max(0, b.vx); f.vx = Math.max(0, f.vx); b.x += 1; f.x += 1; }
        far = Math.max(far, x - 113);
        for (let i = Math.max(0, Math.floor((x - 500) / 150)); i < (x + 100) / 150; i++) {
          const it = item(i);
          if (!it.got && Math.hypot(it.x - x, hill(it.x) - 28 - y) < 40) { it.got = true; if (it.fuel) fuel = Math.min(100, fuel + Math.max(24, 42 - it.x / 1000)); else coins++; }
        }
        a.score(score());
        const hx = x + dy * 30, hy = y - dx * 30;
        if (hy > hill(hx)) return a.end(score());
        stuck = fuel <= 0 && Math.hypot(b.vx, b.vy) < .3 ? stuck + 1 : 0;
        if (stuck > 90) a.end(score());
      },
      draw() {
        const x = (b.x + f.x) / 2, y = (b.y + f.y) / 2, cam = x - 160;
        const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#ff8a65'); sky.addColorStop(1, '#ffe0b2'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
        a.circle(370, 110, 38, '#fff3c4');
        g.fillStyle = '#d98a5f'; g.beginPath(); g.moveTo(0, H); for (let i = 0; i <= W; i += 12) g.lineTo(i, 270 + Math.sin((i + cam * .3) / 90) * 35); g.lineTo(W, H); g.fill();
        g.fillStyle = '#6d4c2f'; g.beginPath(); g.moveTo(0, H); for (let i = 0; i <= W + 6; i += 6) g.lineTo(i, hill(i + cam)); g.lineTo(W, H); g.fill();
        g.strokeStyle = '#f9c846'; g.lineWidth = 7; g.beginPath(); for (let i = -6; i <= W + 6; i += 6) g.lineTo(i, hill(i + cam) + 3); g.stroke();
        for (let i = Math.max(0, Math.floor((cam - 450) / 150)); i < (cam + W) / 150; i++) {
          const it = item(i); if (it.got) continue; const ix = it.x - cam, iy = hill(it.x) - 28;
          if (it.fuel) { a.rect(ix - 10, iy - 12, 20, 24, '#d32f2f'); a.rect(ix - 4, iy - 17, 9, 5, '#333'); a.text('F', ix, iy + 1, 14, '#fff', 'center'); }
          else { a.circle(ix, iy, 10, '#ffb300'); a.circle(ix, iy, 6, '#ffe082'); }
        }
        g.save(); g.translate(x - cam, y); g.rotate(Math.atan2(f.y - b.y, f.x - b.x));
        a.rect(-34, -20, 68, 14, '#c62828'); a.rect(8, -36, 22, 18, '#e53935'); a.rect(14, -32, 13, 10, '#b3e5fc');
        for (let i = 0; i < 6; i++) a.circle(-29 + i * 6.5, -22 - (i % 2) * 5, 6, i % 2 ? '#fff8e1' : '#ffecb3');
        g.restore();
        for (const w of [b, f]) { a.circle(w.x - cam, w.y, R, '#222'); a.circle(w.x - cam, w.y, 5, '#bbb'); const t = w.x / R; a.line(w.x - cam, w.y, w.x - cam + Math.cos(t) * 9, w.y + Math.sin(t) * 9, '#777', 2); }
        a.rect(14, 14, 154, 18, 'rgba(0,0,0,.45)'); a.rect(16, 16, fuel * 1.5, 14, fuel < 25 ? '#e53935' : '#43a047'); a.text('Fuel', 22, 24, 12);
        a.text('🪙 ' + coins, W - 14, 24, 16, '#4e342e', 'right');
      }
    };
  })
});

// ---------- Spark Swing: rope swinging ----------
GAMES.push({
  id: 'sparkswing', title: 'Spark Swing', cat: 'arcade', emoji: '✨', color: '#5e35b1',
  howto: 'Hold the mouse, a finger or Space to grab the nearest lantern. Let go to fly. Don’t fall!',
  start: canvasGame(a => {
    const { g, W, H } = a, hooks = [{ x: 150, y: 110 }];
    const hook = i => { while (hooks.length <= i) { const p = hooks[hooks.length - 1], k = Math.min(1, hooks.length / 25); hooks.push({ x: p.x + rand(135 + 25 * k, 170 + 50 * k), y: rand(70, 150) }); } return hooks[i]; };
    const p = { x: 60, y: 210, vx: 0, vy: 0 }, trail = [];
    let rope = null, started = false, wasHeld = false, far = 0;
    const grab = () => {
      let best = null, bd = 250;
      for (let i = 0; i < hooks.length + 1; i++) { const h = hook(i); if (h.x > p.x + 400) break; const d = Math.hypot(h.x - p.x, h.y - p.y) - (h.x > p.x ? 50 : 0); if (d < bd && Math.hypot(h.x - p.x, h.y - p.y) < 250) { bd = d; best = h; } }
      if (best) rope = { h: best, len: Math.max(45, Math.hypot(best.x - p.x, best.y - p.y)) };
    };
    hook(8); rope = { h: hooks[0], len: Math.hypot(90, 100) };
    return {
      update() {
        const held = a.held || a.keys.has(' ');
        if (held) started = true;
        if (held && !wasHeld && !rope) grab();
        if (!held && started) rope = null;
        wasHeld = held;
        p.vy += .245; p.x += p.vx; p.y += p.vy;
        if (rope) {
          rope.len = Math.max(60, rope.len - .25);
          const dx = p.x - rope.h.x, dy = p.y - rope.h.y, d = Math.hypot(dx, dy) || 1;
          if (d > rope.len) { const nx = dx / d, ny = dy / d, vn = p.vx * nx + p.vy * ny; p.x = rope.h.x + nx * rope.len; p.y = rope.h.y + ny * rope.len; if (vn > 0) { p.vx -= vn * nx; p.vy -= vn * ny; } }
          if (p.vx > 0 && p.vx < 8) p.vx *= 1.004;
        }
        if (p.y < 12) { p.y = 12; p.vy = Math.abs(p.vy) * .4; }
        trail.push({ x: p.x, y: p.y }); if (trail.length > 22) trail.shift();
        far = Math.max(far, p.x - 60); hook(Math.ceil(hooks.length)); if (hooks[hooks.length - 1].x > p.x + 1500) hooks.length = hooks.findIndex(h => h.x > p.x + 1200) + 1 || hooks.length;
        a.score(far / 20);
        if (p.y > H + 20) a.end(far / 20);
      },
      draw() {
        const cam = p.x - 170, sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#120b2e'); sky.addColorStop(1, '#4a2a6b'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
        for (let i = 0; i < 40; i++) a.circle((((i * 97 - cam * .2) % W) + W) % W, (i * 53) % 330, i % 3 ? 1 : 1.8, '#d1c4e9');
        for (let l = 0; l < 2; l++) { g.fillStyle = ['#2c1a4a', '#1a1030'][l]; g.beginPath(); g.moveTo(0, H); for (let i = 0; i <= W; i += 10) g.lineTo(i, 400 + l * 30 + Math.sin((i + cam * (.4 + l * .3)) / 50) * 18); g.lineTo(W, H); g.fill(); }
        for (const h of hooks) { const x = h.x - cam; if (x < -30 || x > W + 30) continue; a.line(x, 0, x, h.y, '#6a5490', 2); a.circle(x, h.y, 17, 'rgba(255,202,40,.2)'); a.circle(x, h.y, 8, '#ffca28'); a.circle(x, h.y, 4, '#fff8e1'); }
        if (rope) a.line(rope.h.x - cam, rope.h.y, p.x - cam, p.y, '#80deea', 3);
        trail.forEach((t, i) => a.circle(t.x - cam, t.y, i * .4, `rgba(128,222,234,${i / 45})`));
        a.circle(p.x - cam, p.y, 11, '#4dd0e1'); a.circle(p.x - cam + 4, p.y - 2, 3, '#fff'); a.circle(p.x - cam + 5, p.y - 2, 1.5, '#111');
        if (!started) a.text('Hold to grab, let go to fly', W / 2, 350, 20, '#fff', 'center');
      }
    };
  })
});

// ---------- Garden Guard: tower defense ----------
GAMES.push({
  id: 'gardenguard', title: 'Garden Guard', cat: 'puzzle', emoji: '🌻', color: '#558b2f',
  howto: 'Pick a plant (1, 2, 3 or click), then click the grass to place it. Click a plant to upgrade it. Stop the bugs!',
  start: canvasGame(a => {
    const { g, W } = a, C = 40, turns = [[-1, 1], [9, 1], [9, 4], [2, 4], [2, 7], [12, 7]], path = [];
    for (let i = 1; i < turns.length; i++) { let [x, y] = turns[i - 1]; const [tx, ty] = turns[i]; while (x !== tx || y !== ty) { path.push([x, y]); x += Math.sign(tx - x); y += Math.sign(ty - y); } }
    path.push([12, 7]); const onPath = new Set(path.map(p => p.join()));
    const at = d => { const i = clamp(Math.floor(d), 0, path.length - 2), t = d - i, p = path[i], q = path[i + 1]; return [(p[0] + (q[0] - p[0]) * t + .5) * C, (p[1] + (q[1] - p[1]) * t + .5) * C]; };
    const KINDS = [{ n: 'Pea', cost: 50, r: 105, rate: 28, dmg: 10, c: '#7cb342' }, { n: 'Boom', cost: 90, r: 90, rate: 75, dmg: 20, c: '#e64a19', splash: 52 }, { n: 'Frost', cost: 70, r: 95, rate: 45, dmg: 4, c: '#4fc3f7', slow: 1 }];
    let kind = 0, coins = 150, lives = 8, wave = 0, kills = 0, queue = [], gap = 0, rest = 300, msg = 'Place your first plants!'; const plants = [], bugs = [], shots = [], pops = [];
    const score = () => kills * 5 + Math.max(0, wave - 1) * 25, upCost = p => Math.round(KINDS[p.k].cost * .8 * p.lv);
    const nextWave = () => {
      wave++; msg = 'Wave ' + wave; const hp = 28 * Math.pow(1.25, wave - 1);
      for (let i = 0; i < 6 + Math.floor(wave * 2.5); i++) { const fast = wave > 1 && i % 3 === 2; queue.push({ d: 0, hp: hp * (fast ? .6 : 1), sp: fast ? .042 : .024, r: fast ? 8 : 11, c: fast ? '#ab47bc' : '#5d4037', pay: 6 }); }
      if (wave % 5 === 0) queue.push({ d: 0, hp: hp * 10, sp: .015, r: 18, c: '#b71c1c', pay: 80, boss: 1 });
      queue.forEach(b => { b.max = b.hp; b.slow = 0; });
    };
    const hit = (b, n) => { if (b.hp <= 0) return; b.hp -= n; if (b.hp <= 0) { kills++; coins += b.pay; const [x, y] = at(b.d); pops.push({ x, y, t: 20 }); } };
    return {
      key(k) { if ('123'.includes(k)) kind = k - 1; },
      down(x, y) {
        if (y > 400) { const i = Math.floor(x / 110); if (i < 3) kind = i; return; }
        const cx = Math.floor(x / C), cy = Math.floor(y / C), p = plants.find(p => p.cx === cx && p.cy === cy);
        if (p) { if (p.lv >= 4) msg = 'Already at max level'; else if (coins >= upCost(p)) { coins -= upCost(p); p.lv++; msg = 'Upgraded to level ' + p.lv; } else msg = 'Upgrade costs ' + upCost(p); return; }
        if (onPath.has(cx + ',' + cy)) { msg = 'Bugs walk there'; return; }
        if (coins < KINDS[kind].cost) { msg = 'Not enough coins'; return; }
        coins -= KINDS[kind].cost; plants.push({ cx, cy, x: (cx + .5) * C, y: (cy + .5) * C, k: kind, lv: 1, cd: 0 });
      },
      update() {
        if (queue.length) { if (--gap <= 0) { bugs.push(queue.shift()); gap = Math.max(20, 38 - wave); } }
        else if (!bugs.length && --rest <= 0) { nextWave(); rest = 150; }
        for (const b of bugs) { b.d += b.sp * (b.slow > 0 ? .5 : 1); b.slow--; if (b.d >= path.length - 1.2) { lives -= b.boss ? 5 : 1; b.hp = 0; b.gone = true; } }
        for (const p of plants) {
          if (--p.cd > 0) continue; const k = KINDS[p.k]; let best = null;
          for (const b of bugs) { if (b.hp <= 0) continue; const [x, y] = at(b.d); if (Math.hypot(x - p.x, y - p.y) < k.r + p.lv * 6 && (!best || b.d > best.d)) best = b; }
          if (best) { shots.push({ x: p.x, y: p.y, b: best, k, dmg: k.dmg * (1 + (p.lv - 1) * .8) }); p.cd = k.rate; }
        }
        for (const s of shots) {
          const [x, y] = at(s.b.d), d = Math.hypot(x - s.x, y - s.y);
          if (d > 8) { s.x += (x - s.x) / d * 8; s.y += (y - s.y) / d * 8; continue; }
          s.hit = true;
          if (s.k.splash) { pops.push({ x, y, t: 20, big: 1 }); bugs.forEach(b => { const q = at(b.d); if (Math.hypot(q[0] - x, q[1] - y) < s.k.splash) hit(b, s.dmg); }); }
          else { hit(s.b, s.dmg); if (s.k.slow) s.b.slow = 100; }
        }
        for (const [l, f] of [[shots, s => s.hit], [bugs, b => b.hp <= 0], [pops, p => --p.t <= 0]]) for (let i = l.length; i--;) if (f(l[i])) l.splice(i, 1);
        a.score(score()); if (lives <= 0) a.end(score());
      },
      draw() {
        for (let y = 0; y < 10; y++) for (let x = 0; x < 12; x++) a.rect(x * C, y * C, C, C, onPath.has(x + ',' + y) ? '#d7b98a' : (x + y) % 2 ? '#8bc34a' : '#81b843');
        const hx = Math.floor(a.mx / C), hy = Math.floor(a.my / C);
        if (hy < 10 && !onPath.has(hx + ',' + hy)) { const p = plants.find(p => p.cx === hx && p.cy === hy), k = KINDS[p ? p.k : kind]; a.circle((hx + .5) * C, (hy + .5) * C, k.r + (p ? p.lv : 1) * 6, 'rgba(255,255,255,.16)'); }
        for (const p of plants) { const k = KINDS[p.k]; a.rect(p.x - 2, p.y, 4, 16, '#33691e'); for (let i = 0; i < 6; i++) a.circle(p.x + Math.cos(i * 1.05) * 9, p.y - 3 + Math.sin(i * 1.05) * 9, 6, k.c); a.circle(p.x, p.y - 3, 7, '#fff59d'); for (let i = 0; i < p.lv - 1; i++) a.circle(p.x - 8 + i * 8, p.y + 16, 3, '#ffd600'); }
        for (const b of bugs) { const [x, y] = at(b.d); for (let i = -1; i < 2; i++) a.line(x + i * 6 - 2, y - b.r - 3, x + i * 6 + 2, y + b.r + 3, '#222', 2); a.circle(x, y, b.r, b.slow > 0 ? '#4fc3f7' : b.c); a.circle(x + b.r * .4, y - 3, 2.5, '#fff'); a.rect(x - 12, y - b.r - 9, 24, 4, '#333'); a.rect(x - 12, y - b.r - 9, 24 * Math.max(0, b.hp / b.max), 4, '#f44336'); }
        shots.forEach(s => a.circle(s.x, s.y, s.k.splash ? 6 : 4, s.k.c)); pops.forEach(p => a.circle(p.x, p.y, (20 - p.t) * (p.big ? 2.5 : 1), `rgba(255,236,179,${p.t / 30})`));
        a.rect(0, 400, W, 80, '#33401f');
        KINDS.forEach((k, i) => { a.rect(i * 110 + 6, 408, 100, 64, i === kind ? '#7c9a4a' : '#4a5c2e'); a.circle(i * 110 + 26, 440, 11, k.c); a.circle(i * 110 + 26, 440, 5, '#fff59d'); a.text((i + 1) + ' ' + k.n, i * 110 + 43, 430, 14); a.text('🪙' + k.cost, i * 110 + 43, 451, 13, coins >= k.cost ? '#ffe082' : '#ef9a9a'); });
        a.text('🪙 ' + coins, 345, 420, 16, '#ffe082'); a.text('❤️ ' + lives, 345, 441, 16); a.text('Wave ' + wave, 345, 462, 14, '#c5e1a5');
        a.text(msg, W / 2, 14, 15, '#1b2e0a', 'center');
      }
    };
  })
});

// ---------- Lantern Cave: platformer ----------
// p: platforms [col,row,width]  s: spikes  g: gems  j: spring pads  b: start  d: door   (20x18 tiles of 24px)
const CAVE = [
  { p: [[0, 17, 20], [4, 14, 4], [10, 12, 4], [15, 9, 4], [8, 7, 5], [2, 5, 4]], s: [[7, 16], [8, 16], [12, 16], [9, 6]], g: [[5, 13], [11, 11], [16, 8], [10, 6]], j: [], b: [1, 16], d: [2, 4] },
  { p: [[0, 17, 6], [9, 17, 4], [16, 17, 4], [12, 14, 3], [6, 12, 4], [1, 10, 3], [6, 7, 8], [16, 5, 4]], s: [[11, 16], [8, 6], [10, 6], [2, 16]], g: [[9, 16], [13, 13], [2, 9], [12, 6], [18, 16]], j: [], b: [1, 16], d: [18, 4] },
  { p: [[0, 17, 20], [12, 10, 4], [17, 13, 3], [6, 9, 3], [0, 6, 5], [8, 4, 4], [14, 3, 6]], s: [[5, 16], [6, 16], [7, 16], [12, 16], [15, 16], [13, 9], [10, 3], [16, 2]], g: [[14, 9], [18, 12], [1, 5], [9, 3], [3, 16]], j: [[10, 16]], b: [1, 16], d: [18, 2] },
  { p: [[0, 17, 3], [17, 17, 3], [5, 15, 1], [8, 13, 1], [11, 15, 1], [15, 15, 1], [14, 13, 1], [17, 11, 3], [12, 9, 2], [8, 9, 2], [3, 8, 3], [0, 5, 2], [5, 4, 6]], s: [[7, 3], [9, 3], [4, 7], [18, 10]], g: [[8, 12], [14, 12], [19, 10], [12, 8], [3, 7], [0, 4], [18, 16]], j: [], b: [1, 16], d: [10, 3] },
  { p: [[0, 17, 20], [14, 10, 4], [9, 11, 3], [4, 11, 3], [0, 9, 2], [3, 3, 4], [9, 4, 3], [14, 3, 6]], s: [[4, 16], [5, 16], [9, 16], [10, 16], [11, 16], [13, 16], [5, 2], [16, 2]], g: [[16, 9], [10, 10], [5, 10], [10, 3], [7, 16], [15, 16]], j: [[19, 16], [0, 8]], b: [1, 16], d: [18, 2] }
];
const caveSolid = (L, x, y) => x < 0 || x > 19 || L.p.some(([a, b, w]) => y === b && x >= a && x < a + w);
// One physics step. Player box is 16x20. Returns 'dead', 'door' or undefined.
function caveStep(L, p, left, right, jump) {
  p.x += ((right ? 1 : 0) - (left ? 1 : 0)) * 3;
  const rows = () => [Math.floor(p.y / 24), Math.floor((p.y + 19.99) / 24)], cols = () => [Math.floor(p.x / 24), Math.floor((p.x + 15.99) / 24)];
  if (right && rows().some(r => caveSolid(L, cols()[1], r))) p.x = cols()[1] * 24 - 16;
  if (left && rows().some(r => caveSolid(L, cols()[0], r))) p.x = (cols()[0] + 1) * 24;
  if (jump && p.on) p.vy = -9.5;
  p.vy = Math.min(10, p.vy + .5); p.y += p.vy; p.on = false;
  if (p.vy > 0 && cols().some(c => caveSolid(L, c, rows()[1]))) { p.y = rows()[1] * 24 - 20; p.vy = 0; p.on = true; }
  else if (p.vy < 0 && cols().some(c => caveSolid(L, c, rows()[0]))) { p.y = (rows()[0] + 1) * 24; p.vy = 0; }
  const near = ([c, r], m) => p.x + 16 > c * 24 + m && p.x < c * 24 + 24 - m && p.y + 20 > r * 24 + m && p.y < r * 24 + 24;
  L.g.forEach((q, i) => { if (near(q, 4)) p.mask |= 1 << i; });
  if (p.vy >= 0 && L.j.some(q => p.y + 20 > q[1] * 24 + 14 && near(q, 3))) { p.vy = -14.5; p.on = false; }
  if (p.y > 450 || L.s.some(q => near(q, 7) && p.y + 20 > q[1] * 24 + 10)) return 'dead';
  if (p.mask === (1 << L.g.length) - 1 && near(L.d, 5)) return 'door';
}
const caveStart = L => ({ x: L.b[0] * 24 + 4, y: L.b[1] * 24 + 4, vy: 0, on: true, mask: 0 });
GAMES.push({
  id: 'lanterncave', title: 'Lantern Cave', cat: 'arcade', emoji: '🏮', color: '#4527a0',
  howto: '← → to run, ↑ or Space to jump. Collect every gem to open the door. 5 levels, 10 lives, and dying drops your gems.',
  start: canvasGame(a => {
    const { g, W, H } = a; let lv = 0, L = CAVE[0], p = caveStart(L), falls = 0, banked = 0, t = 0, face = 1;
    const gems = () => L.g.filter((_, i) => p.mask >> i & 1).length, score = () => Math.max(0, banked + gems() * 10 - falls * 5);
    return {
      update() {
        t++; if (a.left) face = -1; if (a.right) face = 1;
        const r = caveStep(L, p, a.left, a.right, a.up);
        if (r === 'dead') { falls++; p = caveStart(L); if (falls >= 10) return a.end(score()); }
        if (r === 'door') { banked += gems() * 10 + 100; if (++lv === CAVE.length) { lv--; p.mask = 0; return a.end(score() ); } L = CAVE[lv]; p = caveStart(L); }
        a.score(score());
      },
      draw() {
        a.rect(0, 0, W, H, '#1d1836');
        for (let i = 0; i < 30; i++) a.circle((i * 83) % W, (i * 131) % 430, 10 + i % 4 * 6, '#231d40');
        L.p.forEach(([x, y, w]) => { a.rect(x * 24, y * 24, w * 24, 24, '#5d4a7d'); a.rect(x * 24, y * 24, w * 24, 5, '#8e7cc3'); });
        L.s.forEach(([x, y]) => { g.fillStyle = '#ef5350'; for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(x * 24 + i * 12, y * 24 + 24); g.lineTo(x * 24 + i * 12 + 6, y * 24 + 8); g.lineTo(x * 24 + i * 12 + 12, y * 24 + 24); g.fill(); } });
        L.j.forEach(([x, y]) => { a.rect(x * 24 + 2, y * 24 + 14, 20, 5, '#66bb6a'); a.rect(x * 24 + 8, y * 24 + 19, 8, 5, '#2e7d32'); });
        const open = gems() === L.g.length; a.rect(L.d[0] * 24 + 2, L.d[1] * 24 - 8, 20, 32, open ? '#ffd54f' : '#4e342e'); a.circle(L.d[0] * 24 + 17, L.d[1] * 24 + 9, 2, '#111');
        const cx = p.x + 8, cy = p.y + 10, dark = g.createRadialGradient(cx, cy, 50, cx, cy, 230); dark.addColorStop(0, 'rgba(8,5,20,0)'); dark.addColorStop(1, 'rgba(8,5,20,.68)'); g.fillStyle = dark; g.fillRect(0, 0, W, 432);
        L.g.forEach(([x, y], i) => { if (p.mask >> i & 1) return; const gx = x * 24 + 12, gy = y * 24 + 12 + Math.sin(t / 15 + i) * 2; a.circle(gx, gy, 13, 'rgba(77,208,225,.2)'); g.fillStyle = '#4dd0e1'; g.beginPath(); g.moveTo(gx, gy - 8); g.lineTo(gx + 6, gy); g.lineTo(gx, gy + 8); g.lineTo(gx - 6, gy); g.fill(); });
        a.rect(p.x + 2, p.y + 5, 12, 15, '#ff8a65'); a.rect(p.x, p.y, 16, 6, '#ffcc80'); a.circle(cx + face * 3, p.y + 10, 2, '#222'); a.circle(cx + face * 11, p.y + 11, 4, '#fff176');
        a.rect(0, 432, W, 48, '#0f0b20'); a.text(`Level ${lv + 1}/5`, 14, 456); a.text(`💎 ${gems()}/${L.g.length}`, W / 2, 456, 16, '#80deea', 'center'); a.text('❤️ ' + (10 - falls), W - 14, 456, 16, '#ef9a9a', 'right');
      }
    };
  })
});

// ---------- Popcorn Stand: idle clicker (saves by itself) ----------
GAMES.push({
  id: 'popcornstand', title: 'Popcorn Stand', cat: 'doodle', emoji: '🎪', color: '#d81b60', useMemory: true,
  howto: 'Click the bucket to pop kernels, then buy helpers that pop for you. Your stand saves itself on this device.',
  start({ memory, setScore }) {
    const KEY = 'popplay-popcornstand', BEST = 'popplay-best-popcornstand';
    const SHOP = [['🥄', 'Bigger scoop', 15, 0], ['🔥', 'Hot plate', 40, .5], ['🧑‍🍳', 'Popper', 250, 3], ['🛒', 'Street cart', 1800, 14], ['🎬', 'Movie theater', 14000, 70], ['🏭', 'Corn factory', 110000, 380], ['🌽', 'Moon farm', 900000, 2200]];
    const fresh = () => ({ n: 0, total: 0, own: SHOP.map(() => 0), t: Date.now() });
    let s = fresh(); try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.own.length === SHOP.length) s = o; } catch {}
    const fmt = n => n < 1000 ? String(Math.floor(n)) : n < 1e6 ? (n / 1e3).toFixed(1) + 'K' : n < 1e9 ? (n / 1e6).toFixed(2) + 'M' : (n / 1e9).toFixed(2) + 'B';
    const rate = () => SHOP.reduce((t, x, i) => t + x[3] * s.own[i], 0), click = () => 1 + s.own[0] + rate() * .03, cost = i => Math.ceil(SHOP[i][2] * Math.pow(i ? 1.18 : 1.6, s.own[i]));
    const add = n => { s.n += n; s.total += n; };
    const away = Math.min(7200, Math.max(0, (Date.now() - s.t) / 1000)) * rate(); add(away);
    const save = () => { s.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(s)); const t = Math.floor(s.total); if (t > (+localStorage.getItem(BEST) || 0)) localStorage.setItem(BEST, t); } catch {} };
    memory.style.cssText = 'display:block;max-width:480px;margin:auto;text-align:center';
    memory.innerHTML = '<div style="font-size:2rem;font-weight:700" data-n></div><div style="color:#5f6368" data-r></div><button data-pop style="width:170px;height:170px;font-size:6rem;border-radius:50%;background:#fce4ec;margin:12px;transition:transform .06s">🍿</button><div data-msg style="min-height:1.5em;color:#d81b60"></div><div data-shop style="display:grid;gap:8px"></div><button data-reset style="height:auto;font-size:.8rem;background:none;color:#5f6368;margin-top:14px">Start over</button>';
    const q = k => memory.querySelector(`[data-${k}]`);
    SHOP.forEach(([e, n, , r], i) => { const b = document.createElement('button'); b.style.cssText = 'height:auto;font-size:1rem;padding:9px 14px;display:flex;justify-content:space-between;background:#d81b60'; b.innerHTML = `<span>${e} ${n} <small>${r ? '+' + r + '/sec' : '+1 per click'}</small></span><span data-c></span>`; b.onclick = () => { if (s.n >= cost(i)) { s.n -= cost(i); s.own[i]++; save(); paint(); } }; q('shop').append(b); });
    function paint() { q('n').textContent = fmt(s.n) + ' popcorn'; q('r').textContent = `${fmt(rate() * 10) / 10 || rate().toFixed(0)} per second · ${fmt(click())} per click`; setScore(fmt(s.total)); [...q('shop').children].forEach((b, i) => { b.querySelector('[data-c]').textContent = `${fmt(cost(i))} 🍿 · own ${s.own[i]}`; b.style.opacity = s.n >= cost(i) ? 1 : .45; }); }
    q('r').dataset.x = 1;
    q('pop').onclick = e => { if (e.detail === 0) return; add(click()); e.currentTarget.style.transform = 'scale(.93)'; setTimeout(() => { const b = q('pop'); if (b) b.style.transform = ''; }, 70); paint(); };
    q('reset').onclick = () => { if (confirm('Start your stand over from zero?')) { s = fresh(); save(); paint(); } };
    if (away >= 1) q('msg').textContent = `Your helpers popped ${fmt(away)} while you were away!`;
    let n = 0; const t = setInterval(() => { add(rate() / 10); paint(); if (++n % 50 === 0) save(); }, 100);
    addEventListener('pagehide', save); paint();
    return () => { clearInterval(t); save(); removeEventListener('pagehide', save); memory.innerHTML = ''; memory.style.cssText = ''; };
  }
});

// ---------- Bumper Bots: 2 players ----------
GAMES.push({
  id: 'bumperbots', title: 'Bumper Bots', cat: 'arcade', emoji: '🤖', color: '#0277bd',
  howto: '2 players! Blue: WASD, Space to dash. Red: arrow keys, Enter to dash. The computer plays red until someone presses an arrow key. First to 5 wins.',
  start: canvasGame(a => {
    const { g, W, H } = a, CX = W / 2, CY = H / 2 + 10; let human = false, wins = [0, 0], bots, R, wait, msg, sparks = [];
    const reset = () => { R = 195; wait = 90; bots = [{ x: CX - 90, y: CY, c: '#29b6f6', d: '#01579b' }, { x: CX + 90, y: CY, c: '#ef5350', d: '#8e0000' }]; bots.forEach((b, i) => Object.assign(b, { vx: 0, vy: 0, cd: 0, a: i ? Math.PI : 0 })); };
    reset(); msg = 'Ready…';
    const dash = b => { if (b.cd <= 0 && wait <= 0) { b.vx += Math.cos(b.a) * 5.5; b.vy += Math.sin(b.a) * 5.5; b.cd = 70; } };
    return {
      key(k) { if (k.startsWith('arrow')) human = true; if (k === ' ') dash(bots[0]); if (k === 'enter' && human) dash(bots[1]); },
      update() {
        sparks = sparks.filter(s => (s.x += s.vx, s.y += s.vy, --s.t > 0));
        if (wait > 0) { if (--wait === 0) msg = ''; return; }
        R = Math.max(95, R - .07);
        bots.forEach((b, i) => {
          const o = bots[1 - i], K = a.keys; let x = 0, y = 0;
          if (i === 0) { x = K.has('d') - K.has('a'); y = K.has('s') - K.has('w'); if (a.held) { x = a.mx - b.x; y = a.my - b.y; } }
          else if (human) { x = K.has('arrowright') - K.has('arrowleft'); y = K.has('arrowdown') - K.has('arrowup'); }
          else { const r = Math.hypot(b.x - CX, b.y - CY); if (r > R * .68) { x = CX - b.x; y = CY - b.y; } else { x = o.x + o.vx * 8 - b.x; y = o.y + o.vy * 8 - b.y; if (Math.hypot(x, y) < 110 && Math.random() < .06) dash(b); } }
          const n = Math.hypot(x, y), f = i && !human ? .168 : .16; if (n > 0) { b.vx += x / n * f; b.vy += y / n * f; b.a = Math.atan2(y, x); }
          b.vx *= .97; b.vy *= .97; b.x += b.vx; b.y += b.vy; b.cd--;
        });
        const [p, q] = bots, dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1;
        if (d < 44) { const nx = dx / d, ny = dy / d, v = (p.vx - q.vx) * nx + (p.vy - q.vy) * ny, o = (44 - d) / 2; p.x -= nx * o; p.y -= ny * o; q.x += nx * o; q.y += ny * o; if (v > 0) { const j = v * 1.1 + .5; p.vx -= nx * j; p.vy -= ny * j; q.vx += nx * j; q.vy += ny * j; for (let i = 0; i < 4 + v * 2; i++) sparks.push({ x: p.x + nx * 22, y: p.y + ny * 22, vx: rand(-3, 3), vy: rand(-3, 3), t: 20 }); } }
        const out = bots.map(b => Math.hypot(b.x - CX, b.y - CY) > R + 12);
        if (out[0] || out[1]) { if (out[0] && out[1]) msg = 'Draw!'; else { const w = out[0] ? 1 : 0; wins[w]++; msg = w ? 'Red scores!' : 'Blue scores!'; a.score(wins[0] * 10); if (wins[w] === 5) { msg = w ? 'Red wins!' : 'Blue wins!'; return a.end(wins[0] * 10 + (w ? 0 : (5 - wins[1]) * 10)); } } reset(); }
      },
      draw() {
        a.rect(0, 0, W, H, '#10222e'); for (let i = 0; i < 9; i++) a.line(0, i * 60, W, i * 60 - 60, '#16303f', 8);
        a.circle(CX, CY, R + 7, '#ffb300'); a.circle(CX, CY, R, '#cfd8dc'); a.circle(CX, CY, R * .6, '#b0bec5'); a.circle(CX, CY, R * .56, '#cfd8dc');
        bots.forEach(b => { a.circle(b.x + 3, b.y + 5, 22, 'rgba(0,0,0,.25)'); a.circle(b.x, b.y, 22, b.d); a.circle(b.x, b.y, 17, b.c); for (const s of [-.5, .5]) a.circle(b.x + Math.cos(b.a + s) * 11, b.y + Math.sin(b.a + s) * 11, 4, '#fff'); if (b.cd <= 0) a.circle(b.x, b.y, 4, '#ffeb3b'); });
        sparks.forEach(s => a.circle(s.x, s.y, 3, '#ffd54f'));
        a.text('🔵 ' + wins[0], 16, 24, 22); a.text(wins[1] + ' 🔴', W - 16, 24, 22, '#fff', 'right'); a.text(human ? '2 players' : 'vs computer', W / 2, 18, 13, '#90a4ae', 'center');
        if (msg) a.text(msg, CX, 60, 28, '#ffeb3b', 'center');
      }
    };
  })
});

// ---------- Star Sweeper: survival shooter ----------
GAMES.push({
  id: 'starsweeper', title: 'Star Sweeper', cat: 'arcade', emoji: '🛸', color: '#00695c',
  howto: 'Move with WASD / arrows, or hold the mouse or a finger. Your ship shoots by itself. Collect dust, then pick upgrades with 1, 2, 3 or a click.',
  start: canvasGame(a => {
    const { g, W, H } = a, p = { x: W / 2, y: H / 2, hp: 4, inv: 0, a: 0 }, st = { rate: 26, dmg: 1, n: 1, sp: 3, pull: 55, orb: 0 };
    let foes = [], shots = [], dust = [], t = 0, cd = 0, xp = 0, need = 6, lvl = 1, kills = 0, pick = null;
    const UPS = [['⚡ Faster shots', () => st.rate = Math.max(7, st.rate * .8)], ['💥 Stronger shots', () => st.dmg += .7], ['🔱 Extra shot', () => st.n++], ['👟 Faster ship', () => st.sp += .5], ['🧲 Dust magnet', () => st.pull += 45], ['❤️ Repair', () => p.hp = Math.min(7, p.hp + 2)], ['🪐 Orbiting moon', () => st.orb++]];
    const choose = i => { if (pick && pick[i]) { pick[i][1](); pick = null; } }, score = () => kills * 5 + t / 60;
    const moons = () => Array.from({ length: st.orb }, (_, i) => { const r = t / 22 + i * 6.283 / st.orb; return { x: p.x + Math.cos(r) * 58, y: p.y + Math.sin(r) * 58 }; });
    return {
      key(k) { choose(k - 1); }, down(x, y) { if (pick && x > 70 && x < 410 && y > 170) choose(Math.floor((y - 170) / 70)); },
      update() {
        if (pick) return; t++; p.inv--;
        const K = a.keys; let x = (K.has('d') || K.has('arrowright')) - (K.has('a') || K.has('arrowleft')), y = (K.has('s') || K.has('arrowdown')) - (K.has('w') || K.has('arrowup'));
        if (a.held && Math.hypot(a.mx - p.x, a.my - p.y) > 6) { x = a.mx - p.x; y = a.my - p.y; }
        const n = Math.hypot(x, y); if (n) { p.x = clamp(p.x + x / n * st.sp, 12, W - 12); p.y = clamp(p.y + y / n * st.sp, 12, H - 12); }
        const min = t / 3600;
        if (Math.random() < .028 + min * .045 && foes.length < 120) { const e = Math.random() * 4 | 0, r = rand(0, W), big = Math.random() < min * .2, fast = !big && Math.random() < .2 + min * .05; foes.push({ x: e === 0 ? -20 : e === 1 ? W + 20 : r, y: e === 2 ? -20 : e === 3 ? H + 20 : r, r: big ? 22 : fast ? 8 : 12, hp: (big ? 12 : fast ? 1 : 2) * (1 + min * .8), sp: big ? .9 : fast ? 2.4 : 1.3 + min * .18, c: big ? '#8e24aa' : fast ? '#ffa726' : '#ef5350', w: rand(0, 6) }); }
        let near = null, nd = 260; for (const f of foes) { const d = Math.hypot(f.x - p.x, f.y - p.y); if (d < nd) { nd = d; near = f; } }
        if (near) p.a = Math.atan2(near.y - p.y, near.x - p.x);
        if (--cd <= 0 && near) { cd = st.rate; for (let i = 0; i < st.n; i++) { const r = p.a + (i - (st.n - 1) / 2) * .17; shots.push({ x: p.x, y: p.y, vx: Math.cos(r) * 7, vy: Math.sin(r) * 7 }); } }
        for (const s of shots) { s.x += s.vx; s.y += s.vy; const f = foes.find(f => f.hp > 0 && Math.hypot(f.x - s.x, f.y - s.y) < f.r + 5); if (f) { f.hp -= st.dmg; s.gone = true; } }
        const ms = moons();
        for (const f of foes) { const dx = p.x - f.x, dy = p.y - f.y, d = Math.hypot(dx, dy) || 1, w = Math.sin(t / 25 + f.w) * .4; f.x += (dx / d - dy / d * w) * f.sp; f.y += (dy / d + dx / d * w) * f.sp; if (ms.some(m => Math.hypot(m.x - f.x, m.y - f.y) < f.r + 9)) f.hp -= .12; if (d < f.r + 9 && p.inv <= 0 && f.hp > 0) { p.hp--; p.inv = 70; } if (f.hp <= 0) { kills++; dust.push({ x: f.x, y: f.y }); } }
        for (const q of dust) { const d = Math.hypot(p.x - q.x, p.y - q.y) || 1; if (d < st.pull) { q.x += (p.x - q.x) / d * 5; q.y += (p.y - q.y) / d * 5; } if (d < 14) { q.gone = true; xp++; } }
        shots = shots.filter(s => !s.gone && s.x > -10 && s.x < W + 10 && s.y > -10 && s.y < H + 10); foes = foes.filter(f => f.hp > 0); dust = dust.filter(q => !q.gone);
        a.score(score()); if (p.hp <= 0) return a.end(score());
        if (xp >= need) { xp -= need; need = Math.round(need * 1.33 + 3); lvl++; pick = [...UPS].sort(() => Math.random() - .5).slice(0, 3); }
      },
      draw() {
        a.rect(0, 0, W, H, '#071a1f'); for (let i = 0; i < 60; i++) a.circle((i * 127) % W, (i * 71 + t * .1 * (i % 3 + 1)) % H, i % 5 ? 1 : 2, '#35616b');
        dust.forEach(q => a.circle(q.x, q.y, 4, '#80cbc4')); shots.forEach(s => a.circle(s.x, s.y, 4, '#fff59d'));
        foes.forEach(f => { g.fillStyle = f.c; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i * .628 + t / 30, d = i % 2 ? f.r * .7 : f.r * 1.15; g.lineTo(f.x + Math.cos(r) * d, f.y + Math.sin(r) * d); } g.fill(); a.circle(f.x, f.y, f.r * .3, '#111'); });
        moons().forEach(m => { a.circle(m.x, m.y, 9, '#b0bec5'); a.circle(m.x - 3, m.y - 2, 2, '#78909c'); });
        if (p.inv <= 0 || p.inv % 10 < 5) { a.circle(p.x, p.y, 12, '#26a69a'); a.circle(p.x, p.y, 7, '#b2dfdb'); a.line(p.x, p.y, p.x + Math.cos(p.a) * 17, p.y + Math.sin(p.a) * 17, '#e0f2f1', 5); }
        a.rect(0, 0, W * xp / need, 6, '#4db6ac'); a.text('❤️'.repeat(Math.max(0, p.hp)), 10, 24); a.text('Lv ' + lvl, W - 10, 24, 16, '#b2dfdb', 'right');
        if (pick) { a.rect(0, 0, W, H, 'rgba(0,0,0,.7)'); a.text('Pick an upgrade', W / 2, 130, 26, '#fff', 'center'); pick.forEach((u, i) => { a.rect(70, 170 + i * 70, 340, 58, '#00695c'); a.text(`${i + 1}.  ${u[0]}`, 95, 199 + i * 70, 20); }); }
      }
    };
  })
});

// ---------- Night Courier: traffic dodging ----------
GAMES.push({
  id: 'nightcourier', title: 'Night Courier', cat: 'arcade', emoji: '📦', color: '#283593',
  howto: '← → or A D to steer (or tap the sides). Weave through traffic and grab packages. Close passes earn bonus points.',
  start: canvasGame(a => {
    const { g, W, H } = a, X0 = 65, LW = 70; let x = W / 2, tilt = 0, sp = 5.5, dist = 0, boxes = 0, close = 0, next = 60, cars = [], items = [], msg = 0, lastFree = 2;
    const COL = ['#ef5350', '#ffca28', '#66bb6a', '#ab47bc', '#eceff1'], score = () => dist / 60 + boxes * 25 + close * 5, lane = i => X0 + LW * (i + .5);
    const car = (cx, cy, c, lights) => { a.rect(cx - 19, cy - 26, 5, 14, '#111'); a.rect(cx + 14, cy - 26, 5, 14, '#111'); a.rect(cx - 19, cy + 13, 5, 14, '#111'); a.rect(cx + 14, cy + 13, 5, 14, '#111'); g.fillStyle = c; g.beginPath(); g.roundRect(cx - 17, cy - 33, 34, 66, 9); g.fill(); a.rect(cx - 12, cy - 16, 24, 12, '#263238'); a.rect(cx - 12, cy + 12, 24, 8, '#263238'); a.rect(cx - 14, cy + 28, 8, 4, lights); a.rect(cx + 6, cy + 28, 8, 4, lights); };
    return {
      update() {
        sp = Math.min(12, sp + .003); dist += sp; const s = (a.right ? 1 : 0) - (a.left ? 1 : 0); tilt += (s - tilt) * .2; x = clamp(x + tilt * 5.8, X0 + 19, X0 + LW * 5 - 19);
        if ((next -= sp * .62) <= 0) {
          lastFree = clamp(lastFree + (Math.random() * 3 | 0) - 1, 0, 4); const n = 1 + (Math.random() < .55 + dist / 30000) + (Math.random() < .1 + dist / 40000);
          [0, 1, 2, 3, 4].filter(i => i !== lastFree).sort(() => Math.random() - .5).slice(0, n).forEach(i => cars.push({ x: lane(i), y: -50, c: COL[Math.random() * 5 | 0] }));
          if (Math.random() < .4) items.push({ x: lane(lastFree), y: -50 }); next = 172 + sp * 6;
        }
        for (const c of cars) { c.y += sp * .62; const dx = Math.abs(c.x - x), dy = Math.abs(c.y - 390); if (dx < 32 && dy < 62) return a.end(score()); if (!c.p && c.y > 455) { c.p = true; if (dx < 52) { close++; msg = 40; } } }
        for (const i of items) { i.y += sp * .62; if (Math.abs(i.x - x) < 34 && Math.abs(i.y - 390) < 46) { i.got = true; boxes++; } }
        cars = cars.filter(c => c.y < H + 60); items = items.filter(i => !i.got && i.y < H + 40); msg--; a.score(score());
      },
      draw() {
        a.rect(0, 0, W, H, '#0d1b2a'); a.rect(X0, 0, LW * 5, H, '#2b2f3a'); a.rect(X0 - 5, 0, 5, H, '#ffd54f'); a.rect(X0 + LW * 5, 0, 5, H, '#ffd54f');
        for (let l = 1; l < 5; l++) for (let y = -60 + dist % 60; y < H; y += 60) a.rect(X0 + l * LW - 2, y, 4, 30, '#78809a');
        for (let i = 0; i < 5; i++) { const y = (i * 120 + dist) % 600 - 60; for (const s of [0, 1]) { const bx = s ? W - 50 : 6; a.rect(bx, y, 44, 90, '#1b2d45'); for (let k = 0; k < 6; k++) a.rect(bx + 8 + k % 2 * 18, y + 10 + (k >> 1) * 26, 10, 12, (i + k + s) % 3 ? '#ffe082' : '#31465f'); } }
        g.fillStyle = 'rgba(255,245,180,.13)'; g.beginPath(); g.moveTo(x - 12, 360); g.lineTo(x - 60, 190); g.lineTo(x + 60, 190); g.lineTo(x + 12, 360); g.fill();
        items.forEach(i => { a.rect(i.x - 13, i.y - 13, 26, 26, '#bc8f5c'); a.rect(i.x - 3, i.y - 13, 6, 26, '#e6c79c'); }); cars.forEach(c => car(c.x, c.y, c.c, '#ff1744'));
        g.save(); g.translate(x, 390); g.rotate(tilt * .12); car(0, 0, '#29b6f6', '#ff8a80'); a.rect(-8, 0, 16, 11, '#bc8f5c'); g.restore();
        a.text('📦 ' + boxes, 72, 20); a.text(Math.round(sp * 15) + ' mph', W - 72, 20, 16, '#fff', 'right'); if (msg > 0) a.text('Close one! +5', x, 330, 16, '#ffeb3b', 'center');
      }
    };
  })
});

// ---------- Moon Hoops: low-gravity basketball ----------
GAMES.push({
  id: 'moonhoops', title: 'Moon Hoops', cat: 'arcade', emoji: '🏀', color: '#ef6c00',
  howto: 'Drag back from anywhere and let go to shoot, like a slingshot. Baskets add time. Make them in a row for more points.',
  start: canvasGame(a => {
    const { g, W, H } = a, G = .11, R = 13; let time = 30 * 60, pts = 0, made = 0, streak = 0, t = 0, ball, from = null, sx, msg = '', mt = 0, scored;
    const hoop = { x: 380, y: 190 }, place = () => { sx = rand(60, 170); ball = { x: sx, y: 400, vx: 0, vy: 0, fly: false, r: 0, t: 0 }; scored = false; }; place();
    const aim = () => { let x = (from.x - a.mx) * .055, y = (from.y - a.my) * .055; const n = Math.hypot(x, y); if (n > 10) { x *= 10 / n; y *= 10 / n; } return [x, y]; };
    return {
      down(x, y) { if (!ball.fly) from = { x, y }; },
      up() { if (!from) return; const [x, y] = aim(); from = null; if (Math.hypot(x, y) > 1.5) Object.assign(ball, { vx: x, vy: y, fly: true }); },
      update() {
        t++; mt--; if (--time <= 0) return a.end(pts);
        const k = Math.min(1, (made + 3) / 10); hoop.y = 190 + Math.sin(t / 70) * 70 * k; hoop.x = 380 + Math.sin(t / 95) * 30 * Math.max(0, k - .4);
        if (!ball.fly) return; const py = ball.y; ball.vy += G; ball.x += ball.vx; ball.y += ball.vy; ball.r += ball.vx * .05; ball.t++;
        for (const [rx, ry] of [[hoop.x - 26, hoop.y], [hoop.x + 26, hoop.y]]) { const dx = ball.x - rx, dy = ball.y - ry, d = Math.hypot(dx, dy) || 1; if (d < R + 3) { const nx = dx / d, ny = dy / d, v = ball.vx * nx + ball.vy * ny; ball.x = rx + nx * (R + 3); ball.y = ry + ny * (R + 3); if (v < 0) { ball.vx -= 1.6 * v * nx; ball.vy -= 1.6 * v * ny; ball.rim = true; } } }
        const bx = hoop.x + 34; if (ball.y > hoop.y - 72 && ball.y < hoop.y + 12 && Math.abs(ball.x - bx) < R + 4) { const s = ball.x < bx ? -1 : 1; ball.x = bx + s * (R + 4); if (ball.vx * s < 0) ball.vx *= -.65; ball.rim = true; }
        if (!scored && ball.vy > 0 && py <= hoop.y && ball.y > hoop.y && Math.abs(ball.x - hoop.x) < 23) { scored = true; streak++; made++; const n = 2 + (ball.rim ? 0 : 1) + Math.min(5, streak - 1); pts += n; time = Math.min(60 * 60, time + 120); msg = (ball.rim ? '' : 'Clean! ') + '+' + n; mt = 60; a.score(pts); }
        if (ball.y > 420 || ball.x < -40 || ball.x > W + 40 || ball.t > 600) { if (!scored) streak = 0; place(); }
      },
      draw() {
        a.rect(0, 0, W, H, '#0b1026'); for (let i = 0; i < 50; i++) a.circle((i * 89) % W, (i * 57) % 400, i % 6 ? 1 : 2, '#9fa8da'); a.circle(90, 90, 34, '#42a5f5'); a.circle(80, 82, 12, '#66bb6a'); a.circle(102, 100, 9, '#66bb6a');
        a.rect(0, 416, W, 64, '#9e9e9e'); for (let i = 0; i < 7; i++) { g.fillStyle = '#858585'; g.beginPath(); g.ellipse(30 + i * 73, 440 + i % 3 * 10, 20, 6, 0, 0, 7); g.fill(); }
        a.rect(hoop.x + 36, hoop.y - 20, 6, 440 - hoop.y, '#607d8b'); a.rect(hoop.x + 31, hoop.y - 72, 7, 84, '#eceff1');
        for (let i = 0; i < 5; i++) { a.line(hoop.x - 26 + i * 13, hoop.y, hoop.x - 14 + i * 7, hoop.y + 32, '#cfd8dc', 1.5); } 
        if (from) { const [vx, vy] = aim(); for (let i = 1; i < 6; i++) { const s = i * 5; a.circle(ball.x + vx * s, ball.y + vy * s + G * s * s / 2, 4 - i * .25, 'rgba(255,255,255,.7)'); } }
        g.save(); g.translate(ball.x, ball.y); g.rotate(ball.r); a.circle(0, 0, R, '#ff8f00'); a.line(-R, 0, R, 0, '#5d2f00', 1.5); a.line(0, -R, 0, R, '#5d2f00', 1.5); g.restore();
        a.line(hoop.x - 26, hoop.y, hoop.x + 26, hoop.y, '#ff5722', 5);
        a.text('⏱ ' + Math.ceil(time / 60), 14, 24, 18, time < 600 ? '#ef5350' : '#fff'); if (streak > 1) a.text('🔥 ' + streak + ' in a row', W / 2, 24, 16, '#ffcc80', 'center'); if (mt > 0) a.text(msg, hoop.x - 10, hoop.y - 95, 22, '#ffeb3b', 'center');
      }
    };
  })
});

// ---------- Pipe Twist: puzzle ----------
// Pipes are made by growing a connected tree and then turning every tile, so each board can always be solved.
GAMES.push({
  id: 'pipetwist', title: 'Pipe Twist', cat: 'puzzle', emoji: '🚰', color: '#00838f',
  howto: 'Click a pipe to turn it. Connect every pipe to the water source in the middle before time runs out.',
  start: canvasGame(a => {
    const { g, W, H } = a, D = [[0, -1], [1, 0], [0, 1], [-1, 0]]; let lvl = 0, N, cell, wet, time = 45 * 60, pts = 0, won = 0, S, OX, OY = 56;
    const turn = m => (m << 1 | m >> 3) & 15, idx = (x, y) => y * N + x;
    const flow = () => { const mid = idx(N >> 1, N >> 1); wet = new Set([mid]); const q = [mid]; while (q.length) { const i = q.pop(), x = i % N, y = i / N | 0; D.forEach(([dx, dy], d) => { const u = x + dx, v = y + dy; if (u < 0 || v < 0 || u >= N || v >= N || !(cell[i] >> d & 1)) return; const j = idx(u, v); if (cell[j] >> (d + 2) % 4 & 1 && !wet.has(j)) { wet.add(j); q.push(j); } }); } };
    const build = () => {
      lvl++; N = Math.min(9, 4 + lvl); S = Math.floor(410 / N); OX = (W - S * N) / 2; cell = Array(N * N).fill(0); const mid = idx(N >> 1, N >> 1), seen = new Set([mid]), list = [mid];
      while (seen.size < N * N) { const k = Math.random() < .6 ? list.length - 1 : Math.random() * list.length | 0, i = list[k], x = i % N, y = i / N | 0; const o = [0, 1, 2, 3].filter(d => { const u = x + D[d][0], v = y + D[d][1]; return u >= 0 && v >= 0 && u < N && v < N && !seen.has(idx(u, v)); }); if (!o.length) { list.splice(k, 1); continue; } const d = o[Math.random() * o.length | 0], j = idx(x + D[d][0], y + D[d][1]); cell[i] |= 1 << d; cell[j] |= 1 << (d + 2) % 4; seen.add(j); list.push(j); }
      do { cell = cell.map(m => { for (let n = Math.random() * 4 | 0; n--;) m = turn(m); return m; }); flow(); } while (wet.size === N * N);
    }; build();
    return {
      down(x, y) { const u = Math.floor((x - OX) / S), v = Math.floor((y - OY) / S); if (won || u < 0 || v < 0 || u >= N || v >= N) return; cell[idx(u, v)] = turn(cell[idx(u, v)]); flow(); if (wet.size === N * N) { won = 70; pts += N * N + Math.floor(time / 120); time = Math.min(120 * 60, time + (10 + N * 4) * 60); a.score(pts); } },
      update() { if (won) { if (--won === 0) build(); return; } if (--time <= 0) a.end(pts); },
      draw() {
        a.rect(0, 0, W, H, '#0e2a33'); const mid = idx(N >> 1, N >> 1);
        cell.forEach((m, i) => { const x = OX + i % N * S, y = OY + (i / N | 0) * S, c = wet.has(i) ? '#29b6f6' : '#78909c', cx = x + S / 2, cy = y + S / 2; a.rect(x + 1, y + 1, S - 2, S - 2, '#173c48'); D.forEach(([dx, dy], d) => { if (m >> d & 1) a.line(cx, cy, cx + dx * (S / 2 - 1), cy + dy * (S / 2 - 1), c, S * .24); }); a.circle(cx, cy, S * ([1, 2, 4, 8].includes(m) ? .24 : .12), c); if (i === mid) { a.circle(cx, cy, S * .27, '#0277bd'); a.circle(cx, cy, S * .15, '#e1f5fe'); } });
        a.text('Level ' + lvl, 35, 28, 18); a.text('⏱ ' + Math.ceil(time / 60), W - 35, 28, 18, time < 900 ? '#ef5350' : '#fff', 'right'); a.text(`${wet.size}/${N * N}`, W / 2, 28, 16, '#81d4fa', 'center'); if (won) { a.rect(0, 210, W, 60, 'rgba(0,0,0,.7)'); a.text('All connected!', W / 2, 240, 28, '#80deea', 'center'); }
      }
    };
  })
});
