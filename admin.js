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

// ---- site shutdown switch (changes status.json in the GitHub repo, so it affects every visitor) ----
const GH_KEY = 'popcorn-gh-key', STATUS_API = 'https://api.github.com/repos/mathingb/mathingb.github.io/contents/status.json';
const ghKey = () => localStorage.getItem(GH_KEY) || '';
let siteDown = null, busy = false;
function paintSite() {
  $('site-state').innerHTML = siteDown === null ? '⚪ Checking the live site…' : siteDown ? '🔴 Site is <b>shut down for everyone</b>' : '🟢 Site is <b>live</b>';
  $('site-toggle').textContent = siteDown ? 'Turn site back on' : 'Shut down site';
  $('site-toggle').classList.toggle('danger', !siteDown);
  $('site-toggle').disabled = busy || siteDown === null;
  $('gh-msg').textContent = ghKey() ? '🔑 A key is saved in this browser.' : 'No key saved yet. The shutdown button needs one.';
}
async function github(method, body) {
  const r = await fetch(STATUS_API + (method === 'GET' ? '?t=' + Date.now() : ''), {
    method, cache: 'no-store', body: body && JSON.stringify(body),
    headers: { Authorization: 'Bearer ' + ghKey(), Accept: 'application/vnd.github+json' }
  });
  if (r.status === 401) throw new Error('GitHub says the key is wrong or expired.');
  if (r.status === 403 || r.status === 404) throw new Error('The key is not allowed to change this site. It needs "Contents: Read and write".');
  if (!r.ok) throw new Error('GitHub error ' + r.status + '. Try again.');
  return r.json();
}
async function setSiteDown(down) {
  const { sha } = await github('GET');
  const popcorn = { name: 'Popcorn', email: 'popcorn@example.com' }; // keeps the account name off the commit
  await github('PUT', { message: down ? 'Shut down site' : 'Turn site back on', content: btoa(JSON.stringify({ down }) + '\n'), sha, branch: 'main', author: popcorn, committer: popcorn });
}
$('site-toggle').onclick = async () => {
  if (!ghKey()) { $('site-msg').textContent = 'Save your GitHub key below first.'; return; }
  const want = !siteDown;
  if (want && !confirm('Shut down the site for EVERYONE?')) return;
  busy = true; paintSite(); $('site-msg').textContent = 'Saving…';
  try {
    await setSiteDown(want);
    $('site-msg').textContent = 'Saved. Waiting for the live site to update (about a minute)…';
    let live = null;
    for (let i = 0; i < 60 && live !== want; i++) { await new Promise(r => setTimeout(r, 4000)); live = await siteIsDown(); }
    if (live !== null) siteDown = live;
    $('site-msg').textContent = live === want ? (want ? 'Done. The site is shut down for everyone.' : 'Done. The site is back on.') : 'Saved, but the live site has not updated yet. Reopen this page in a few minutes to check.';
  } catch (e) { $('site-msg').textContent = 'Not changed: ' + e.message; }
  busy = false; paintSite();
};
$('gh-save').onclick = () => { const v = $('gh-key').value.trim(); if (!v) return; localStorage.setItem(GH_KEY, v); $('gh-key').value = ''; $('site-msg').textContent = ''; paintSite(); };
$('gh-forget').onclick = () => { localStorage.removeItem(GH_KEY); paintSite(); };
paintSite();
watchSite(d => { if (!busy) { siteDown = d; paintSite(); } });
