// Each game: start(ctx) -> returns stop(). ctx = {cv, g, memory, setScore(n), over()}
const GAMES = [];

// ---------- Snake ----------
GAMES.push({
  id: 'snake', title: 'Snake', cat: 'arcade', emoji: '🐍', color: '#2e7d32',
  howto: 'Arrow keys / WASD or swipe. Eat the popcorn, avoid walls and yourself.',
  start({ cv, g, setScore, over }) {
    const N = 20, S = cv.width / N;
    let snake = [{x: 10, y: 10}], dir = {x: 1, y: 0}, next = dir, food, score = 0, dead = false;
    const place = () => { do food = {x: Math.random()*N|0, y: Math.random()*N|0}; while (snake.some(s => s.x===food.x && s.y===food.y)); };
    place(); setScore(0);
    const turn = (x, y) => { if (x !== -dir.x || y !== -dir.y) next = {x, y}; };
    const key = e => {
      const m = {ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]}[e.key];
      if (m) { turn(...m); e.preventDefault(); }
    };
    let tx, ty;
    const ts = e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; };
    const te = e => {
      const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
      Math.abs(dx) > Math.abs(dy) ? turn(Math.sign(dx), 0) : turn(0, Math.sign(dy));
    };
    addEventListener('keydown', key); cv.addEventListener('touchstart', ts); cv.addEventListener('touchend', te);
    function draw() {
      g.fillStyle = '#1b1430'; g.fillRect(0, 0, cv.width, cv.height);
      g.font = S + 'px serif'; g.textBaseline = 'top'; g.fillText('🍿', food.x*S, food.y*S);
      snake.forEach((s, i) => { g.fillStyle = i ? '#4caf50' : '#8bc34a'; g.fillRect(s.x*S+1, s.y*S+1, S-2, S-2); });
    }
    const t = setInterval(() => {
      if (dead) return;
      dir = next;
      const h = {x: snake[0].x + dir.x, y: snake[0].y + dir.y};
      if (h.x<0||h.y<0||h.x>=N||h.y>=N||snake.some(s => s.x===h.x && s.y===h.y)) { dead = true; over(score); return; }
      snake.unshift(h);
      if (h.x===food.x && h.y===food.y) { setScore(++score); place(); } else snake.pop();
      draw();
    }, 110);
    draw();
    return () => { clearInterval(t); removeEventListener('keydown', key); cv.removeEventListener('touchstart', ts); cv.removeEventListener('touchend', te); };
  }
});

// ---------- Flappy Popcorn ----------
GAMES.push({
  id: 'flappy', title: 'Flappy Popcorn', cat: 'arcade', emoji: '🍿', color: '#e65100',
  howto: 'Press Space / click / tap to flap. Fly through the gaps.',
  start({ cv, g, setScore, over }) {
    const W = cv.width, H = cv.height;
    let y = H/2, vy = 0, pipes = [], frame = 0, score = 0, dead = false, raf;
    setScore(0);
    const flap = e => { if (e.type === 'keydown') { if (e.code !== 'Space') return; e.preventDefault(); } vy = -6.5; };
    addEventListener('keydown', flap); cv.addEventListener('pointerdown', flap);
    function loop() {
      if (dead) return;
      vy += 0.35; y += vy; frame++;
      if (frame % 90 === 0) pipes.push({x: W, gap: 100 + Math.random()*(H-300), passed: false});
      pipes.forEach(p => p.x -= 2.5);
      pipes = pipes.filter(p => p.x > -60);
      g.fillStyle = '#5ec8ff'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#3ddc97';
      for (const p of pipes) {
        g.fillRect(p.x, 0, 50, p.gap); g.fillRect(p.x, p.gap+150, 50, H);
        if (!p.passed && p.x < 60) { p.passed = true; setScore(++score); }
        if (60+14 > p.x && 60-14 < p.x+50 && (y-14 < p.gap || y+14 > p.gap+150)) dead = true;
      }
      if (y < 0 || y > H) dead = true;
      g.font = '32px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🍿', 60, y);
      if (dead) return over(score);
      raf = requestAnimationFrame(loop);
    }
    loop();
    return () => { dead = true; cancelAnimationFrame(raf); removeEventListener('keydown', flap); cv.removeEventListener('pointerdown', flap); };
  }
});

// ---------- Memory Match ----------
GAMES.push({
  id: 'memory', title: 'Memory Match', cat: 'puzzle', emoji: '🧠', color: '#6a1b9a', useMemory: true,
  howto: 'Flip two cards at a time and find all the pairs. Fewer moves = higher score.',
  start({ memory, setScore, over }) {
    const faces = ['🍿','🎮','🚀','👾','🍕','🎲','🐙','⭐'];
    const deck = [...faces, ...faces].sort(() => Math.random() - .5);
    let first = null, lock = false, moves = 0, found = 0, timers = [];
    setScore(0); memory.innerHTML = '';
    deck.forEach(f => {
      const b = document.createElement('button'); b.textContent = '?';
      b.onclick = () => {
        if (lock || b.classList.contains('up') || b.classList.contains('done')) return;
        b.textContent = f; b.classList.add('up');
        if (!first) { first = b; return; }
        moves++;
        if (first.textContent === f) {
          first.className = b.className = 'done'; first = null;
          if (++found === faces.length) over(Math.max(0, 100 - moves*3 + 30));
        } else {
          lock = true; const a = first; first = null;
          timers.push(setTimeout(() => { a.textContent = b.textContent = '?'; a.classList.remove('up'); b.classList.remove('up'); lock = false; }, 700));
        }
        setScore(Math.max(0, 100 - moves*3));
      };
      memory.appendChild(b);
    });
    return () => timers.forEach(clearTimeout);
  }
});

