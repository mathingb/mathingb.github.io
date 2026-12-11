// The shutdown switch for the whole site lives in status.json on the live site.
// Returns true (down), false (live) or null (could not check, so change nothing).
async function siteIsDown() {
  try {
    const r = await fetch('https://mathingb.github.io/status.json?t=' + Date.now(), { cache: 'no-store' });
    return r.ok ? (await r.json()).down === true : null;
  } catch { return null; }
}
function watchSite(onChange) {
  const check = async () => { const d = await siteIsDown(); if (d !== null) onChange(d); };
  check(); setInterval(check, 20000);
}
