/* SEPHTURICA interface: draws the state, turns clicks into engine actions, runs the computer seats. */
(function () {
  'use strict';
  const D = SEPH.data, E = SEPH.engine, AI = SEPH.ai, A = SEPH.art, C = D.CONFIG;
  const $ = (q, r) => (r || document).querySelector(q);
  const app = $('#app'), modalEl = $('#modal');
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const SAVE = 'sephturica.save5', calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* private mode */ } } };

  const G = SEPH.board3d; let view3 = null;                       // the 3D board, when this browser can draw it
  const use3 = () => !!(G && G.ok) && !store.get('sephturica.flat');
  const keyed = f => Object.assign({ key: f }, D.FACTIONS[f]), facOf = p => keyed(S.P[p].faction);
  const beastImg = (id, cls, c) => use3() ? G.img('m' + id, c || '#8a6fb5', cls, '') : A.monster(id, cls);
  const dragonImg = (f, cls) => use3() ? G.img('dragon', D.FACTIONS[f].color, cls, '') : `<svg viewBox="-12 -12 24 24" class="${cls || ''}" style="color:${D.FACTIONS[f].color}" aria-hidden="true"><path d="M-1 10Q4 6 1 2L-11 5-7-1-10-7-1-3Q-1-8 4-10L10-7 6-5Q4-2 7 2 8 8-1 10Z" fill="currentColor"/></svg>`;
  // armies as figures: each Dragon stands for 5 of them
  const troop = (f, n, cls) => Array.from({ length: Math.floor(n / C.dragon) }, () => dragonImg(f, cls)).join('') + Array.from({ length: n % C.dragon }, () => armyImg(f, cls)).join('');
  const armyImg = (f, cls) => use3() ? G.img('army_' + f, D.FACTIONS[f].color, cls, '') : A.suit('recruit', cls, `color:${D.FACTIONS[f].color}`);
  const glow = id => `--c:${D.AURA[id]}`;                         // a Monster's die has the Monster's colour
  const heroImg = (f, cls) => use3() ? G.img('hero_' + f, D.FACTIONS[f].color, cls, '') : A.crest(f, 'crest ' + cls);

  const note = '<svg class="note" viewBox="0 0 14 14" aria-hidden="true"><path d="M4.500 1.500 13 0V10.300A2.400 2 0 1 1 11.400 8.500V3.600L6.100 4.600V12A2.400 2 0 1 1 4.500 10.200Z"/></svg>';
  let S = null, U = null, gameId = 0, offering = false;
  const swordIc = '<svg viewBox="0 0 48 48" class="ic"><path d="M24 1 28.200 8V28.500H19.800V8ZM13 29.500H35L33.500 34H14.500ZM21.800 34H26.200V46H21.800Z" fill="currentColor"/></svg>';
  // Strength, own die and ability of a Hero, for the player board and the setup screen
  const heroCard = (f, full, P) => { const K = D.FACTIONS[f], str = P ? E.heroStr(P) : K.strength; return `<div class="herocard"><span class="str" title="${K.hero} has Strength ${str}">${swordIc}${str}</span><span class="hdie" title="${K.hero}\u2019s own die, rolled whenever the Hero fights">${(P ? E.heroDie(P) : K.die).map(x => A.die(x, 'hero xs')).join('')}${P ? `<button class="hlv" data-a="herolv" data-i="${S.P.indexOf(P)}" title="${K.hero} is level ${E.heroLevel(P)}. Click to see how a Hero grows">Level ${E.heroLevel(P)}</button>` : ''}</span><p title="${esc(K.text)}"><b>${K.power}.</b> ${full ? K.text : K.short}</p></div>`; };
  const fresh = () => ({ card: 0, from: -1, f: null, target: -1, spyFrom: -1, spy: '', summon: -1, n: 0, sac: [], busy: false, undo: U ? U.undo : null, curtain: U ? U.curtain : false, modal: null, warn: false });
  const speed = () => +(store.get('sephturica.speed') || 1);
  const fac = p => D.FACTIONS[S.P[p].faction];
  const col = p => fac(p).color;
  const human = () => S && S.winner < 0 && !S.P[E.actor(S)].ai;      // the loser of a battle may have to decide in a rival's turn
  const humans = () => S.P.filter(p => !p.ai).length;

  /* ================= setup screen ================= */
  const setup = { view: 'home', len: 'standard', seats: [
    { on: 1, ai: '', faction: 'covenant', name: 'Player 1' }, { on: 1, ai: 'adept', faction: 'emberborn', name: 'Player 2' },
    { on: 0, ai: 'adept', faction: 'pact', name: 'Player 3' }, { on: 0, ai: 'adept', faction: 'legion', name: 'Player 4' }] };
  function title() {
    gameId++; S = null; SEPH.sound.battle(false); closeModal(); if (view3) { view3.stop(); view3 = null; }
    const saved = store.get(SAVE), on = setup.seats.filter(s => s.on).length;
    app.className = 'title ' + setup.view;
    const art = '<div class="scene" aria-hidden="true"><i class="beam"></i><i class="motes"></i></div>', logo = '<h1 class="logo"><img src="assets/logo.png" width="760" height="270" alt="Sephturica: Thrones of the Seven Nexuses"></h1>';
    // first page: the art, the name and what you can do
    if (setup.view === 'home') { app.innerHTML = `${art}${logo}<nav class="home" aria-label="Main menu">
      <p>Seven Nexuses. One throne.</p>
      <div class="main">${saved ? '<button class="btn gold big" data-a="resume">Continue</button><button class="btn big" data-a="newgame">New game</button>' : '<button class="btn gold big" data-a="newgame">Play</button>'}<button class="btn big" data-a="learn">Learn to play</button></div>
      <div class="more"><button data-a="guide">Rules</button><button data-a="catalog">Catalog</button><button data-a="sound">Music and sounds</button></div></nav>`; return; }
    // second page: who plays, and how long
    app.innerHTML = `${art}<form class="setup" autocomplete="off"><header><button type="button" class="btn" data-a="title">Back</button><h2>New game</h2></header>
      <div class="seats">${setup.seats.map((s, i) => { const K = D.FACTIONS[s.faction]; return `<div class="seat ${s.on ? '' : 'off'}" style="--c:${K.color}">
        <button type="button" class="crestbtn" data-a="faction" data-i="${i}" ${s.on ? '' : 'disabled'} aria-label="Choose another Hero, now ${K.hero}">${heroImg(s.faction, 'seatfig')}${s.on ? '<span>Change Hero</span>' : ''}</button>
        <b>${s.on ? K.hero : 'Empty seat'}</b><small>${s.on ? K.name : '&nbsp;'}</small>${s.on ? heroCard(s.faction) : ''}
        <select data-i="${i}" aria-label="Who plays seat ${i + 1}">${[['', 'Person'], ['novice', 'Computer: Novice'], ['adept', 'Computer: Adept'], ...(i > 1 ? [['off', 'Empty']] : [])]
          .map(([v, t]) => `<option value="${v}" ${(s.on ? s.ai : 'off') === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`; }).join('')}</div>
      <div class="length"><div class="seg" role="group" aria-label="Length">${Object.keys(C.targets).map(k => [k, E.targetFor(on, k)]).map(([k, v]) => `<button type="button" data-a="len" data-k="${k}" aria-pressed="${setup.len === k}">${k[0].toUpperCase() + k.slice(1)}<small>${v} Sigils</small></button>`).join('')}</div>
        <p>Win with <b>${E.targetFor(on, setup.len)} Sigils</b>, or hold <b>${E.throneFor(on, E.targetFor(on, setup.len))} Nexuses</b> until your next turn.${saved ? ' A new game replaces your saved game.' : ''}</p>
        <button type="button" class="btn gold big" data-a="start">Start</button></div></form>`;
  }
  // choose one of the seven Heroes for a seat
  function heroModal(i) {
    modal('heroes', `<h2>Choose a Hero</h2><p class="hint">Each Hero has a Strength, a die and an ability of their own, and starts with two signature hexes that nobody else has.</p><div class="heroes">${Object.keys(D.FACTIONS).map(f => { const K = D.FACTIONS[f], o = setup.seats.findIndex(s => s.faction === f && s.on), me = setup.seats[i].faction === f;
      return `<article class="heropick" style="--c:${K.color}">${heroImg(f, 'stat3')}<h3>${K.hero}</h3><small>${K.title}, ${K.name}</small>${heroCard(f, 1)}<div class="sigs">${E.signature(f).map(c => `<div title="${esc(fullText({ c }))}">${tileArt(c)}<span><b>${D.CARDS[c].name}</b>${D.SUITS[D.CARDS[c].suit]}. At L3: ${D.brief(D.CARDS[c].tiers[2])}</span></div>`).join('')}</div>
        <button type="button" class="btn sm ${me ? '' : 'gold'}" data-a="pickhero" data-i="${i}" data-f="${f}" ${me ? 'disabled' : ''}>${me ? 'Chosen' : o >= 0 ? `Swap with seat ${o + 1}` : 'Choose'}</button></article>`; }).join('')}</div>`, { cls: 'big', label: 'Choose a Hero' });
  }
  function start() {
    store.set(TIPSKEY, null);
    const players = setup.seats.filter(s => s.on).map(s => ({ faction: s.faction, ai: s.ai || null, name: D.FACTIONS[s.faction].hero }));
    S = E.newGame({ players, target: E.targetFor(players.length, setup.len), seed: (Math.random() * 2 ** 31) | 0 });
    begin();
  }
  function begin() { U = null; U = fresh(); gameId++; S.ev = []; app.className = 'game'; U.curtain = human() && humans() > 1; frame(); save(); render(); loop(); }
  function save() { if (S) store.set(SAVE, S.winner < 0 ? JSON.stringify(S) : null); }

  /* ================= game frame ================= */
  function frame() {
    app.innerHTML = `<header><button class="brand" data-a="menu">Sephturica</button><div id="status"></div>
      <nav><button class="btn sm" data-a="primal">The Primal</button><button class="btn sm" data-a="guide">Guide</button><button class="btn sm" data-a="catalog">Catalog</button>${G && G.ok ? `<button class="btn sm" data-a="flat" title="${use3() ? 'Show the map flat, in 2D' : 'Show the map with figures, in 3D'}">${use3() ? '2D map' : '3D map'}</button>` : ''}<button class="btn sm" data-a="speed" id="speed"></button><button class="btn sm" data-a="sound" aria-label="Music and sounds" title="Music and sounds">${note}</button><button class="btn sm" data-a="menu">Menu</button></nav></header>
      <aside id="left"><div id="players"></div><div id="log" tabindex="0" aria-label="Game log"></div></aside>
      <main class="${use3() ? 'three' : ''}">${use3() ? '<canvas id="gl"></canvas><svg id="map" role="group" aria-label="World map"><g id="live"></g></svg><div id="view"><button class="btn" data-a="zin" aria-label="Zoom in" title="Zoom in">+</button><button class="btn" data-a="zout" aria-label="Zoom out" title="Zoom out">\u2212</button><button class="btn" data-a="zfit" title="Show the whole board">Reset</button></div>'
        : `<svg id="map" viewBox="${A.viewBox}" role="group" aria-label="World map"><g id="land">${A.mapStatic(S.terr)}</g><g id="live"></g><g id="fx" pointer-events="none"></g></svg>`}<div id="tip"></div></main>
      <aside id="right"><div id="market"></div></aside>
      <footer><div id="coach" role="status" hidden></div><div id="tower"></div><div id="patterns"></div><div id="hand"></div><div id="prompt"></div></footer>`;
    if (view3) view3.stop(); view3 = use3() ? G.board($('#gl'), S, facOf, place) : null;
  }
  const badge = (n, icon, t) => `<span class="stat" title="${t}">${icon}${n}</span>`;

  function render() {
    if (!S || !$('#map')) return;
    const p = S.turn, me = human() && !U.curtain, own = me && E.actor(S) === S.turn;
    $('#status').innerHTML = `Round ${S.round} <i></i> First to <b>${S.target}</b> Sigils, or hold <b>${S.throne}</b> Nexuses`;
    $('#speed').textContent = 'Speed: ' + ({ 1: 'normal', 2: 'fast', 0.6: 'slow' })[speed()];
    $('#players').innerHTML = S.P.map((P, i) => `<section class="player ${i === p ? 'now' : ''} ${S.n > 3 ? 'tight' : ''}" style="--c:${col(i)}" title="${esc(fac(i).power + ': ' + fac(i).text)}">
      ${miniTower(P)}${heroImg(P.faction, 'face')}<div><b>${esc(P.name)}</b><small>${fac(i).name}${P.ai ? ' \u00b7 ' + P.ai : ''}</small>${P.shards ? `<span class="shards" title="${P.shards} of ${C.shardsPerSigil} Sigil shards">${Array.from({ length: C.shardsPerSigil }, (_, k) => `<svg viewBox="-6 -8 12 16" class="${k < P.shards ? 'on' : ''}"><path d="${SECRET.shard}"/></svg>`).join('')}</span>` : ''}
      <div class="pips" aria-label="${P.sig} of ${S.target} Sigils">${Array.from({ length: S.target }, (_, k) => `<i class="${k < P.sig ? 'on' : ''}"></i>`).join('')}</div>
      <div class="stats">${badge(P.sig, A.sigil(), 'Sigils')}${badge(P.ae, A.ae(), 'Aether')}<span class="stat ${E.nexuses(S, i) >= S.throne ? 'hot' : ''}" title="Nexuses held"><svg viewBox="-20 -32 40 42" class="ic"><path d="M0-30 9-10 0 8-9-10Z" fill="#f4f0e6"/><path d="M-13-8-9 2-13 8-17 2ZM13-8 17 2 13 8 9 2Z" fill="#dcb566"/></svg>${E.nexuses(S, i)}</span>${badge(P.spies, A.spy('ic'), 'Spies in reserve')}${badge(E.deckSize(P), '<svg viewBox="0 0 48 48" class="ic"><path d="M10 6h22v32H10z" fill="currentColor" opacity=".5"/><path d="M16 12h22v32H16z" fill="currentColor"/></svg>', 'Hex tiles owned')}</div></div>${heroCard(P.faction, 0, P)}${trackHtml(i)}</section>`).join('');
    $('#log').innerHTML = S.log.slice(-60).reverse().map(l => `<p class="${l.kind}">${l.p >= 0 ? `<b style="color:${col(l.p)}">${esc(S.P[l.p].name)}</b> ` : ''}${esc(l.text)}</p>`).join('');
    renderMap(me); renderPatterns(own); renderMarket(); renderHand(own); renderPrompt(me); renderTower(own);      /* the Tower comes after the hand: phones show it only while a tile is picked, and its joins are measured */ renderTip(me);
  }
  // the Towers of all players, small, in their panels
  const miniTower = P => { const at = [[-9, 8], [0, 8], [9, 8], [-4.5, .2], [4.5, .2], [0, -7.6]], n = P.tower.filter(Boolean).length;
    return `<svg class="mini" viewBox="-15 -14 30 29" role="img" aria-label="Nexus Tower: ${n} of 6 tiles"><title>Nexus Tower${n ? ': ' + P.tower.map((c, i) => (c ? `L${E.SLOT_TIER[i] + 1} ${D.CARDS[c.c].name}` : '')).filter(Boolean).join(', ') : ', empty'}</title>${at.map(([x, y], i) => `<path transform="translate(${x} ${y})" d="M0-5 4.300-2.500V2.500L0 5-4.300 2.500V-2.500Z" class="${P.tower[i] ? D.CARDS[P.tower[i].c].suit : 'none'}"/>`).join('')}</svg>`; };
  // each player's own Primal Time Track, shown in their panel
  const paceText = M => `Enters at Period ${M.enter}.${D.paceOf(M) ? ` ${D.paceOf(M)[0]}: ${D.paceOf(M)[1]}.` : ''}`;
  const trackHtml = i => `<div class="track" aria-label="Primal Time Track">${[0, 1, 2, 3, 4].map(k => { const L = S.P[i].track.filter(t => t.at === k); return L.length ? `<span class="period full">${L.map(t => { const M = D.MONSTERS[t.m]; return `<button data-a="mon" title="${esc(`${M.name}, Period ${k + 1} of 5. ${M.text} ${paceText(M)}`)}" aria-label="${esc(M.name)}, Period ${k + 1}">${beastImg(t.m, 'ic', col(i))}</button>`; }).join('')}</span>` : `<span class="period" title="Period ${k + 1}, empty">${k + 1}</span>`; }).join('')}</div>`;

  /* ---------- map ---------- */
  function highlights() {
    const H = {}; if (!human() || U.curtain || U.busy) return H;
    const p = S.turn, e = S.pending[0];
    if (S.phase === 'setup') { E.settleSpots(S).forEach(i => { H[i] = 'go'; }); return H; }
    if (S.defend) { S.defend.opts.forEach(i => { H[i] = 'go'; }); H[S.defend.hex] = 'sel'; H[S.defend.from] = 'foe'; return H; }
    if (S.retreat) { S.retreat.opts.forEach(i => { H[i] = 'go'; }); return H; }
    if (U.summon >= 0) { E.summonSpots(S, p).forEach(i => { H[i] = 'go'; }); return H; }
    if (!e) return H;
    if (e.k === 'march') {
      if (U.from < 0) S.hex.forEach((h, i) => { if (h.o === p) H[i] = 'own'; });
      else { H[U.from] = 'sel'; if (E.validForce(S, p, U.from, U.f)) { const r = E.reach(S, p, U.from, U.f, e.n); for (const i in r) H[i] = r[i].fight ? 'foe' : 'go'; } if (U.target >= 0) H[U.target] = 'foe aim'; }
    } else if (e.k === 'recruit') E.recruitSpots(S, p, e).forEach(i => { H[i] = 'go'; });
    else if (e.k === 'build') E.buildSpots(S, p, e.b).forEach(i => { H[i] = 'go'; });
    else if (e.k === 'tunnel') { E.tunnelSpots(S, e.from).forEach(i => { H[i] = 'go'; }); H[e.from] = 'sel'; }
    else if (e.k === 'kill') E.killTargets(S, p).forEach(i => { H[i] = 'foe'; });
    else if (e.k === 'spy') {
      const o = E.spyOptions(S, p), k = spyMode(o);
      if (U.spyFrom >= 0) { o.to.forEach(i => { H[i] = 'go'; }); H[U.spyFrom] = 'sel'; }
      else (k === 'place' ? o.place : k === 'peek' ? o.peek : k === 'move' ? o.from : o.remove).forEach(i => { H[i] = k === 'place' || k === 'peek' ? 'go' : k === 'move' ? 'own' : 'foe'; });
    }
    return H;
  }
  // the four ways to use Espionage; the first possible one is preselected
  const spyMode = o => U.spy || (o.place.length ? 'place' : o.peek.length ? 'peek' : o.from.length ? 'move' : 'remove');
  function tokenSvg(o, f, veil) {
    const c = col(o), F = S.P[o].faction; let g = '';
    const items = (f.a ? 1 : 0) + (f.h ? 1 : 0); let x = items === 2 ? -13 : 0;
    if (f.a) { g += `<g transform="translate(${x} 0)"><path d="M-12-13H12V3Q11 13 0 18-11 13-12 3Z" fill="${fac(o).dark}" stroke="${c}" stroke-width="2.600"/><text y="7" text-anchor="middle" class="num">${veil ? '?' : f.a}</text></g>`; x += 26; }
    if (f.h) g += `<g transform="translate(${x} 1)"><circle r="14.500" fill="${c}" stroke="#fff4d6" stroke-width="2"/><g transform="translate(-10.500 -10.500) scale(.44)" color="#160d20">${A.raw.CREST[F]}</g></g>`;
    f.m.forEach((id, k) => { g += `<g transform="translate(${(k - (f.m.length - 1) / 2) * 25} 25)"><circle r="12" fill="#1a1024" stroke="#e2b860" stroke-width="1.800"/><g transform="translate(-8.500 -8.500) scale(.355)" color="#f4dca4">${A.raw.MON[id]}</g></g>`; });
    return g;
  }
  // marks a Homeland
  const homeSign = o => `<circle r="10" fill="#120c1c" stroke="${col(o)}" stroke-width="2"/><path d="M-6 0 0-5.500 6 0H4V5H1.300V1.500H-1.300V5H-4V0Z" fill="${col(o)}"/>`;
  // secret tokens on the flat map: an eye, or the secret itself for a player who peeked
  const SECRET = { '?': 'M-8 0Q0-8 8 0Q0 8-8 0ZM0-3V3M-4-6.500-5-8.500M0-7.500V-9.500M4-6.500 5-8.500', treasure: 'M0-7 5.500-1 0 7-5.500-1ZM-5.500-1H5.500', soldiers: 'M-5-6H5V1Q4.500 5 0 7-4.500 5-5 1Z', shard: 'M2-7 4.500 0-1 7-4-1Z', beast: 'M-5-6Q-5.500 1-3 6M0-7Q-.5 1 1 7M5-6Q4 1 5 6', tunnel: 'M-6 6V0A6 6 0 0 1 6 0V6ZM-2.500 6V1.500A2.500 2.500 0 0 1 2.500 1.500V6' };
  const secretSvg = k => `<circle r="15" cy="1.500" fill="#5c3d14"/><circle r="15" fill="#c8923c"/><circle r="13.500" fill="none" stroke="#ffe2a0" stroke-width="1.600" stroke-dasharray="1.500 2.740"/><circle r="11.500" fill="${k === '?' ? '#35245c' : k === 'beast' ? '#5c1a1c' : '#14595a'}"/><path d="${SECRET[k]}" fill="none" stroke="${k === '?' ? '#ffd98a' : '#e9fff8'}" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round"/>`;
  // whose knowledge the screen may show: the player in front of it, or the only human during a rival's turn
  const viewer = () => (U.curtain ? -1 : humans() === 1 ? S.P.findIndex(P => !P.ai) : human() ? E.actor(S) : -1);
  const known = i => { const t = E.secretAt(S, i), v = viewer(); return !t ? '' : v >= 0 && t.seen.includes(v) ? t.k : '?'; };
  // what the screen may show of the armies on a hex: a rival Hideout shows one figure and a question mark
  const veiled = i => S.winner < 0 && E.hidden(S, i, viewer());
  const seenHex = i => (veiled(i) ? Object.assign({}, S.hex[i], { a: 1, h: 0, m: [] }) : S.hex[i]);
  const BUILD = { gate: 'M-7 7V-5H7V7M-3.500 7V0A3.500 3.500 0 0 1 3.500 0V7', tower: 'M-4 7V-3H4V7M-6-3V-7M-2-3V-7M2-3V-7M6-3V-7M-6-3H6M0 7V3', shrine: 'M-7 7H7M-5 7V-1M5 7V-1M-7-1 0-7 7-1ZM0 1V4', citadel: 'M-8 7H8V-2L4 1 0-6-4 1-8-2ZM-8 4H8', hideout: 'M-8 6Q-7-5 0-5 7-5 8 6ZM-3 6Q-3 0 0 0 3 0 3 6' };
  const buildSvg = (b, c) => `<rect x="-11" y="-11" width="22" height="22" rx="4" fill="#160d20" stroke="${c}" stroke-width="2"/><path d="${BUILD[b]}" fill="none" stroke="${c}" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/>`;
  const ROMAN = ['', 'I', 'II', 'III'], lvlAt = i => { const l = E.levelOf(S, i); return l > 1 || (l && E.HEX[i].nexus) ? ROMAN[l] : ''; };      // shown on the map: building level 2 and 3, and every Citadel
  const lvlSign = t => `<rect x="-9" y="-7" width="18" height="14" rx="3" fill="#2a1c08" stroke="#f0cf7a" stroke-width="1.500"/><text y="4" text-anchor="middle" style="font:700 10px var(--body);fill:#ffe9a8">${t}</text>`;
  const buildImg = (b, cls, c) => use3() ? G.img('b_' + b, c || '#c9bdb4', cls) : `<svg viewBox="-13 -13 26 26" class="${cls}" aria-hidden="true">${buildSvg(b, c || '#c9bdb4')}</svg>`;
  function renderMap(me) {
    if (view3) return renderMap3();
    const H = highlights(); let g = '';
    S.hex.forEach((h, i) => {
      const { x, y } = A.pos[i], home = E.castleOf(S, i), own = E.homeOwner(S, i);
      g += `<g class="hex ${H[i] || ''}" data-hex="${i}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" ${H[i] ? 'tabindex="0" role="button"' : ''} aria-label="${esc(hexLabel(i))}">
        <polygon class="hit" points="${A.hexPts(A.R - 3)}" ${h.o >= 0 ? `style="stroke:${col(h.o)};stroke-width:6;stroke-opacity:1;fill:${col(h.o)};fill-opacity:.22"` : ''}/>
        ${home >= 0 ? `<g><circle r="33" fill="none" stroke="#160d20" stroke-width="8"/><circle r="33" fill="none" stroke="#c9bdb4" stroke-width="5" stroke-dasharray="5 2"/>${[30, 90, 150, 210, 270, 330].map(a => `<circle cx="${(33 * Math.cos(a / 57.3)).toFixed(1)}" cy="${(33 * Math.sin(a / 57.3)).toFixed(1)}" r="5.500" fill="${col(home)}" stroke="#160d20" stroke-width="1.500"/>`).join('')}${own >= 0 ? `<g transform="translate(0 -33)">${homeSign(own)}</g>` : ''}</g>` : ''}
        ${H[i] ? `<polygon class="glow" points="${A.hexPts(A.R - 5)}"/>` : ''}
        ${h.o >= 0 ? `<g class="tok" transform="translate(0 ${h.m.length ? -1 : 9})">${tokenSvg(h.o, seenHex(i), veiled(i))}</g>` : ''}
        ${E.buildingAt(S, i) ? `<g transform="translate(28 -20)">${buildSvg(S.b[i], E.buildOwner(S, i) >= 0 ? col(E.buildOwner(S, i)) : '#c9bdb4')}</g>` : ''}${lvlAt(i) ? `<g transform="translate(28 -3)">${lvlSign(lvlAt(i))}</g>` : ''}
        ${known(i) ? `<g transform="translate(0 ${h.o >= 0 ? 34 : 0})">${secretSvg(known(i))}</g>` : ''}
        ${h.s.map((o, k) => `<g transform="translate(${-26 + k * 17} -22)"><circle r="8" fill="#120c1c" stroke="${col(o)}" stroke-width="2"/><g transform="translate(-5.500 -5.500) scale(.23)" color="${col(o)}">${A.raw.SPY}</g></g>`).join('')}</g>`;
    });
    $('#live').innerHTML = S.realms.map((_, r) => { const o = E.ruler(S, r); return o < 0 ? '' : `<path d="${A.realmEdge(r)}" fill="none" stroke="${col(o)}" stroke-width="4" stroke-linejoin="round" pointer-events="none"/>`; }).join('') + g + S.realms.map((_, r) => realmTag(r, `translate(${A.pos[r * 7].x.toFixed(1)} ${(A.pos[r * 7].y + 46).toFixed(1)})`)).join('');
  }
  // On the 3D board the SVG is a clear layer on top: it catches clicks and carries counts and Spies.
  function renderMap3() {
    if (U.hold) return;
    const H = highlights(), fixed = U.from >= 0 && S.pending[0] && S.pending[0].k === 'march'; view3.sync(Object.assign({}, S, { hex: S.hex.map((_, i) => seenHex(i)) }), S.hex.map((_, i) => { const k = known(i); return k === '?' ? 'hidden' : k; })); view3.mark(H, fixed ? { hex: U.from, f: U.f } : null);
    $('#live').innerHTML = S.hex.map((h, i) => `<g class="hex ${H[i] || ''}" data-hex="${i}" ${H[i] ? 'tabindex="0" role="button"' : ''} aria-label="${esc(hexLabel(i))}"><polygon class="hit"/>
      ${h.a || veiled(i) ? `<g class="pin cnt"><circle r="10" fill="${fac(h.o).dark}" stroke="${col(h.o)}" stroke-width="2"/><text y="4.500" text-anchor="middle" class="num">${veiled(i) ? '?' : h.a}</text></g>` : ''}
      ${E.homeOwner(S, i) >= 0 ? `<g class="pin" data-k="home">${homeSign(E.homeOwner(S, i))}</g>` : ''}
      ${lvlAt(i) ? `<g class="pin" data-k="lvl">${lvlSign(lvlAt(i))}</g>` : ''}${h.s.map((o, k) => `<g class="pin spy" data-k="${k}"><circle r="9" fill="#120c1c" stroke="${col(o)}" stroke-width="2"/><g transform="translate(-6 -6) scale(.25)" color="${col(o)}">${A.raw.SPY}</g></g>`).join('')}</g>`).join('') + S.realms.map((_, r) => realmTag(r, '')).join('');
    place();
  }
  function place() {                                              // puts that layer where the camera sees each hex
    const live = $('#live'); if (!view3 || !live) return;
    for (const g of live.children) {
      if (g.dataset.realm) { const [x, z] = view3.at(g.dataset.realm * 7), q = view3.point(x, 0, z + .96), a = view3.point(x - .8, 0, z), b = view3.point(x + .8, 0, z); g.setAttribute('transform', `translate(${q[0].toFixed(1)} ${q[1].toFixed(1)}) scale(${Math.max(.6, Math.min(1.5, Math.hypot(a[0] - b[0], a[1] - b[1]) / 82)).toFixed(2)})`); continue; }
      const i = +g.dataset.hex, [x, z] = view3.at(i), P = view3.project(i), w = Math.hypot(P[1][0] - P[4][0], P[1][1] - P[4][1]), k = Math.max(.8, Math.min(1.5, w / 85));
      g.firstChild.setAttribute('points', P.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' '));
      for (const e of g.querySelectorAll('.pin')) { const s = e.dataset.k, q = s === 'lvl' ? view3.point(x + (E.HEX[i].nexus ? 0 : S.hex[i].o < 0 ? .34 : .72), .06, z + (E.HEX[i].nexus ? .6 : S.hex[i].o < 0 ? .2 : 0)) : s === 'home' ? view3.point(x - .5, .06, z + .62) : s === undefined ? view3.point(x + .5, .06, z + .62) : view3.point(x - .66 + s * .3, .3, z + .1); e.setAttribute('transform', `translate(${q[0].toFixed(1)} ${q[1].toFixed(1)}) scale(${k.toFixed(2)})`); }
    }
  }
  // the name of a Realm, in its ruler's colour
  const realmName = r => D.TERRAIN[S.realms[r]].name;
  const realmTag = (r, tr) => { const o = E.ruler(S, r); return `<g class="realm" data-realm="${r}" transform="${tr}" ${o >= 0 ? `style="--c:${col(o)}"` : ''} aria-label="${esc(realmName(r))}${o >= 0 ? ', ruled by ' + esc(S.P[o].name) : ''}"><text text-anchor="middle" y="4">${realmName(r)}</text></g>`; };
  function hexLabel(i) {
    const h = S.hex[i], T = E.terrain(S, i), ho = E.homeOwner(S, i);
    return T.name + (E.HEX[i].nexus ? ', Nexus' : '') + (ho >= 0 ? ', Homeland of ' + S.P[ho].name + (S.round <= C.homeTruce ? ` (closed to rivals until round ${C.homeTruce + 1})` : '') : E.castleOf(S, i) >= 0 ? ', castle of ' + S.P[E.castleOf(S, i)].name : '')
      + (h.o >= 0 ? `. ${S.P[h.o].name}: ${veiled(i) ? 'a hidden Group' : h.a + (h.a === 1 ? ' army' : ' armies') + (h.a >= C.dragon ? ` (${Math.floor(h.a / C.dragon)} \u00d7 Dragon)` : '')}${veiled(i) ? '' : h.h ? ', Hero' : ''}${veiled(i) ? '' : h.m.map(id => ', ' + D.MONSTERS[id].name).join('')}` : '. Unclaimed')
      + (E.buildingAt(S, i) ? `. ${D.BUILDINGS[S.b[i]].name}, level ${E.levelOf(S, i)}${E.buildOwner(S, i) >= 0 ? ' of ' + S.P[E.buildOwner(S, i)].name : ''}: ${D.BUILDINGS[S.b[i]].levels[E.levelOf(S, i) - 1]}` : '')
      + (known(i) ? '. ' + (known(i) === '?' ? 'A secret token: end a March here to reveal it' : `Secret you know: ${D.SECRETS[known(i)].name}. ${D.SECRETS[known(i)].text}`) : '')
      + (h.s.length ? '. ' + h.s.map(o => `Spy of ${S.P[o].name}${h.o < 0 || h.o === o ? '' : E.HEX[i].nexus || S.P[o].faction === 'covenant' ? `: steals ${C.spySteal} \u00c6 a turn, and this Group rolls ${C.spyDice} fewer army die against them` : `: this Group rolls ${C.spyDice} fewer army die against them`}`).join('. ') : '');
  }

  /* ---------- hex tiles ---------- */
  const tileArt = c => use3() ? G.img('t_' + c, '#ffffff', 'tart') : A.suit(D.CARDS[c].suit);
  const rich = t => t.replace(/\+(\d) (Action|Draw)/g, '<em class="$2">+$1 $2</em>');
  // the short wording of a tile with small pictures for the words that come back again and again
  const pic = (svg, say) => `<span class="pic" role="img" aria-label="${say}">${svg}</span>`;
  const nexusIc = '<svg viewBox="-20 -32 40 42" class="ic"><path d="M0-30 9-10 0 8-9-10Z" fill="#f4f0e6"/><path d="M-13-8-9 2-13 8-17 2ZM13-8 17 2 13 8 9 2Z" fill="#dcb566"/></svg>', hexIc = '<svg viewBox="0 0 24 24" class="ic"><path d="M12 2.500 20.300 7.250V16.750L12 21.500 3.700 16.750V7.250Z" fill="none" stroke="currentColor" stroke-width="2.800"/></svg>';
  const actIc = '<svg viewBox="0 0 24 24" class="ic"><path d="M14 1 4 14H11L9 23 20 9H13Z" fill="currentColor"/></svg>', drawIc = '<svg viewBox="0 0 24 24" class="ic"><path d="M12 1.500 21 6.700V17.300L12 22.500 3 17.300V6.700Z" fill="none" stroke="currentColor" stroke-width="2.600"/><path d="M12 7V17M7 12H17" stroke="currentColor" stroke-width="2.800"/></svg>';
  const PICS = [[/\+(\d) Action/g, actIc, 'Action', 'em Action'], [/\+(\d) Draw/g, drawIc, 'Draw', 'em Draw'], [/(\+\d) Strength/g, swordIc, 'Strength'], [/([+\u2013]?\d) ?\u00c6/g, A.ae(), 'Aether'], [/ per Nexus/g, nexusIc, 'each Nexus'], [/, any hex/g, hexIc, 'at any hex you hold'], [/Sigil(?= if won)/g, A.sigil(), 'Sigil']];
  const pict = t => PICS.reduce((x, [re, svg, say, em]) => x.replace(re, (m, n) => { const num = typeof n === 'string' ? n : '', s = `<span class="pic">${em ? '+' : say === 'each Nexus' ? ' /' : say === 'at any hex you hold' ? ' ' : ''}${num}<span role="img" aria-label="${say}">${svg}</span></span>`; return em ? `<em class="${em.slice(3)}">${s}</em>` : s; }), t).replace(/, any tier/g, ' (I\u2013III)');
  // every tile takes the largest text that stays above the symbol at its bottom
  const fitTiles = () => document.querySelectorAll('#hand .tile, .shop .tile, .cards .rite').forEach(t => { const s = t.querySelector('.sac'), o = t.querySelector('.org'); if (!s || !o) return; for (const f of [1, .95, .9, .85, .8, .75, .7]) { t.style.setProperty('--f', f); if (s.getBoundingClientRect().bottom <= o.getBoundingClientRect().top + 1) break; } });
  const lvl = l => `<i class="lv" aria-label="Level ${l + 1}">${'<u></u>'.repeat(l + 1)}</i>`;
  const TIERS = [2, 1, 0];
  // where a tile comes from: a hexagon = common to all players, the crest of a Hero = only theirs, a temple = bought in the Conclave (golden for a Relic)
  const origin = c => { const K = D.CARDS[c]; return K.hero ? `Hero tile: only ${D.FACTIONS[K.hero].hero} has it` : K.rank ? `Conclave tile: ${D.RANKS[K.rank]}` : 'Common tile: every player has it'; };
  const mark = c => { const K = D.CARDS[c], t = origin(c); return `<span class="org ${K.hero ? 'oh' : K.rank === 3 ? 'or' : K.rank ? 'oc' : 'ob'}" role="img" aria-label="${esc(t)}" ${K.hero ? `style="color:${D.FACTIONS[K.hero].color}"` : ''}>${K.hero ? A.crest(K.hero, '') : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${K.rank ? 'M12 1 23 7.500V10H1V7.500ZM3.500 12H7.500V18H3.500ZM10 12H14V18H10ZM16.500 12H20.500V18H16.500ZM1 20H23V23H1Z' : 'M12 2.500 20.300 7.250V16.750L12 21.500 3.700 16.750V7.250Z'}"/></svg>`}</span>`; };
  const trueSuit = c => `<span class="org real ${D.CARDS[c].suit}" role="img" aria-label="Its colour: ${D.SUITS[D.CARDS[c].suit]}">${A.suit(D.CARDS[c].suit, '')}</span>`;      // a Relic is golden in the Conclave, so its own colour is shown beside it
  const fullText = t => origin(t.c) + '. ' + (D.CARDS[t.c].rank === 3 ? `Its colour is ${D.SUITS[D.CARDS[t.c].suit]}. ` : '') + TIERS.map(k => `L${k + 1}: ${D.describe(D.CARDS[t.c].tiers[k])}`).join('. ') + '. Sacrifice: ' + D.describe(D.CARDS[t.c].sac);
  // o.open = tiers that have an open slot right now, o.full = long wording
  function tileHtml(t, o) {
    o = o || {}; const K = D.CARDS[t.c], say = o.full ? D.describe : D.brief, dress = o.full ? rich : pict;
    const long = K.tiers.reduce((n, x) => n + Math.ceil(D.brief(x).length / 21), 0) > 4 || K.name.length > 18 ? 'long' : '';
    return `<button class="hx tile ${K.suit} ${long} ${o.cls || ''}" title="${esc(fullText(t))}" ${o.attr || ''} ${o.off ? 'disabled' : ''}><span class="in">${mark(t.c)}${/relic/.test(o.cls) ? trueSuit(t.c) : ''}<span class="nm">${tileArt(t.c)}<b ${K.hero ? `style="color:${D.FACTIONS[K.hero].color}"` : ''}>${K.name}</b></span>
      <span class="fx">${TIERS.map(k => `<span class="${o.open && !o.open.includes(k) ? 'no' : ''}">${lvl(k)}<span>${dress(say(K.tiers[k]))}</span></span>`).join('')}</span><span class="sac"><i>Sacrifice</i> ${dress(say(K.sac))}</span></span></button>`;
  }
  const smallHtml = t => `<button class="hx small full ${D.CARDS[t.c].suit}" data-a="peek" data-c="${t.c}" title="${esc(fullText(t))}"><span class="in">${mark(t.c)}${tileArt(t.c)}<b>${D.CARDS[t.c].name}</b></span></button>`;
  const canPlay = () => !S.retreat && !S.defend && S.phase === 'main' && !S.pending.length && S.plays > 0;
  // Tower Patterns: one small sign each, used in the list, on the slots and in the Rite
  const SIGN = { hideout: 'M6 .5 8.500 3 6 5.500 3.500 3ZM6 6.500 8.500 9 6 11.500 3.500 9ZM3 3.500 5.500 6 3 8.500.5 6ZM9 3.500 11.500 6 9 8.500 6.500 6Z', shrine: 'M1 1h4v2.600H1ZM7 1h4v2.600H7ZM1 4.700h4v2.600H1ZM7 4.700h4v2.600H7ZM1 8.400h4V11H1ZM7 8.400h4V11H7Z', gate: 'M5.300 1V11L0 6ZM6.700 1V11L12 6Z', citadel: 'M1 10.500V3l3 2.800L6 1l2 4.800L11 3v7.500Z', tower: 'M6 0 9 3V5H8V10H10V12H2V10H4V5H3V3Z' };
  const sign = id => `<svg class="sign" viewBox="0 0 12 12" aria-hidden="true"><path d="${SIGN[id]}"/></svg>`;
  const inRite = () => S.phase === 'rite' || S.phase === 'pattern';
  // a pattern drawn as a small Tower. have = the colours already placed, want = the colours to reach, * = any colour
  const patFig = (want, have, cls) => { const at = [[-14, 13], [0, 13], [14, 13], [-7, .9], [7, .9], [0, -11.2]], o = have || [];
    return `<svg class="patfig ${cls || ''}" viewBox="-22.500 -20 45 42" aria-hidden="true">${at.map(([x, y], i) => { const k = o[i] || want[i], any = !o[i] && k === '*'; return `<g transform="translate(${x} ${y})" class="${any ? 'any' : k} ${o[i] ? 'has' : ''}"><path d="M0-7.600 6.600-3.800V3.800L0 7.600-6.600 3.800V-3.800Z"/></g>`; }).join('')}</svg>`; };
  // what a pattern gives the player whose turn it is: a new building, or the next level of the one they have
  const nextLevel = b => (!S || S.phase === 'setup' ? 1 : E.nextLevel(S, S.turn, b));
  const sigilsAt = l => (C.buildSigils[l] ? ` Gain ${C.buildSigils[l]} Sigil${C.buildSigils[l] > 1 ? 's' : ''} at once.` : '');
  const prizeText = x => { const l = nextLevel(x.build), b = D.BUILDINGS[x.build]; return l ? `${l > 1 ? `Upgrade to level ${l}` : b.nexus ? 'Upgrade one of your Nexuses' : `Build a ${b.name}`}. ${b.levels[l - 1]}${sigilsAt(l)}` : `Already at level ${C.buildMax}: take ${C.noBuild} \u00c6.`; };
  function renderPatterns(me) {
    const P = S.P[S.turn], c = E.colours(P), done = E.patterns(c).map(x => x.id), plan = E.plans(c, me ? E.pool(P) : { march: 6, recruit: 6, gather: 6, spy: 6 }), begun = c.some(Boolean);      // a rival's own tiles stay secret
    $('#patterns').innerHTML = `<h2>Patterns</h2><p class="patkey"><i></i>any colour</p>${D.PATTERNS.map(x => { const on = done.includes(x.id), k = on ? 'done' : plan[x.id] ? 'can' : 'lost', need = k === 'can' && begun ? plan[x.id].filter((q, i) => !c[i] && q !== '*').reduce((t, q) => { t[q] = (t[q] || 0) + 1; return t; }, {}) : {}, say = Object.keys(need).map(q => `${need[q]} ${D.SUITS[q]}`).join(', ');
      return `<button class="pat ${k}" data-a="guide" title="${esc(`${x.name}: ${x.text}. Reward: ${prizeText(x)}. ` + (on ? 'Complete.' : k === 'can' ? 'Still possible in this Tower.' + (say ? ` Easiest now: ${say}.` : '') : 'No longer possible in this Tower.' + (me ? ' This counts only the tiles you own now.' : '')))}">${patFig(k === 'lost' || !begun ? x.show : plan[x.id] || c, k === 'lost' ? null : c)}<span><b>${x.name}</b><small>${sign(x.id)}${nextLevel(x.build) ? (nextLevel(x.build) > 1 ? 'Upgrade to ' + ROMAN[nextLevel(x.build)] : x.build === 'citadel' ? 'Upgrade a Nexus' : 'Build') : 'Level III'}</small></span></button>`; }).join('')}`;
  }
  function renderTower(me) {
    const P = S.P[S.turn], tile = me && U.card && P.hand.find(c => c.u === U.card);
    const filled = P.tower.filter(Boolean).length;
    // which patterns stay possible if the chosen tile goes here: shown once the Tower has two tiles
    const signs = i => { const c = E.colours(P); c[i] = E.suitOf(tile); return filled < 2 ? '' : `<span class="signs">${D.PATTERNS.filter(x => E.reachable(c, E.pool(P, tile)).has(x.id)).map(x => sign(x.id)).join('')}</span>`; };
    const slot = i => {
      const c = P.tower[i], t = E.SLOT_TIER[i];
      if (c) return smallHtml(c);
      const n = tile ? E.links(P, i, tile.c) : 0, bonus = n ? `<em>${D.linkText(D.CARDS[tile.c].suit, n, true)}</em>` : '';
      if (tile && canPlay() && E.slotOpen(P.tower, i)) return `<button class="hx small open" data-a="slot" data-i="${i}" title="${esc(D.describe(D.CARDS[tile.c].tiers[t]) + (bonus ? '. Link bonus: ' + D.linkText(D.CARDS[tile.c].suit, n) : ''))}"><span class="in">${bonus || lvl(t)}<b>${D.brief(D.CARDS[tile.c].tiers[t])}</b>${signs(i)}</span></button>`;
      return `<span class="hx small ${E.slotOpen(P.tower, i) ? 'ready' : 'shut'}"><span class="in">${lvl(t)}</span></span>`;
    };
    $('#tower').innerHTML = `<h2>Nexus Tower</h2><div class="comb" id="comb"><div>${slot(5)}</div><div>${slot(3)}${slot(4)}</div><div>${slot(0)}${slot(1)}${slot(2)}</div></div>
      <button class="baglink" data-a="bag" title="See every tile you own"><b>Bag ${P.bag.length}</b><span>Spent ${P.spent.length}</span><span>Sacrificed ${P.gone}</span></button>`;
    // a bright join wherever two hexes of one colour touch
    const comb = $('#comb'), box = comb.getBoundingClientRect(), el = $('#comb').querySelectorAll('.hx'), at = i => { const b = el[[3, 4, 5, 1, 2, 0][i]].getBoundingClientRect(); return [b.left + b.width / 2 - box.left, b.top + b.height / 2 - box.top]; };
    const suit = i => P.tower[i] && D.CARDS[P.tower[i].c].suit;
    E.TOUCH.forEach((list, i) => list.forEach(j => {
      if (j < i || !suit(i) || suit(i) !== suit(j)) return;
      const a = at(i), b = at(j), k = document.createElement('i'); k.className = 'join ' + suit(i);
      k.style.cssText = `left:${(a[0] + b[0]) / 2}px;top:${(a[1] + b[1]) / 2}px;transform:translate(-50%,-50%) rotate(${Math.atan2(b[1] - a[1], b[0] - a[0])}rad)`;
      comb.append(k);
    }));
  }
  const costHtml = c => `${A.ae()}${E.price(S, c)}${D.CARDS[c].sigils ? ` ${A.sigil()}${D.CARDS[c].sigils}` : ''}`;
  function renderMarket() {
    const row = R => `<div>${S.market.filter(t => E.rankOf(t) === R).map(t => `<button class="hx small full ${D.CARDS[t.c].suit} ${R === 3 ? 'relic' : ''}" data-a="market" title="${esc(fullText(t))}"><span class="in">${mark(t.c)}${R === 3 ? trueSuit(t.c) : ''}${tileArt(t.c)}<b>${D.CARDS[t.c].name}</b><span class="cost">${costHtml(t.c)}</span></span></button>`).join('')}</div>`;
    $('#market').innerHTML = `<h2>The Conclave</h2><p class="hint">${E.buys(S) ? `<b>Open:</b> ${esc(S.P[S.turn].name)} may buy ${E.buys(S)} ${E.buys(S) > 1 ? 'tiles' : 'tile'}.` : 'Closed. Sacrifice a tile in an Ascension Rite to buy.'}</p><div class="comb ${E.buys(S) ? '' : 'closed'}">${row(3)}${row(2)}${row(1)}</div>`;
  }
  function renderHand(me) {
    const P = S.P[S.turn], el = $('#hand');
    if (!me) { el.innerHTML = U.curtain ? '' : P.hand.map(() => '<span class="hx tile back"><span class="in"></span></span>').join(''); return; }
    if (S.phase === 'setup') { el.innerHTML = '<p class="hint">You draw your first hex tiles when every Hero has a Nexus.</p>'; return; }
    const can = canPlay();
    el.innerHTML = P.hand.slice().sort((a, b) => a.c < b.c ? -1 : a.c > b.c ? 1 : a.u - b.u).map(c => tileHtml(c, { attr: `data-a="card" data-u="${c.u}" aria-pressed="${U.card === c.u}"`, cls: (U.card === c.u ? 'picked ' : '') + (can ? '' : 'idle'), open: can ? E.openSlots(P).map(i => E.SLOT_TIER[i]) : null })).join('') || '<p class="hint">Your hand is empty. You draw at the start of your next turn.</p>'; fitTiles();
  }
  function bagModal() {
    const P = S.P[S.turn], list = (a, name) => { const m = {}; a.forEach(t => { const k = t.c; (m[k] = m[k] || { t, n: 0 }).n++; });
      return `<h3>${name} (${a.length})</h3><div class="baglist">${Object.keys(m).sort().map(k => `<span class="${D.CARDS[m[k].t.c].suit}" title="${esc(origin(m[k].t.c))}">${mark(m[k].t.c)}${m[k].n} \u00d7 ${D.CARDS[m[k].t.c].name}</span>`).join('') || '<span class="hint">Empty</span>'}</div>`; };
    modal('bag', `<h2>Bag of ${esc(P.name)}</h2><p class="hint">Tiles are drawn at random. When the bag is empty, all spent tiles go back in.</p>${list(P.bag, 'In the bag')}${list(P.spent, 'Spent')}`, { cls: 'mid', label: 'Bag' });
  }

  /* ---------- prompt bar ---------- */
  const btn = (a, t, cls, extra) => `<button class="btn ${cls || ''}" data-a="${a}" ${extra || ''}>${t}</button>`;
  const stepper = (k, v, lo, hi) => `<span class="stepper"><button data-a="dec" data-k="${k}" ${v <= lo ? 'disabled' : ''} aria-label="Fewer">\u2212</button><b>${v}</b><button data-a="inc" data-k="${k}" ${v >= hi ? 'disabled' : ''} aria-label="More">+</button></span>`;
  function renderPrompt(me) {
    const el = $('#prompt'), P = S.P[S.turn], e = S.pending[0]; let msg = '', ctl = '';
    el.style.setProperty('--c', col(E.actor(S)));
    if (S.winner >= 0) { el.innerHTML = `<p><b>${esc(S.P[S.winner].name)} ascends.</b></p>${btn('result', 'See result', 'gold')}`; return; }
    if (U.curtain) { el.innerHTML = `<p>Pass the screen to <b>${esc(P.name)}</b> of the ${fac(S.turn).name}.</p>${btn('ready', 'I am ready', 'gold')}`; return; }
    if (S.defend) {
      const R = S.defend, L = S.P[R.p], W = S.P[R.ap], h = S.hex[R.hex], f = R.f;
      if (!me) { el.innerHTML = `<p><b>${esc(L.name)}</b> chooses: stand or withdraw\u2026</p>`; return; }
      const B = E.battleSetup(S, R.ap, f, R.hex, R.step.atk || 0, R.step.src), o = E.odds(S, R.ap, f, R.hex, R.step.atk || 0, R.step.src, 600), n = X => X.dice + (X.h ? 1 : 0) + X.m.length, pc = v => Math.round(v * 100) + '%';
      el.innerHTML = `<div class="group">${troop(W.faction, f.a, 'gfig')}${f.h ? heroImg(W.faction, 'gfig') : ''}${f.m.map(id => beastImg(id, 'gfig', col(R.ap))).join('')}</div><p><b>${esc(W.name)} attacks ${esc(L.name)}. Stand or withdraw?</b> If you stand: <b>${pc(o.lose)} win</b>, ${pc(o.tie)} draw, and you hold the hex on a draw. Strength ${B.df.strength} with ${n(B.df)} dice against Strength ${B.at.strength} with ${n(B.at)} dice. To withdraw, click a glowing hex: no losses, and ${esc(W.name)} gains no Sigil. If you stand and lose, you gain ${C.standAether} \u00c6.</p><div class="ctl">${btn('stand', 'Stand and fight', 'gold')}</div>`; return;
    }
    if (S.retreat) {
      const R = S.retreat, L = S.P[R.p], f = R.f, goHome = R.opts.includes(L.home), h = S.hex[L.home], over = goHome ? Math.max(0, h.a + f.a - C.maxArmies) : 0;
      if (!me) { el.innerHTML = `<p><b>${esc(L.name)}</b> chooses where to retreat\u2026</p>`; return; }
      el.innerHTML = `<div class="group">${troop(L.faction, f.a, 'gfig')}${f.h ? heroImg(L.faction, 'gfig') : ''}${f.m.map(id => beastImg(id, 'gfig', col(R.p))).join('')}</div><p><b>${esc(L.name)} lost the battle and must retreat.</b> Choose a glowing hex: next to the battle, or any of your castles.${over ? ` Your Homeland has no room for ${over} of these armies.` : ''}</p><div class="ctl">${goHome ? btn('gohome', 'Return home', 'gold') : ''}</div>`; return;
    }
    if (!me) { el.innerHTML = `<p><b>${esc(P.name)}</b> is taking a turn\u2026</p>`; return; }
    if (S.phase === 'setup') msg = `<b>Choose the Nexus where ${esc(P.name)} begins.</b> It becomes your Homeland, with your first castle. No rival Group can enter it in the first ${C.homeTruce} rounds. After that it can be conquered.${C.neutralCentre ? ' The central Nexus stays neutral.' : ''}`;
    else if (U.summon >= 0) { msg = `Choose where <b>${D.MONSTERS[U.summon].name}</b> joins you: any of your Groups, with or without the Hero.`; ctl = btn('cancel', 'Cancel'); }
    else if (e && e.k === 'march') {
      if (U.from < 0) msg = `<b>March up to ${e.n} ${e.n > 1 ? 'hexes' : 'hex'}${e.atk ? ', +' + e.atk + ' Strength' : ''}.</b> Choose the hex your armies march from.`;
      else {
        const h = S.hex[U.from];
        const F = S.P[S.turn].faction, one = (n, on) => `<button data-a="take" data-n="${on ? -n : n}" aria-pressed="${!!on}" aria-label="${n > 1 ? 'Dragon, ' + n + ' armies' : 'Army'}${on ? ' marches' : ' stays'}" title="${n > 1 ? `Dragon: ${n} armies` : '1 army'}">${n > 1 ? dragonImg(F, 'gfig') : armyImg(F, 'gfig')}</button>`, figs = (n, on) => one(C.dragon, on).repeat(Math.floor(n / C.dragon)) + one(1, on).repeat(n % C.dragon);
        const whole = U.f.a === h.a && !!U.f.h === !!h.h && U.f.m.length === h.m.length, pl = n => n + (n === 1 ? ' army' : ' armies');
        msg = `<b>Who marches?</b> Click figures to leave them behind.${h.a >= C.dragon ? ` ${stepper('a', U.f.a, 0, h.a)}` : ''} <span class="group">${figs(U.f.a, 1)}${figs(h.a - U.f.a, 0)}${h.h ? `<button data-a="hero" aria-pressed="${!!U.f.h}" aria-label="Hero" title="${D.FACTIONS[F].hero}">${heroImg(F, 'gfig')}</button>` : ''}${h.m.map(id => `<button data-a="beast" data-id="${id}" aria-pressed="${U.f.m.includes(id)}" aria-label="${D.MONSTERS[id].name}" title="${D.MONSTERS[id].name}">${beastImg(id, 'gfig', col(S.turn))}</button>`).join('')}<button class="chip" data-a="takeall" aria-pressed="${whole}">Whole Group</button></span>
          ${whole ? 'The whole Group marches.' : h.a ? `<b>${U.f.a} of ${pl(h.a)}</b> ${U.f.a === 1 ? 'marches' : 'march'}${h.a - U.f.a ? `, ${h.a - U.f.a} ${h.a - U.f.a > 1 ? 'stay' : 'stays'}` : ''}.` : ''}`;
        if (!E.validForce(S, S.turn, U.from, U.f)) msg += U.f.a || U.f.h ? ' A Monster cannot be left alone.' : ' Take at least one army or your Hero.';
        else if (U.target >= 0) {
          const bonus = (e.atk || 0) - E.stretch(S, S.turn, U.f, E.reach(S, S.turn, U.from, U.f, e.n)[U.target].dist, e.n, U.from);
          const o = E.odds(S, S.turn, U.f, U.target, bonus, U.from), B = E.battleSetup(S, S.turn, U.f, U.target, bonus, U.from), pc = v => v > .99 && v < 1 ? '>99%' : v > 0 && v < .01 ? '<1%' : Math.round(v * 100) + '%';
          const nd = X => X.dice + (X.h ? 1 : 0) + X.m.length;
          if (veiled(U.target)) msg += ` <span class="odds"><b>Hideout: the Group is unknown.</b> You have Strength ${B.at.strength} and ${nd(B.at)} dice.</span>`;
          else msg += ` <span class="odds"><b>${pc(o.win)} win</b>, ${pc(o.tie)} draw. Strength ${B.at.strength} with ${nd(B.at)} dice against Strength ${B.df.strength} with ${nd(B.df)} dice. Expected losses ${o.myLoss.toFixed(1)} and ${o.foeLoss.toFixed(1)}.</span>`;
          ctl = btn('attack', 'Attack', 'gold');
        } else msg += ' Choose a destination.';
        ctl += btn('cancel', 'Back');
      }
      ctl += btn('skip', 'Skip March');
    } else if (e && e.k === 'recruit') {
      const max = Math.min(e.n, e.cost ? Math.floor(P.ae / e.cost) : 9); U.n = Math.min(U.n || max, max);
      msg = `<b>Recruit ${e.cost ? 'at 1 \u00c6 each' : 'for free'}.</b> ${stepper('n', U.n, 1, max)} Choose where they arrive.`; ctl = btn('skip', 'Skip');
    } else if (e && e.k === 'spy') {
      const c = E.spyCost(S, S.turn, e), o = E.spyOptions(S, S.turn), k = spyMode(o), way = (id, t, n) => `<button class="chip" data-a="spyway" data-k="${id}" aria-pressed="${k === id}" ${n ? '' : 'disabled'}>${t}</button>`;
      msg = `<b>Espionage (${c ? c + ' \u00c6' : 'free'}).</b> <span class="force">${way('place', 'Place', o.place.length)}${way('peek', 'Peek', o.peek.length)}${way('move', 'Move', o.from.length)}${way('remove', 'Remove', o.remove.length)}</span> ` + (U.spyFrom >= 0 ? 'Choose the rival hex it moves to.' : k === 'peek' ? 'Choose a secret. You look at all secrets of its Realm, and only you see them.' : k === 'place' ? `Choose a rival hex. On a Nexus the Spy steals ${C.spySteal} \u00c6 each turn; on any Group it costs them ${C.spyDice} army die against you.` : k === 'move' ? 'Choose one of your Spies.' : 'Choose your hex with an enemy Spy.');
      ctl = (U.spyFrom >= 0 ? btn('cancel', 'Back') : '') + btn('skip', 'Skip');
    } else if (e && e.k === 'build') {
      const b = D.BUILDINGS[e.b], l = nextLevel(e.b); msg = `<span class="group">${buildImg(e.b, 'gfig', col(S.turn))}</span><b>${b.nexus ? (l > 1 ? 'Upgrade a Nexus.' : 'Upgrade a Nexus to a Citadel.') : l > 1 ? `Upgrade your ${b.name} to level ${l}.` : `Build a ${b.name}.`}</b> ${b.levels[l - 1]} ${b.nexus ? 'Choose one of your Nexuses.' : l > 1 ? 'Click it on the map.' : 'Choose a glowing hex beside a Nexus you have.'}`; ctl = btn('skip', `Take ${C.noBuild} \u00c6 instead`);
    } else if (e && e.k === 'tunnel') { msg = '<b>The old tunnel.</b> Choose the glowing hex where your whole Group comes out.'; ctl = btn('skip', 'Stay here');
    } else if (e && e.k === 'kill') { msg = `<b>Poison 1 army${e.cost ? ' for ' + e.cost + ' \u00c6' : ''}.</b> Choose a rival hex next to one of yours, or one holding your Spy.`; ctl = btn('skip', 'Skip'); }
    else if (inRite()) { msg = 'The Ascension Rite awaits.'; ctl = btn('riteopen', 'Open the Rite', 'gold'); }
    else {
      const playable = S.plays > 0 && P.hand.length, beast = !S.summoned && D.MONSTERS.some(M => !E.canSummon(S, M.id));
      const tile = U.card && P.hand.find(c => c.u === U.card);
      if (tile) {
        const open = [...new Set(E.openSlots(P).map(i => E.SLOT_TIER[i]))];
        msg = `<span class="orgline">${mark(tile.c)} ${origin(tile.c)}</span>Choose a glowing slot. ` + open.map(k => `<b>L${k + 1}:</b> ${D.describe(D.CARDS[tile.c].tiers[k])}.`)
          .join(' ') + (E.openSlots(P).some(i => E.links(P, i, tile.c)) ? ' <b class="lk">Some slots add a link bonus.</b>' : '');
        ctl = btn('channel', 'Channel for 1 \u00c6') + btn('cancel', 'Back');
      }
      else {
        msg = playable ? `<b>${S.plays} ${S.plays > 1 ? 'actions' : 'action'} left.</b> Choose a hex tile from your hand.` : '<b>No actions left.</b> End your turn' + (beast ? ', or summon a Monster first.' : '.');
        const shop = S.market.some(t => !E.canBuy(S, t.u)); if (E.buys(S) && shop) msg += ` You may buy ${E.buys(S)} Conclave ${E.buys(S) > 1 ? 'tiles' : 'tile'}.`; if (P.deal) msg += ` Your next Conclave tile costs ${P.deal} \u00c6 less.`;
        ctl = (U.undo ? btn('undo', 'Undo') : '') + (shop ? btn('market', 'Buy a tile') : '') + (beast ? btn('primal', 'Summon') : '') + (E.canGrow(S) ? '' : btn('herolv', 'Grow Hero', '', `data-i="${S.turn}"`)) + btn('end', U.warn ? `End with ${S.plays} unused?` : 'End turn', playable ? '' : 'gold');
      }
    }
    el.innerHTML = `<p>${msg}</p><div class="ctl">${ctl}</div>`;
  }

  /* ================= modals ================= */
  function modal(kind, html, opt) {
    U && (U.modal = kind); opt = opt || {};
    modalEl.innerHTML = `<div class="veil" ${opt.lock ? '' : 'data-a="close"'}></div><div class="box ${opt.cls || ''}" role="dialog" aria-modal="true" aria-label="${opt.label || kind}">${opt.lock ? '' : '<button class="x" data-a="close" aria-label="Close">\u00d7</button>'}${html}</div>`;
    modalEl.className = 'on'; const b = $('.box button:not(:disabled)', modalEl); if (b) b.focus({ preventScroll: true });
  }
  function closeModal() { if (U) U.modal = null; modalEl.className = ''; modalEl.innerHTML = ''; }

  function primalModal() {
    const me = human() && !U.curtain;
    modal('primal', `<h2>The Primal</h2><p class="hint">Monsters are rented, and each can serve only one player at a time. Each enters your own Primal Time Track at its own period: the strongest arrive late and soon return. Yours move one period at the end of your turn and one more after a defeat, and leave after Period 5. Some have a pace of their own.</p>
    ${[1, 2, 3].map(t => `<h3>Tier ${['I', 'II', 'III'][t - 1]} <small>needs ${t} Nexus${t > 1 ? 'es' : ''}</small></h3><div class="beasts">${D.MONSTERS.filter(M => M.tier === t).map(M => {
      const why = me ? E.canSummon(S, M.id) : 'Wait for your turn', o = E.renter(S, M.id), k = o < 0 ? -1 : S.P[o].track.find(x => x.m === M.id).at;
      return `<article class="beast ${k >= 0 ? 'out' : ''}" ${k >= 0 ? `style="--c:${col(o)}"` : ''}>${use3() ? beastImg(M.id, 'stat3', k >= 0 ? col(o) : 0) : ''}<div class="bh">${use3() ? '' : A.monster(M.id, 'bi')}<div><b>${M.name}</b><span>${A.ae()} ${E.summonCost(S, M.id)}</span></div></div>
        <div class="faces">${A.dieRow(M.die, 'mon sm', glow(M.id))}</div><p>${M.text}</p><div class="pace" title="${esc(paceText(M))}"><span class="ptrack">${[1, 2, 3, 4, 5].map(q => `<i class="${k >= 0 ? (q === k + 1 ? 'here' : '') : q === M.enter ? 'here' : q < M.enter ? 'off' : ''}"></i>`).join('')}</span><span>${k >= 0 ? `Period ${k + 1}` : `Enters at Period ${M.enter}`}</span>${D.paceOf(M) ? `<span class="ptext"><b>${D.paceOf(M)[0]}:</b> ${D.paceOf(M)[1]}</span>` : ''}</div>${k >= 0 ? `<small>With ${esc(S.P[o].name)}, Period ${k + 1}</small>` : `<button class="btn sm ${why ? '' : 'gold'}" data-a="summon" data-id="${M.id}" ${why ? 'disabled' : ''}>${why || 'Summon'}</button>`}</article>`;
    }).join('')}</div>`).join('')}`, { cls: 'big', label: 'The Primal' });
  }
  function riteModal() {
    if (S.phase === 'pattern') return modal('rite', `<h2>Choose a pattern</h2><p>Your Tower shows ${S.pats.length} patterns. Choose the one that gives you its building. Then you choose your sacrifices.</p><div class="patpick">${S.pats.map(id => { const x = D.PATTERNS.find(y => y.id === id); return `<button class="btn" data-a="pattern" data-id="${id}">${patFig(x.show, E.colours(S.P[S.turn]))}<b>${x.name}</b>${buildImg(x.build, 'house', col(S.turn))}<span>${prizeText(x)}</span></button>`; }).join('')}</div><div class="row end">${btn('mapview', 'Look at the map')}</div>`, { lock: 1, label: 'Choose a pattern' });
    const P = S.P[S.turn], left = E.deckSize(P) - U.sac.length;
    if (S.phase === 'rite') modal('rite', `<h2>Ascension Rite</h2><p><b>You must sacrifice at least 1 tile.</b> Each gives its Sacrifice effect, then leaves your bag forever. The rest are spent, and return to your bag once it is empty. <b>Only a sacrifice opens the Conclave:</b> each one lets you buy 1 tile this turn${P.faction === 'sunspire' ? ', plus 1 extra for Ishara,' : ''} and takes ${C.offering} \u00c6 off the next.</p>
      <div class="cards">${P.tower.map((c, i) => c ? tileHtml(c, { attr: `data-a="sac" data-i="${i}" aria-pressed="${U.sac.includes(i)}"`, cls: 'rite ' + (U.sac.includes(i) ? 'burn' : '') }) : '').join('')}</div>
      <div class="row end"><span class="hint">After the Rite you own ${left} ${left === 1 ? 'tile' : 'tiles'}.${left < 6 ? ` With fewer than 6 you cannot fill the Tower, so you gain up to ${C.renewal} basic tiles when your turn ends.` : ''}</span>${btn('mapview', 'Look at the map')}${btn('riteok', U.sac.length ? `Sacrifice ${U.sac.length}` : 'Choose a tile to sacrifice', U.sac.length ? 'gold' : '', U.sac.length ? '' : 'disabled')}</div>`, { lock: 1, cls: 'big', label: 'Ascension Rite' });
  }
  function marketModal() {
    const me = human() && !U.curtain && !U.busy;
    modal('market', `<h2>The Conclave</h2><p class="hint">${E.buys(S) ? `Your sacrifice opened the Conclave: you may buy ${E.buys(S)} ${E.buys(S) > 1 ? 'tiles' : 'tile'} this turn. They go to your hand.` : 'The Conclave is closed. It opens only when you sacrifice tiles in an Ascension Rite: 1 purchase for each tile, that turn.'} Sigils you spend no longer count towards victory.${S.P[S.turn].deal ? ` <b>The next tile costs ${S.P[S.turn].deal} \u00c6 less.</b>` : ''}</p><div class="shop">${[1, 2, 3].map(R => `<section><h3>${D.RANKS[R]}</h3><div class="cards">${S.market.filter(t => E.rankOf(t) === R).map(t => {
      const why = me ? E.canBuy(S, t.u) : 'Wait for your turn';
      return `<div class="offer">${tileHtml(t, { cls: R === 3 ? 'relic' : '', attr: 'tabindex="-1"' })}<span class="cost">${costHtml(t.c)}</span><button class="btn sm ${why ? '' : 'gold'}" data-a="buy" data-u="${t.u}" ${why ? 'disabled' : ''}>${why || 'Buy'}</button></div>`; }).join('') }</div></section>`).join('')}</div>`, { cls: 'big', label: 'The Conclave' }); fitTiles();
  }
  function battleHtml(b, mine) {
    const side = (X, who) => `<div class="bside" id="side-${who}" style="--c:${col(X.p)}"><h3>${esc(S.P[X.p].name)}</h3><small>${who === 'at' ? 'Attacker' : 'Defender'}</small>
      ${use3() ? '' : `<div class="units"><svg viewBox="-34 -22 68 62">${tokenSvg(X.p, X)}</svg></div>`}${G && G.ok ? '' : `<div class="dice">${X.rolls.map(f => A.die(f, 'roll')).join('')}${X.hrolls.map(f => A.die(f, 'hero roll')).join('')}${X.mrolls.map((f, i) => A.die(f, 'mon roll', glow(X.m[i]))).join('')}</div>`}
      <ul>${X.h ? `<li>${fac(X.p).hero} <b>${X.heroStr}</b></li>` : ''}${X.mods.map(m => `<li>${m[0]} <b>${m[1] > 0 ? '+' : '\u2212'}${Math.abs(m[1])}</b></li>`).join('')}${X.cuts.map(m => `<li>${m[0]} <b>\u2212${m[1]} ${m[1] > 1 ? 'dice' : 'die'}</b></li>`).join('')}<li class="sumr">Strength <b>${X.strength}</b></li><li>Swords <b class="dsum">?</b></li><li class="kill">Skulls <b class="ksum">?</b></li></ul>
      <div class="total"></div><p class="loss">&nbsp;</p></div>`;
    const T = E.terrain(S, b.hex);
    return `<h2>Battle in ${T.name}</h2><p class="hint">${T.text}</p>${use3() ? '<canvas id="duel" aria-hidden="true"></canvas>' : ''}${G && G.ok ? '<canvas id="tray" aria-hidden="true"></canvas>' : ''}
      <div class="versus">${side(b.at, 'at')}${side(b.df, 'df')}</div><p class="verdict" aria-live="polite">${mine ? 'Your dice are ready' : esc(S.P[b.at.p].name) + ' attacks'}</p><p class="hint" id="bnote">${mine ? (G && G.ok ? 'Click a die to roll it, or roll them all. Each sword adds 1 to Strength, each skull kills 1 enemy army.' : 'Each sword adds 1 to Strength, each skull kills 1 enemy army.') : '&nbsp;'}</p><div class="row mid" id="bgo">${mine ? btn('roll', 'Roll the dice', 'gold') : ''}</div>`;
  }
  let battleDone = null, rollNow = null;
  // the attacker decides when the dice fly; the defender's dice answer, then the result shows
  async function showBattle(b) {
    const id = gameId, mine = !S.P[b.at.p].ai, seen = mine || !S.P[b.df.p].ai, gone = () => id !== gameId;
    cue('clash'); cue('shake'); modal('battle', battleHtml(b, mine), { lock: 1, cls: 'battle', label: 'Battle' });
    const kind = S.terr[b.hex], duel = $('#duel') && G.duel($('#duel'), Object.assign({ kind }, b), facOf);
    const got = { at: [], df: [] }, faces = k => b[k].rolls.concat(b[k].hrolls, b[k].mrolls), sum = (k, w) => got[k].reduce((t, i) => t + w(faces(k)[i]), 0);
    const tally = k => { const X = b[k], el = $('#side-' + k); if (!el) return; const all = got[k].length === faces(k).length; const some = got[k].length || all; $('.dsum', el).textContent = some ? '+' + sum(k, D.hits) : '?'; $('.ksum', el).textContent = some ? sum(k, D.deaths) : '?'; $('.total', el).textContent = X.strength + sum(k, D.hits) + (all ? '' : '+'); };
    tally('at'); tally('df');
    const dice = k => b[k].rolls.map(f => ({ face: f, all: b[k].die === 'void' ? D.VOID_DIE : D.BATTLE_DIE, kind: 'bone' })).concat(b[k].hrolls.map(f => ({ face: f, all: b[k].hdie, kind: 'hero', color: col(b[k].p) })), b[k].m.map((m, i) => ({ face: b[k].mrolls[i], all: D.MONSTERS[m].die, kind: 'beast', color: D.AURA[m] })));
    const wait = {}, done = { at: new Promise(r => { wait.at = r; }), df: new Promise(r => { wait.df = r; }) };
    const tray = $('#tray') && SEPH.dice3d.tray($('#tray'), { at: { dice: dice('at'), color: col(b.at.p) }, df: { dice: dice('df'), color: col(b.df.p) } }, { speed: speed(), hot: mine ? 'at' : '', onLand: (k, i) => { got[k].push(i); tally(k); }, onSide: k => wait[k](), onPick: () => { const v = $('.verdict'); if (v) v.textContent = 'The dice are cast\u2026'; } });
    const throwDice = k => { cue('roll'); if (tray) return tray.rollAll(k); setTimeout(() => { if (gone()) return; document.querySelectorAll(`#side-${k} .die`).forEach(e => e.classList.remove('roll')); got[k] = faces(k).map((_, i) => i); tally(k); wait[k](); }, calm ? 60 : 700 / speed()); };
    rollNow = () => { rollNow = null; const go = $('#bgo'); if (go) go.innerHTML = ''; $('.verdict').textContent = 'The dice are cast\u2026'; throwDice('at'); };
    if (!mine) sleep(800 / speed()).then(() => { if (!gone() && rollNow) rollNow(); });
    await done.at; rollNow = null; if (gone()) return; const go = $('#bgo'); if (go) go.innerHTML = '';
    await sleep(calm ? 0 : 250 / speed()); if (gone()) return; throwDice('df'); await done.df; await sleep(calm ? 0 : 350 / speed()); if (gone()) return;
    for (const k of ['at', 'df']) { const el = $('#side-' + k), n = b[k].loss; if (b.result === k) el.classList.add('won'); $('.loss', el).textContent = n ? `Loses ${n} ${n > 1 ? 'armies' : 'army'}${Math.floor(b[k].a / C.dragon) > Math.floor((b[k].a - n) / C.dragon) && b[k].a > n ? '. A Dragon breaks up' : ''}` : 'No losses'; $('.total', el).textContent = b[k].total; }
    $('.verdict').textContent = b.wiped === 'both' ? 'Both Groups are destroyed.' : b.result === 'tie' ? 'A draw. The defender holds.' : (b.wiped ? `The Group of ${S.P[b[b.wiped].p].name} is destroyed. ` : '') + `${S.P[b[b.result].p].name} ${b.result === 'at' ? 'takes the hex' : 'holds the hex'}${b.sig ? `, +${b.sig} Sigil${b.sig > 1 ? 's' : ''}` : ''}`;
    if (b.at.loss || b.df.loss) cue('hurt');
    $('#bnote').textContent = b.notes.join('. '); $('#bgo').innerHTML = btn('battleok', 'Continue', 'gold'); if (seen) $('#bgo button').focus({ preventScroll: true }); if (duel) duel.finish();
    await Promise.race([new Promise(r => { battleDone = r; }), seen ? new Promise(() => {}) : sleep(2200 / speed())]);
    battleDone = null; if (!gone()) closeModal();
  }
  function resultModal() {
    cue('spell'); cue('sigil');
    const w = S.winner;
    modal('result', `<div class="win" style="--c:${col(w)}">${heroImg(S.P[w].faction, 'huge')}<h2>${fac(w).hero} ascends</h2><p>${S.why === 'nexus' ? `The ${fac(w).name} held ${S.throne} Nexuses and claims the Thrones.` : `The ${fac(w).name} gathered ${S.P[w].sig} Sigils of Ascension.`}</p>
      <table><tr><th>Hero</th><th>Sigils</th><th>Nexuses</th><th>Battles won</th><th>Rites</th><th>Summons</th></tr>${S.P.map((P, i) => `<tr><td style="color:${col(i)}">${esc(P.name)}</td><td>${P.sig}</td><td>${E.nexuses(S, i)}</td><td>${P.stats.won}</td><td>${P.stats.rites}</td><td>${P.stats.summons}</td></tr>`).join('')}</table>
      <div class="row mid">${btn('close', 'View the board')}${btn('title', 'New game', 'gold')}</div></div>`, { cls: 'mid', label: 'Result' });
  }
  function guideModal(k) { modal('guide', SEPH.guide.page(k, { mark, pics: [[A.ae(), 'Aether'], [swordIc, 'Strength'], [nexusIc, 'each Nexus you hold'], [hexIc, 'at any hex you hold'], [A.sigil(), 'Sigil'], [`<span class="pic" style="color:#ffd76a">${actIc}</span>`, '+1 Action'], [`<span class="pic" style="color:#8fdcff">${drawIc}</span>`, '+1 Draw']], fig: x => patFig(x.show), house: b => buildImg(b, 'house', S ? col(S.turn) : D.FACTIONS.covenant.color), prize: prizeText }), { cls: 'mid rules', label: 'How to play' }); }
  // a Hero grows for Sigils
  const FACE = { 2: '2 swords', 3: '3 swords', HD: '1 sword and 1 skull', DD: '2 skulls' };
  function growModal(i) {
    const P = S.P[i], K = fac(i), l = E.heroLevel(P), mine = human() && !U.curtain && !U.busy && i === S.turn && E.actor(S) === i, why = l >= C.heroMax ? '' : mine ? E.canGrow(S) : 'Only on your own turn', old = E.heroDie(P)[E.weakest(P)], c = C.growCost[l + 1];
    modal('grow', `<div class="growbox" style="--c:${col(i)}">${heroImg(P.faction, 'stat3')}<div><h2>${K.hero}, level ${l}</h2>${heroCard(P.faction, 1, P).replace(/<button.*?<\/button>/, '')}</div></div>
      ${l >= C.heroMax ? '<p>This Hero has reached the highest level.</p>' : `<h3>Level ${l + 1} costs ${c} ${c > 1 ? 'Sigils' : 'Sigil'} ${A.sigil()}</h3><p>${K.hero} gains <b>+${C.growStrength} Strength</b> and one new die face. It replaces the weakest face: ${A.die(old, 'hero xs')}</p><p class="hint">Sigils you pay no longer count for victory. Growing uses no action.</p>
      <div class="col">${C.growFaces[l + 1].map(f => `<button class="btn ${why ? '' : 'gold'} gface" data-a="grow" data-k="${f}" ${why ? 'disabled' : ''}>${A.die(f, 'hero xs')} ${FACE[f]}</button>`).join('')}</div>${why ? `<p class="hint">${why}.</p>` : ''}`}`, { cls: 'small', label: 'Hero level' });
  }
  // the Catalog: every piece of the game
  const pic3 = (n, c) => use3() ? G.img(n, c, 'cpic', '') : '';
  const catalogModal = k => { modal('catalog', SEPH.catalog.page(k, { mark, rich, lvl, heroCard, fig: pic3, hero: f => heroImg(f, 'cpic'), beast: id => beastImg(id, 'cpic', D.AURA[id]), army: f => armyImg(f, 'cpic'), dragon: f => dragonImg(f, 'cpic'), pattern: x => patFig(x.show), sigilsAt, building: b => buildImg(b, 'cpic', S ? col(S.turn) : D.FACTIONS.covenant.color),
    token: t => pic3('tok_' + t, '#ffffff') || `<svg viewBox="-17 -17 34 35" class="cpic" aria-hidden="true">${secretSvg(t === 'hidden' ? '?' : t)}</svg>`, terrain: t => `<svg viewBox="-20 -22 40 44" class="cpic" aria-hidden="true"><path d="M0-20 17.300-10V10L0 20-17.300 10V-10Z" fill="${TERCOL[t]}" stroke="#e9c763" stroke-width="1.500"/></svg>` }), { cls: 'big rules', label: 'Catalog' }); modalEl.querySelector('.box').scrollTop = 0; };
  const TERCOL = { ember: '#5a2418', frost: '#dcecf5', verdant: '#5fae3c', desert: '#e0c27a', mire: '#5c6b35', stone: '#a9a39a', void: '#4b2a91' };

  // the guided first game: one tip at a time, each shown once. TIPS holds the ones already seen, or nothing when tips are off
  const TIPSKEY = 'sephturica.tips'; let tipNow = null;
  const tipsSeen = () => { try { return JSON.parse(store.get(TIPSKEY)); } catch (e) { return null; } };
  const tipSeen = id => { const L = tipsSeen(); if (L && !L.includes(id)) store.set(TIPSKEY, JSON.stringify(L.concat(id))); };
  function renderTip(me) {
    const el = $('#coach'), L = tipsSeen(); if (!el) return;
    const home = innerWidth > 1080 ? $('#left') : $('footer'); if (el.parentNode !== home) home.prepend(el);      // beside the map, or above the hand on a phone
    if (U.busy) { el.hidden = true; return; }
    let T = L && me && S.winner < 0 ? SEPH.guide.tip(S, U, L) : null;
    if (tipNow && (!T || T.id !== tipNow)) { if (L && me) tipSeen(tipNow); tipNow = null; if (T) T = SEPH.guide.tip(S, U, tipsSeen()); }      // the moment has passed
    el.hidden = !T; if (!T) return; tipNow = T.id;
    el.innerHTML = `${T.html}<div class="row">${btn('tipok', 'Got it', 'sm')}<button class="linkbtn" data-a="tipoff">Turn off tips</button></div>`;
  }
  // a short game against an easy computer rival, with tips
  function learn() {
    store.set(TIPSKEY, '[]'); tipNow = null; closeModal();
    S = E.newGame({ players: [{ faction: 'legion', ai: null, name: D.FACTIONS.legion.hero }, { faction: 'pact', ai: 'novice', name: D.FACTIONS.pact.hero }], target: C.targets.skirmish, seed: (Math.random() * 2 ** 31) | 0 });
    begin();
  }
  const soundModal = () => { const v = SEPH.sound.vol, row = (k, t) => `<label class="vol"><span>${t}</span><input type="range" min="0" max="100" step="5" value="${v[k]}" data-vol="${k}"><output>${v[k] ? v[k] + '%' : 'Off'}</output></label>`;
    modal('sound', `<h2>Music and sounds</h2>${row('music', 'Music')}${row('fx', 'Sounds')}<div class="nowp"><span>Now playing<b>${SEPH.sound.name()}</b></span>${btn('nexttrack', 'Next piece', 'sm')}</div><p class="hint">Quiet music on the map, war drums in battle. Music by Joth, Ruhinre, HaelDB and William Hector. Sounds by Kenney and rubberduck. All public domain.</p><div class="row end">${btn('close', 'Done', 'gold')}</div>`, { cls: 'small', label: 'Music and sounds' }); };
  const menuModal = () => modal('menu', `<h2>Menu</h2><p>Your game saves itself on this device.</p><div class="col">${btn('close', 'Return to the game', 'gold')}${btn('guide', 'How to play')}${btn('catalog', 'Catalog')}${G && G.ok ? btn('flat', use3() ? 'Switch to the flat map' : 'Switch to the 3D board') : ''}${btn('title', 'Leave to title screen')}</div>`, { cls: 'small', label: 'Menu' });

  /* ================= acting and animation ================= */
  function toast(html, p) {
    const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = html; if (p >= 0) t.style.setProperty('--c', col(p));
    $('#toasts').append(t); setTimeout(() => t.remove(), 2600 / speed());
    while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove();
  }
  const cue = k => SEPH.sound.play(k);
  // which sound belongs to which event
  const CUE = { grow: 'sigil', threat: 'clash', withdraw: 'march', dragon: 'roar', build: 'castle', shrine: 'coins', move: 'march', tunnel: 'spell', settle: 'settle', sigil: 'sigil', siphon: 'spy', realm: 'coins', play: 'tile', draw: 'draw', recruit: 'recruit', rally: 'recruit', exile: 'hurt', summon: 'roar', rite: 'fire', pattern: 'spell', castle: 'castle', kill: 'hurt', buy: 'coins', renew: 'renew', retreat: 'march' };
  // what the Group found. The player who found it reads a card; a rival's find is a short message
  let secretDone = null;
  const foundHtml = e => { const X = D.SECRETS[e.id], F = e.fight, dice = (a, c) => a.map(f => A.die(f, 'sm' + (c || ''))).join(''), K = F && fac(e.p);
    return `<div class="found">${use3() ? G.img('tok_' + e.id, '#ffffff', 'bigsecret') : `<svg viewBox="-17 -17 34 35" class="bigsecret" aria-hidden="true">${secretSvg(e.id)}</svg>`}<h2>${X.name}</h2><p class="glead">${e.text}</p>
      ${F ? `<table class="gtable"><tr><th></th><th>Your Group</th><th>Wild beast</th></tr><tr><td>Strength</td><td>${F.str}</td><td>${C.beastStrength}</td></tr><tr><td>Dice</td><td><span class="faces">${dice(F.rolls)}${dice(F.hero)}${F.mon.map(x => A.die(x[1], 'sm')).join('') || ''}${F.rolls.length + F.hero.length + F.mon.length ? '' : 'None'}</span></td><td><span class="faces">${dice(F.foe)}</span></td></tr><tr><td>Total</td><td><b>${F.total}</b></td><td><b>${F.foeTotal}</b></td></tr></table><p class="hint">Only swords count here. A draw is enough for you.</p>` : ''}
      <div class="row mid">${btn('secretok', 'Continue', 'gold')}</div></div>`; };
  async function showSecret(e, auto) {
    const id = gameId; render(); cue(e.id === 'beast' ? 'roar' : e.id === 'treasure' ? 'coins' : e.id === 'soldiers' ? 'recruit' : 'spell');
    if (auto) { toast(`<b>${esc(S.P[e.p].name)}</b> finds ${D.SECRETS[e.id].name}. ${e.text.replace(/^Choose.*/, '')}`, e.p); await sleep(calm ? 0 : 700 / speed()); return; }
    modal('secret', foundHtml(e), { cls: 'small', lock: true, label: D.SECRETS[e.id].name });
    await new Promise(done => { secretDone = done; }); secretDone = null; if (id === gameId) closeModal();
  }
  async function animate(ev) {
    const id = gameId; if (view3) view3.mark({});
    for (const e of ev) {
      if (id !== gameId) return;
      const N = e.p >= 0 && S.P[e.p], auto = N && N.ai; if (CUE[e.k]) cue(CUE[e.k]); else if (e.k === 'ae' && !auto) cue('aether'); else if (e.k === 'turn' && human()) cue('turn');
      if (e.k === 'move' && view3) {
        const fight = ev.some(x => x.k === 'battle'); U.hold = fight;
        await view3.move(e.path, e.f, e.p, calm ? 1 : 320 / speed() * (e.path.length - 1), fight); if (id !== gameId) return; if (!fight) render();
      } else if (e.k === 'move' && !calm) {
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = tokenSvg(e.p, e.f); $('#fx').append(g);
        const src = $(`#live [data-hex="${e.path[0]}"] .tok`); if (src) src.style.opacity = .35;
        const step = 260 / speed(), P0 = e.path.map(i => A.pos[i]), t0 = performance.now(), total = step * (P0.length - 1);
        await new Promise(res => { const end = setTimeout(res, total + 400); (function fr() {
          const k = Math.min(1, (performance.now() - t0) / total) * (P0.length - 1), a = Math.min(P0.length - 2, Math.floor(k)), u = k - a;
          g.setAttribute('transform', `translate(${P0[a].x + (P0[a + 1].x - P0[a].x) * u} ${P0[a].y + (P0[a + 1].y - P0[a].y) * u + 9 - Math.sin(u * Math.PI) * 9})`);
          if (k < P0.length - 1) requestAnimationFrame(fr); else { clearTimeout(end); res(); }
        })(); });
        g.remove(); if (id !== gameId) return; if (!ev.some(x => x.k === 'battle')) render();
      }
      if (e.k === 'secret') { await showSecret(e, auto); if (id !== gameId) return; }
      if (e.k === 'tunnel') { render(); toast(`<b>${esc(N.name)}</b> comes out of the tunnel in ${E.terrain(S, e.hex).name}`, e.p); }
      if ((e.k === 'surge' || e.k === 'draw') && !auto) toast(e.k === 'surge' ? `<b>+${e.n} Action</b> now: play another tile this turn` : `<b>+${e.n} Draw</b> now: a new tile is in your hand`, e.p);
      if (e.k === 'peek') { render(); toast(auto || humans() > 1 ? `<b>${esc(N.name)}</b> peeks at the secrets of ${realmName(e.realm)}` : `You see: ${e.at.map(i => D.SECRETS[S.tok[i].k].name).join(' and ')}`, e.p); }
      if (e.k === 'battle') { SEPH.sound.battle(true); try { await showBattle(e.b); } finally { SEPH.sound.battle(false); } if (id !== gameId) return; U.hold = false; render(); }
      if (e.k === 'retreat') { if (view3 && !calm && !ev.some(x => x.k === 'battle')) { await view3.move([e.from, e.to], e.f, e.p, 450 / speed(), false); if (id !== gameId) return; render(); } toast(`<b>${esc(N.name)}</b> ${e.to === N.home ? 'returns home' : 'retreats to ' + E.terrain(S, e.to).name}`, e.p); }
      if (e.k === 'sigil') toast(`${A.sigil()} <b>${esc(N.name)}</b> gains ${e.n} Sigil${e.n > 1 ? 's' : ''}`, e.p);
      if (e.k === 'settle') { toast(`<b>${esc(N.name)}</b> settles in ${E.terrain(S, e.hex).name}`, e.p); render(); if (auto) await sleep(calm ? 0 : 500 / speed()); if (id !== gameId) return; }
      if (e.k === 'realm') toast(`<b>${esc(N.name)}</b> gains ${e.n} \u00c6 from ruled Realms`, e.p);
      if (e.k === 'threat') { render(); toast(`<b>${esc(N.name)}</b> attacks in ${E.terrain(S, e.hex).name}`, e.p); }
      if (e.k === 'grow') { render(); toast(`<b>${esc(N.name)}</b> grows to level ${e.lvl}: +${C.growStrength} Strength and a new die face`, e.p); }
      if (e.k === 'withdraw') { if (view3 && !calm) { await view3.move([e.from, e.to], e.f, e.p, 450 / speed(), false); if (id !== gameId) return; } toast(`<b>${esc(N.name)}</b> withdraws to ${E.terrain(S, e.to).name}. No Sigil is gained`, e.p); }
      if (e.k === 'build') { render(); toast(`<b>${esc(N.name)}</b> ${e.lvl > 1 ? `upgrades the ${D.BUILDINGS[e.b].name} to level ${e.lvl}` : 'builds a ' + D.BUILDINGS[e.b].name} in ${E.terrain(S, e.hex).name}${e.sig ? `, +${e.sig} Sigil${e.sig > 1 ? 's' : ''}` : ''}`, e.p); }
      if (e.k === 'dragon' && !ev.some(x => x.k === 'battle')) { if (!U.hold) render(); toast(`${dragonImg(N.faction, 'ic')} <b>${esc(N.name)}</b>: ${C.dragon} armies become a Dragon`, e.p); }
      if (e.k === 'shrine') toast(`Shrines give <b>${esc(N.name)}</b> ${e.n} \u00c6`, e.p);
      if (e.k === 'siphon') toast(`${A.spy('ic')} Spies of <b>${esc(N.name)}</b> steal ${e.n} \u00c6`, e.p);
      if (e.k === 'ae' && !auto) toast(`${A.ae()} +${e.n} \u00c6`, e.p);
      if (e.k === 'link') toast(`${A.suit(e.suit)} <b>Link:</b> ${D.linkText(e.suit, e.n)}`, e.p);
      if (e.k === 'fizzle' && !auto) toast(({ recruit: 'No Aether or room to recruit', spy: 'No Aether or target for the Spy action', kill: 'No army in reach to poison' })[e.step], e.p);
      if (e.k === 'play' && auto) toast(`<b>${esc(N.name)}</b> plays ${D.CARDS[e.c].name} (L${E.SLOT_TIER[e.slot] + 1})`, e.p);
      if (e.k === 'summon') toast(`${beastImg(e.id, 'ic', col(e.p))} <b>${D.MONSTERS[e.id].name}</b> joins ${esc(N.name)}`, e.p);
      if (e.k === 'rite' && auto) toast(`<b>${esc(N.name)}</b> performs an Ascension Rite`, e.p);
      if (e.k === 'renew') toast(`<b>${esc(N.name)}</b> is renewed: gains ${e.text}`, e.p);
      if (e.k === 'castle') toast(`<b>${esc(N.name)}</b> ${esc(e.text)}`, e.p);
      if (e.k === 'exile') toast(`<b>${esc(N.name)}</b> ${e.hero ? 'has nowhere to retreat. The Hero leaves the map' : 'has nowhere to retreat. The Group is lost'}`, e.p);
      if (e.k === 'rally') toast(`<b>${esc(N.name)}</b> ${e.back ? 'returns to the map' : 'rallies'}${e.n ? ` with ${e.n} ${e.n > 1 ? 'armies' : 'army'}` : ''}`, e.p);
      if (e.k === 'pattern') toast(`${sign(e.id)} <b>${esc(N.name)}</b> completes ${D.PATTERNS.find(x => x.id === e.id).name}: ${e.text}`, e.p);
      if (e.k === 'kill') toast(`<b>${esc(N.name)}</b> ${e.miss ? 'poisons a Hideout, but no army was there' : 'poisons an army'}`, e.p);
      if (e.k === 'buy') toast(`<b>${esc(N.name)}</b> buys ${D.CARDS[e.c].name}`, e.p);
    }
  }
  async function act(a) {
    const before = JSON.stringify(Object.assign({}, S, { ev: [] })), turn = S.turn, id = gameId;
    const err = E.act(S, a);
    if (err) { toast(esc(err)); return false; }
    const ev = S.ev; S.ev = []; if (a.t === 'spy') cue('spy'); else if (a.t === 'channel') cue('tile');
    const undo = U.undo; U = fresh(); U.busy = true; U.undo = undo;
    if (a.t === 'play' || a.t === 'channel' || a.t === 'summon') U.undo = before;
    // information was revealed or fixed, so there is no going back past this point
    if (ev.some(x => x.k === 'threat' || x.k === 'battle' || x.k === 'secret' || x.k === 'peek' || x.k === 'retreat' || x.k === 'buy' || x.k === 'settle' || x.k === 'rite' || x.k === 'turn' || x.k === 'draw')) U.undo = null;
    save();
    await animate(ev); if (id !== gameId) return false;
    U.busy = false;
    if (turn !== S.turn) U.curtain = human() && humans() > 1;
    render();
    if (S.winner >= 0) { save(); await sleep(400); if (id === gameId) resultModal(); }
    else if (human() && !U.curtain && !S.pending.length && !S.retreat && !S.defend) {
      if (a.t === 'rite') offering = true; if (inRite()) riteModal();
      else if (offering) { offering = false; if (S.market.some(t => !E.canBuy(S, t.u))) marketModal(); }      // after a Rite the Conclave opens
    } else if (a.t === 'rite') offering = human(); else if (a.t === 'end') offering = false;
    return true;
  }
  async function loop() {
    const id = gameId;
    while (id === gameId && S && S.winner < 0 && S.P[E.actor(S)].ai) {
      await sleep(650 / speed()); if (id !== gameId) return;
      while (U.modal && id === gameId) await sleep(200);      // wait while the player reads something
      if (id !== gameId || !S) return;
      const ok = await act(AI.next(S, S.P[E.actor(S)].ai));
      if (!ok && id === gameId && S.winner < 0) await act(S.defend ? { t: 'stand' } : S.retreat ? { t: 'retreat', hex: S.retreat.opts[0] } : S.pending.length ? { t: 'skip' } : S.phase === 'pattern' ? { t: 'pattern', id: S.pats[0] } : S.phase === 'rite' ? { t: 'rite', sac: [S.P[S.turn].tower.findIndex(Boolean)] } : { t: 'end' });
    }
    if (id === gameId && S && human() && !U.curtain && inRite() && !S.pending.length) riteModal();
  }
  async function doAct(a) { const id = gameId, ok = await act(a); if (id === gameId && ok) loop(); }

  function pickHex(i) {
    if (!human() || U.busy || U.curtain) return;
    const p = S.turn, e = S.pending[0], h = S.hex[i];
    if (S.phase === 'setup') { if (E.settleSpots(S).includes(i)) doAct({ t: 'settle', hex: i }); return; }
    if (S.defend) { if (S.defend.opts.includes(i)) doAct({ t: 'withdraw', hex: i }); return; }
    if (S.retreat) { if (S.retreat.opts.includes(i)) doAct({ t: 'retreat', hex: i }); return; }
    if (U.summon >= 0) { if (E.summonSpots(S, p).includes(i)) doAct({ t: 'summon', id: U.summon, hex: i }); return; }
    if (!e) return;
    if (e.k === 'march') {
      if (U.from >= 0 && i !== U.from && E.validForce(S, p, U.from, U.f)) {
        const r = E.reach(S, p, U.from, U.f, e.n)[i];
        if (r && r.fight) { U.target = i; return render(); }
        if (r) return doAct({ t: 'march', from: U.from, to: i, a: U.f.a, h: U.f.h, m: U.f.m });
      }
      if (i === U.from) { U.from = -1; U.target = -1; } else if (h.o === p) { U.from = i; U.target = -1; U.f = { a: h.a, h: h.h, m: h.m.slice() }; }
      render();
    } else if (e.k === 'recruit') { if (E.recruitSpots(S, p, e).includes(i)) doAct({ t: 'recruit', hex: i, n: U.n }); }
    else if (e.k === 'build') { if (E.buildSpots(S, p, e.b).includes(i)) doAct({ t: 'build', hex: i }); }
    else if (e.k === 'tunnel') { if (E.tunnelSpots(S, e.from).includes(i)) doAct({ t: 'tunnel', to: i }); }
    else if (e.k === 'kill') { if (E.killTargets(S, p).includes(i)) doAct({ t: 'kill', hex: i }); }
    else if (e.k === 'spy') {
      const o = E.spyOptions(S, p);
      if (U.spyFrom >= 0) { if (o.to.includes(i)) doAct({ t: 'spy', op: 'move', from: U.spyFrom, to: i }); else { U.spyFrom = -1; render(); } }
      else if (spyMode(o) === 'place') { if (o.place.includes(i)) doAct({ t: 'spy', op: 'place', to: i }); }
      else if (spyMode(o) === 'peek') { if (o.peek.includes(i)) doAct({ t: 'spy', op: 'peek', to: i }); }
      else if (spyMode(o) === 'remove') { if (o.remove.includes(i)) doAct({ t: 'spy', op: 'remove', to: i }); }
      else if (o.from.includes(i)) { U.spyFrom = i; render(); }
    }
  }

  const jump = q => { if (innerWidth <= 1080) $(q).scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }); };   // small screens stack the panels
  const locked = { card: 1, slot: 1, channel: 1, end: 1, undo: 1, skip: 1, attack: 1, summon: 1, sac: 1, riteok: 1, pattern: 1, buy: 1, spyway: 1, cancel: 1, inc: 1, dec: 1, hero: 1, beast: 1, riteopen: 1, take: 1, takeall: 1, gohome: 1 };
  function click(b) {
    const a = b.dataset.a, d = b.dataset;
    if (locked[a] && (!human() || U.busy || U.curtain)) return;
    const refit = () => { U.target = U.target >= 0 && E.validForce(S, S.turn, U.from, U.f) && E.reach(S, S.turn, U.from, U.f, S.pending[0].n)[U.target] ? U.target : -1; render(); };
    switch (a) {
      case 'start': return start();
      case 'resume': try { S = JSON.parse(store.get(SAVE)); begin(); } catch (e) { store.set(SAVE, null); setup.view = 'home'; title(); } return;
      case 'len': setup.len = d.k; return title();
      case 'faction': return heroModal(+d.i);
      case 'pickhero': { const s = setup.seats[d.i], o = setup.seats.find(x => x.faction === d.f); if (o) o.faction = s.faction; s.faction = d.f; return title(); }
      case 'secretok': if (secretDone) secretDone(); return;
      case 'stand': return doAct({ t: 'stand' });
      case 'herolv': return growModal(+d.i);
      case 'grow': closeModal(); return doAct({ t: 'grow', face: isNaN(d.k) ? d.k : +d.k });
      case 'gohome': return doAct({ t: 'retreat', hex: S.P[S.retreat.p].home });
      case 'take': U.f.a = Math.max(0, Math.min(S.hex[U.from].a, U.f.a + +d.n)); return refit();
      case 'takeall': { const h = S.hex[U.from]; U.f = { a: h.a, h: h.h, m: h.m.slice() }; return refit(); }
      case 'title': setup.view = 'home'; return title();
      case 'newgame': setup.view = 'new'; return title();
      case 'flat': if (U.modal && U.modal !== 'menu') return;      // never during a battle or another open window
        store.set('sephturica.flat', use3() ? '1' : null); closeModal(); frame(); return render();
      case 'zin': return view3.zoom(1.35);
      case 'zout': return view3.zoom(1 / 1.35);
      case 'zfit': return view3.reset();
      case 'guide': return guideModal('start');
      case 'gpage': return guideModal(d.k);
      case 'catalog': return catalogModal('heroes');
      case 'cpage': return catalogModal(d.k);
      case 'learn': return learn();
      case 'tipok': tipSeen(tipNow); tipNow = null; return renderTip(human() && !U.curtain);
      case 'tipoff': store.set(TIPSKEY, null); tipNow = null; return renderTip(false);
      case 'nexttrack': SEPH.sound.next(); return soundModal();
      case 'menu': return menuModal();
      case 'sound': return soundModal();
      case 'primal': return primalModal();
      case 'mon': return primalModal();
      case 'result': return resultModal();
      case 'speed': store.set('sephturica.speed', ({ 1: 2, 2: 0.6, 0.6: 1 })[speed()]); return render();
      case 'close': { const was = U && U.modal; closeModal(); if (was && S && human() && !U.curtain && !U.busy && !S.pending.length && inRite()) riteModal(); return; }
      case 'mapview': return closeModal();
      case 'market': return marketModal();
      case 'buy': closeModal(); return doAct({ t: 'buy', u: +d.u });
      case 'spyway': U.spy = d.k; U.spyFrom = -1; return render();
      case 'riteopen': return riteModal();
      case 'roll': if (rollNow) rollNow(); return;
      case 'battleok': if (battleDone) battleDone(); return;
      case 'peek': return modal('peek', `<div class="cards one">${tileHtml({ c: d.c }, { full: 1 })}</div><p class="orgline">${mark(d.c)} ${origin(d.c)}</p>`, { cls: 'small', label: 'Hex tile' });
      case 'ready': U.curtain = false; render(); return loop();
      case 'card': if (S.phase !== 'main' || S.pending.length || S.plays < 1 || U.summon >= 0) return; U.card = U.card === +d.u ? 0 : +d.u; U.warn = false; render(); if (U.card) jump('#tower'); return;
      case 'channel': return doAct({ t: 'channel', u: U.card });
      case 'bag': return bagModal();
      case 'slot': jump('#map'); return doAct({ t: 'play', u: U.card, slot: +d.i });
      case 'cancel': U.card = 0; U.from = -1; U.target = -1; U.spyFrom = -1; U.summon = -1; return render();
      case 'skip': return doAct({ t: 'skip' });
      case 'undo': if (U.undo) { const l = U.undo; S = JSON.parse(l); U = null; U = fresh(); save(); render(); } return;
      case 'end': if (S.plays > 0 && S.P[S.turn].hand.length && !U.warn) { U.warn = true; return render(); } return doAct({ t: 'end' });
      case 'attack': return doAct({ t: 'march', from: U.from, to: U.target, a: U.f.a, h: U.f.h, m: U.f.m });
      case 'inc': case 'dec': if (d.k === 'a') { U.f.a += a === 'inc' ? 1 : -1; return refit(); } U.n += a === 'inc' ? 1 : -1; return render();
      case 'hero': U.f.h = U.f.h ? 0 : 1; return refit();
      case 'beast': { const id = +d.id; U.f.m = U.f.m.includes(id) ? U.f.m.filter(x => x !== id) : U.f.m.concat(id); return refit(); }
      case 'summon': closeModal(); jump('#map'); U.summon = +d.id; U.card = 0; return render();
      case 'sac': { const i = +d.i; U.sac = U.sac.includes(i) ? U.sac.filter(x => x !== i) : U.sac.concat(i); return riteModal(); }
      case 'pattern': closeModal(); return doAct({ t: 'pattern', id: d.id });
      case 'riteok': { const sac = U.sac; closeModal(); return doAct({ t: 'rite', sac }); }
    }
  }
  // drag turns the 3D board, right-drag slides it, the wheel zooms
  let drag = null, dragged = false;
  document.addEventListener('pointerdown', ev => { dragged = false; if (view3 && ev.target.closest('main') && !ev.target.closest('button')) drag = { x: ev.clientX, y: ev.clientY, b: ev.button, t: ev.pointerType }; });
  document.addEventListener('pointermove', ev => {
    if (!drag || !view3) return; const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y; if (!dragged && Math.hypot(dx, dy) < 6) return;
    dragged = true; drag.x = ev.clientX; drag.y = ev.clientY; if (drag.b === 2 || ev.shiftKey) view3.pan(dx, dy); else view3.turn(dx, drag.t === 'touch' ? 0 : dy);
  });
  for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, () => { drag = null; });
  window.addEventListener('resize', () => { if (S) fitTiles(); });
  document.addEventListener('contextmenu', ev => { if (view3 && ev.target.closest('main')) ev.preventDefault(); });
  document.addEventListener('wheel', ev => { if (!view3 || !ev.target.closest('main')) return; ev.preventDefault(); const b = $('#gl').getBoundingClientRect(); view3.zoom(Math.exp(-ev.deltaY * .0014), ev.clientX - b.left, ev.clientY - b.top); }, { passive: false });
  document.addEventListener('click', ev => {
    if (dragged) { dragged = false; if (ev.target.closest('main')) return; }
    const b = ev.target.closest('[data-a]'); if (b) return click(b);
    const h = ev.target.closest('[data-hex]'); if (h) pickHex(+h.dataset.hex);
  });
  document.addEventListener('input', ev => { const k = ev.target.dataset && ev.target.dataset.vol; if (!k) return; const n = +ev.target.value; SEPH.sound.set(k, n); ev.target.nextElementSibling.textContent = n ? n + '%' : 'Off'; });
  document.addEventListener('change', ev => {
    if (ev.target.dataset && ev.target.dataset.vol) { if (ev.target.dataset.vol === 'fx') cue('tile'); return; }
    if (ev.target.matches('.seat select')) { const s = setup.seats[ev.target.dataset.i]; s.on = ev.target.value !== 'off' ? 1 : 0; if (s.on) s.ai = ev.target.value; title(); }
  });
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && U) { if (['primal', 'guide', 'catalog', 'grow', 'menu', 'sound', 'peek', 'result', 'bag', 'market', 'heroes'].includes(U.modal)) click({ dataset: { a: 'close' } }); else if (S && !U.modal) click({ dataset: { a: 'cancel' } }); }
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.dataset && ev.target.dataset.hex !== undefined) { ev.preventDefault(); pickHex(+ev.target.dataset.hex); }
    if (ev.key === 'Escape' && !U) closeModal();
  });
  addEventListener('resize', () => { if (S && U && !U.busy) render(); });      // keeps the link joins in place
  document.addEventListener('submit', ev => ev.preventDefault());
  document.addEventListener('mousemove', ev => {
    const tip = $('#tip'); if (!tip || !S) return; if (drag && dragged) { tip.className = ''; return; }
    const h = ev.target.closest && ev.target.closest('[data-hex]'); if (!h) { tip.className = ''; return; }
    const i = +h.dataset.hex, [a, ...rest] = hexLabel(i).split('. ');
    tip.innerHTML = `<b>${esc(a)}</b>${rest.map(r => `<span>${esc(r)}</span>`).join('')}<small>Realm: ${realmName(E.HEX[i].realm)}${E.ruler(S, E.HEX[i].realm) >= 0 ? `, ruled by ${esc(S.P[E.ruler(S, E.HEX[i].realm)].name)}` : ''}. ${E.terrain(S, i).text}${E.HEX[i].nexus ? ` Nexus: defender gains +${C.nexusDefense} Strength.` : ''}</small>`; tip.className = 'on';
    const m = tip.parentElement.getBoundingClientRect(), x = ev.clientX - m.left, y = ev.clientY - m.top;
    tip.style.left = Math.max(4, Math.min(m.width - 250, x + 16)) + 'px'; tip.style.top = (y > m.height * .62 ? y - tip.offsetHeight - 12 : y + 18) + 'px';
  });
  title();
  SEPH.debug = { render, get S() { return S; }, get U() { return U; } };
})();
