/* Music and sound effects. Starts after the first click, because browsers allow no sound before that.
   Online it uses Web Audio, so volume also works on iPhones. From a local file, where that is blocked, it uses plain audio elements. */
(function () {
  'use strict';
  const V = (document.currentScript.src.match(/\?.*$/) || [''])[0], url = n => `audio/${n}${n.includes('.') ? '' : '.ogg'}${V}`, web = location.protocol !== 'file:';
  const KEY = 'sephturica.audio', vol = Object.assign({ music: 50, fx: 70 }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
  // each effect: its recordings (one is picked at random) and its loudness
  const FX = {
    march: [['march1', 'march2'], .45], clash: [['clash1', 'clash2', 'clash3'], .8], recruit: [['recruit1', 'recruit2'], .6], roar: [['roar1', 'roar2', 'roar3'], .45], hurt: [['hurt'], .5],
    spy: [['spy'], .6], coins: [['coins'], .7], aether: [['aether'], .35], sigil: [['sigil'], .9], fire: [['fire'], 2.2], spell: [['spell'], .5], renew: [['spell2'], .4], castle: [['castle'], .8],
    settle: [['settle'], .7], turn: [['turn'], .6], tile: [['tile1', 'tile2', 'tile3'], .7], draw: [['draw'], .4], shake: [['shake'], .7], roll: [['roll1', 'roll2'], 1],
  };
  // each piece on the map: file, loudness (measured, so that all sound equally quiet), name, times it plays before the next one
  const TRACKS = [['music-contemplation.mp3', 1.5, 'Contemplation', 1], ['music-whispers', .65, 'Whispers in the Fog', 5], ['music-cave', .28, 'Cave Theme', 1]], DRUMS = ['music-drums.wav', .45];
  const files = {}; let cx = null, musicGain = null, music = null, track = 0, on = false, last = 0, failed = 0, plays = 0;
  let fight = false, mix = 0, fader = 0, drums = null, drumGain = null;      // mix: 0 = map music, 1 = war drums. The map music is silent before the drums begin, so the two never mix
  const half = x => Math.max(0, Math.min(1, x)), loud = v => Math.min(1, (vol.music / 100) ** 2 * v);
  const level = () => loud(TRACKS[track][1]) * half(1 - mix * 2), drumLevel = () => loud(DRUMS[1]) * half(mix * 2 - 1);
  function ended() { if (++plays < TRACKS[track][3]) { music.currentTime = 0; setMusic(); } else next(); }
  function next() { plays = 0; track = (track + 1) % TRACKS.length; if (music) { music.src = url(TRACKS[track][0]); setMusic(); } }
  function setMusic() {
    if (!music) return; if (musicGain) musicGain.gain.value = level(); else music.volume = level();
    if (drums) { const go = mix > .5 && vol.music && !document.hidden; if (drumGain) drumGain.gain.value = drumLevel(); else drums.volume = drumLevel(); if (!go) { if (!drums.paused) drums.pause(); if (mix <= .5) drums.currentTime = 0; } else if (drums.paused) drums.play().catch(() => {}); }
    if (!vol.music || document.hidden || mix >= .5) music.pause(); else if (music.paused) music.play().catch(() => {});
  }
  // a battle begins or ends
  function battle(b) {
    fight = b; if (fader || !music) return;
    fader = setInterval(() => { const to = fight ? 1 : 0; mix = fight ? Math.min(1, mix + .07) : Math.max(0, mix - .025); setMusic(); if (mix === to) { clearInterval(fader); fader = 0; } }, 40);
  }
  function start() {
    if (on) { if (cx && cx.state !== 'running' && !document.hidden) cx.resume(); if (music && music.paused) setMusic(); return; }      // a refused first try is repeated at the next click
    on = true;
    try {
      music = new Audio(url(TRACKS[track][0])); music.onended = ended; drums = new Audio(url(DRUMS[0])); drums.loop = true; drums.preload = 'auto'; music.onplaying = () => { failed = 0; };
      music.onerror = () => { if (++failed < TRACKS.length) next(); };      // a piece this browser cannot play is left out
      const AC = window.AudioContext || window.webkitAudioContext;
      if (web && AC) { cx = new AC(); musicGain = cx.createGain(); cx.createMediaElementSource(music).connect(musicGain).connect(cx.destination); drumGain = cx.createGain(); cx.createMediaElementSource(drums).connect(drumGain).connect(cx.destination); cx.resume(); }
      for (const k in FX) for (const n of FX[k][0]) {
        if (cx) fetch(url(n)).then(r => r.arrayBuffer()).then(b => cx.decodeAudioData(b, d => { files[n] = d; }, () => {})).catch(() => {});
        else { files[n] = new Audio(url(n)); files[n].preload = 'auto'; }
      }
      setMusic();
    } catch (e) { music = null; }      // the game also works without sound
  }
  function play(k) {
    const X = FX[k]; if (!on || !X || !vol.fx || document.hidden) return;
    const now = performance.now(), wait = Math.max(0, last + 110 - now); if (wait > 900) return; last = now + wait;      // several at once follow each other
    const f = files[X[0][Math.floor(Math.random() * X[0].length)]], v = X[1] * (vol.fx / 100) ** 1.5; if (!f) return;
    if (cx) { const s = cx.createBufferSource(), g = cx.createGain(); s.buffer = f; g.gain.value = v; s.connect(g).connect(cx.destination); s.start(cx.currentTime + wait / 1000); }
    else setTimeout(() => { const a = f.cloneNode(); a.volume = Math.min(1, v); a.play().catch(() => {}); }, wait);
  }
  function set(k, n) { vol[k] = n; try { localStorage.setItem(KEY, JSON.stringify(vol)); } catch (e) { /* private mode */ } setMusic(); }
  document.addEventListener('pointerdown', start); document.addEventListener('keydown', start); document.addEventListener('click', start);
  document.addEventListener('visibilitychange', setMusic);
  window.SEPH.sound = { play, set, vol, next, battle, name: () => (mix > .5 ? 'Horde War Drums' : TRACKS[track][2]), state: () => ({ on, loaded: Object.keys(files).length, playing: !!music && !music.paused, at: music ? music.currentTime : 0, mix, drums: !!drums && !drums.paused, level: music ? [level(), drumLevel()] : null, ctx: cx && cx.state }) };
})();
