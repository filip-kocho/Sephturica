/* Shows the loading screen, fetches the figures in parts, then starts the game. Plain script tags, so it also works from a local file. */
(function () {
  const PARTS = window.SEPH.MODEL_PARTS, bar = document.querySelector('#load i'), box = document.querySelector('#load'), msg = document.querySelector('#load p');
  let done = 0; const total = PARTS + 3;
  const step = () => { done++; const n = Math.round(done / total * 100); bar.style.width = n + '%'; box.querySelector('[role=progressbar]').setAttribute('aria-valuenow', n); };
  const get = (src, tries) => new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = src; s.onload = () => { step(); ok(); };
    s.onerror = () => { s.remove(); if (tries > 0) setTimeout(() => get(src, tries - 1).then(ok, no), 1200); else no(Error(src)); };
    document.head.append(s);
  });
  Promise.all(Array.from({ length: PARTS }, (_, i) => get(`js/models/${i + 1}.js`, 2)))
    .then(() => get('js/board3d.js', 2)).then(() => get('js/dice3d.js', 2)).then(() => get('js/ui.js', 2))
    .catch(() => { msg.innerHTML = 'Part of the game could not be downloaded. <button class="btn gold">Try again</button>'; msg.querySelector('button').onclick = () => location.reload(); });
})();