// ---------- Pong ----------
GAMES.push({
  id: 'pong', title: 'Pong', cat: 'doodle', emoji: '🏓', color: '#00838f',
  howto: 'Move the mouse / finger or use ↑ ↓. Score points; the game ends when the CPU gets 3.',
  start({ cv, g, setScore, over }) {
    const W = cv.width, H = cv.height, PH = 80;
    let py = H/2, cy = H/2, bx = W/2, by = H/2, vx = 5, vy = 3, me = 0, cpu = 0, raf, stopped = false;
    const move = e => { const r = cv.getBoundingClientRect(); py = (e.clientY - r.top) * H / r.height; };
    const key = e => { if (e.key === 'ArrowUp') py -= 30; if (e.key === 'ArrowDown') py += 30; };
    cv.addEventListener('pointermove', move); addEventListener('keydown', key);
    const serve = () => { bx = W/2; by = H/2; vx = (Math.random() < .5 ? -1 : 1) * 5; vy = (Math.random() - .5) * 6; };
    setScore(0);
    function loop() {
      bx += vx; by += vy;
      if (by < 6 || by > H - 6) vy = -vy;
      cy += Math.sign(by - cy) * Math.min(4.2, Math.abs(by - cy));
      if (bx < 26 && Math.abs(by - py) < PH/2 + 6 && vx < 0) { vx = -vx * 1.06; vy += (by - py) / 8; }
      if (bx > W - 26 && Math.abs(by - cy) < PH/2 + 6 && vx > 0) { vx = -vx * 1.03; vy += (by - cy) / 8; }
      if (bx < 0) { cpu++; serve(); if (cpu >= 3) { stopped = true; draw(); return over(me); } }
      if (bx > W) { setScore(++me); serve(); }
      draw(); raf = requestAnimationFrame(loop);
    }
    function draw() {
      g.fillStyle = '#111'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff';
      g.fillRect(10, py - PH/2, 8, PH); g.fillRect(W - 18, cy - PH/2, 8, PH);
      g.beginPath(); g.arc(bx, by, 6, 0, 7); g.fill();
      g.font = '20px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top';
      g.fillText(`${me}   :   ${cpu}`, W/2, 10);
    }
    loop();
    return () => { cancelAnimationFrame(raf); cv.removeEventListener('pointermove', move); removeEventListener('keydown', key); };
  }
});

// ---------- Minesweeper ----------
GAMES.push({
  id: 'minesweeper', title: 'Minesweeper', cat: 'doodle', emoji: '💣', color: '#7cb342', useMemory: true,
  howto: 'Click to reveal, right-click (or Shift+click) to flag. Clear all safe squares. Faster = higher score.',
  start({ memory, setScore, over }) {
    const N = 9, M = 10;
    const mine = Array(N*N).fill(false), open = Array(N*N).fill(false), flag = Array(N*N).fill(false);
    let placed = false, done = false, t0 = Date.now();
    memory.style.gridTemplateColumns = `repeat(${N}, 38px)`; memory.style.gap = '3px'; memory.innerHTML = '';
    const nb = i => { const x = i % N, y = i / N | 0, r = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const a = x+dx, b = y+dy; if ((dx||dy) && a>=0 && b>=0 && a<N && b<N) r.push(b*N+a); } return r; };
    const cnt = i => nb(i).filter(j => mine[j]).length;
    const btns = [];
    const paint = i => {
      const b = btns[i];
      b.className = open[i] ? 'done' : ''; b.style.background = open[i] ? '#e8eaed' : '#9ccc65';
      b.textContent = flag[i] && !open[i] ? '🚩' : open[i] ? (mine[i] ? '💥' : cnt(i) || '') : '';
    };
    function reveal(i) {
      if (open[i] || flag[i]) return; open[i] = true;
      if (!mine[i] && cnt(i) === 0) nb(i).forEach(reveal);
    }
    for (let i = 0; i < N*N; i++) {
      const b = document.createElement('button');
      Object.assign(b.style, {width: '38px', height: '38px', fontSize: '1rem', color: '#202124'});
      const act = e => {
        e.preventDefault(); if (done) return;
        if (e.type === 'contextmenu' || e.shiftKey) { if (!open[i]) flag[i] = !flag[i]; paint(i); return; }
        if (!placed) { placed = true; t0 = Date.now(); let k = 0; while (k < M) { const r = Math.random()*N*N|0; if (!mine[r] && r !== i && !nb(i).includes(r)) { mine[r] = true; k++; } } }
        if (mine[i]) { done = true; mine.forEach((m, j) => { if (m) open[j] = true; }); btns.forEach((_, j) => paint(j)); return over(0); }
        reveal(i); btns.forEach((_, j) => paint(j));
        if (open.filter(Boolean).length === N*N - M) { done = true; const s = Math.max(1, 300 - ((Date.now() - t0) / 1000 | 0)); setScore(s); over(s); }
      };
      b.onclick = act; b.oncontextmenu = act; btns.push(b); memory.appendChild(b);
    }
    setScore(0);
    return () => { memory.style.gridTemplateColumns = ''; memory.style.gap = ''; };
  }
});

