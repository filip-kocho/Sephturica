/* SEPHTURICA computer opponent: one-turn look-ahead over the real engine, scored by a board evaluation.
   It never reads rivals' hands, secrets it has not seen, or future dice: every trial battle uses throwaway random numbers. */
(function (root) {
  'use strict';
  if (typeof require !== 'undefined' && typeof module !== 'undefined') require('./engine.js');
  const D = root.SEPH.data, E = root.SEPH.engine, C = D.CONFIG;
  if (C.realmValue === undefined) C.realmValue = 6;       // how much the computer wants to rule a Realm

  const KEEP = { march: 2, recruit: 2, gather: 2, spy: 1.2, stormstride: 4, warhorn: 3.4, columns: 4, bloodbanner: 4, quickening: 3.6, levy: 3.6,
    muster: 3.6, herocall: 3, aegis: 2.6, well: 3.8, hymn: 4.2, tithe: 3, primalpact: 2.6, decree: 4.4, whispers: 2.6, chalice: 3.6, ledger: 2.4, forgery: 1.6,
    veilwalk: 2.4, nighttithe: 3, rootpath: 3.4, grovecall: 3.2, vanguard: 3.4, winterlevy: 3.2, wildcharge: 3.6, stoke: 3.8, caravan: 3.4, mirage: 3.6, beastrite: 3, poisonfen: 3, shieldwall: 2.8, deepforge: 3.2,
    thronebreaker: 8, eternalwar: 9.5, legioncrown: 8.5, nexusheart: 8, primalgate: 6.5, shadowregent: 7 };

  const BUILT = { tower: [0, 2.8, 5.2, 7.4], shrine: [0, 4.5, 9, 13.5], gate: [0, 2.8, 5.6, 8], hideout: [0, 2.8, 5.2, 7.4], citadel: [0, 5, 10, 15] };      // worth of a building by level

  function power(s, i) {
    const h = s.hex[i]; if (h.o < 0) return 0;
    return h.a * 0.95 + (h.h ? E.heroStr(s.P[h.o]) + 1 : 0) + h.m.reduce((t, id) => t + D.MONSTERS[id].tier * 0.6 + 1, 0) + (E.HEX[i].nexus ? C.nexusDefense * 0.5 : 0) + C.watchStrength[E.covered(s, i, 'tower')] + C.citadelStrength[E.covered(s, i, 'citadel')];
  }
  function sideScore(s, p) {
    const P = s.P[p]; let v = 0;
    const left = s.target - P.sig;
    v += P.sig * 11 + (left <= 2 ? (3 - left) * 7 : 0);
    v += Math.min(P.ae, 8) * 1.0 + Math.max(0, P.ae - 8) * 0.25;
    v += P.ward * 0.5;
    const goals = E.NEXUS.filter(j => { const o = E.homeOwner(s, j); return s.hex[j].o !== p && !E.shut(s, j, p) && (o < 0 || o === p || s.hex[j].o >= 0 || s.round >= C.homeTruce); });
    const open = s.round >= C.homeTruce;      // from now on Homelands need defenders
    if (P.home >= 0 && !P.lost && s.hex[P.home].o !== p) { const near = open ? s.hex.reduce((m, h, i) => (h.o >= 0 && h.o !== p ? Math.min(m, E.DIST[i][P.home]) : m), 9) : 9; v += near > 3 ? 4 : near > 1 ? 2 : 0; }
    if (P.lost) v -= 3; if (P.exile) v -= 8; if (P.home >= 0 && !E.castles(s, p).length) v -= 8;
    let nx = 0, gates = 0;
    const foes = []; s.hex.forEach((h, i) => { if (h.o >= 0 && h.o !== p) foes.push([i, power(s, i)]); });
    s.hex.forEach((h, i) => {
      if (h.s.includes(p)) v += h.o < 0 ? 0.1 : E.HEX[i].nexus ? 2.2 : (P.faction === 'covenant' ? 2.6 : 0.7) + (h.h ? 0.5 : 0);
      if (h.o !== p) return;
      if (h.s.length) v -= h.s.length * (E.HEX[i].nexus ? 1.3 : 0.6);
      v += h.a * 2.1;
      const pw = power(s, i), home = E.homeOwner(s, i) === p && !open;
      let threat = 0; if (!home) for (const [j, q] of foes) { const d = E.DIST[i][j]; if (d <= 3) threat = Math.max(threat, q - (d - 1) * 1.2); }
      if (E.HEX[i].nexus) { nx++; v += 7 + Math.min(pw, 5) * 0.5 - (threat > pw ? Math.min(4, (threat - pw) * 1.3) : 0); }
      else {
        // march toward the nearest Nexus we do not hold
        let best = 9; for (const j of goals) best = Math.min(best, E.DIST[i][j] + (s.hex[j].o >= 0 ? Math.max(0, power(s, j) - pw) * 0.6 : 0));
        v += (h.a + (h.h ? 1.5 : 0)) * Math.max(0, 4 - best) * 0.55;
        if (threat > pw) v -= Math.min(3, threat - pw) + (h.h ? 2 : 0);
      }
      if (h.h && !home) v += 1;
    });
    for (const i of E.buildings(s, p)) { const b = s.b[i], l = E.levelOf(s, i); v += BUILT[b][l] + (b === 'gate' && ++gates > 1 ? 1 : 0); }
    v += [0, 0, 6, 10][E.heroLevel(P)];
    // buried secrets: shards, those it has looked at, and those within reach of its Groups
    v += (P.shards || 0) * 3;
    (s.tok || []).forEach((t, i) => { if (!t) return; let d = 9; s.hex.forEach((h, j) => { if (h.o === p) d = Math.min(d, E.DIST[i][j]); }); if (t.seen.includes(p)) v += d <= 3 ? 0.5 : 0.2; if (d <= 2) v += t.k === 'beast' ? 0 : d === 1 ? 0.5 : 0.25; });
    if (nx >= s.throne) v += 26; else if (nx === s.throne - 1) v += 4;
    for (let r = 0; r < 7; r++) if (s.hex[r * 7].o === p) { let k = 0; for (let q = 1; q < 7; q++) if (s.hex[r * 7 + q].o === p) k++; v += k >= C.realmHexes ? C.realmValue : k * C.realmValue * 0.25; }
    P.track.forEach(t => { v += D.MONSTERS[t.m].tier * (1.25 + 0.25 * (5 - t.at)); });
    return v;
  }
  function evaluate(s, p) {
    if (s.winner >= 0) return s.winner === p ? 1e5 : -1e5;
    let foe = -1e9, sum = 0;
    for (let i = 0; i < s.n; i++) if (i !== p) {
      let f = sideScore(s, i); if (E.nexuses(s, i) >= s.throne) f += 60;   // about to win: must be stopped
      foe = Math.max(foe, f); sum += f;
    }
    return sideScore(s, p) - 0.55 * foe - 0.25 * sum / (s.n - 1);
  }

  function forces(s, i) {
    const h = s.hex[i], out = [], all = h.m.slice();
    const sizes = h.a ? [...new Set([h.a, h.a - 1, Math.ceil(h.a / 2)])].filter(x => x >= 0) : [0];
    for (const a of sizes) for (const hero of h.h ? [1, 0] : [0]) {
      if (!a && !hero) continue;
      out.push({ a, h: hero, m: all });
      if (all.length && (h.a - a || (h.h && !hero))) out.push({ a, h: hero, m: [] });
    }
    return out;
  }
  function stepActions(s) {
    const p = s.turn, e = s.pending[0], A = [{ t: 'skip' }];
    if (e.k === 'march') {
      s.hex.forEach((h, i) => {
        if (h.o !== p) return;
        for (const f of forces(s, i)) {
          if (!E.validForce(s, p, i, f)) continue;
          const R = E.reach(s, p, i, f, e.n);
          for (const j in R) A.push({ t: 'march', from: i, to: +j, a: f.a, h: f.h, m: f.m, fight: R[j].fight });
        }
      });
    } else if (e.k === 'recruit') E.recruitSpots(s, p, e).forEach(hex => { A.push({ t: 'recruit', hex, n: e.n }); if (e.n > 2) A.push({ t: 'recruit', hex, n: 2 }); });
    else if (e.k === 'spy') { const o = E.spyOptions(s, p); o.place.filter(i => s.P[p].faction === 'covenant' || E.HEX[i].nexus || s.hex[i].h || s.hex[i].a > 2).forEach(to => A.push({ t: 'spy', op: 'place', to })); o.remove.forEach(to => A.push({ t: 'spy', op: 'remove', to })); [...new Map(o.peek.map(i => [E.HEX[i].realm, i])).values()].forEach(to => A.push({ t: 'spy', op: 'peek', to }));
      const idle = o.from.filter(i => !(E.HEX[i].nexus && s.hex[i].o >= 0)).slice(0, 2); for (const from of idle) o.to.filter(i => E.HEX[i].nexus).forEach(to => A.push({ t: 'spy', op: 'move', from, to })); }
    else if (e.k === 'build') E.buildSpots(s, p, e.b).forEach(hex => A.push({ t: 'build', hex }));
    else if (e.k === 'tunnel') E.tunnelSpots(s, e.from).forEach(to => A.push({ t: 'tunnel', to }));
    else if (e.k === 'kill') E.killTargets(s, p).forEach(hex => A.push({ t: 'kill', hex }));
    return A;
  }
  let salt = 1;
  function tryAct(s, a, p, deep) {
    const n = a.fight || (a.t === 'march' && (E.secretAt(s, a.to) || {}).k === 'beast') ? 4 : 1; let sum = 0, guess = null;
    for (let i = 0; i < n; i++) {
      const c = E.clone(s); c.rng = (salt = (salt * 48271) % 2147483647) | 0;
      if (E.act(c, a)) return -1e9;
      if (c.defend) { if (!guess) guess = { w: quickDefend(c) }; E.act(c, guess.w); }
      if (c.retreat) E.act(c, { t: 'retreat', hex: quickRetreat(c) });
      sum += (deep && c.winner < 0 && c.pending.length ? bestStep(c, p, false).v : evaluate(c, p)) + (c.winner < 0 && c.turn === p ? 2.2 * Math.max(0, c.plays + (a.t === 'play' || a.t === 'channel' ? 1 : 0) - s.plays) + 0.7 * Math.max(0, c.P[p].hand.length - s.P[p].hand.length + 1) : 0);
    }
    return sum / n;
  }
  // Stand or withdraw: a guess for the look-ahead of the attacker, and the real choice of the defender
  const away = s => { const R = s.defend, own = R.opts.find(i => s.hex[i].o === R.p); return { t: 'withdraw', hex: own !== undefined ? own : R.opts[0] }; };
  function quickDefend(s) { const R = s.defend; return E.odds(s, R.ap, R.f, R.hex, R.step.atk || 0, R.step.src, 40).win > 0.66 ? away(s) : { t: 'stand' }; }
  function defend(s) {
    const R = s.defend, N = 10; let stand = 0;
    for (let i = 0; i < N; i++) { const c = E.clone(s); c.rng = (salt = (salt * 48271) % 2147483647) | 0; E.act(c, { t: 'stand' }); if (c.retreat) E.act(c, { t: 'retreat', hex: quickRetreat(c) }); stand += evaluate(c, R.p) / N; }
    return R.opts.map(hex => { const c = E.clone(s); E.act(c, { t: 'withdraw', hex }); return [evaluate(c, R.p), { t: 'withdraw', hex }]; }).concat([[stand, { t: 'stand' }]]).sort((a, b) => b[0] - a[0])[0][1];
  }
  // where a beaten Group goes: a guess for the look-ahead, and the real choice
  const quickRetreat = s => { const R = s.retreat, own = R.opts.find(i => s.hex[i].o === R.p); return own !== undefined ? own : R.opts.includes(s.P[R.p].home) ? s.P[R.p].home : R.opts[0]; };
  function retreat(s) {
    const R = s.retreat, all = R.opts;
    return all.map(hex => { const c = E.clone(s); E.act(c, { t: 'retreat', hex }); return [evaluate(c, R.p), { t: 'retreat', hex }]; }).sort((a, b) => b[0] - a[0])[0][1];
  }
  function bestStep(s, p, deep) {
    let best = { v: -1e9, a: { t: 'skip' } };
    for (const a of stepActions(s)) { const v = tryAct(s, a, p, deep && s.pending.length > 1); if (v > best.v) best = { v, a }; }
    return best;
  }
  // Tower Patterns: what each is worth, and the average worth of a Tower that is still being filled
  const PATTERN = { tower: 3, shrine: 4.5, gate: 2.8, hideout: 3, citadel: 5 };
  const hope = new Map();
  function patternHope(s, P, slot, card) {
    const c = E.colours(P); c[slot] = E.suitOf(card); const left = c.filter(x => !x).length; if (left > 4) return 0;
    const lv = D.PATTERNS.map(x => E.nextLevel(s, s.turn, x.build)), best = d => E.patterns(d).reduce((t, x) => { const l = lv[D.PATTERNS.indexOf(x)]; return Math.max(t, (l ? PATTERN[x.id] : 1.5) + 9 * (C.buildSigils[l] || 0)); }, 0);
    if (!left) return E.patterns(c).length > 1 ? best(c) : 0;      // a single pattern is already part of the look-ahead
    const n = E.pool(P, card), key = c.join() + '|' + lv.join('') + '|' + Object.keys(D.SUITS).map(k => n[k] || 0); if (hope.has(key)) return hope.get(key);
    let v = 0; E.fills(c, n, (d, w) => { v += w * best(d); }); if (hope.size > 5000) hope.clear(); hope.set(key, v * 0.8); return v * 0.8;
  }
  function riteChoice(s) {
    const P = s.P[s.turn], T = P.tower; let size = E.deckSize(P);
    const worth = c => {
      const total = D.CARDS[c.c].sac.reduce((t, e) => t + (e.k === 'sigil' ? (P.sig + e.n >= s.target ? 99 : 5 * e.n) : e.k === 'aether' ? e.n * 0.7
        : e.k === 'recruit' ? e.n * 1.4 : e.k === 'kill' ? 3 : e.k === 'march' ? 1.6 + (e.atk || 0) * 0.8 + (e.glory ? 3 : 0) : e.k === 'steal' ? 3 : e.k === 'deal' ? 1.5 : e.n || 1), 0);
      return total + (P.ae >= 1 ? 0.8 : 0.2) - KEEP[c.c];
    };
    const order = T.map((c, i) => [c ? worth(c) : -99, i]).sort((a, b) => b[0] - a[0]), sac = [];
    // each sacrifice also opens one purchase: what are the best tiles we could pay for worth?
    const gain = s.market.filter(t => !(D.CARDS[t.c].sigils && (P.sig < D.CARDS[t.c].sigils || s.target - P.sig <= 3 || s.round > 8)))
      .map(t => [KEEP[t.c] * 1.35 + 1.5 - E.price(s, t.c) * 0.95 - (D.CARDS[t.c].sigils || 0) * 6, E.price(s, t.c)]).sort((a, b) => b[0] - a[0]); let purse = P.ae + 1;
    for (const [w, i] of order) {
      if (w <= -99) continue; const k = gain.findIndex(g => g[0] > 0.6 && g[1] <= purse), g = k < 0 ? 0 : gain[k][0];
      if (w > 50 || (w > 0 && size > 7) || (g && w + g > 0)) { sac.push(i); if (g) { purse -= gain[k][1]; gain.splice(k, 1); } else size--; }
    }
    if (!sac.length) sac.push(order[0][1]);      // every Rite demands a sacrifice: give up the least useful tile
    return { t: 'rite', sac };
  }
  // Conclave: is a tile worth its price? Sigils are also victory points, so a Relic must come early
  function shop(s) {
    const p = s.turn, P = s.P[p], size = E.deckSize(P); let best = null;
    for (const t of s.market) {
      if (E.canBuy(s, t.u)) continue;
      const K = D.CARDS[t.c], g = K.sigils || 0; if (g && (s.target - P.sig <= 3 || s.round > 8)) continue;
      const v = KEEP[t.c] * 1.35 + (size < 7 ? 4 : size < 11 ? 1.5 : size > 15 ? -2 : 0) - E.price(s, t.c) * 0.95 - g * 6;
      if (v > 0.6 && (!best || v > best.v)) best = { v, a: { t: 'buy', u: t.u } };
    }
    return best;
  }
  // a home Nexus should be close to free Nexuses and far from rival Homelands
  function settle(s) {
    const homes = s.P.map(P => P.home).filter(i => i >= 0), free = E.settleSpots(s);
    const score = i => free.reduce((t, j) => t + (j === i ? 0 : 2 / E.DIST[i][j]), 0) - homes.reduce((t, j) => t + 3 / E.DIST[i][j], 0) + Math.random() * 0.5;
    return { t: 'settle', hex: free.map(i => [score(i), i]).sort((a, b) => b[0] - a[0])[0][1] };
  }
  function next(s, level) {
    s = E.blind(s, E.actor(s));
    if (s.defend) return defend(s);
    if (s.retreat) return retreat(s);
    if (s.phase === 'setup') return settle(s);
    const p = s.turn, P = s.P[p], noise = level === 'novice' ? 5 : 0.3;
    if (s.phase === 'rite') return riteChoice(s);
    if (s.phase === 'pattern') return s.pats.map(id => ({ v: tryAct(s, { t: 'pattern', id }, p, true), a: { t: 'pattern', id } })).sort((a, b) => b.v - a.v)[0].a;
    if (s.pending.length) return bestStep(s, p, true).a;

    if (!E.canGrow(s)) {      // a Sigil is worth more as growth while the game is young
      const l = E.heroLevel(P) + 1, rest = Math.min(...s.P.map(x => s.target - x.sig)) / s.target;
      if (rest > (l === 2 ? 0.5 : 0.6)) return { t: 'grow', face: C.growFaces[l][Math.random() < 0.6 ? 0 : 1] };
    }
    const base = evaluate(s, p); let best = { v: -1e9, a: { t: 'end' } };
    const seen = new Set();
    if (s.plays > 0) for (const c of P.hand) {
      const key = c.c; if (seen.has(key)) continue; seen.add(key);
      const tiers = new Map();
      for (const slot of E.openSlots(P)) {
        const tier = E.SLOT_TIER[slot], kind = tier + '/' + E.links(P, slot, c.c); const full = P.tower.filter(Boolean).length > 4; if (full || !tiers.has(kind)) tiers.set(kind, tryAct(s, { t: 'play', u: c.u, slot }, p, true));      // the place matters only for patterns
        const v = tiers.get(kind) + patternHope(s, P, slot, c) + 1.2 + Math.random() * noise; if (v > best.v) best = { v, a: { t: 'play', u: c.u, slot } };
      }
      const v = tryAct(s, { t: 'channel', u: c.u }, p, false) + Math.random() * noise; if (v > best.v) best = { v, a: { t: 'channel', u: c.u } };
    }
    const deal = shop(s); if (deal && base + deal.v > best.v) best = { v: base + deal.v, a: deal.a };
    if (!s.summoned) for (const M of D.MONSTERS) {
      if (E.canSummon(s, M.id)) continue;
      for (const hex of E.summonSpots(s, p)) {
        const v = tryAct(s, { t: 'summon', id: M.id, hex }, p, false) + (s.hex[hex].h ? 1.2 : 0) + M.tier * 0.8 + Math.random() * noise;
        if (v > base + 1.2 && v > best.v) best = { v, a: { t: 'summon', id: M.id, hex } };
      }
    }
    return best.a;
  }
  root.SEPH.ai = { next, evaluate };
  if (typeof module !== 'undefined') module.exports = root.SEPH.ai;
})(typeof window !== 'undefined' ? window : globalThis);
