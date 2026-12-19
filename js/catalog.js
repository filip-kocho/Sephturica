/* The Catalog: every piece of the game with its picture and its rules. All text comes from data.js, so it always matches the rules. */
(function (root) {
  const SEPH = root.SEPH, D = SEPH.data, C = D.CONFIG, A = SEPH.art, E = SEPH.engine;
  // H = picture helpers from ui.js
  let H = null;
  const all = f => Object.keys(D.CARDS).map(c => Object.assign({ c }, D.CARDS[c])).filter(f);
  const grid = (list, cls) => `<div class="cgrid ${cls || ''}">${list.join('')}</div>`;
  const item = (pic, name, sub, text, color) => `<article class="citem" style="--c:${color || '#7d6234'}">${pic}<div><h4>${name}</h4>${sub ? `<small>${sub}</small>` : ''}${text}</div></article>`;
  // a hex tile with its three levels and its Sacrifice effect in full words
  const tile = (K, sub) => `<article class="citem ctile ${K.suit}">${H.fig('t_' + K.c, '#ffffff') || A.suit(K.suit, 'cpic flat')}<div><h4>${H.mark(K.c)}${K.name}</h4><small>${[D.SUITS[K.suit] === K.name ? '' : D.SUITS[K.suit], sub].filter(Boolean).join(' \u00b7 ')}</small>
    <ul>${[2, 1, 0].map(k => `<li>${H.lvl(k)}<span>${H.rich(D.describe(K.tiers[k]))}</span></li>`).join('')}<li class="csac"><b>Sacrifice</b><span>${H.rich(D.describe(K.sac))}</span></li></ul></div></article>`;
  const dice = (die, kind) => `<div class="faces">${die.map(f => A.die(f, kind || 'sm')).join('')}</div>`;

  const PAGES = {
    heroes: ['Heroes', () => `<h3>Hero levels</h3><p class="hint">Every Hero starts at level 1 and can grow on your own turn. You pay with Sigils, and Sigils you pay no longer count for victory.</p>${grid([2, 3].map(l => item(A.sigil('cpic flat sg'), `Level ${l}`, `costs ${C.growCost[l]} ${C.growCost[l] > 1 ? 'Sigils' : 'Sigil'}`, `<p>+${C.growStrength} Strength. Choose one face, which replaces the weakest one:</p>${dice(C.growFaces[l], 'hero sm')}`)))}` + Object.keys(D.FACTIONS).map(f => { const K = D.FACTIONS[f];
      return `<section style="--c:${K.color}"><h3 class="chero">${K.hero}, ${K.title} <small>${K.name}</small></h3><div class="cherorow">${H.hero(f)}${H.heroCard(f, 1)}</div>
        <p class="hint">The two hexes only ${K.hero} has. Both start in the bag.</p>${grid(all(x => x.hero === f).map(x => tile(x)))}</section>`; }).join('')],
    monsters: ['Monsters', () => `<p class="hint">You summon them from The Primal. Tier I needs 1 Nexus, Tier II needs 2 and Tier III needs 3. A Monster stays until it passes Period 5 of your track.</p>${[1, 2, 3].map(t => `<h3>Tier ${'I'.repeat(t)}</h3>${grid(D.MONSTERS.filter(M => M.tier === t).map(M => item(H.beast(M.id), M.name, `${A.ae()} ${M.cost} \u00b7 enters at Period ${M.enter}`, `${A.dieRow(M.die, 'mon sm', `--c:${D.AURA[M.id]}`)}<p>${M.text}</p>${D.paceOf(M) ? `<p><b>${D.paceOf(M)[0]}:</b> ${D.paceOf(M)[1]}.</p>` : ''}`, D.AURA[M.id])))}`).join('')}`],
    basic: ['Basic hexes', () => `<p class="hint">Every player starts with these 10 hexes and 2 hexes of their Hero. The slot in your Tower decides the level: bottom row ${H.lvl(0)}, middle row ${H.lvl(1)}, top ${H.lvl(2)}.</p>${grid(all(x => x.basic).map(x => tile(x, `${C.startBag[x.c]} in each bag`)))}
      <h3>Links</h3><p>Place a hex beside hexes of its own colour in the Tower. For each one it touches you get:</p><ul>${Object.keys(D.LINKS).map(k => `<li><b>${D.SUITS[k]}:</b> ${D.linkText(k, 1)}</li>`).join('')}</ul>`],
    conclave: ['Conclave', () => `<p class="hint">You may buy these after a sacrifice. The Conclave always shows ${C.marketRows[1]} Acolytes, ${C.marketRows[2]} Masters and ${C.marketRows[3]} Relic. Conclave hexes you sacrifice go back under their deck. A Relic is golden only in the Conclave. It has a normal colour and counts as that colour in your Tower.</p>${[1, 2, 3].map(r => `<h3>${D.RANKS[r]}</h3>${grid(all(x => x.rank === r).map(x => tile(x, `${A.ae()}${x.price}${x.sigils ? ` ${A.sigil()}${x.sigils}` : ''}`)))}`).join('')}`],
    buildings: ['Patterns and buildings', () => `<p class="hint">Fill all 6 slots of your Tower. If the colours form a pattern, you raise its building on a free hex around a Nexus you have. You have one of each kind: the same pattern again upgrades it. The Citadel upgrades a Nexus. <b>Grey = any colour.</b></p>${grid(D.PATTERNS.map(x => `<article class="citem cpat">${H.pattern(x)}${H.building(x.build)}<div><h4>${D.BUILDINGS[x.build].name}</h4><small>${D.BUILDINGS[x.build].nexus ? 'Upgrades a Nexus' : 'Stands beside a Nexus'}</small><p>${x.text}.</p><ul class="blv">${D.BUILDINGS[x.build].levels.map((t, i) => `<li><b>Level ${i + 1}</b><span>${t}${H.sigilsAt(i + 1)}</span></li>`).join('')}</ul></div></article>`), 'one')}`],
    tokens: ['Tokens', () => `<h3>Secret tokens</h3><p class="hint">14 tokens lie face down, 2 in each Realm. End a March there to reveal one.</p>${grid([item(H.token('hidden'), 'Face down', '', '<p>Nobody knows what is below. A Spy can peek.</p>')].concat(Object.keys(D.SECRETS).map(k => item(H.token(k), D.SECRETS[k].name, `${C.secrets[k]} in the game`, `<p>${D.SECRETS[k].text}</p>`))))}
      <h3>Other pieces</h3>${grid([
        item(A.sigil('cpic flat sg'), 'Sigil', '', `<p>Win a battle to gain ${C.winSigils}, or ${C.winSigils + C.nexusSigils} on a Nexus. Upgrade a building to level 2 to gain ${C.buildSigils[2]}, and to level 3 to gain ${C.buildSigils[3]}. Pay Sigils to grow your Hero. Reach ${C.targets.skirmish}, ${C.targets.standard} or ${C.targets.epic} to win the game. A Standard game with 4 players needs only ${C.crowdTargets[4].standard}.</p>`),
        item(A.ae('cpic flat aeic'), 'Aether (\u00c6)', '', '<p>The money of the game. Pay for armies, Spies, Monsters and Conclave hexes.</p>'),
        item(A.spy('cpic flat', 'color:#57d8b4'), 'Spy', `${C.spies} for each player`, `<p>On a rival Nexus it steals ${C.spySteal} \u00c6 each turn. On a rival Group that Group rolls ${C.spyDice} fewer army die against you.</p>`),
        item(H.fig('nexus', '#ffffff') || A.suit('gather', 'cpic flat'), 'Nexus', '7 on the map', `<p>The centre of a Realm. Whoever defends it has +${C.nexusDefense} Strength.</p>`),
        item(H.fig('castle', D.FACTIONS.covenant.color) || A.suit('recruit', 'cpic flat'), 'Castle', '', `<p>Rises on each Nexus you take. New armies arrive here. Your first castle is your Homeland: for ${C.homeTruce} rounds no rival can enter it.</p>`)])}`],
    figures: ['Armies and dice', () => `<h3>Figures</h3>${grid([
        item(H.army('covenant'), 'Army', '', '<p>Each army rolls one battle die.</p>', D.FACTIONS.covenant.color),
        item(H.dragon('covenant'), 'Dragon', `${C.dragon} armies`, `<p>Only a figure that saves space. It rolls ${C.dragon} dice. When it loses an army, exchange it for the armies that are left. A hex holds up to ${C.maxArmies / C.dragon} Dragons.</p>`, D.FACTIONS.covenant.color)])}
      <h3>Armies of each Hero</h3><div class="carmies">${Object.keys(D.FACTIONS).map(f => `<span style="color:${D.FACTIONS[f].color}">${H.army(f)}${D.FACTIONS[f].hero}</span>`).join('')}</div>
      <h3>Dice</h3>${grid([item('', 'Battle die', 'one for each army', dice(D.BATTLE_DIE)), item('', 'Battle die in the Voidlands', 'one Miss becomes a skull', dice(D.VOID_DIE))])}
      <ul><li><b>Sword:</b> +1 to your total. Some faces have 2 or 3.</li><li><b>Skull:</b> one enemy army dies.</li><li><b>Cross:</b> a Miss.</li></ul><p class="hint">Each Hero and each Monster has a die of its own. You see them on their pages.</p>`],
    realms: ['Realms', () => `<p class="hint">Each Realm has 7 hexes: 5 of its own terrain and 2 of another one. The terrain of the hex counts in a battle.</p>${grid(Object.keys(D.TERRAIN).map(k => item(H.terrain(k), D.TERRAIN[k].name, '', `<p>${D.TERRAIN[k].text}</p>`)))}
      <h3>Ruling a Realm</h3><p>Hold its Nexus and ${C.realmHexes} more hexes: you gain ${C.realmAether} \u00c6 at the start of each of your turns.</p>`],
  };
  function page(k, h) {
    H = h; const ids = Object.keys(PAGES); if (!ids.includes(k)) k = ids[0];
    return `<h2>Catalog</h2><div class="gtabs">${ids.map(x => `<button class="chip" data-a="cpage" data-k="${x}" aria-pressed="${x === k}">${PAGES[x][0]}</button>`).join('')}</div><div class="guide catalog">${PAGES[k][1]()}</div>`;
  }
  SEPH.catalog = { page, pages: Object.keys(PAGES) };
})(window);