// ---------- Tic Tac Toe ----------
GAMES.push({
  id: 'tictactoe', title: 'Tic Tac Toe', cat: 'doodle', emoji: '❌', color: '#8e24aa', useMemory: true,
  howto: 'You are ❌. The CPU is hard to beat — score is your win streak.',
  start({ memory, setScore, over }) {
    const L = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    let b, streak = 0, timers = [], busy = false;
    memory.style.gridTemplateColumns = 'repeat(3, 90px)';
    const win = s => { for (const [a,c,d] of L) if (s[a] && s[a] === s[c] && s[a] === s[d]) return s[a]; return s.every(Boolean) ? 'D' : null; };
    const mm = (s, p) => { const w = win(s); if (w) return w === 'O' ? 1 : w === 'X' ? -1 : 0; let best = p === 'O' ? -2 : 2; s.forEach((v, i) => { if (v) return; s[i] = p; const r = mm(s, p === 'O' ? 'X' : 'O'); s[i] = null; best = p === 'O' ? Math.max(best, r) : Math.min(best, r); }); return best; };
    const cpu = () => { let bi = -1, bv = -2; b.forEach((v, i) => { if (v) return; b[i] = 'O'; const r = mm(b, 'X'); b[i] = null; if (r > bv) { bv = r; bi = i; } }); b[bi] = 'O'; };
    const btns = [];
    const render = () => btns.forEach((x, i) => { x.textContent = b[i] === 'X' ? '❌' : b[i] === 'O' ? '⭕' : ''; x.style.background = b[i] ? '#fff' : '#4285f4'; });
    const reset = () => { b = Array(9).fill(null); busy = false; render(); };
    for (let i = 0; i < 9; i++) {
      const x = document.createElement('button'); x.style.height = '90px';
      x.onclick = () => {
        if (busy || b[i]) return; b[i] = 'X'; render();
        let w = win(b);
        if (!w) { cpu(); render(); w = win(b); }
        if (w) { busy = true;
          if (w === 'O') return over(streak);
          if (w === 'X') setScore(++streak);
          timers.push(setTimeout(reset, 700)); }
      };
      btns.push(x); memory.appendChild(x);
    }
    memory.innerHTML = ''; btns.forEach(x => memory.appendChild(x)); setScore(0); reset();
    return () => { timers.forEach(clearTimeout); memory.style.gridTemplateColumns = ''; };
  }
});

