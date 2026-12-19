/* Plays full computer-vs-computer games and checks the rules hold after every action.
   node tests/sim.js [games per player count] [target Sigils, 0 = standard] [player count, omit for all] */
const D = require('../js/data.js'), E = require('../js/engine.js'), AI = require('../js/ai.js');
const N = +process.argv[2] || 20, target = +process.argv[3] || undefined;
const F = Object.keys(D.FACTIONS);

function check(s, last) {
  const bad = m => { throw new Error(m + ' after ' + JSON.stringify(last)); };
  s.hex.forEach((h, i) => {
    if (h.a < 0 || h.a > D.CONFIG.maxArmies) bad('army count ' + h.a);
    if ((h.o >= 0) !== !!(h.a || h.h)) bad('ownership at ' + i);
    if (h.m.length && h.o < 0) bad('lone monster'); const T = D.TERRAIN; if (!T[s.terr[i]]) bad('terrain'); if (h.m.length > 2) bad('too many monsters');
    h.m.forEach(id => { if (E.renter(s, id) !== h.o) bad('monster ' + id + ' not on track'); });
    const ho = E.homeOwner(s, i); if (ho >= 0 && h.o >= 0 && h.o !== ho) bad('Homeland not marked as lost'); if (s.round <= D.CONFIG.homeTruce && s.P.some(P => P.lost)) bad('Homeland entered too early');
  });
  s.P.forEach(P => P.track.forEach(t => { if (t.at < 0 || t.at > 4) bad('track position ' + t.at); if (s.hex.filter(h => h.m.includes(t.m)).length + (s.retreat && s.retreat.f.m.includes(t.m) ? 1 : 0) + (s.defend && s.defend.f.m.includes(t.m) ? 1 : 0) !== 1) bad('track monster missing'); }));
  s.P.forEach((P, p) => {
    if (s.hex.filter(h => h.o === p && h.h).length + (s.retreat && s.retreat.p === p && s.retreat.f.h ? 1 : 0) + (s.defend && s.defend.ap === p && s.defend.f.h ? 1 : 0) !== (P.home < 0 || P.exile ? 0 : 1)) bad('hero count'); if (P.sig < 0) bad('negative sigils'); if ((P.shards || 0) > 2) bad('shards'); if (P.ae < 0) bad('negative aether');
    if (P.spies + E.spiesOut(s, p) !== 3) bad('spies'); if (P.gone < P.stats.rites - (s.turn === p && /^(rite|pattern|patternFx)$/.test(s.phase) ? 1 : 0)) bad('Rite without a sacrifice');
  });
  (s.b || []).forEach((b, i) => { if (b && (!D.BUILDINGS[b] || !E.HEX[i].nexus !== !D.BUILDINGS[b].nexus || !(s.bl[i] >= 1 && s.bl[i] <= 3))) bad('building at ' + i); });
  s.P.forEach(P => { if (E.heroLevel(P) > 3 || E.heroDie(P).length !== 6) bad('Hero level'); });
  if (s.phase === 'pattern' && (s.pats.length < 2 || s.pending.length)) bad('pattern choice');
  const cards = s.market.length + s.decks[1].length + s.decks[2].length + s.decks[3].length + s.P.reduce((t, P) => t + E.deckSize(P) + P.gone, 0), extra = s.P.length * 12 + Object.values(D.CARDS).reduce((t, K) => t + (K.rank ? D.CONFIG.marketCopies[K.rank] : 0), 0) + (s.extra || 0);
  for (const R of [1, 2, 3]) if (s.market.filter(t => D.CARDS[t.c].rank === R).length !== D.CONFIG.marketRows[R]) bad('Conclave row ' + R + ' is not full');
  if (cards < extra) bad('cards vanished');
  if (D.CONFIG.recycle) { const K = t => t && D.CARDS[t.c].rank, all = [...s.market, ...s.decks[1], ...s.decks[2], ...s.decks[3], ...s.P.flatMap(P => [...P.hand, ...P.bag, ...P.spent, ...P.tower])].filter(K); if (all.length !== Object.values(D.CARDS).reduce((t, K) => t + (K.rank ? D.CONFIG.marketCopies[K.rank] : 0), 0) + (s.extra || 0)) bad('Conclave tiles: ' + all.length); if (new Set(all.map(t => t.u)).size !== all.length) bad('a tile exists twice'); }
}
if (process.env.OV) Object.assign(D.CONFIG, JSON.parse(process.env.OV));
function sameCopy(s) {      // a copy is equal, and playing on with it never changes the original
  const strip = x => JSON.stringify(Object.assign({}, x, { log: 0, ev: 0 })), was = strip(s), c = E.clone(s); if (strip(c) !== was) throw new Error('copy differs');
  for (let i = 0; i < 12 && c.winner < 0; i++) E.act(c, AI.next(c, 'novice')); if (strip(s) !== was) throw new Error('a copy changed the original');
}
let bad = 0;
function secrets(s) {      // one on each of the two odd hexes of a Realm, and the right mix
  const C = D.CONFIG.secrets, n = {}; s.tok.forEach((t, i) => { if (t) { n[t.k] = (n[t.k] || 0) + 1; if (E.HEX[i].nexus || s.terr[i] === s.realms[E.HEX[i].realm]) throw new Error('secret on the wrong hex'); } });
  for (const k in C) if (n[k] !== C[k]) throw new Error('secrets ' + k); for (let r = 0; r < 7; r++) if (s.tok.slice(r * 7, r * 7 + 7).filter(Boolean).length !== 2) throw new Error('secrets per Realm');
  if (E.blind(s, 0).tok.some(t => t && t.k !== '?')) throw new Error('the computer sees hidden secrets');
}
for (const n of process.argv[4] ? [+process.argv[4]] : [2, 3, 4]) {
  const win = {}, seen = {}, seat = [0, 0, 0, 0], why = {}, rounds = [], sizes = []; let lostWin = 0; let battles = 0, summons = 0, rites = 0, atk = 0, capped = 0; const acts = {}, t0 = Date.now();
  for (let k = 0; k < N; k++) {
    const fs = F.slice(); for (let i = F.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [fs[i], fs[j]] = [fs[j], fs[i]]; }
    const s = E.newGame({ seed: Math.random() * 1e9, target, players: fs.slice(0, n).map(f => ({ faction: f, name: f })) });
    s.P.forEach(P => { seen[P.faction] = (seen[P.faction] || 0) + 1; });
    for (let r = 0; r < 7; r++) { const T = s.terr.slice(r * 7, r * 7 + 7), m = T.filter(x => x === s.realms[r]).length; const odd = [1, 2, 3, 4, 5, 6].filter(k => T[k] !== s.realms[r]); if (m !== 5 || T[0] !== s.realms[r] || new Set(T).size !== 2 || E.DIST[r * 7 + odd[0]][r * 7 + odd[1]] !== 1) throw new Error('region terrain'); } if (F.length && Object.keys(D.TERRAIN).some(k => s.terr.filter(x => x === k).length !== 7)) throw new Error('terrain count');
    if (D.CONFIG.secrets.shard) secrets(s); let c = 0;
    try {
      while (s.winner < 0 && s.round <= 60 && c++ < 6000) {
        if (c % 80 === 40) sameCopy(s);
        const a = AI.next(s, 'adept'), e = E.act(s, a); acts[a.t] = (acts[a.t] || 0) + 1; if (e) throw new Error('illegal: ' + e + ' ' + JSON.stringify(a));
        s.ev.forEach(x => { if (x.k === 'grow') acts['lvl' + x.lvl] = (acts['lvl' + x.lvl] || 0) + 1; if (x.k === 'withdraw') acts.withdraw = (acts.withdraw || 0) + 1; if (x.k === 'build' && x.lvl > 1) acts['up_' + x.b] = (acts['up_' + x.b] || 0) + 1; if (x.k === 'build') { acts['b_' + x.b] = (acts['b_' + x.b] || 0) + 1; } if (x.k === 'dragon') acts.dragon = (acts.dragon || 0) + 1; if (x.k === 'shrine') acts.shrineAe = (acts.shrineAe || 0) + x.n; if (x.k === 'castle' && x.big) acts.homes = (acts.homes || 0) + 1; if (x.k === 'exile' && x.hero) acts.exile = (acts.exile || 0) + 1; if (x.k === 'secret') { acts.secret = (acts.secret || 0) + 1; acts['s_' + x.id] = (acts['s_' + x.id] || 0) + 1; if (s.round <= 5) acts.early = (acts.early || 0) + 1; if (x.fight && x.fight.won) acts.tamed = (acts.tamed || 0) + 1; if (/become 1/.test(x.text)) acts.shardSigil = (acts.shardSigil || 0) + 1; } if (x.k === 'peek') acts.peek = (acts.peek || 0) + 1; if (x.k === 'tunnel') acts.dug = (acts.dug || 0) + 1; if (x.k === 'rally') acts.rally = (acts.rally || 0) + 1; if (x.k === 'pattern') acts[x.id] = (acts[x.id] || 0) + 1; if (x.k === 'battle') { battles++; if (x.b.result === 'at') atk++; if (x.b.result === 'tie') acts.tie = (acts.tie || 0) + 1; for (const k of ['at', 'df']) { const X = x.b[k], sum = X.rolls.concat(X.hrolls, X.mrolls); if (X.total !== X.strength + sum.reduce((t, f) => t + D.hits(f), 0)) throw new Error('total'); if (X.rolls.length > X.a) throw new Error('army dice'); acts.dead = (acts.dead || 0) + X.loss; } } if (x.k === 'buy') acts['buy' + D.CARDS[x.c].rank] = (acts['buy' + D.CARDS[x.c].rank] || 0) + 1; if (x.k === 'retreat') { const q = x.to === s.P[x.p].home ? 'toHome' : 'toHex'; acts[q] = (acts[q] || 0) + 1; } if (x.k === 'siphon') acts.siphon = (acts.siphon || 0) + x.n; if (x.k === 'link') acts.link = (acts.link || 0) + x.n; }); s.ev = []; check(s, a);
      }
    } catch (e) { bad++; console.log(e.stack.split('\n').slice(0, 4).join('\n')); continue; }
    if (s.winner < 0) { capped++; continue; }
    s.P.forEach(P => sizes.push(E.deckSize(P))); const W = s.P[s.winner]; if (W.lost) lostWin++; win[W.faction] = (win[W.faction] || 0) + 1; seat[s.winner]++; why[s.why] = (why[s.why] || 0) + 1; rounds.push(s.round);
    s.P.forEach(P => { summons += P.stats.summons; rites += P.stats.rites; });
  }
  if (process.env.RAW) { console.log('RAW' + JSON.stringify({ n, win, seen, seat, why, rounds, battles, atk, capped })); continue; }
  rounds.sort((a, b) => a - b);
  console.log(`\n${n} players: rounds min ${rounds[0]} median ${rounds[rounds.length >> 1]} max ${rounds[rounds.length - 1]}, capped ${capped}, by`, why);
  console.log('  win rate by faction', F.map(f => f + ' ' + Math.round(100 * (win[f] || 0) / (seen[f] || 1)) + '%').join(', '), '| by seat', seat.slice(0, n).join('/'));
  sizes.sort((a, b) => a - b); console.log(`  tiles owned at the end: lowest ${sizes[0]}, median ${sizes[sizes.length >> 1]}, under 6: ${Math.round(100 * sizes.filter(x => x < 6).length / sizes.length)}%`);
  console.log(`  Homelands changing hands per game ${((acts.homes || 0) / N).toFixed(1)}, Heroes driven off ${((acts.exile || 0) / N).toFixed(2)}, rallies ${((acts.rally || 0) / N).toFixed(2)}, winners who had lost their Homeland at the end ${lostWin}`);
  console.log(`  secrets per game: ${((acts.secret || 0) / N).toFixed(1)} of 14 revealed, ${((acts.early || 0) / N).toFixed(1)} by round 5; peeks ${((acts.peek || 0) / N).toFixed(1)}; Sigils from shards ${((acts.shardSigil || 0) / N).toFixed(2)}; beasts beaten ${acts.tamed || 0} of ${acts.s_beast || 0}; tunnels used ${acts.dug || 0} of ${acts.s_tunnel || 0}`);
  console.log('  built per game: ' + Object.keys(D.BUILDINGS).map(b => D.BUILDINGS[b].name + ' ' + ((acts['b_' + b] || 0) / N).toFixed(1) + ' (upgrades ' + ((acts['up_' + b] || 0) / N).toFixed(1) + ')').join(', ') + '; withdrawals ' + ((acts.withdraw || 0) / N).toFixed(1) + '; Heroes to level 2/3 ' + ((acts.lvl2 || 0) / N).toFixed(1) + '/' + ((acts.lvl3 || 0) / N).toFixed(1) + '; Dragons formed ' + ((acts.dragon || 0) / N).toFixed(1) + '; Aether from Shrines ' + ((acts.shrineAe || 0) / N).toFixed(1));
  console.log('  patterns per game: ' + D.PATTERNS.map(x => x.name + ' ' + ((acts[x.id] || 0) / N).toFixed(1)).join(', '));
  console.log(`  per game: ${(battles / N).toFixed(1)} battles (attacker wins ${Math.round(100 * atk / battles)}%), ${(summons / N).toFixed(1)} summons, ${(rites / N).toFixed(1)} rites, tiles played/channelled ${(acts.play / N).toFixed(0)}/${((acts.channel || 0) / N).toFixed(0)}, links ${((acts.link || 0) / N).toFixed(1)}, bought ${['buy1', 'buy2', 'buy3'].map(k => ((acts[k] || 0) / N).toFixed(1)).join('/')}, spy actions ${((acts.spy || 0) / N).toFixed(1)}, stolen by Spies ${((acts.siphon || 0) / N).toFixed(1)}; draws ${((acts.tie || 0) / N).toFixed(1)}, armies killed ${((acts.dead || 0) / N).toFixed(1)}, retreats one hex/home ${((acts.toHex || 0) / N).toFixed(1)}/${((acts.toHome || 0) / N).toFixed(1)}; ${((Date.now() - t0) / N / 1000).toFixed(1)}s`);
}
console.log(bad ? '\nFAILED games: ' + bad : process.env.RAW ? '' : '\nAll rule checks passed');
process.exit(bad ? 1 : 0);
