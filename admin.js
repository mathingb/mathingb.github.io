(function(){try{var n=performance.getEntriesByType('navigation')[0];if(n&&n.type==='reload'){sessionStorage.removeItem('popcorn-in');sessionStorage.removeItem('popcorn-admin-in');location.replace('index.html');}}catch(e){}})();
const $ = id => document.getElementById(id);
const S_KEY = 'popcorn-admin', PW_KEY = 'popcorn-admin-pw2', SESSION = 'popcorn-admin-in';
const load = () => { try { return Object.assign({ hidden: [], custom: [] }, JSON.parse(localStorage.getItem(S_KEY))); } catch { return { hidden: [], custom: [] }; } };
const save = s => localStorage.setItem(S_KEY, JSON.stringify(s));
const sha = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
const best = id => +localStorage.getItem('popplay-best-' + id) || 0;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function enter() { $('gate').hidden = true; $('panel').hidden = false; sessionStorage.setItem(SESSION, '1'); render(); }

async function init() {
  // Default admin password is "admin" until it is changed from the panel.
  if (!localStorage.getItem(PW_KEY)) localStorage.setItem(PW_KEY, await sha('admin'));
  $('gatemsg').textContent = 'Enter your admin password.';
  $('login').textContent = 'Enter';
  if (sessionStorage.getItem(SESSION)) return enter();
  const go = async () => {
    if (await sha($('pw').value) === localStorage.getItem(PW_KEY)) enter();
    else $('err').textContent = 'Wrong password.';
  };
  $('login').onclick = go; $('pw').onkeydown = e => { if (e.key === 'Enter') go(); };
}

function render() {
  const s = load();
  const all = [...GAMES, ...s.custom.map((c, i) => ({ ...c, id: 'custom-' + i, custom: true, idx: i }))];
  $('games').innerHTML = '<tr><th></th><th>Game</th><th>Category</th><th>Best</th><th>Visible</th><th></th></tr>' +
    all.map(x => `<tr><td>${esc(x.emoji)}</td><td>${esc(x.title)}${x.url ? ' <small>↗</small>' : ''}</td><td>${esc(x.cat)}</td>
      <td>${x.url ? '–' : best(x.id)}</td>
      <td><input type="checkbox" data-id="${esc(x.id)}" ${s.hidden.includes(x.id) ? '' : 'checked'}></td>
      <td>${x.custom ? `<button class="chip" data-del="${x.idx}">Delete</button>` : ''}</td></tr>`).join('');
}

$('games').onchange = e => {
  const id = e.target.dataset.id; if (!id) return;
  const s = load(); s.hidden = s.hidden.filter(h => h !== id); if (!e.target.checked) s.hidden.push(id); save(s);
};
$('games').onclick = e => {
  if (e.target.dataset.del === undefined) return;
  const s = load(); const i = +e.target.dataset.del;
  s.hidden = s.hidden.filter(h => h !== 'custom-' + i); s.custom.splice(i, 1); save(s); render();
};
$('c-add').onclick = () => {
  const title = $('c-title').value.trim(), url = $('c-url').value.trim();
  if (!title || !/^https?:\/\//i.test(url)) { $('c-msg').textContent = 'Need a title and a URL starting with http:// or https://'; return; }
  const s = load();
  s.custom.push({ title, url, emoji: $('c-emoji').value.trim() || '🎮', cat: $('c-cat').value, color: '#4285f4', official: true });
  save(s); $('c-msg').textContent = 'Added.'; ['c-title', 'c-url', 'c-emoji'].forEach(i => $(i).value = ''); render();
};
$('setpw').onclick = async () => {
  const v = $('np').value; if (v.length < 4) { $('pw-msg').textContent = 'Use at least 4 characters.'; return; }
  localStorage.setItem(PW_KEY, await sha(v)); $('np').value = ''; $('pw-msg').textContent = 'Password updated.';
};
$('reset-scores').onclick = () => {
  if (!confirm('Reset every high score on this browser?')) return;
  Object.keys(localStorage).filter(k => k.startsWith('popplay-best-')).forEach(k => localStorage.removeItem(k)); render();
};
$('reset-settings').onclick = () => { if (confirm('Unhide all games and remove custom cards?')) { localStorage.removeItem(S_KEY); render(); } };
$('logout').onclick = () => { sessionStorage.removeItem(SESSION); location.reload(); };

init();

// ---- site shutdown switch ----
const DOWN = 'popcorn-shutdown';
const isDown = () => localStorage.getItem(DOWN) === '1';
function paintSite() {
  $('site-state').innerHTML = isDown() ? '🔴 Site is <b>shut down</b>' : '🟢 Site is <b>live</b>';
  $('site-toggle').textContent = isDown() ? 'Turn site back on' : 'Shut down site';
  $('site-toggle').classList.toggle('danger', !isDown());
}
$('site-toggle').onclick = () => {
  if (isDown()) localStorage.removeItem(DOWN);
  else if (!confirm('Shut down the site? Visitors will see a maintenance message.')) return;
  else localStorage.setItem(DOWN, '1');
  paintSite();
};
paintSite();