// ---------- Gnome Launch (Garden Gnomes doodle style) ----------
GAMES.push({
  id: 'gnome', title: 'Gnome Launch', cat: 'doodle', emoji: '🧙', color: '#7cb342',
  howto: 'The seesaw rocks. Press Space / click / tap when the log end is HIGH to launch the gnome as far as you can.',
  start({ cv, g, setScore, over }) {
    const oW = cv.width, oH = cv.height; cv.width = 800; cv.height = 450;
    const W = 800, H = 450, HZ = 250, GY = 350, SX = 240, PY = GY - 170, L = 140;
    const bestKey = 'popplay-best-gnome';
    let best = +localStorage.getItem(bestKey) || 0;
    let state = 'aim', t = 0, camX = 0, raf, dead = false, msg = '', msgT = 0, wait = 0, flip = 0, parts = [], flowers = [], lastFx = 0;
    let gn = { x: 0, y: 0, vx: 0, vy: 0, rot: 0 }, score = 0, theta = 0.5;
    setScore(0);
    const rnd = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

    // scenery
    const TW = 900;
    const village = [];
    for (let n = 0; n < 9; n++) {
      const x = n * 100 + rnd(n) * 40, k = n % 3;
      village.push(k === 0 ? { t: 'house', x, w: 70 + rnd(n+9) * 40, h: 50 + rnd(n+3) * 30, c: ['#8d6e63', '#a1887f', '#bc8f5f'][n % 3] }
        : k === 1 ? { t: 'pine', x, h: 60 + rnd(n+5) * 40 } : { t: 'tree', x, r: 26 + rnd(n+7) * 14 });
    }
    const drawVillage = cx => {
      const off = -((cx * 0.25) % TW);
      for (let rep = -1; rep < 3; rep++) village.forEach(v => {
        const x = v.x + off + rep * TW; if (x < -150 || x > W + 150) return;
        if (v.t === 'house') {
          g.fillStyle = v.c; g.fillRect(x, HZ - v.h, v.w, v.h);
          g.fillStyle = '#5d4037'; g.beginPath(); g.moveTo(x - 8, HZ - v.h); g.lineTo(x + v.w / 2, HZ - v.h - 38); g.lineTo(x + v.w + 8, HZ - v.h); g.fill();
          g.fillStyle = '#80deea'; g.fillRect(x + 12, HZ - v.h + 14, 16, 16); g.fillRect(x + v.w - 28, HZ - v.h + 14, 16, 16);
        } else if (v.t === 'pine') {
          g.fillStyle = '#2e7d32';
          for (let q = 0; q < 3; q++) { g.beginPath(); g.moveTo(x - 22 + q * 3, HZ - q * v.h / 3.2); g.lineTo(x + 8, HZ - v.h + q * -2 - q * v.h / 3.2 + v.h / 3); g.lineTo(x + 38 - q * 3, HZ - q * v.h / 3.2); g.fill(); }
        } else {
          g.fillStyle = '#5d4037'; g.fillRect(x - 3, HZ - 30, 6, 30);
          g.fillStyle = '#66bb6a'; g.beginPath(); g.arc(x, HZ - 40, v.r, 0, 7); g.fill();
        }
      });
    };
    const fence = (y, par, sc) => {
      const step = 30 * sc, off = -((camX * par) % step);
      g.fillStyle = '#c9a66b'; g.fillRect(0, y - 12 * sc, W, 4 * sc); g.fillRect(0, y - 4 * sc, W, 4 * sc);
      for (let x = off - step; x < W + step; x += step) g.fillRect(x, y - 18 * sc, 12 * sc, 22 * sc);
    };
    const cloud = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.arc(x + r, y + 6, r * .8, 0, 7); g.arc(x - r, y + 8, r * .7, 0, 7); g.arc(x + r * .3, y - r * .6, r * .7, 0, 7); g.fill(); };

    const gnomeDraw = (x, y, r, sc = 1) => {
      g.save(); g.translate(x, y); g.rotate(r); g.scale(sc, sc);
      g.fillStyle = '#42a5f5'; g.beginPath(); g.ellipse(0, 10, 13, 15, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-14, -4); g.quadraticCurveTo(0, 32, 14, -4); g.quadraticCurveTo(0, 4, -14, -4); g.fill();
      g.fillStyle = '#f2b98d'; g.beginPath(); g.arc(0, -7, 8, 0, 7); g.fill();
      g.fillStyle = '#e53935'; g.beginPath(); g.moveTo(-12, -11); g.lineTo(1, -46); g.lineTo(12, -11); g.closePath(); g.fill();
      g.fillStyle = '#222'; g.fillRect(-5, -9, 2.5, 2.5); g.fillRect(3, -9, 2.5, 2.5);
      g.restore();
    };
    const beamPts = th => {
      const c = Math.cos(th), s = Math.sin(th);
      return { lx: SX - L * c, ly: PY - L * s, rx: SX + L * c, ry: PY + L * s };
    };
    const burst = (x, y) => { for (let i = 0; i < 10; i++) parts.push({ x, y, vx: (Math.random() - .3) * 5, vy: -Math.random() * 6, life: 40, s: i % 2 }); };

    const fire = e => {
      if (e.type === 'keydown') { if (e.code !== 'Space') return; e.preventDefault(); }
      if (state !== 'aim') return;
      const h = (Math.sin(t) + 1) / 2, b = beamPts(theta);
      msg = h > .9 ? 'Perfect!' : h > .6 ? 'Nice!' : h > .3 ? 'Could be higher…' : 'Too late!'; msgT = 70;
      const v = 8 + h * 16, a = Math.PI / 3.4;
      gn = { x: b.lx, y: b.ly + 30, vx: v * Math.cos(a), vy: -v * Math.sin(a), rot: 0 };
      state = 'fly'; flip = 0; burst(b.lx, b.ly);
    };
    addEventListener('keydown', fire); cv.addEventListener('pointerdown', fire);

    function loop() {
      if (dead) return;
      t += 0.045;
      if (state === 'aim') theta = 0.5 - (Math.sin(t) + 1) / 2;
      else { flip = Math.min(1, flip + 0.2); theta = theta + (0.75 - theta) * flip * 0.5; }

      if (state === 'fly') {
        gn.vy += 0.42; gn.x += gn.vx; gn.y += gn.vy; gn.rot += gn.vx * 0.06;
        if (gn.y > GY) {
          gn.y = GY; gn.vy *= -0.45; gn.vx *= 0.7; burst(gn.x, GY);
          if (Math.abs(gn.vy) < 2.2 && Math.abs(gn.vx) < 1.3) { state = 'done'; wait = 60; }
        }
        if (gn.x - lastFx > 28) { lastFx = gn.x; flowers.push({ x: gn.x, y: GY + 12 + rnd(gn.x) * 70, c: ['#ec407a', '#ffee58', '#ab47bc', '#fff', '#42a5f5'][Math.random() * 5 | 0] }); }
        camX = Math.max(0, gn.x - 240);
        score = Math.max(score, (gn.x - SX) / 10 | 0); setScore(score);
      }
      if (state === 'done' && --wait <= 0) {
        if (score > best) { best = score; localStorage.setItem(bestKey, best); }
        dead = true; return over(score);
      }

      // sky
      const sky = g.createLinearGradient(0, 0, 0, HZ); sky.addColorStop(0, '#39d5f7'); sky.addColorStop(1, '#d6f6ff');
      g.fillStyle = sky; g.fillRect(0, 0, W, HZ);
      g.fillStyle = 'rgba(255,255,255,.9)';
      for (let n = -1; n < 4; n++) { const cx = n * 300 + 100 - ((camX * 0.05) % 300); cloud(cx, 70 + (n & 1) * 30, 34); }
      // hills + village
      g.fillStyle = '#7fb8d8'; g.beginPath(); g.moveTo(0, HZ); for (let x = 0; x <= W; x += 40) g.lineTo(x, HZ - 22 - 14 * Math.sin((x + camX * 0.1) / 80)); g.lineTo(W, HZ); g.fill();
      drawVillage(camX);
      // ground
      const gr = g.createLinearGradient(0, HZ, 0, H); gr.addColorStop(0, '#a6e14f'); gr.addColorStop(1, '#6fc02f');
      g.fillStyle = gr; g.fillRect(0, HZ, W, H - HZ);
      fence(HZ + 30, 0.6, 0.9);
      g.fillStyle = 'rgba(40,120,20,.35)';
      for (let n = 0; n < 40; n++) { const tx = ((n * 97 + 30) - camX) % (W + 60); const xx = tx < 0 ? tx + W + 60 : tx; const ty = HZ + 50 + rnd(n) * 150; g.beginPath(); g.moveTo(xx - 6, ty); g.lineTo(xx, ty - 9); g.lineTo(xx + 6, ty); g.fill(); }
      fence(GY + 80, 1, 1.1);

      g.save(); g.translate(-camX, 0);
      flowers.forEach(f => { g.fillStyle = '#2e7d32'; g.fillRect(f.x - 1, f.y, 2, 9); g.fillStyle = f.c; g.beginPath(); g.arc(f.x, f.y, 6, 0, 7); g.fill(); g.fillStyle = '#fff59d'; g.beginPath(); g.arc(f.x, f.y, 2.2, 0, 7); g.fill(); });
      // A-frame
      g.fillStyle = '#8d5e35'; g.beginPath(); g.moveTo(SX - 62, GY + 24); g.lineTo(SX - 6, PY - 8); g.lineTo(SX + 8, PY - 8); g.lineTo(SX + 60, GY + 24); g.fill();
      g.fillStyle = '#6d4526'; g.beginPath(); g.moveTo(SX - 62, GY + 24); g.lineTo(SX - 6, PY - 8); g.lineTo(SX - 14, PY - 2); g.lineTo(SX - 44, GY + 24); g.fill();
      // beam
      const b = beamPts(theta);
      g.strokeStyle = '#4e342e'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(b.lx, b.ly); g.lineTo(b.rx, b.ry); g.stroke();
      g.fillStyle = '#b0844f'; g.beginPath(); g.arc(SX, PY, 8, 0, 7); g.fill();
      // log (right)
      g.strokeStyle = '#8d6e63'; g.lineWidth = 2; g.beginPath(); g.moveTo(b.rx - 10, b.ry); g.lineTo(b.rx - 12, b.ry + 22); g.moveTo(b.rx + 10, b.ry); g.lineTo(b.rx + 12, b.ry + 22); g.stroke();
      g.fillStyle = '#a06a3c'; g.fillRect(b.rx - 26, b.ry + 22, 52, 46);
      g.fillStyle = '#c99762'; g.beginPath(); g.ellipse(b.rx, b.ry + 22, 26, 8, 0, 0, 7); g.fill();
      g.strokeStyle = '#8b5a2b'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(b.rx, b.ry + 22, 15, 4.5, 0, 0, 7); g.stroke();
      g.fillStyle = '#4caf50'; g.beginPath(); g.ellipse(b.rx + 34, b.ry + 30, 10, 5, -.6, 0, 7); g.fill();
      // hanging pot + gnome (left) until launched
      if (state === 'aim') {
        g.strokeStyle = '#8d6e63'; g.lineWidth = 2; g.beginPath(); g.moveTo(b.lx, b.ly); g.lineTo(b.lx - 14, b.ly + 34); g.moveTo(b.lx, b.ly); g.lineTo(b.lx + 14, b.ly + 34); g.stroke();
        gnomeDraw(b.lx, b.ly + 44, 0, .9);
        g.fillStyle = '#b8733a'; g.beginPath(); g.moveTo(b.lx - 20, b.ly + 54); g.lineTo(b.lx + 20, b.ly + 54); g.lineTo(b.lx + 14, b.ly + 84); g.lineTo(b.lx - 14, b.ly + 84); g.fill();
      } else gnomeDraw(gn.x, gn.y - 6, gn.rot, .9);
      parts = parts.filter(p => p.life > 0);
      parts.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += .3; p.life--; g.fillStyle = p.s ? '#ffd54f' : '#4fc3f7'; g.beginPath(); g.arc(p.x, p.y, 4, 0, 7); g.fill(); });
      g.restore();

      // scoreboard plaque
      g.fillStyle = '#6d4526'; g.beginPath(); g.roundRect(W/2 - 140, H - 70, 280, 58, 18); g.fill();
      g.strokeStyle = '#a97c50'; g.lineWidth = 3; g.stroke();
      g.fillStyle = '#fff'; g.font = 'bold 40px sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(score, W/2 - 20, H - 40);
      g.fillStyle = '#d7a86e'; g.font = '22px serif'; g.textAlign = 'center'; g.fillText('✿', W/2 - 4, H - 38);
      g.fillStyle = '#fdd835'; g.beginPath(); g.moveTo(W/2 + 18, H - 62); g.lineTo(W/2 + 100, H - 62); g.lineTo(W/2 + 92, H - 46); g.lineTo(W/2 + 100, H - 30); g.lineTo(W/2 + 18, H - 30); g.lineTo(W/2 + 26, H - 46); g.fill();
      g.fillStyle = '#5d4037'; g.font = '22px serif'; g.fillText('🏆', W/2 + 59, H - 56);
      g.fillStyle = '#fff'; g.font = 'bold 24px sans-serif'; g.fillText(Math.max(best, score), W/2 + 59, H - 32);
      if (state === 'aim') {
        g.fillStyle = 'rgba(93,64,37,.92)'; g.beginPath(); g.roundRect(W/2 - 190, 24, 380, 50, 14); g.fill();
        g.fillStyle = '#fff'; g.font = '22px sans-serif'; g.fillText('Spacebar/click to launch!', W/2, 50);
      }
      if (msgT > 0) { msgT--; g.fillStyle = '#c66900'; g.font = '30px sans-serif'; g.textAlign = 'center'; g.fillText(msg, W/2, 110); }
      raf = requestAnimationFrame(loop);
    }
    loop();
    return () => { dead = true; cancelAnimationFrame(raf); removeEventListener('keydown', fire); cv.removeEventListener('pointerdown', fire); cv.width = oW; cv.height = oH; };
  }
});

