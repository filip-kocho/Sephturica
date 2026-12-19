/* SEPHTURICA rules engine. No visuals, no DOM: state in, action in, state changed.
   The state is plain JSON, so it can be saved, cloned for the AI, or sent over a network later. */
(function (root) {
  'use strict';
  if (typeof require !== 'undefined' && typeof module !== 'undefined') require('./data.js');
  const D = root.SEPH.data, C = D.CONFIG;

  /* ---------- geometry: seven flowers of seven hexes ---------- */
  const DIRS = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
  const CENTERS = [[0, 0], [2, 1], [-1, 3], [-3, 2], [-2, -1], [1, -3], [3, -2]];
  const HEX = [], at = {};
  CENTERS.forEach(([q, r], realm) => {
    [[0, 0], ...DIRS].forEach(([dq, dr], k) => {
      at[(q + dq) + ',' + (r + dr)] = HEX.length;
      HEX.push({ q: q + dq, r: r + dr, realm, nexus: k === 0 });
    });
  });
  const NB = HEX.map(h => DIRS.map(d => at[(h.q + d[0]) + ',' + (h.r + d[1])]).filter(i => i !== undefined));
  const NEXUS = HEX.map((h, i) => (h.nexus ? i : -1)).filter(i => i >= 0);
  const DIST = HEX.map(a => HEX.map(b => (Math.abs(a.q - b.q) + Math.abs(a.r - b.r) + Math.abs(a.q + a.r - b.q - b.r)) / 2));
  const SLOT_TIER = [0, 0, 0, 1, 1, 2];
  const SUPPORT = [[], [], [], [0, 1], [1, 2], [3, 4]];

  const TOUCH = [[1, 3], [0, 2, 3, 4], [1, 4], [0, 1, 4, 5], [1, 2, 3, 5], [3, 4]];   // Tower slots that share an edge

  /* ---------- Tower Patterns ---------- */
  const suitOf = c => c && D.CARDS[c.c].suit, colours = P => P.tower.map(suitOf);
  const patterns = c => (c.every(Boolean) ? D.PATTERNS.filter(x => x.test(c)) : []);
  // the colours of the tiles a player could still add to this Tower
  function pool(P, without) { const n = {}; P.hand.concat(P.bag, P.spent).forEach(c => { if (c !== without) n[suitOf(c)] = (n[suitOf(c)] || 0) + 1; }); return n; }
  // calls fn(colours, chance) for every way to fill the empty slots from that pool
  function fills(c, n, fn, chance) {
    chance = chance === undefined ? 1 : chance; const i = c.indexOf(undefined) < 0 ? c.findIndex(x => !x) : c.indexOf(undefined); if (i < 0) return fn(c, chance);
    const all = Object.values(n).reduce((t, x) => t + x, 0);
    for (const k in n) if (n[k] > 0) { const d = c.slice(), q = Object.assign({}, n), w = n[k] / all; d[i] = k; q[k]--; fills(d, q, fn, chance * w); }
  }
  // the likeliest way to finish each pattern: { id: six slots }, a colour where it matters and '*' where any colour will do
  function plans(c, n) {
    const best = {}; fills(c, n, (d, w) => patterns(d).forEach(x => { if (!best[x.id] || w > best[x.id].w) best[x.id] = { w, d }; }));
    const every = (x, d, free) => (free.length ? Object.keys(D.SUITS).every(q => { const e = d.slice(); e[free[0]] = q; return every(x, e, free.slice(1)); }) : x.test(d));
    const out = {}; for (const x of D.PATTERNS) if (best[x.id]) { const d = best[x.id].d, free = []; c.forEach((k, i) => { if (!k && every(x, d, free.concat(i))) free.push(i); }); out[x.id] = d.map((k, i) => (free.includes(i) ? '*' : k)); }
    return out;
  }
  function reachable(c, n) { const ok = new Set(); fills(c, n, d => patterns(d).forEach(x => ok.add(x.id))); return ok; }

  /* ---------- seeded randomness ---------- */
  function rnd(s) {
    s.rng = (s.rng + 0x6D2B79F5) | 0;
    let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const pick = (s, a) => a[Math.floor(rnd(s) * a.length)];
  function shuffle(s, a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  /* ---------- setup ---------- */
  const throneFor = (n, target) => (target <= C.targets.skirmish ? C.nexusShort : C.nexusMajority)[n];
  const targetFor = (n, len) => ((C.crowdTargets[n] || {})[len] || C.targets[len]);      // Sigils to win, by player count and length
  function newGame(opts) {
    const n = opts.players.length;
    const s = {
      v: 5, rng: (opts.seed || 1) | 0, target: opts.target || targetFor(n, 'standard'), throne: throneFor(n, opts.target || targetFor(n, 'standard')), n, turn: n - 1, round: 1,
      phase: 'setup', pending: [], plays: 0, summoned: false, pactN: 0, pactAny: 0, buys: 0,
      winner: -1, why: '', realms: [], terr: [], retreat: null, hex: HEX.map(() => ({ o: -1, a: 0, h: 0, m: [], s: [] })),
      P: [], market: [], decks: { 1: [], 2: [], 3: [] }, uid: 1, log: [], ev: [],
    };
    // a Realm is named after its main terrain: 5 hexes, its Nexus included, and 2 neighbouring hexes of one other terrain; every terrain appears 7 times in all
    const kinds = s.realms = shuffle(s, Object.keys(D.TERRAIN)), shift = 1 + Math.floor(rnd(s) * 6);
    kinds.forEach((k, r) => { const a = Math.floor(rnd(s) * 6); s.terr.push(k, ...DIRS.map((_, d) => (d === a || d === (a + 1) % 6 ? kinds[(r + shift) % 7] : k))); });
    // buried secrets: a face-down token on each of the two hexes of a Realm that have another terrain. seen = the players who peeked
    s.tok = HEX.map(() => null); const bury = shuffle(s, Object.keys(C.secrets).flatMap(k => Array(C.secrets[k]).fill(k)));
    for (let r = 0; r < 7; r++) [1, 2, 3, 4, 5, 6].filter(k => s.terr[r * 7 + k] !== kinds[r]).forEach(k => { if (bury.length) s.tok[r * 7 + k] = { k: bury.pop(), seen: [] }; });
    const mk = c => ({ u: s.uid++, c });
    opts.players.forEach((pl, i) => {
      s.P.push({
        name: pl.name, faction: pl.faction, ai: pl.ai || null, home: -1, ae: C.startAether + C.seatAether[n][i] + (C.factionAether[pl.faction] || 0), sig: 0,
        hand: [], bag: Object.keys(C.startBag).flatMap(c => Array.from({ length: C.startBag[c] }, () => mk(c))).concat(signature(pl.faction).map(mk)), spent: [], track: [], tower: [null, null, null, null, null, null], spies: C.spies, ward: 0, gone: 0,
        stats: { won: 0, lost: 0, rites: 0, summons: 0 },
      });
    });
    for (const c in D.CARDS) { const R = D.CARDS[c].rank; if (R) for (let k = 0; k < C.marketCopies[R]; k++) s.decks[R].push(mk(c)); }
    for (const R in s.decks) shuffle(s, s.decks[R]);
    refill(s);
    return s;
  }
  const signature = f => Object.keys(D.CARDS).filter(c => D.CARDS[c].hero === f);      // the Hero's own hexes
  function clone(s) {
    // by hand, because the computer copies the state thousands of times. Tiles never change, so they are shared
    const force = f => ({ a: f.a, h: f.h, m: f.m.slice() }), c = Object.assign({}, s, { log: [], ev: [] });
    c.pending = s.pending.map(x => Object.assign({}, x)); c.market = s.market.slice(); c.decks = { 1: s.decks[1].slice(), 2: s.decks[2].slice(), 3: s.decks[3].slice() };
    c.hex = s.hex.map(h => ({ o: h.o, a: h.a, h: h.h, m: h.m.slice(), s: h.s.slice() }));
    c.P = s.P.map(P => Object.assign({}, P, { hand: P.hand.slice(), bag: P.bag.slice(), spent: P.spent.slice(), tower: P.tower.slice(), track: P.track.map(t => Object.assign({}, t)), stats: Object.assign({}, P.stats) }));
    if (s.tok) c.tok = s.tok.map(t => t && Object.assign({}, t, { seen: t.seen.slice() })); if (s.b) c.b = s.b.slice(); if (s.bl) c.bl = s.bl.slice();
    if (s.retreat) c.retreat = Object.assign({}, s.retreat, { f: force(s.retreat.f), opts: s.retreat.opts.slice() });
    if (s.defend) c.defend = Object.assign({}, s.defend, { f: force(s.defend.f), opts: s.defend.opts.slice(), step: Object.assign({}, s.defend.step) });
    return c;
  }
  const rankOf = t => D.CARDS[t.c].rank;
  // the Conclave is always full. Sacrificed tiles go back under their deck; should one still run empty, a new set of its designs is shuffled in. s.extra counts those tiles
  const refill = s => { for (const R of [1, 2, 3]) while (s.market.filter(t => rankOf(t) === R).length < C.marketRows[R]) {
    if (!s.decks[R].length) { for (const c in D.CARDS) if (D.CARDS[c].rank === R) { s.decks[R].push({ u: s.uid++, c }); s.extra = (s.extra || 0) + 1; } shuffle(s, s.decks[R]); }
    s.market.push(s.decks[R].pop());
  } };
  const log = (s, p, text, kind) => { s.log.push({ p, text, kind: kind || '', r: s.round }); };

  /* ---------- queries ---------- */
  const terrain = (s, i) => D.TERRAIN[s.terr[i]];
  // whoever holds a Realm's Nexus and enough of its other hexes rules it; -1 = nobody
  const ruler = (s, r) => { const o = s.hex[r * 7].o; if (o < 0) return -1; let n = 0; for (let k = 1; k < 7; k++) if (s.hex[r * 7 + k].o === o) n++; return n >= C.realmHexes ? o : -1; };
  const realmsOf = (s, p) => s.realms.map((_, r) => r).filter(r => ruler(s, r) === p);
  const nexuses = (s, p) => NEXUS.filter(i => s.hex[i].o === p).length;
  const heroHex = (s, p) => s.hex.findIndex(h => h.o === p && h.h);
  const spiesOut = (s, p) => s.hex.reduce((t, h) => t + h.s.filter(x => x === p).length, 0);
  const homeOwner = (s, i) => s.P.findIndex(p => p.home === i && !p.lost);      // whose Homeland this is, until a rival conquers it
  // in the first rounds nobody enters a rival Homeland
  const shut = (s, i, p) => { const o = homeOwner(s, i); return o >= 0 && o !== p && s.round <= C.homeTruce; };
  const deckSize = P => P.hand.length + P.bag.length + P.spent.length + P.tower.filter(Boolean).length;
  const slotOpen = (tower, i) => !tower[i] && SUPPORT[i].every(j => tower[j]);
  const openSlots = P => SLOT_TIER.map((l, i) => i).filter(i => slotOpen(P.tower, i));   // every tile fits every open slot
  // how many touching hexes share this hex's colour
  const links = (P, slot, c) => TOUCH[slot].filter(j => P.tower[j] && D.CARDS[P.tower[j].c].suit === D.CARDS[c].suit).length;
  const owned = P => P.hand.concat(P.bag, P.spent);
  const renter = (s, id) => s.P.findIndex(P => P.track.some(t => t.m === id));
  const monsterFree = (s, id) => renter(s, id) < 0;

  /* ---------- buildings: for each hex the name of its building, or nothing ---------- */
  const buildingAt = (s, i) => (s.b && D.BUILDINGS[s.b[i]] && s.b[i]) || '';
  // whom it serves: the player standing there, or else the one who has the Nexus of its Realm. -1 = nobody
  const buildOwner = (s, i) => (s.hex[i].o >= 0 ? s.hex[i].o : castleOf(s, HEX[i].realm * 7));
  const levelOf = (s, i) => (buildingAt(s, i) ? (s.bl && s.bl[i]) || 1 : 0);
  const buildings = (s, p) => s.hex.map((h, i) => i).filter(i => buildingAt(s, i) && buildOwner(s, i) === p);
  // the level of such a building that covers the Group on hex i: on its own hex, or beside its Nexus. 0 = none
  const covered = (s, i, kind) => {
    const b = s.b, o = s.hex[i].o; if (!b || o < 0) return 0;
    let m = b[i] === kind ? levelOf(s, i) : 0;
    if (HEX[i].nexus && !D.BUILDINGS[kind].nexus) for (const j of NB[i]) if (b[j] === kind && buildOwner(s, j) === o) m = Math.max(m, levelOf(s, j));
    return m;
  };
  const gateHops = (s, i) => C.gateHops[covered(s, i, 'gate')];      // Groups that start at a better Gate march further
  // neighbours for a march: a Gate you hold also touches your other Gates and your castles
  const steps = (s, p, i) => {
    const gate = j => buildingAt(s, j) === 'gate' && buildOwner(s, j) === p, castle = j => castleOf(s, j) === p && (s.hex[j].o === p || s.hex[j].o < 0);
    if (!s.b || !(gate(i) || castle(i))) return NB[i];
    const far = s.hex.map((h, j) => j).filter(j => j !== i && !NB[i].includes(j) && (gate(j) || (gate(i) && castle(j)))); return far.length ? NB[i].concat(far) : NB[i];
  };
  // a Hideout keeps the whole Group secret from player p, unless a Spy of theirs is inside
  const hidden = (s, i, p) => s.hex[i].o !== p && covered(s, i, 'hideout') > 0 && !s.hex[i].s.includes(p);
  // the hexes a pattern can be used on. A player has one building of each kind and upgrades it; a Citadel upgrades a Nexus.
  // A new building goes on any hex beside a Nexus you have, without a rival, a building or a secret token
  const buildSpots = (s, p, b) => {
    if (D.BUILDINGS[b].nexus) return NEXUS.filter(i => castleOf(s, i) === p && levelOf(s, i) < C.buildMax);
    const mine = buildings(s, p).filter(i => s.b[i] === b); return mine.length ? mine.filter(i => levelOf(s, i) < C.buildMax) : freeSpots(s, p);
  };
  // the level player p reaches with this pattern now; 0 = the building is complete
  const nextLevel = (s, p, b) => { const at = buildSpots(s, p, b); if (D.BUILDINGS[b].nexus) return at.length ? Math.max(...at.map(i => levelOf(s, i))) + 1 : 0; const i = buildings(s, p).find(j => s.b[j] === b); return i === undefined ? 1 : levelOf(s, i) < C.buildMax ? levelOf(s, i) + 1 : 0; };
  const freeSpots = (s, p) => s.hex.map((h, i) => i).filter(i => !HEX[i].nexus && castleOf(s, HEX[i].realm * 7) === p && (s.hex[i].o < 0 || s.hex[i].o === p) && !buildingAt(s, i) && !secretAt(s, i));

  function hops(s, p, force, base) {
    let n = base;
    if (force.h && s.P[p].faction === 'emberborn') n++;
    if (force.m.some(id => D.MONSTERS[id].ab.move)) n++;
    return n;
  }
  // Outrider: the extra hex may start a battle, at a cost
  const stretch = (s, p, force, dist, base, from) => (s.P[p].faction === 'emberborn' && force.h && dist >= hops(s, p, force, base) + (from >= 0 ? gateHops(s, from) : 0) ? C.outriderPenalty : 0);
  // every hex a force can reach: { index: {prev, dist, fight} }
  function reach(s, p, from, force, base) {
    const max = hops(s, p, force, base) + gateHops(s, from), dune = force.m.some(id => D.MONSTERS[id].ab.dune);
    const seen = { [from]: { prev: -1, dist: 0 } }, out = {};
    let q = [from];
    while (q.length) {
      const nx = [];
      for (const i of q) {
        if (seen[i].dist >= max) continue;
        for (const j of steps(s, p, i)) {
          if (seen[j]) continue;
          if (shut(s, j, p)) continue;
          const h = s.hex[j], fight = h.o >= 0 && h.o !== p;
          seen[j] = { prev: i, dist: seen[i].dist + 1 };
          const fits = fight || ((h.o === p ? h.a : 0) + force.a <= C.maxArmies && (h.o === p ? h.m.length : 0) + force.m.length <= C.maxMonsters);
          if (fits) out[j] = { prev: i, dist: seen[j].dist, fight };
          if (!fight && (!terrain(s, j).stop || dune)) nx.push(j);
        }
      }
      q = nx;
    }
    return out;
  }
  function path(s, p, from, to, force, base) {
    // rebuild the route for animation
    const max = hops(s, p, force, base) + gateHops(s, from), dune = force.m.some(id => D.MONSTERS[id].ab.dune);
    const prev = { [from]: -1 }; let q = [from], d = 0;
    while (q.length && d < max && prev[to] === undefined) {
      const nx = [];
      for (const i of q) for (const j of steps(s, p, i)) {
        if (prev[j] !== undefined) continue;
        if (shut(s, j, p)) continue;
        prev[j] = i;
        if (!(s.hex[j].o >= 0 && s.hex[j].o !== p) && (!terrain(s, j).stop || dune)) nx.push(j);
      }
      q = nx; d++;
    }
    const r = [to]; while (prev[r[0]] >= 0) r.unshift(prev[r[0]]);
    return r;
  }
  function validForce(s, p, from, f) {
    const h = s.hex[from];
    if (!h || h.o !== p || f.a < 0 || f.a > h.a || (f.h && !h.h) || !(f.a || f.h)) return false;
    if (f.m.some(id => !h.m.includes(id))) return false;
    const leftBodies = (h.a - f.a) + (h.h && !f.h ? 1 : 0);
    return !(leftBodies === 0 && f.m.length < h.m.length);   // a Monster is never left alone
  }
  // whoever holds a Nexus has a castle on it: the Homeland always, any other only while it is held
  const castleOf = (s, i) => (!HEX[i].nexus ? -1 : homeOwner(s, i) >= 0 ? homeOwner(s, i) : s.hex[i].o);
  function recruitSpots(s, p, step) {
    const P = s.P[p], set = new Set(NEXUS.filter(i => castleOf(s, i) === p));      // armies arrive at any of your castles
    if (step.at === 'field') s.hex.forEach((h, i) => h.o === p && set.add(i));
    if (step.at === 'hero' || (P.faction === 'pact' && !(C.pactHero && step.led >= C.pactHero))) set.add(heroHex(s, p));
    return [...set].filter(i => i >= 0 && s.hex[i].a < C.maxArmies && (s.hex[i].o === p || s.hex[i].o < 0));
  }
  const secretAt = (s, i) => (s.tok && s.tok[i]) || null;
  const tunnelSpots = (s, from) => s.hex.map((h, i) => i).filter(i => i !== from && s.hex[i].o < 0 && !HEX[i].nexus);
  // the state as player p knows it: secrets they have not seen are unknown. The computer plans with this, so it cannot cheat
  function blind(s, p) { const c = clone(s); (c.tok || []).forEach(t => { if (t && !t.seen.includes(p)) t.k = '?'; }); c.hex.forEach((h, i) => { if (hidden(s, i, p)) Object.assign(h, { a: C.hideGuess, h: 0, m: [] }); }); return c; }
  // a Group that ends its march on a buried secret reveals it
  function discover(s, p, i) {
    const T = secretAt(s, i), P = s.P[p], h = s.hex[i]; if (!T || s.winner >= 0 || h.o !== p) return; s.tok[i] = null;
    if (T.k === '?') { P.ae += 3; return; }      // only in the plans of the computer: an average find
    const e = { k: 'secret', p, hex: i, id: T.k, text: '' }; s.ev.push(e);
    log(s, p, 'reveals a secret: ' + D.SECRETS[T.k].name, 'rite');
    if (T.k === 'treasure') { P.ae += C.treasureAether; e.text = 'Gained ' + C.treasureAether + ' \u00c6.'; }
    else if (T.k === 'soldiers') { const n = Math.min(C.soldierArmies, C.maxArmies - h.a); h.a += n; e.text = n ? n + (n > 1 ? ' armies join' : ' army joins') + ' the Group.' : 'There is no room for them in this Group.'; }
    else if (T.k === 'shard') {
      P.ae += C.shardAether; P.shards = (P.shards || 0) + 1; e.text = 'Gained ' + C.shardAether + ' \u00c6. Shards: ' + P.shards + ' of ' + C.shardsPerSigil + '.';
      if (P.shards >= C.shardsPerSigil) { P.shards -= C.shardsPerSigil; e.text = 'The shards become 1 Sigil. Gained ' + C.shardAether + ' \u00c6 as well.'; gainSigils(s, p, 1, 'shards'); }
    } else if (T.k === 'beast') {
      const face = d => d[Math.floor(rnd(s) * d.length)], sum = a => a.reduce((t, f) => t + D.hits(f), 0);
      const B = { str: h.h ? heroStr(P) : 0, rolls: Array.from({ length: h.a }, () => face(D.BATTLE_DIE)), hero: h.h ? [face(heroDie(P))] : [], mon: h.m.map(id => [id, face(D.MONSTERS[id].die)]), foe: Array.from({ length: C.beastDice }, () => face(D.BATTLE_DIE)) };
      B.total = B.str + sum(B.rolls) + sum(B.hero) + sum(B.mon.map(x => x[1])); B.foeTotal = C.beastStrength + sum(B.foe); B.won = B.total >= B.foeTotal ? 1 : 0; e.fight = B;
      if (B.won) { e.text = 'The beast is beaten. Gained 1 Sigil.'; gainSigils(s, p, 1, 'wild beast'); }
      else {
        const n = Math.min(h.a, C.beastLoss); h.a -= n; e.text = n ? 'The beast wins and kills ' + n + (n > 1 ? ' armies.' : ' army.') : 'The beast wins, but a Hero never dies.';
        if (!h.a && !h.h) { h.m.slice().forEach(id => returnMonster(s, id)); tidy(h); }
      }
      log(s, p, (B.won ? 'beats' : 'loses to') + ' a wild beast: ' + B.total + ' to ' + B.foeTotal, 'battle');
    } else if (T.k === 'tunnel') { e.text = tunnelSpots(s, i).length ? 'Choose where your Group comes out, or stay.' : 'Every way out is blocked.'; s.pending.unshift({ k: 'tunnel', from: i }); }
  }
  /* ---------- a Hero grows for Sigils: +Strength, and one new face on their die ---------- */
  const heroLevel = P => P.lvl || 1, heroDie = P => P.die || D.FACTIONS[P.faction].die, heroStr = P => D.FACTIONS[P.faction].strength + (heroLevel(P) - 1) * C.growStrength;
  const FACEVAL = { 0: 0, 1: 1, D: 1.5, 2: 2, HD: 2.5, 3: 3, DD: 3.1 };
  const weakest = P => heroDie(P).reduce((b, f, i, d) => (FACEVAL[f] < FACEVAL[d[b]] ? i : b), 0);      // the face a new one replaces
  function canGrow(s) {
    const P = s.P[s.turn], l = heroLevel(P) + 1; if (l > C.heroMax) return 'Highest level';
    if (s.phase !== 'main' || s.pending.length || s.retreat || s.defend) return 'Finish the current action first';
    return P.sig < C.growCost[l] ? 'Needs ' + C.growCost[l] + (C.growCost[l] > 1 ? ' Sigils' : ' Sigil') : '';
  }
  const spyCost = (s, p, step) => Math.max(0, step.cost - (s.P[p].faction === 'covenant' ? 1 : 0));
  function spyOptions(s, p) {
    const rival = [], mine = [], remove = [];
    s.hex.forEach((h, i) => {
      if (h.o >= 0 && h.o !== p && !h.s.includes(p)) rival.push(i);      // Spies slip even into a Homeland
      if (h.s.includes(p)) mine.push(i);
      if (h.o === p && h.s.some(x => x !== p)) remove.push(i);
    });
    return { peek: (s.tok || []).map((t, i) => i).filter(i => s.tok[i] && !s.tok[i].seen.includes(p)), place: s.P[p].spies > 0 ? rival : [], from: rival.length ? mine : [], to: rival, remove };
  }
  function killTargets(s, p) {
    return s.hex.map((h, i) => i).filter(i => {
      const h = s.hex[i];
      return h.o >= 0 && h.o !== p && (h.a > 0 || hidden(s, i, p)) && !shut(s, i, p) && (h.s.includes(p) || NB[i].some(j => s.hex[j].o === p));
    });
  }
  function summonCost(s, id) { return Math.max(0, D.MONSTERS[id].cost - s.pactN - (s.P[s.turn].faction === 'mirekin' ? 1 : 0)); }
  function summonSpots(s, p) {
    return s.hex.map((h, i) => i).filter(i => s.hex[i].o === p && s.hex[i].m.length < C.maxMonsters);      // any Group of yours, with or without the Hero
  }
  const settleSpots = s => NEXUS.filter(i => homeOwner(s, i) < 0 && !(C.neutralCentre && HEX[i].realm === 0));
  const price = (s, c) => Math.max(0, D.CARDS[c].price - (s.P[s.turn].deal || 0));
  const buys = s => s.buys || 0;       // purchases open this turn: only a sacrifice opens the Conclave
  function canBuy(s, u) {
    const P = s.P[s.turn], t = s.market.find(x => x.u === u); if (!t) return 'Not in the Conclave';
    if (s.phase !== 'main' || s.pending.length) return 'Finish the current action first';
    if (!buys(s)) return 'Needs a sacrifice';
    if (P.ae < price(s, t.c)) return 'Needs ' + price(s, t.c) + ' \u00c6';
    const g = D.CARDS[t.c].sigils || 0; if (P.sig < g) return 'Needs ' + g + (g > 1 ? ' Sigils' : ' Sigil');
    return '';
  }
  function canSummon(s, id) {
    const p = s.turn, M = D.MONSTERS[id];
    if (s.phase !== 'main' || s.pending.length) return 'Finish the current action first';
    if (s.summoned) return 'One summon per turn';
    if (!monsterFree(s, id)) return 'Already rented';
    if (!s.pactAny && nexuses(s, p) < M.tier) return 'Needs ' + M.tier + ' Nexus' + (M.tier > 1 ? 'es' : '');
    if (s.P[p].ae < summonCost(s, id)) return 'Needs ' + summonCost(s, id) + ' \u00c6';
    if (!summonSpots(s, p).length) return 'No Group can take it';
    return '';
  }

  /* ---------- battle ---------- */
  // Strength = Hero + field + abilities. Dice: one common die per army, the Hero's own die, one die per Monster.
  // src = the hex the attackers left: a Spy there works against them
  function battleSetup(s, ap, force, to, bonus, src) {
    const h = s.hex[to], dp = h.o, T = terrain(s, to);
    const side = (p, f, attacking) => {
      const P = s.P[p], foe = attacking ? dp : ap, foeF = attacking ? { m: h.m } : force;
      const mods = [], cuts = [];
      const hero = f.h ? heroStr(P) : 0;
      const at = attacking ? (src >= 0 ? s.hex[src] : { s: [] }) : h, foeAt = attacking ? h : (src >= 0 ? s.hex[src] : { s: [] });
      const mySpy = foeAt.s.includes(p), foeSpy = at.s.includes(foe);       // a Spy works on the Group in its hex
      let dice = f.a;
      if (T.dice) { dice += T.dice; cuts.push([T.name, -T.dice]); }
      if (foeSpy) { dice -= C.spyDice; cuts.push(['Enemy Spy', C.spyDice]); }
      const hid = attacking ? C.hideDice[covered(s, to, 'hideout')] : 0; if (hid) { dice -= hid; cuts.push([D.BUILDINGS.hideout.name, hid]); }
      foeF.m.forEach(id => { if (D.MONSTERS[id].ab.chill) { dice--; cuts.push([D.MONSTERS[id].name, 1]); } });
      const t = attacking ? T.atk : T.def;
      if (t) mods.push([T.name, t]);
      if (T.monster && f.m.length) mods.push([T.name, T.monster * f.m.length]);
      f.m.forEach(id => { const a = D.MONSTERS[id].ab, v = attacking ? a.atk : a.def; if (v) mods.push([D.MONSTERS[id].name, v]); });
      if (attacking && bonus) mods.push([bonus < 0 ? 'Outrider' : 'March bonus', bonus]);
      if (!attacking && HEX[to].nexus && C.nexusDefense) mods.push(['Nexus', C.nexusDefense]);
      if (!attacking && covered(s, to, 'citadel')) mods.push([D.BUILDINGS.citadel.name, C.citadelStrength[covered(s, to, 'citadel')]]);
      if (!attacking && covered(s, to, 'tower')) mods.push([D.BUILDINGS.tower.name, C.watchStrength[covered(s, to, 'tower')]]);
      if (!attacking && P.ward) mods.push(['Aegis', P.ward]);
      if (mySpy && P.faction === 'covenant') mods.push(['Whisper Network', C.whisperStrength]);
      if (P.faction === 'mirekin' && f.h && f.m.length) mods.push(['Beastbond', f.m.length]);
      if (!attacking && P.faction === 'cradle') mods.push(['Bulwark', 1]);
      const strength = Math.max(0, mods.reduce((t, m) => t + m[1], hero));
      return { p, a: f.a, h: f.h, m: f.m.slice(), heroStr: hero, strength, spare: !attacking && P.faction === 'cradle' ? 1 : 0, dice: Math.max(0, dice), die: T.void ? 'void' : 'std', mods, cuts, hero: f.h ? P.faction : '', hdie: f.h ? heroDie(P) : [] };
    };
    return { hex: to, at: side(ap, force, true), df: side(dp, { a: h.a, h: h.h, m: h.m }, false) };
  }
  // swords add to Strength; skulls add nothing, they kill
  function rollSide(s, S) {
    S.rolls = Array.from({ length: S.dice }, () => pick(s, S.die === 'void' ? D.VOID_DIE : D.BATTLE_DIE));
    S.hrolls = S.hero ? [pick(s, S.hdie)] : [];
    S.mrolls = S.m.map(id => pick(s, D.MONSTERS[id].die));
    const all = S.rolls.concat(S.hrolls, S.mrolls);
    S.hits = all.reduce((t, f) => t + D.hits(f), 0); S.kills = all.reduce((t, f) => t + D.deaths(f), 0); S.total = S.strength + S.hits;
  }
  function resolveNumbers(s, B) {
    rollSide(s, B.at); rollSide(s, B.df);
    const loss = (S, foe) => Math.min(S.a, Math.max(0, foe.kills - S.spare - S.m.reduce((t, id) => t + (D.MONSTERS[id].ab.guard || 0), 0)));
    B.at.loss = loss(B.at, B.df); B.df.loss = loss(B.df, B.at);
    const up = S => S.h || S.a > S.loss, A = up(B.at), Z = up(B.df), diff = B.at.total - B.df.total;      // a Group with nobody left has lost
    B.wiped = !A && !Z ? 'both' : !A ? 'at' : !Z ? 'df' : '';
    B.result = B.wiped === 'both' ? 'tie' : B.wiped ? (A ? 'at' : 'df') : diff > 0 ? 'at' : diff < 0 ? 'df' : 'tie';
    return B;
  }
  function odds(s, ap, force, to, bonus, src, n) {
    const tmp = { rng: 987654321 }; let w = 0, l = 0; n = n || 400;
    const base = battleSetup(s, ap, force, to, bonus, src);
    let myLoss = 0, foeLoss = 0;
    for (let i = 0; i < n; i++) {
      resolveNumbers(tmp, base);
      if (base.result === 'at') w++; else if (base.result === 'df') l++;
      myLoss += base.at.loss; foeLoss += base.df.loss;
    }
    return { strength: [base.at.strength, base.df.strength], win: w / n, lose: l / n, tie: 1 - (w + l) / n, myLoss: myLoss / n, foeLoss: foeLoss / n };
  }
  function gainSigils(s, p, n, why) {
    if (!n || s.winner >= 0) return;
    s.P[p].sig += n;
    log(s, p, 'gains ' + n + ' Sigil' + (n > 1 ? 's' : '') + (why ? ' (' + why + ')' : ''), 'sigil');
    s.ev.push({ k: 'sigil', p, n });
    if (s.P[p].sig >= s.target) { s.winner = p; s.why = 'sigils'; s.phase = 'over'; s.pending = []; }
  }
  function removeMonster(s, id) { s.hex.forEach(h => { h.m = h.m.filter(x => x !== id); }); }
  function returnMonster(s, id) {
    const p = renter(s, id);
    if (p >= 0) s.P[p].track = s.P[p].track.filter(t => t.m !== id);
    removeMonster(s, id);
    log(s, p, D.MONSTERS[id].name + ' returns to The Primal', 'monster');
  }
  // move a Monster n periods along its renter's own track; past Period 5 it leaves. Monsters may share a period
  function stepMonster(s, id, n) {
    const t = s.P[renter(s, id)].track.find(x => x.m === id); t.at = Math.max(0, t.at + n);
    if (t.at >= 5) { returnMonster(s, id); return false; }
    return true;
  }
  function tidy(h) { if (!h.a && !h.h) { h.o = -1; } }
  function placeForce(s, p, i, f) {
    const h = s.hex[i], had = castleOf(s, i), K = C.dragon, was = h.o === p ? h.a : 0; if (h.s.includes(p)) { h.s = h.s.filter(x => x !== p); s.P[p].spies++; }   // your Spy reports back when you take its hex
    h.o = p; h.a = Math.min(C.maxArmies, h.a + f.a); if (f.h) h.h = 1; h.m = h.m.concat(f.m);
    if (Math.floor(h.a / K) > Math.floor(was / K) + Math.floor(f.a / K)) s.ev.push({ k: 'dragon', p, hex: i });      // armies that were apart now make a Dragon
    if (HEX[i].nexus && had !== p) {
      const loser = homeOwner(s, i), back = s.P[p].home === i; let text = (had >= 0 ? 'takes the castle in ' : 'builds a castle in ') + terrain(s, i).name;
      if (back) { s.P[p].lost = 0; text = 'takes back their Homeland'; } else if (loser >= 0) { s.P[loser].lost = 1; text = 'conquers the Homeland of ' + s.P[loser].name; }
      log(s, p, text); s.ev.push({ k: 'castle', p, hex: i, text, big: back || loser >= 0 ? 1 : 0 });
    }
  }
  const castles = (s, p) => NEXUS.filter(i => castleOf(s, i) === p);
  // where a beaten Group can go: free hexes and its own next to the battle, and every castle of its owner
  const retreatSpots = (s, p, i, f) => [...new Set(NB[i].filter(j => {
    const h = s.hex[j], c = castleOf(s, j); if (c >= 0 && c !== p) return false;
    return h.o < 0 || (h.o === p && h.a + f.a <= C.maxArmies && h.m.length + f.m.length <= C.maxMonsters);
  }).concat(castles(s, p).filter(j => j !== i)))];
  // nowhere to go: the Hero waits off the map, the rest of the Group is lost
  function exile(s) {
    const R = s.retreat, P = s.P[R.p]; s.retreat = null; R.f.m.forEach(id => returnMonster(s, id)); if (R.f.h) P.exile = 1;
    log(s, R.p, R.f.h ? 'has nowhere to retreat: the Hero leaves the map' : 'has nowhere to retreat: the Group is lost', 'battle'); s.ev.push({ k: 'exile', p: R.p, hero: R.f.h });
  }
  // a player without a castle rallies at the start of their turn: an exiled Hero returns near the old Homeland, with armies
  function rally(s, p) {
    const P = s.P[p]; if (!P.exile && castles(s, p).length) return;
    let to = heroHex(s, p);
    if (P.exile) { const free = s.hex.map((h, i) => i).filter(i => s.hex[i].o < 0 && (castleOf(s, i) < 0 || castleOf(s, i) === p)).sort((a, b) => DIST[a][P.home] - DIST[b][P.home]); if (!free.length) return; to = free[0]; }
    const n = Math.max(0, Math.min(C.rallyArmies - s.hex.reduce((t, h) => t + (h.o === p ? h.a : 0), 0), C.maxArmies - (P.exile ? 0 : s.hex[to].a))); if (!n && !P.exile) return;
    const was = P.exile; P.exile = 0; placeForce(s, p, to, { a: n, h: was ? 1 : 0, m: [] });
    log(s, p, (was ? 'returns to the map in ' + terrain(s, to).name : 'has no castle and rallies') + (n ? ' with ' + n + (n > 1 ? ' armies' : ' army') : '')); s.ev.push({ k: 'rally', p, hex: to, n, back: was ? 1 : 0 });
  }
  // a Group arrives somewhere after a defeat; what does not fit at home is lost
  function fallBack(s, p, i, f) {
    const h = s.hex[i], over = Math.max(0, (h.o === p ? h.a : 0) + f.a - C.maxArmies); f = { a: f.a - over, h: f.h, m: f.m.slice() };
    if (over) log(s, p, 'loses ' + over + (over > 1 ? ' armies' : ' army') + ': no room there', 'dim');
    while (h.m.length + f.m.length > C.maxMonsters) returnMonster(s, f.m.pop());
    placeForce(s, p, i, f);
  }
  function retreatTo(s, to) {
    const R = s.retreat; s.retreat = null; fallBack(s, R.p, to, R.f);
    log(s, R.p, to === s.P[R.p].home ? 'returns home' : 'retreats to ' + terrain(s, to).name); s.ev.push({ k: 'retreat', p: R.p, from: R.hex, to, f: R.f });
  }
  /* ---------- Stand or withdraw: before the dice, the defender may leave a hex without a Nexus. No losses, but also no Sigil for the attacker ---------- */
  const withdrawSpots = (s, to, src) => { const h = s.hex[to], p = h.o; return HEX[to].nexus ? [] : NB[to].filter(j => {
    const g = s.hex[j], c = castleOf(s, j); if (j === src || (c >= 0 && c !== p)) return false;
    return g.o < 0 || (g.o === p && g.a + h.a <= C.maxArmies && g.m.length + h.m.length <= C.maxMonsters);
  }); };
  function withdraw(s, to) {
    const R = s.defend, h = s.hex[R.hex], f = { a: h.a, h: h.h, m: h.m.slice() }; s.defend = null; Object.assign(h, { o: -1, a: 0, h: 0, m: [] });
    log(s, R.p, 'withdraws to ' + terrain(s, to).name + ' without a battle', 'battle'); s.ev.push({ k: 'withdraw', p: R.p, from: R.hex, to, f });
    placeForce(s, R.p, to, f); s.ev.push({ k: 'move', p: R.ap, path: R.path, f: R.f }); placeForce(s, R.ap, R.hex, R.f); log(s, R.ap, 'takes the hex in ' + terrain(s, R.hex).name + ', but gains no Sigil'); discover(s, R.ap, R.hex);
  }
  function battle(s, ap, force, to, step) {
    const h = s.hex[to], dp = h.o;
    const B = resolveNumbers(s, battleSetup(s, ap, force, to, step.atk || 0, step.src));
    const A = { a: B.at.a - B.at.loss, h: force.h, m: force.m.slice() }, Df = { a: B.df.a - B.df.loss, h: h.h, m: h.m.slice() };
    Object.assign(h, { o: -1, a: 0, h: 0, m: [] });
    B.sig = 0; B.notes = [];
    // battle moves Monsters on the Primal Time Track: defeat wears them down, and some have a pace of their own
    const toll = (f, who) => f.m.slice().forEach(id => {
      const M = D.MONSTERS[id], won = B.result === who, lost = B.result !== 'tie' && !won;
      const n = (who === 'at' && M.pace.rush ? M.pace.rush : 0) + (lost && !M.pace.steady ? 1 : 0) - (won && M.pace.feed ? M.pace.feed : 0); if (!n) return;
      if (!stepMonster(s, id, n)) { f.m = f.m.filter(x => x !== id); B.notes.push(M.name + ' returns to The Primal'); }
      else B.notes.push(M.name + (n > 0 ? ' moves ' + n + (n > 1 ? ' periods' : ' period') + ' on' : ' feeds and moves back 1 period'));
    });
    const reward = (wp, W, lp, L, wf) => {
      let n = C.winSigils + (L.h ? C.heroSigils : 0) + (HEX[to].nexus ? C.nexusSigils : 0);
      W.m.forEach(id => {
        const ab = D.MONSTERS[id].ab;
        if (ab.glory) n += ab.glory;
        if (ab.loot) { const t = Math.min(ab.loot, s.P[lp].ae); s.P[lp].ae -= t; s.P[wp].ae += t; if (t) B.notes.push('Veil Fox steals ' + t + ' \u00c6'); }
        if (ab.regrow && wf.a < C.maxArmies) { wf.a++; B.notes.push('Thornwood Stag regrows an army'); }
      });
      if (wp === ap && step.glory) n += step.glory;
      s.P[wp].stats.won++; s.P[lp].stats.lost++;
      B.sig = n; B.sigP = wp;
    };
    if (B.result === 'at') reward(ap, B.at, dp, B.df, A); else if (B.result === 'df') reward(dp, B.df, ap, B.at, Df);
    if (B.result === 'at' && C.standAether) { s.P[dp].ae += C.standAether; B.notes.push(s.P[dp].name + ' fought bravely: +' + C.standAether + ' \u00c6'); }      // who stands and loses is not left with nothing
    toll(A, 'at'); toll(Df, 'df');
    const stay = B.result === 'at' ? [ap, A] : [dp, Df], leave = B.result === 'at' ? [dp, Df] : [ap, A];      // on a draw the defender holds
    const alive = f => f.a || f.h;
    for (const [, f] of [stay, leave]) if (!alive(f)) { f.m.forEach(id => returnMonster(s, id)); f.m = []; }       // Monsters never stay alone
    if (alive(stay[1])) placeForce(s, stay[0], to, stay[1]);
    const N = i => s.P[i].name;
    log(s, ap, 'attacks ' + N(dp) + ' in ' + terrain(s, to).name + ': ' + B.at.total + ' to ' + B.df.total + ', '
      + (B.result === 'at' ? 'victory' : B.result === 'df' ? 'repelled' : 'a draw, the defender holds')
      + ' (losses ' + B.at.loss + ' and ' + B.df.loss + ')', 'battle');
    s.ev.push({ k: 'battle', b: JSON.parse(JSON.stringify(B)) });
    if (alive(leave[1])) s.retreat = { p: leave[0], hex: to, f: leave[1], opts: retreatSpots(s, leave[0], to, leave[1]) };
    if (B.sig) gainSigils(s, B.sigP, B.sig, 'battle');
    if (s.retreat && !s.retreat.opts.length) exile(s); else if (s.retreat && (s.winner >= 0 || s.retreat.opts.length === 1)) retreatTo(s, s.retreat.opts[0]);      // nothing to choose
    return B;
  }

  /* ---------- turn flow ---------- */
  function drawCards(s, p, n) {
    const P = s.P[p];
    for (let i = 0; i < n; i++) {
      if (!P.bag.length) { if (!P.spent.length) return; P.bag = P.spent; P.spent = []; }   // spent tiles go back into the bag
      P.hand.push(P.bag.splice(Math.floor(rnd(s) * P.bag.length), 1)[0]);                   // always a random tile
    }
  }
  function beginTurn(s) {
    refill(s);      // also fills the Conclave of games saved before it was endless
    const P = s.P[s.turn];
    if (nexuses(s, s.turn) >= s.throne) { s.winner = s.turn; s.why = 'nexus'; s.phase = 'over'; log(s, s.turn, 'holds the Thrones', 'sigil'); return; }
    Object.assign(s, { phase: 'main', pending: [], plays: C.playsPerTurn, summoned: false, pactN: 0, pactAny: 0, buys: 0, rited: 0 });
    P.ward = 0; rally(s, s.turn);
    let got = 0;                       // Spies on rival Nexuses steal at the start of your turn
    s.hex.forEach((h, i) => { if (h.o >= 0 && h.o !== s.turn && h.s.includes(s.turn) && (HEX[i].nexus || P.faction === 'covenant')) { const t = Math.min(C.spySteal, s.P[h.o].ae); s.P[h.o].ae -= t; got += t; } });
    if (got) { P.ae += got; log(s, s.turn, 'steals ' + got + ' \u00c6 with Spies'); s.ev.push({ k: 'siphon', p: s.turn, n: got }); }
    const mine = realmsOf(s, s.turn).length * C.realmAether;
    if (mine) { P.ae += mine; log(s, s.turn, 'gains ' + mine + ' \u00c6 from ruled Realms'); s.ev.push({ k: 'realm', p: s.turn, n: mine }); }
    const own = buildings(s, s.turn), cit = own.reduce((t, i) => t + (s.b[i] === 'citadel' ? C.citadelAether[levelOf(s, i)] : 0), 0), pray = own.reduce((t, i) => t + (s.b[i] === 'shrine' ? C.shrineAether[levelOf(s, i)] : 0), 0);
    if (cit) { P.ae += cit; log(s, s.turn, 'gains ' + cit + ' \u00c6 from Citadels'); s.ev.push({ k: 'shrine', p: s.turn, n: cit, b: 'citadel' }); }
    if (pray) { P.ae += pray; log(s, s.turn, 'gains ' + pray + ' \u00c6 from Shrines'); s.ev.push({ k: 'shrine', p: s.turn, n: pray }); }
    drawCards(s, s.turn, Math.max(0, C.handLimit - P.hand.length));
    s.ev.push({ k: 'turn', p: s.turn });
  }
  function usable(s, step) {
    const p = s.turn, P = s.P[p];
    if (step.k === 'recruit') return recruitSpots(s, p, step).length > 0 && (!step.cost || P.ae >= step.cost);
    if (step.k === 'spy') { const o = spyOptions(s, p); return P.ae >= spyCost(s, p, step) && (o.place.length || o.from.length || o.remove.length || o.peek.length) > 0; }
    if (step.k === 'build') return buildSpots(s, p, step.b).length > 0;
    if (step.k === 'tunnel') return s.hex[step.from].o === p && tunnelSpots(s, step.from).length > 0;
    if (step.k === 'kill') return P.ae >= step.cost && killTargets(s, p).length > 0;
    return true;
  }
  // +1 Action and +1 Draw happen at once, before the other effects of a tile or a sacrifice
  const atOnce = fx => { const now = e => e.k === 'draw' || e.k === 'surge'; return fx.filter(now).concat(fx.filter(e => !now(e))); };
  const INTERACTIVE = { build: 1, tunnel: 1, march: 1, recruit: 1, spy: 1, kill: 1 };
  function flow(s) {                  // run automatic steps until a decision is needed
    const p = s.turn, P = s.P[p]; if (s.retreat || s.defend) return;      // the defender or the loser decides first
    while (s.winner < 0 && s.pending.length) {
      const e = s.pending[0];
      if (INTERACTIVE[e.k]) {
        if (usable(s, e)) return;
        if (e.k === 'build') { s.pending.shift(); gainAe(s, p, C.noBuild, 'nothing to build or upgrade'); continue; }
        log(s, p, 'cannot use ' + ({ recruit: 'the recruitment', spy: 'the Spy action', kill: 'the poison' })[e.k], 'dim');
        s.ev.push({ k: 'fizzle', p, step: e.k }); s.pending.shift(); continue;
      }
      s.pending.shift();
      if (e.k === 'gather') {
        gainAe(s, p, Math.max(1, nexuses(s, p)) * (e.mul || 1) + e.x);
      } else if (e.k === 'aether') gainAe(s, p, e.n);
      else if (e.k === 'steal') {
        const foe = s.P.map((x, i) => i).filter(i => i !== p).sort((a, b) => s.P[b].ae - s.P[a].ae)[0];
        const t = Math.min(e.n, s.P[foe].ae); s.P[foe].ae -= t; P.ae += t;
        log(s, p, 'steals ' + t + ' \u00c6 from ' + s.P[foe].name);
      } else if (e.k === 'muster') {
        const step = { k: 'recruit', n: e.n, cost: 0, at: 'home' }, to = recruitSpots(s, p, step), n = to.length ? Math.min(e.n, C.maxArmies - s.hex[to[0]].a) : 0;
        if (to.length > 1) { s.pending.unshift(step); continue; }      // several castles: the player chooses
        if (n > 0) { placeForce(s, p, to[0], { a: n, h: 0, m: [] }); s.ev.push({ k: 'recruit', p, hex: to[0], n }); }
        log(s, p, n > 0 ? 'gains ' + n + (n > 1 ? ' armies' : ' army') : 'has no room for more armies', n > 0 ? '' : 'dim');
      } else if (e.k === 'draw') { drawCards(s, p, e.n); s.ev.push({ k: 'draw', p, n: e.n }); }
      else if (e.k === 'sigil') { gainSigils(s, p, e.n, 'tile'); }
      else if (e.k === 'deal') P.deal = (P.deal || 0) + e.n;      // kept until the next purchase
      else if (e.k === 'ward') { P.ward += e.n; log(s, p, 'is warded: +' + e.n + ' Strength while defending'); }
      else if (e.k === 'surge') { s.plays += e.n; s.ev.push({ k: 'surge', p, n: e.n }); }
      else if (e.k === 'pact') { s.pactN += e.n; if (e.any) s.pactAny = 1; }
    }
    if (s.winner >= 0) return;
    if (s.phase === 'patternFx') { s.phase = 'rite'; return; }      // the reward is used, now the sacrifices
    if (s.phase === 'riteFx') {
      s.phase = 'main';
      if (!owned(P).length) { P.hand.push({ u: s.uid++, c: 'march' }); log(s, p, 'receives a March'); }   // nobody is left without tiles
    }
    if (s.phase === 'main' && P.tower.some(Boolean) && (P.tower.every(Boolean) || !owned(P).length)) {
      s.phase = 'rite'; P.stats.rites++; log(s, p, 'begins an Ascension Rite', 'rite'); s.ev.push({ k: 'rite', p });
      s.pats = patterns(colours(P)).map(x => x.id);
      if (s.pats.length === 1) { claim(s, s.pats[0]); flow(s); } else if (s.pats.length) s.phase = 'pattern';      // several: the player chooses one
    }
  }
  // Renewal: whoever can no longer fill a Tower gains basic tiles of the colours they own fewest of
  function renew(s, p) {
    const P = s.P[p], got = [];
    while (got.length < C.renewal && deckSize(P) < 6) {
      const n = { march: 0, recruit: 0, gather: 0, spy: 0 }; owned(P).concat(P.tower.filter(Boolean)).forEach(c => { n[suitOf(c)]++; });
      const c = Object.keys(n).sort((a, b) => n[a] - n[b])[0]; P.spent.push({ u: s.uid++, c }); got.push(D.CARDS[c].name);
    }
    if (got.length) { log(s, p, 'is renewed: gains ' + got.join(' and '), 'rite'); s.ev.push({ k: 'renew', p, text: got.join(' and ') }); }
  }
  function claim(s, id) {
    const p = s.turn, c = colours(s.P[p]), X = D.PATTERNS.find(x => x.id === id), fx = X.gain(c).map(x => Object.assign({}, x));
    log(s, p, 'completes the ' + X.name + ' pattern: ' + D.describe(fx), 'rite'); s.ev.push({ k: 'pattern', p, id, text: D.describe(fx) });
    s.phase = 'patternFx'; s.pending = fx; s.pats = [];
  }
  function gainAe(s, p, n, note) { s.P[p].ae += n; log(s, p, 'gains ' + n + ' \u00c6' + (note ? ' (' + note + ')' : '')); s.ev.push({ k: 'ae', p, n }); }

  function act(s, a) {                // returns '' on success, or the reason it is illegal
    if (s.winner >= 0) return 'The game is over';
    if (a.t === 'retreat' || s.retreat) {      // the loser chooses: one hex away, or home. This can be a rival of the player whose turn it is
      const R = s.retreat; if (!R) return 'Nobody has to retreat'; if (a.t !== 'retreat') return 'The beaten Group must retreat first';
      if (!R.opts.includes(a.hex)) return 'It cannot retreat there';
      retreatTo(s, a.hex); flow(s); return '';
    }
    if (s.defend) {
      const R = s.defend; if (a.t === 'withdraw') { if (!R.opts.includes(a.hex)) return 'It cannot withdraw there'; withdraw(s, a.hex); flow(s); return ''; }
      if (a.t !== 'stand') return 'The defender must stand or withdraw first';
      s.defend = null; s.ev.push({ k: 'move', p: R.ap, path: R.path, f: R.f }); battle(s, R.ap, R.f, R.hex, R.step); discover(s, R.ap, R.hex); flow(s); return '';
    }
    const p = s.turn, P = s.P[p], step = s.pending[0];
    if (s.phase === 'setup') {          // in reverse turn order, each player puts a lone Hero on a free Nexus: their Homeland
      if (a.t !== 'settle') return 'Choose a Nexus for your Hero first';
      if (!settleSpots(s).includes(a.hex)) return 'Choose a free Nexus';
      P.home = a.hex; placeForce(s, p, a.hex, { a: C.startArmies, h: 1, m: [] });
      log(s, p, 'settles in ' + terrain(s, a.hex).name); s.ev.push({ k: 'settle', p, hex: a.hex });
      if (p) { s.turn = p - 1; s.ev.push({ k: 'turn', p: s.turn }); } else beginTurn(s);      // the last player chooses first
      return '';
    }
    switch (a.t) {
      case 'play': {
        if (s.phase !== 'main' || step) return 'Finish the current action first';
        if (s.plays < 1) return 'No actions left this turn';
        const k = P.hand.findIndex(c => c.u === a.u); if (k < 0) return 'Not in hand';
        if (!slotOpen(P.tower, a.slot)) return 'Fill the two slots below first';
        const c = P.hand.splice(k, 1)[0]; P.tower[a.slot] = c; s.plays--;
        const tier = SLOT_TIER[a.slot];       // the slot decides the strength
        { log(s, p, 'plays ' + D.CARDS[c.c].name + ' (L' + (tier + 1) + ')', 'play'); s.pending = atOnce(D.CARDS[c.c].tiers[tier].map(x => Object.assign({}, x))); }
        const n = links(P, a.slot, c.c), suit = D.CARDS[c.c].suit, L = D.LINKS[suit];
        if (n) {
          if (L.atk) { const e = s.pending.find(x => x.k === 'march'); e.atk = (e.atk || 0) + L.atk * n; }
          else s.pending.push(Object.assign({}, L, { n: L.n * n }));
          log(s, p, 'links ' + n + ' ' + D.SUITS[suit] + (n > 1 ? ' hexes' : ' hex') + ': ' + D.linkText(suit, n), 'play');
          s.ev.push({ k: 'link', p, suit, n });
        }
        s.ev.push({ k: 'play', p, c: c.c, slot: a.slot });
        break;
      }
      case 'build': {
        if (!step || step.k !== 'build') return 'Nothing to build';
        if (!buildSpots(s, p, step.b).includes(a.hex)) return 'Build on a free hex beside a Nexus you have';
        s.b = s.b || HEX.map(() => ''); s.bl = s.bl || HEX.map(() => 0); const l = levelOf(s, a.hex) + 1, X = D.BUILDINGS[step.b]; s.b[a.hex] = step.b; s.bl[a.hex] = l; s.pending.shift();
        log(s, p, (l > 1 ? 'upgrades the ' + X.name : 'builds a ' + X.name) + ' in ' + terrain(s, a.hex).name + (l > 1 ? ' to level ' + l : ''), 'rite'); s.ev.push({ k: 'build', p, hex: a.hex, b: step.b, lvl: l, sig: C.buildSigils[l] }); gainSigils(s, p, C.buildSigils[l], X.name + ' level ' + l); break;
      }
      case 'channel': {
        if (s.phase !== 'main' || step) return 'Finish the current action first';
        if (s.plays < 1) return 'No actions left this turn';
        const k = P.hand.findIndex(c => c.u === a.u); if (k < 0) return 'Not in hand';
        const c = P.hand.splice(k, 1)[0]; P.spent.push(c); s.plays--;
        log(s, p, 'channels ' + D.CARDS[c.c].name); gainAe(s, p, 1); break;
      }
      case 'grow': {
        const why = canGrow(s), l = heroLevel(P) + 1; if (why) return why; if (!C.growFaces[l].includes(a.face)) return 'Choose one of the two new faces';
        const d = heroDie(P).slice(), k = weakest(P), old = d[k]; d[k] = a.face; P.die = d; P.lvl = l; P.sig -= C.growCost[l];
        log(s, p, 'pays ' + C.growCost[l] + (C.growCost[l] > 1 ? ' Sigils' : ' Sigil') + ': ' + D.FACTIONS[P.faction].hero + ' grows to level ' + l, 'sigil'); s.ev.push({ k: 'grow', p, lvl: l, face: a.face, old }); return '';
      }
      case 'skip': if (!step) return 'Nothing to skip'; s.pending.shift(); if (step.k === 'build') gainAe(s, p, C.noBuild, 'instead of building'); break;
      case 'march': {
        if (!step || step.k !== 'march') return 'No March available';
        const f = { a: a.a, h: a.h ? 1 : 0, m: a.m || [] };
        if (!validForce(s, p, a.from, f)) return 'That Group cannot march';
        const R = reach(s, p, a.from, f, step.n)[a.to]; if (!R) return 'Out of reach';
        step.src = a.from;
        if (R.fight) step.atk = (step.atk || 0) - stretch(s, p, f, R.dist, step.n, a.from);
        const walk = { k: 'move', p, path: path(s, p, a.from, a.to, f, step.n), f }, opts = R.fight ? withdrawSpots(s, a.to, a.from) : []; if (!opts.length) s.ev.push(walk);
        const h = s.hex[a.from]; h.a -= f.a; if (f.h) h.h = 0; h.m = h.m.filter(x => !f.m.includes(x)); tidy(h);
        s.pending.shift();
        if (R.fight) {
          if (opts.length) { s.defend = { p: s.hex[a.to].o, ap: p, hex: a.to, from: a.from, f, step, opts, path: walk.path }; s.ev.push({ k: 'threat', p, hex: a.to }); }
          else { battle(s, p, f, a.to, step); discover(s, p, a.to); }
        } else { placeForce(s, p, a.to, f); log(s, p, 'marches into ' + terrain(s, a.to).name + (HEX[a.to].nexus ? ' and holds its Nexus' : '')); discover(s, p, a.to); }
        break;
      }
      case 'tunnel': {
        if (!step || step.k !== 'tunnel') return 'No tunnel to use';
        if (!tunnelSpots(s, step.from).includes(a.to)) return 'The tunnel does not lead there';
        const h = s.hex[step.from], f = { a: h.a, h: h.h, m: h.m.slice() }; Object.assign(h, { o: -1, a: 0, h: 0, m: [] }); s.pending.shift();
        placeForce(s, p, a.to, f); log(s, p, 'comes out of the tunnel in ' + terrain(s, a.to).name); s.ev.push({ k: 'tunnel', p, from: step.from, hex: a.to }); discover(s, p, a.to); break;
      }
      case 'recruit': {
        if (!step || step.k !== 'recruit') return 'No recruitment available';
        if (!recruitSpots(s, p, step).includes(a.hex)) return 'Armies cannot arrive there';
        const led = C.pactHero && P.faction === 'pact' && !step.at.match(/hero|field/) && a.hex === heroHex(s, p) && castleOf(s, a.hex) !== p ? C.pactHero - (step.led || 0) : 99;
        const n = Math.min(a.n, step.n, led, C.maxArmies - s.hex[a.hex].a, step.cost ? Math.floor(P.ae / step.cost) : 9);
        if (n < 1) return 'Cannot recruit';
        P.ae -= n * step.cost; placeForce(s, p, a.hex, { a: n, h: 0, m: [] });
        log(s, p, 'recruits ' + n + (n > 1 ? ' armies' : ' army')); s.ev.push({ k: 'recruit', p, hex: a.hex, n });
        if (led < 99) step.led = (step.led || 0) + n;
        step.n -= n; if (step.n < 1 || !usable(s, step)) s.pending.shift();
        break;
      }
      case 'spy': {
        if (!step || step.k !== 'spy') return 'No Spy action available';
        const o = spyOptions(s, p), cost = spyCost(s, p, step);
        if (a.op === 'place') { if (!o.place.includes(a.to)) return 'A Spy must enter a rival-held hex'; s.hex[a.to].s.push(p); P.spies--; log(s, p, 'places a Spy in ' + terrain(s, a.to).name); }
        else if (a.op === 'move') {
          if (!o.from.includes(a.from) || !o.to.includes(a.to)) return 'That Spy cannot move there';
          const h = s.hex[a.from]; h.s.splice(h.s.indexOf(p), 1); s.hex[a.to].s.push(p); log(s, p, 'moves a Spy to ' + terrain(s, a.to).name);
        } else if (a.op === 'remove') {
          if (!o.remove.includes(a.to)) return 'No enemy Spy there';
          const h = s.hex[a.to], k = h.s.findIndex(x => x !== p), v = h.s.splice(k, 1)[0]; s.P[v].spies++; log(s, p, 'removes a Spy of ' + s.P[v].name);
        } else if (a.op === 'peek') {      // look at all secrets of one Realm
          if (!o.peek.includes(a.to)) return 'No secret to look at there';
          const r = HEX[a.to].realm, at = o.peek.filter(i => HEX[i].realm === r); at.forEach(i => s.tok[i].seen.push(p));
          log(s, p, 'peeks at the secrets of ' + D.TERRAIN[s.realms[r]].name); s.ev.push({ k: 'peek', p, realm: r, at });
        } else return 'Unknown Spy action';
        P.ae -= cost; s.pending.shift();
        if (P.faction === 'covenant' && C.whisperAether) gainAe(s, p, C.whisperAether, 'Whisper Network');
        break;
      }
      case 'kill': {
        if (!step || step.k !== 'kill') return 'No poison available';
        if (!killTargets(s, p).includes(a.hex)) return 'Out of reach';
        const h = s.hex[a.hex], v = h.o; P.ae -= step.cost; s.pending.shift();
        if (!h.a) { log(s, p, 'poisons the Hideout of ' + s.P[v].name + ' and finds no army', 'battle'); s.ev.push({ k: 'kill', p, hex: a.hex, miss: 1 }); break; }
        h.a--;
        if (!h.a && !h.h) { h.m.slice().forEach(id => returnMonster(s, id)); tidy(h); }
        log(s, p, 'poisons an army of ' + s.P[v].name, 'battle'); s.ev.push({ k: 'kill', p, hex: a.hex }); break;
      }
      case 'summon': {
        const why = canSummon(s, a.id); if (why) return why;
        if (!summonSpots(s, p).includes(a.hex)) return 'Summon to one of your Groups';
        P.ae -= summonCost(s, a.id); s.summoned = true; s.pactN = 0; s.pactAny = 0; P.stats.summons++;
        P.track.push({ m: a.id, at: D.MONSTERS[a.id].enter - 1 }); s.hex[a.hex].m.push(a.id);
        log(s, p, 'summons ' + D.MONSTERS[a.id].name, 'monster'); s.ev.push({ k: 'summon', p, id: a.id, hex: a.hex }); break;
      }
      case 'pattern': {
        if (s.phase !== 'pattern') return 'No pattern to choose';
        if (!s.pats.includes(a.id)) return 'Your Tower does not show that pattern';
        claim(s, a.id); break;
      }
      case 'rite': {
        if (s.phase !== 'rite') return 'No Rite in progress';
        if (P.tower.filter((c, i) => c && a.sac.includes(i)).length < C.riteMinimum) return 'You must sacrifice at least 1 tile';
        const fx = [];
        P.tower.forEach((c, i) => {
          if (!c) return;
          if (a.sac.includes(i)) { fx.push(...D.CARDS[c.c].sac.map(x => Object.assign({}, x))); P.gone++; if (C.recycle && rankOf(c)) s.decks[rankOf(c)].unshift(c); log(s, p, 'sacrifices ' + D.CARDS[c.c].name, 'rite'); }
          else P.spent.push(c);
        });
        P.tower = [null, null, null, null, null, null]; s.phase = 'riteFx'; s.pending = atOnce(fx); s.rited = 1;
        if (a.sac.length) { s.buys = buys(s) + a.sac.length * C.buysPerSacrifice + (P.faction === 'sunspire' ? 1 : 0); P.deal = (P.deal || 0) + a.sac.length * C.offering; } break;
      }
      case 'buy': {
        const why = canBuy(s, a.u); if (why) return why;
        const c = s.market.find(t => t.u === a.u), K = D.CARDS[c.c], g = K.sigils || 0, cost = price(s, c.c);
        s.market = s.market.filter(t => t !== c); P.ae -= cost; P.sig -= g; s.buys--; P.deal = 0; P.hand.push(c);
        log(s, p, 'buys ' + K.name + ' for ' + cost + ' \u00c6' + (g ? ' and ' + g + (g > 1 ? ' Sigils' : ' Sigil') : ''), 'rite'); s.ev.push({ k: 'buy', p, c: c.c, g }); refill(s); return '';
      }
      case 'end': {
        if (s.phase !== 'main' || step) return 'Finish the current action first';
        if (s.rited) renew(s, p);
        P.track.map(t => t.m).forEach(id => stepMonster(s, id, 1));
        s.turn = (s.turn + 1) % s.n; if (!s.turn) s.round++;
        beginTurn(s); return '';
      }
      default: return 'Unknown action';
    }
    flow(s);
    return '';
  }

  const actor = s => (s.defend ? s.defend.p : s.retreat ? s.retreat.p : s.turn);      // whose decision it is now
  const E = { heroLevel, heroDie, heroStr, weakest, canGrow, levelOf, gateHops, withdrawSpots, buildOwner, covered, buildingAt, buildings, buildSpots, nextLevel, hidden, secretAt, tunnelSpots, blind, shut, castles, castleOf, patterns, colours, pool, fills, plans, reachable, suitOf, ruler, realmsOf, throneFor, targetFor, actor, buys, signature, settleSpots, price, canBuy, rankOf, HEX, NB, NEXUS, DIST, SLOT_TIER, SUPPORT, newGame, clone, act, rnd, terrain, nexuses, heroHex, spiesOut, homeOwner, deckSize, slotOpen, openSlots, links, TOUCH, stretch, renter,
    monsterFree, hops, reach, validForce, recruitSpots, spyCost, spyOptions, killTargets, summonCost, summonSpots, canSummon, battleSetup, odds };
  root.SEPH.engine = E;
  if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
