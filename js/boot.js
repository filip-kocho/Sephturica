/* Shows the loading screen, fetches the figures in parts, then starts the game. Plain script tags, so it also works from a local file. */
(function () {
  const PARTS = window.SEPH.MODEL_PARTS, bar = document.querySelector('#load i'), box = document.querySelector('#load'), msg = document.querySelector('#load p');
  const V = (document.currentScript.src.match(/\?.*$/) || [''])[0];     // same version as index.html asks for
  let done = 0; const total = PARTS + 6;
  const step = () => { done++; const n = Math.round(done / total * 100); bar.style.width = n + '%'; box.querySelector('[role=progressbar]').setAttribute('aria-valuenow', n); };
  const get = (src, tries) => new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = src + V; s.onload = () => { step(); ok(); };
    s.onerror = () => { s.remove(); if (tries > 0) setTimeout(() => get(src, tries - 1).then(ok, no), 1200); else no(Error(src)); };
    document.head.append(s);
  });
  // two parts at a time: all at once would finish together and the bar would stand still
  let next = 1; const lane = () => (next > PARTS ? Promise.resolve() : get(`js/models/${next++}.js`, 2).then(lane));
  Promise.all([lane(), lane()])
    .then(() => get('js/board3d.js', 2)).then(() => get('js/dice3d.js', 2)).then(() => get('js/sound.js', 2)).then(() => get('js/guide.js', 2)).then(() => get('js/catalog.js', 2)).then(() => get('js/ui.js', 2))
    .catch(() => { msg.innerHTML = 'Part of the game could not be downloaded. <button class="btn gold">Try again</button>'; msg.querySelector('button').onclick = () => location.reload(); });
})();