// ---------- Embedded open-source games (checked: they allow framing) ----------
[
  ['Floppy Bird', 'https://nebez.github.io/floppybird/', '🐦', '#039be5', 'arcade', 'by Nebez Briefkani (Apache-2.0)'],
  ['T-Rex Runner', 'https://wayou.github.io/t-rex-runner/', '🦕', '#757575', 'doodle', 'open-source Chrome dino runner'],
  ['HexGL', 'https://hexgl.bkcore.com/play/', '🚀', '#3949ab', 'arcade', 'futuristic racer by Thibaut Despoulain'],
].forEach(([title, embed, emoji, color, cat, credit]) => GAMES.push({ id: 'embed-' + title, title, embed, emoji, color, cat, credit, howto: 'Click the game first so it can receive your keyboard.' }));

// ---------- 2048 ----------
GAMES.push({
  id: 'g2048', title: '2048', cat: 'puzzle', emoji: '🔢', color: '#f57c00', useMemory: true,
  howto: 'Arrow keys / WASD or swipe to slide tiles. Equal tiles merge. Reach 2048!',
  start({ memory, setScore, over }) {
    let b = Array(16).fill(0), score = 0, dead = false;
    const col = { 0: '#eee4da55', 2: '#eee4da', 4: '#ede0c8', 8: '#f2b179', 16: '#f59563', 32: '#f67c5f', 64: '#f65e3b', 128: '#edcf72', 256: '#edcc61', 512: '#edc850', 1024: '#edc53f', 2048: '#edc22e' };
    memory.style.gridTemplateColumns = 'repeat(4, 80px)'; memory.style.gap = '8px'; memory.style.background = '#bbada0'; memory.style.padding = '8px'; memory.style.borderRadius = '8px';
    const cells = Array.from({ length: 16 }, () => { const d = document.createElement('div'); Object.assign(d.style, { width: '80px', height: '80px', borderRadius: '6px', display: 'grid', placeItems: 'center', font: 'bold 26px sans-serif', color: '#776e65' }); return d; });
    memory.innerHTML = ''; cells.forEach(c => memory.appendChild(c));
    const add = () => { const e = b.map((v, i) => v ? -1 : i).filter(i => i >= 0); if (e.length) b[e[Math.random() * e.length | 0]] = Math.random() < .9 ? 2 : 4; };
    const render = () => cells.forEach((c, i) => { c.textContent = b[i] || ''; c.style.background = col[b[i]] || '#3c3a32'; c.style.color = b[i] > 4 ? '#fff' : '#776e65'; c.style.fontSize = b[i] > 999 ? '20px' : '26px'; });
    const line = a => { let r = a.filter(Boolean), out = []; for (let i = 0; i < r.length; i++) { if (r[i] === r[i + 1]) { out.push(r[i] * 2); score += r[i] * 2; i++; } else out.push(r[i]); } while (out.length < 4) out.push(0); return out; };
    const move = d => {
      if (dead) return; const old = b.join();
      for (let k = 0; k < 4; k++) {
        const idx = [0, 1, 2, 3].map(j => d === 0 ? k * 4 + j : d === 1 ? k * 4 + 3 - j : d === 2 ? j * 4 + k : (3 - j) * 4 + k);
        const r = line(idx.map(i => b[i])); idx.forEach((i, j) => b[i] = r[j]);
      }
      if (b.join() === old) return;
      add(); render(); setScore(score);
      const stuck = !b.includes(0) && ![0, 1, 2, 3].some(d2 => { const c = b.slice(), s = score; let ch = false; for (let k = 0; k < 4; k++) { const idx = [0, 1, 2, 3].map(j => d2 === 0 ? k * 4 + j : d2 === 1 ? k * 4 + 3 - j : d2 === 2 ? j * 4 + k : (3 - j) * 4 + k); if (line(idx.map(i => c[i])).join() !== idx.map(i => c[i]).join()) ch = true; } score = s; return ch; });
      if (stuck) { dead = true; over(score); }
    };
    const key = e => { const m = { ArrowLeft: 0, a: 0, ArrowRight: 1, d: 1, ArrowUp: 2, w: 2, ArrowDown: 3, s: 3 }[e.key]; if (m !== undefined) { e.preventDefault(); move(m); } };
    let tx, ty; const ts = e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; };
    const te = e => { const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return; Math.abs(dx) > Math.abs(dy) ? move(dx < 0 ? 0 : 1) : move(dy < 0 ? 2 : 3); };
    addEventListener('keydown', key); memory.addEventListener('touchstart', ts); memory.addEventListener('touchend', te);
    add(); add(); render(); setScore(0);
    return () => { removeEventListener('keydown', key); memory.removeEventListener('touchstart', ts); memory.removeEventListener('touchend', te); };
  }
});

