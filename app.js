const $ = id => document.getElementById(id);
const grid = $('grid'), cv = $('cv'), g = cv.getContext('2d');
let cat = 'all', q = '', current = null, stop = null;

// Apply admin settings (hidden games + custom link cards)
try {
  const a = JSON.parse(localStorage.getItem('popcorn-admin')) || {};
  (a.custom || []).forEach((c, i) => GAMES.push({ ...c, id: 'custom-' + i }));
  if (a.hidden && a.hidden.length) GAMES.splice(0, GAMES.length, ...GAMES.filter(x => !a.hidden.includes(x.id)));
} catch {}

const bestKey = id => 'popplay-best-' + id;
const getBest = id => +localStorage.getItem(bestKey(id)) || 0;

function renderGrid() {
  grid.innerHTML = '';
  GAMES.filter(x => (cat === 'all' || x.cat === cat) && x.title.toLowerCase().includes(q)).forEach(x => {
    const c = document.createElement('button');
    c.className = 'card';
    c.innerHTML = `<div class="thumb" style="background:${x.color}22">${x.emoji}</div>
      <div class="info"><h3>${x.title}</h3><small>${x.embed ? x.cat + ' · embedded' : x.official ? 'official · opens google.com ↗' : x.cat + ' · best ' + getBest(x.id)}</small></div>`;
    c.onclick = () => x.url ? window.open(x.url, '_blank', 'noopener') : play(x);
    grid.appendChild(c);
  });
  if (!grid.children.length) grid.textContent = 'No games found.';
}

function play(game) {
  if (stop) stop();
  current = game;
  $('lobby').hidden = true; $('stage').hidden = false;
  $('gtitle').textContent = game.title; $('howto').textContent = game.howto;
  $('best').textContent = getBest(game.id);
  const fr = $('frame');
  fr.hidden = !game.embed; $('credit').hidden = !game.embed;
  if (game.embed) {
    cv.hidden = true; $('memory').hidden = true;
    fr.src = game.embed; fr.onload = () => fr.focus();
    $('credit').innerHTML = 'Embedded from <a href="' + game.embed + '" target="_blank" rel="noopener">' + new URL(game.embed).host + '</a>' + (game.credit ? ' · ' + game.credit : '');
    stop = () => { fr.src = 'about:blank'; fr.hidden = true; $('credit').hidden = true; };
    return;
  }
  cv.hidden = !!game.useMemory; $('memory').hidden = !game.useMemory;
  g.setTransform(1, 0, 0, 1, 0, 0);
  $('memory').style.cssText = '';
  let last = 0;
  stop = game.start({
    cv, g, memory: $('memory'),
    setScore: n => { last = n; $('score').textContent = n; },
    over: n => {
      if (n > getBest(game.id)) { localStorage.setItem(bestKey(game.id), n); $('best').textContent = n; }
      setTimeout(() => alert(`Game over! Score: ${n}`), 50);
    }
  });
}

function home() { if (stop) stop(); stop = null; $('stage').hidden = true; $('lobby').hidden = false; renderGrid(); }

$('home').onclick = e => { e.preventDefault(); home(); };
$('back').onclick = home;
$('restart').onclick = () => play(current);
$('search').oninput = e => { q = e.target.value.toLowerCase(); renderGrid(); };
$('cats').onclick = e => {
  if (!e.target.dataset.cat) return;
  cat = e.target.dataset.cat;
  document.querySelectorAll('#cats .chip').forEach(b => b.classList.toggle('active', b === e.target));
  renderGrid();
};
renderGrid();