// ---------- Tetris ----------
GAMES.push({
  id: 'tetris', title: 'Tetris', cat: 'puzzle', emoji: '🧱', color: '#5c6bc0',
  howto: '← → move · ↑ rotate · ↓ soft drop · Space hard drop. Clear lines to score.',
  start({ cv, g, setScore, over }) {
    const C = 24, COLS = 10, ROWS = 20, ox = (cv.width - COLS * C) / 2;
    const SH = [[[1,1,1,1]], [[1,1],[1,1]], [[0,1,0],[1,1,1]], [[1,0,0],[1,1,1]], [[0,0,1],[1,1,1]], [[0,1,1],[1,1,0]], [[1,1,0],[0,1,1]]];
    const CL = ['#00bcd4', '#fdd835', '#ab47bc', '#3f51b5', '#ff9800', '#4caf50', '#f44336'];
    let bd = Array.from({ length: ROWS }, () => Array(COLS).fill(0)), p, score = 0, dead = false, drop = 0, last = 0, raf;
    const rot = m => m[0].map((_, i) => m.map(r => r[i]).reverse());
    const fits = (m, x, y) => m.every((r, j) => r.every((v, i) => !v || (x + i >= 0 && x + i < COLS && y + j < ROWS && !(y + j >= 0 && bd[y + j][x + i]))));
    const spawn = () => { const k = Math.random() * 7 | 0; p = { m: SH[k], c: k + 1, x: 3, y: 0 }; if (!fits(p.m, p.x, p.y)) { dead = true; over(score); } };
    const lock = () => {
      p.m.forEach((r, j) => r.forEach((v, i) => { if (v) bd[p.y + j][p.x + i] = p.c; }));
      const keep = bd.filter(r => r.some(v => !v)), n = ROWS - keep.length;
      if (n) { bd = [...Array.from({ length: n }, () => Array(COLS).fill(0)), ...keep]; score += [0, 100, 300, 500, 800][n]; setScore(score); }
      spawn();
    };
    const key = e => {
      if (dead || !p) return;
      if (e.key === 'ArrowLeft' && fits(p.m, p.x - 1, p.y)) p.x--;
      else if (e.key === 'ArrowRight' && fits(p.m, p.x + 1, p.y)) p.x++;
      else if (e.key === 'ArrowDown' && fits(p.m, p.x, p.y + 1)) p.y++;
      else if (e.key === 'ArrowUp') { const r = rot(p.m); if (fits(r, p.x, p.y)) p.m = r; }
      else if (e.code === 'Space') { while (fits(p.m, p.x, p.y + 1)) p.y++; lock(); }
      else return; e.preventDefault();
    };
    addEventListener('keydown', key);
    spawn(); setScore(0);
    function loop(t) {
      if (dead) return;
      if (t - last > Math.max(100, 600 - score / 5)) { last = t; if (fits(p.m, p.x, p.y + 1)) p.y++; else lock(); }
      g.fillStyle = '#1b1430'; g.fillRect(0, 0, cv.width, cv.height);
      g.fillStyle = '#251c3d'; g.fillRect(ox, 0, COLS * C, ROWS * C);
      const cell = (x, y, c) => { g.fillStyle = CL[c - 1]; g.fillRect(ox + x * C + 1, y * C + 1, C - 2, C - 2); };
      bd.forEach((r, y) => r.forEach((v, x) => v && cell(x, y, v)));
      if (p && !dead) p.m.forEach((r, j) => r.forEach((v, i) => v && cell(p.x + i, p.y + j, p.c)));
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);
    return () => { dead = true; cancelAnimationFrame(raf); removeEventListener('keydown', key); };
  }
});

// ---------- Breakout ----------
GAMES.push({
  id: 'breakout', title: 'Breakout', cat: 'arcade', emoji: '🧨', color: '#e53935',
  howto: 'Move the mouse / finger or use ← →. Break every brick. 3 lives.',
  start({ cv, g, setScore, over }) {
    const W = cv.width, H = cv.height, PW = 80, R = 7;
    let px = W / 2, bx = W / 2, by = H - 60, vx = 3.2, vy = -4.2, lives = 3, score = 0, raf, dead = false, held = 0;
    const bricks = []; for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) bricks.push({ x: c * 58 + 8, y: r * 22 + 50, on: true, c: ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa'][r] });
    const move = e => { const r = cv.getBoundingClientRect(); px = (e.clientX - r.left) * W / r.width; };
    const kd = e => { if (e.key === 'ArrowLeft') held = -1; if (e.key === 'ArrowRight') held = 1; };
    const ku = () => held = 0;
    cv.addEventListener('pointermove', move); addEventListener('keydown', kd); addEventListener('keyup', ku);
    setScore(0);
    function loop() {
      px = Math.max(PW / 2, Math.min(W - PW / 2, px + held * 7));
      bx += vx; by += vy;
      if (bx < R || bx > W - R) vx = -vx;
      if (by < R) vy = -vy;
      if (vy > 0 && by > H - 30 - R && by < H - 20 && Math.abs(bx - px) < PW / 2 + R) { vy = -Math.abs(vy); vx = (bx - px) / 9; }
      bricks.forEach(b => { if (b.on && bx > b.x && bx < b.x + 54 && by > b.y && by < b.y + 18) { b.on = false; vy = -vy; score += 10; setScore(score); } });
      if (by > H) { if (--lives <= 0) { dead = true; return over(score); } bx = W / 2; by = H - 60; vx = 3.2; vy = -4.2; }
      if (bricks.every(b => !b.on)) { dead = true; return over(score + lives * 50); }
      g.fillStyle = '#1b1430'; g.fillRect(0, 0, W, H);
      bricks.forEach(b => { if (b.on) { g.fillStyle = b.c; g.fillRect(b.x, b.y, 54, 18); } });
      g.fillStyle = '#fff'; g.fillRect(px - PW / 2, H - 30, PW, 10); g.beginPath(); g.arc(bx, by, R, 0, 7); g.fill();
      g.font = '16px sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText('❤️'.repeat(lives), 8, 8);
      raf = requestAnimationFrame(loop);
    }
    loop();
    return () => { dead = true; cancelAnimationFrame(raf); cv.removeEventListener('pointermove', move); removeEventListener('keydown', kd); removeEventListener('keyup', ku); };
  }
});

// ---------- More embedded games: hosted on GitHub Pages, no ad scripts found, none repeat the games above ----------
const HT = 'https://he-is-talha.github.io/html-css-javascript-games/', PI = 'https://planinc.github.io/game/';
[
  ['Pac-Man', HT + '02-Pac-Man-Game/', '👻', '#1a237e', 'arcade', 'he-is-talha'],
  ['Chess', HT + '03-Chess-Game/', '♟️', '#37474f', 'puzzle', 'he-is-talha'],
  ['Solitaire', HT + '05-Solitaire-Game/', '🃏', '#2e7d32', 'puzzle', 'he-is-talha'],
  ['Sudoku', HT + '06-Sudoku-Game/', '🔟', '#ef5350', 'puzzle', 'he-is-talha'],
  ['Rock Paper Scissors', HT + '08-Rock-Paper-Scissors/', '✂️', '#6d4c41', 'arcade', 'he-is-talha'],
  ['Hangman', HT + '12-Hangman-Game/', '🔤', '#283593', 'puzzle', 'he-is-talha'],
  ['Tower Blocks', HT + '13-Tower-Blocks/', '🏗️', '#8d6e63', 'arcade', 'he-is-talha'],
  ['Archery', HT + '14-Archery-Game/', '🏹', '#558b2f', 'arcade', 'he-is-talha'],
  ['Speed Typing', HT + '17-Speed-Typing-Game/', '⌨️', '#00897b', 'puzzle', 'he-is-talha'],
  ['Tilting Maze', HT + '21-Tilting-Maze-Game/', '🌀', '#a1887f', 'puzzle', 'he-is-talha'],
  ['Connect Four', PI + '15-Connect-Four-Game/', '🔴', '#3f51b5', 'puzzle', 'planinc'],
  ['Insect Catch', PI + '16-Insect-Catch-Game/', '🐛', '#5c7cfa', 'arcade', 'planinc'],
].forEach(([title, embed, emoji, color, cat, credit]) => GAMES.push({ id: 'embed-' + title, title, embed, emoji, color, cat, credit: 'GitHub Pages · ' + credit, howto: 'Click the game first so it can receive your keyboard.' }));
