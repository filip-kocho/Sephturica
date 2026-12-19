/* The rule book and the tips of the guided first game. Only text and pictures: no rules are decided here. */
(function () {
  'use strict';
  const D = SEPH.data, E = SEPH.engine, A = SEPH.art, C = D.CONFIG;
  const COLOR = { march: 'var(--march)', recruit: 'var(--recruit)', gather: 'var(--gather)', spy: 'var(--spy)' };
  const kind = k => `<b style="color:color-mix(in srgb,${COLOR[k]} 70%,#fff)">${D.SUITS[k]}</b>`;
  const hexPath = 'M0-20 17.300-10V10L0 20-17.300 10V-10Z';
  const hexAt = (x, y, fill, text, o) => `<g transform="translate(${x} ${y})"><path d="${hexPath}" fill="${fill}" stroke="${(o || {}).line || '#f6e2ae'}" stroke-width="1.500" ${(o || {}).dash ? 'stroke-dasharray="3 3"' : ''}/><text y="5" text-anchor="middle">${text}</text></g>`;
  const none = { line: '#8d73b5', dash: 1 }, shut = '#1b1329';
  // the six slots of a Tower, bottom row first; each entry is a colour or empty
  const towerPic = (c, alt) => `<svg class="gpic" viewBox="-62 -82 124 106" role="img" aria-label="${alt}">${[[-36, 0], [0, 0], [36, 0], [-18, -31], [18, -31], [0, -62]].map(([x, y], i) => hexAt(x, y, c[i] ? COLOR[c[i]] : shut, 'L' + (E.SLOT_TIER[i] + 1), c[i] ? 0 : none)).join('')}</svg>`;
  const realmPic = `<svg class="gpic" viewBox="-60 -56 120 112" role="img" aria-label="A Realm: seven hexes with a Nexus in the middle. You hold the Nexus and two more hexes.">${[[0, 0], [36, 0], [18, 31], [-18, 31], [-36, 0], [-18, -31], [18, -31]].map(([x, y], i) => hexAt(x, y, i < 3 ? '#4f9fd8' : '#3a2c50', i ? (i < 3 ? 'you' : '') : 'Nexus', i < 3 ? 0 : none)).join('')}</svg>`;
  const dice = a => a.map(f => A.die(f, 'sm')).join(' ');
  const box = t => `<p class="gbox">${t}</p>`;
  const more = (t, h) => `<details><summary>${t}</summary>${h}</details>`;

  const PAGES = {
    start: ['Start here', () => `
      <p class="glead">You lead one Hero. Take castles, win battles and build a Tower of hex tiles. The first player to collect enough Sigils wins.</p>
      <h3>How to win</h3>
      <ul><li><b>Collect Sigils</b> ${A.sigil()}: reach ${C.targets.skirmish} in a Skirmish, ${C.targets.standard} in a Standard game or ${C.targets.epic} in an Epic game. With 4 players a Standard game ends at ${C.crowdTargets[4].standard}. <b>Win battles</b> to get them, or <b>upgrade buildings</b> with your Tower. You win at once.</li>
      <li><b>Or hold many Nexuses</b> (the seven white spires) when your turn starts: ${C.nexusMajority[2]} with 2 players, ${C.nexusMajority[3]} with 3, ${C.nexusMajority[4]} with 4. In a Skirmish: ${C.nexusShort[2]}, ${C.nexusShort[3]} or ${C.nexusShort[4]}.</li></ul>
      <h3>Your turn</h3>
      <ol class="gsteps"><li><b>Draw.</b> The game fills your hand to ${C.handLimit} random tiles from your bag.</li>
      <li><b>Play ${C.playsPerTurn} tiles.</b> Put each in your Tower. It acts at once: armies move, arrive, earn or spy.</li>
      <li><b>End your turn.</b> Before that, you may also summon 1 Monster.</li></ol>
      <h3>The four kinds of tile</h3>
      <ul class="gkinds"><li>${kind('recruit')} brings new armies to your castles.</li><li>${kind('march')} moves armies and starts battles.</li><li>${kind('gather')} earns Aether ${A.ae()}, the money of the game.</li><li>${kind('spy')} sends Spies that steal and weaken rivals.</li></ul>
      <h3>Small pictures on tiles</h3>
      <p>${PAGES.ctx.pics.map(([p, t]) => `<span class="picn">${p} ${t}</span>`).join(' ')}</p>
      <h3>Where a tile comes from</h3>
      <p>A small symbol at the bottom of each tile tells you:</p>
      <ul class="orgkey"><li>${PAGES.ctx.mark('recruit')}<span><b>Hexagon:</b> a common tile. Every player has the same ones.</span></li><li>${PAGES.ctx.mark('nighttithe')}<span><b>Hero crest:</b> one of the two tiles only that Hero has.</span></li><li>${PAGES.ctx.mark('well')}<span><b>Silver temple:</b> bought in the Conclave.</span></li><li>${PAGES.ctx.mark('nexusheart')}<span><b>Golden temple:</b> a Relic, the strongest kind of Conclave tile.</span></li></ul>
      <h3>A good start</h3>
      <ol><li>Choose a glowing Nexus. Your Hero starts there, alone.</li><li>Play a Recruit tile, because armies bring dice.</li><li>March to an empty Nexus nearby. You build a castle there.</li><li>When you have 3 or more armies, look for a weaker rival. The game shows your chance to win before you attack.</li></ol>
      ${box('<b>The easiest way to learn is to play.</b> The guided game is short, against an easy computer rival, and explains each step when you reach it.')}
      <p><button class="btn gold" data-a="learn">Play a guided first game</button></p>`],

    tower: ['Tiles and Tower', () => `
      <p class="glead">The same tile can be weak or strong. The slot you choose decides.</p>
      <div class="gcols"><div><h3>Building the Tower</h3><ul><li>The bottom row has 3 slots of level 1, then 2 of level 2, then 1 of level 3 on top.</li><li>A slot opens when <b>both slots below it</b> are filled.</li><li>Any tile fits any open slot.</li></ul></div>${towerPic(['recruit', 'recruit', 'march', 'gather'], 'A Tower with three tiles in the bottom row and one in the second row')}</div>
      <table class="gtable"><tr><th>Basic tile</th><th>Level 1</th><th>Level 2</th><th>Level 3</th></tr>${['recruit', 'march', 'gather', 'spy'].map(k => `<tr><td>${kind(k)}</td>${D.CARDS[k].tiers.map(t => `<td>${D.describe(t)}</td>`).join('')}</tr>`).join('')}</table>
      <h3>Links: same colours side by side</h3><p>When you place a tile next to one of the <b>same colour</b>, you get a bonus for each one it touches:</p>
      <ul>${Object.keys(D.LINKS).map(k => `<li>${kind(k)}: ${D.linkText(k, 1)}</li>`).join('')}</ul>
      ${box('<b>Example.</b> You have a Recruit tile in the Tower and place another Recruit beside it. The new tile does its normal action and also gives the link bonus.')}
      <h3>Plus signs and channelling</h3><ul><li><b>+1 Action</b> and <b>+1 Draw</b> happen at once, before the other effects of the tile. <b>+1 Action</b>: play one more tile this turn. <b>+1 Draw</b>: take one more tile now, even above ${C.handLimit}. You may play it this turn.</li><li><b>Channel:</b> a tile you do not need can be given up for 1 \u00c6. It uses an action, but does not enter the Tower and makes no links.</li></ul>
      <h3>Your bag</h3><p>You start with 12 tiles: 10 basic ones and 2 that only your Hero has. Used tiles return to the bag when it is empty. Click <b>Bag</b> beside your Tower to see what is left.</p>`],

    map: ['Map and castles', () => `
      <p class="glead">You hold a hex while your Hero or an army stands on it. Leave it empty and you lose it.</p>
      <h3>March</h3><ul><li>Choose a hex with your figures, then who goes and who stays, then where to.</li><li>Entering a rival hex starts a battle and ends the move.</li><li>A hex holds up to ${C.maxArmies} armies and ${C.maxMonsters} Monsters.</li><li><b>Dragon:</b> every ${C.dragon} armies in one hex are shown as one Dragon, so a hex holds up to ${C.maxArmies / C.dragon} Dragons. A Dragon is only a figure: it rolls ${C.dragon} dice and marches like ${C.dragon} armies. Lose some of them and the Dragon is exchanged for the armies that are left. You may also split it when you march. A Monster never stays or marches alone.</li></ul>
      <h3>Castles and Recruit</h3><ul><li>Take a Nexus and you build a <b>castle ring</b> on it.</li><li>New armies cost 1 \u00c6 each, unless the tile says they are free. They arrive at any of your castles, and you choose which.</li><li>Leave a castle empty and it falls. If a rival takes the Nexus, the castle is theirs.</li></ul>
      <h3>Your Homeland</h3><ul><li>Your first castle has a small house. It stays yours even when it is empty.</li><li><b>For the first ${C.homeTruce} rounds no rival can enter it.</b> From round ${C.homeTruce + 1} it can be conquered. March back in to win it back.</li><li><b>You are never out of the game.</b> With no castle at the start of your turn, your Hero gathers armies until you have ${C.rallyArmies}. A Hero driven off the map returns on the free hex nearest to the old Homeland.</li></ul>
      <div class="gcols"><div><h3>Realms: steady income</h3><p>The map has seven Realms of seven hexes, each inside a border with a Nexus in the middle. <b>Hold the Nexus and at least ${C.realmHexes} more hexes of a Realm and you rule it.</b> Each Realm you rule gives ${C.realmAether} \u00c6 at the start of your turn.</p></div>${realmPic}</div>
      <h3>Buried secrets</h3><p>14 tokens lie on the map, face down and marked with an eye. You find them on <b>the two hexes of each Realm that have a different terrain</b>. <b>The first Group to end a March on one reveals it.</b> Passing through does not. A Group that comes out of a tunnel also reveals what it finds there.</p>
      <ul>${Object.values(D.SECRETS).map(x => `<li><b>${x.name}.</b> ${x.text}</li>`).join('')}</ul>
      <p class="hint">There are ${Object.entries(C.secrets).map(([k, n]) => `${n} \u00d7 ${D.SECRETS[k].name}`).join(', ')}. Use Espionage to peek before you go.</p>
      <h3>Buildings</h3><p>Complete a <b>pattern</b> in your Tower and you raise a building. The pattern decides which one. Grey = any colour:</p>
      <ul class="patlist">${D.PATTERNS.map(x => { const b = D.BUILDINGS[x.build]; return `<li>${PAGES.ctx.fig(x)}${PAGES.ctx.house(x.build)}<span><b>${b.name}</b> (${x.name})<br>${b.text}</span></li>`; }).join('')}</ul>
      <ul><li>Build on any <b>free hex around a Nexus you have</b>: no rival, no other building and no secret token on it. You need no figures there.</li><li>No good place? Take ${C.noBuild} \u00c6 instead.</li><li><b>Whoever has the Nexus has the empty buildings around it.</b> Lose the Nexus and you lose them too.</li><li>A rival who stands on a building uses it, until you drive them away.</li></ul>
      <h3>Terrain</h3><ul class="terr">${Object.entries(D.TERRAIN).map(([k, t]) => `<li><i style="background:${A.FILL[k][0]}"></i><b>${t.name}.</b> ${t.text}</li>`).join('')}</ul>
      <p class="hint">Five hexes of a Realm have its main terrain. The other two share one other terrain.</p>`],

    battle: ['Battle', () => `
      <p class="glead">Both sides add their Strength and the swords they roll. The higher total wins.</p>
      <ol class="gsteps"><li><b>Stand or withdraw.</b> Before any dice are rolled, the defender chooses. <b>Stand:</b> the battle begins. <b>Withdraw:</b> the whole Group moves to a free hex or one of its own next to it. Nobody dies, the attacker takes the hex and gains no Sigil. <b>Nobody can withdraw from a Nexus.</b></li>
      <li><b>Count Strength.</b> Your Hero\u2019s Strength, the terrain, +${C.nexusDefense} for defending a Nexus, and abilities. <b>Armies add no Strength. They bring dice.</b></li>
      <li><b>Roll dice.</b> One white die for each army, the Hero\u2019s own die and one die for each Monster.</li>
      <li><b>Compare.</b> Each sword adds 1. Each skull kills 1 enemy army, whoever wins.</li>
      <li><b>The winner</b> gains ${C.winSigils} Sigil and holds the hex. A battle on a Nexus gives ${C.nexusSigils} more. On a draw the defender stays and nobody gains a Sigil.</li>
        <li><b>A beaten defender</b> gains ${C.standAether} \u00c6, also when the whole Group is lost. Whoever withdraws gains nothing.</li>
      <li><b>The loser retreats</b> one hex, to a free hex or one of their own, or to any of their castles. After a draw the attacker retreats.</li></ol>
      <div class="facekey">${[0, 1, 2, 3, 'D', 'DD', 'HD'].map(f => `<span>${A.die(f, 'sm')} ${({ 0: 'Miss', 1: '+1', 2: '+2', 3: '+3', D: 'Kills 1', DD: 'Kills 2', HD: '+1, kills 1' })[f]}</span>`).join('')}</div>
      <h3>An example</h3>
      <table class="gtable"><tr><th></th><th>Attacker: Hero and 3 armies</th><th>Defender: 2 armies on a Nexus</th></tr>
      <tr><td>Strength</td><td>2 from the Hero</td><td>${C.nexusDefense} for the Nexus</td></tr>
      <tr><td>Dice</td><td>${dice([1, 2, 'D'])} Hero: ${dice([1])}</td><td>${dice([1, 0])}</td></tr>
      <tr><td>Total</td><td>2 + 1 + 2 + 1 = <b>6</b></td><td>${C.nexusDefense} + 1 = <b>${C.nexusDefense + 1}</b></td></tr></table>
      ${box(`The attacker wins ${C.winSigils + C.nexusSigils} Sigils and the Nexus. The skull kills 1 defending army, and the other one retreats.`)}
      <h3>Good to know</h3><ul><li>Before you attack, the game shows your chance to win and the expected losses.</li><li>Heroes and Monsters never die. Monsters left without an army or Hero go back to The Primal.</li><li>You cannot withdraw to the hex the attackers come from, or into a rival castle.</li><li>A Group with nobody left loses, whatever the totals.</li><li>Armies that do not fit in a castle are lost. With nowhere to retreat, the whole Group is lost and its Hero leaves the map until its owner\u2019s next turn.</li></ul>`],

    rite: ['Rite and Conclave', () => `
      <p class="glead">A full Tower is a small harvest. You may raise a building, give up at least one tile, and may buy better ones.</p>
      <ol class="gsteps"><li><b>Pattern.</b> When all 6 tiles are placed, look at their colours. If they form a pattern, you raise or upgrade its building. If there are several, you choose one.</li>
      <li><b>Sacrifice.</b> You <b>must</b> sacrifice at least ${C.riteMinimum} tile, and may choose more. Each gives the Sacrifice effect printed at its bottom, then leaves your bag forever.</li>
      <li><b>Buy.</b> Each sacrificed tile opens <b>${C.buysPerSacrifice} purchase</b> in the Conclave this turn and makes your next tile ${C.offering} \u00c6 cheaper.</li>
      <li><b>Start again.</b> The Tower is empty. The tiles you kept return through your bag.</li></ol>
      <h3>The patterns</h3><ul class="patlist">${D.PATTERNS.map(x => `<li>${PAGES.ctx.fig(x)}<span><b>${x.name}.</b> ${x.text}.<br>${PAGES.ctx.prize(x)}</span></li>`).join('')}</ul>
      <p class="hint"><b>Every pattern is a full Tower of 6 tiles. Grey = any colour.</b> The colours are examples: the text says what is needed.</p>
      <h3>Buildings</h3><ul><li>You have <b>one building of each kind</b>. It stands on a free hex around a Nexus you have.</li><li>Complete the same pattern again to <b>upgrade</b> it, up to level ${C.buildMax}. After that the pattern gives ${C.noBuild} \u00c6.</li><li><b>Upgrades give Sigils:</b> level 2 gives ${C.buildSigils[2]} and level 3 gives ${C.buildSigils[3]}, at once. This also counts for a Citadel. You keep these Sigils even if you lose the building.</li><li>The <b>Citadel</b> is different: it upgrades a Nexus you have, up to level ${C.buildMax}. Whoever takes the Nexus takes the Citadel.</li><li>A building belongs to whoever has its Nexus. The Catalog shows all levels.</li></ul>
      <p><b>During the game</b> the small Towers beside yours show your own plan. Bright hexes are tiles you have placed. Hexes with a coloured outline are what you still need, shown in the colours you are most likely to draw. A faded Tower is no longer possible.</p>
      <h3>The Conclave</h3><ul><li>The Conclave is the market for stronger tiles. <b>It is closed until you sacrifice.</b></li><li>3 Acolyte tiles cost 2 or 3 \u00c6, 2 Master tiles cost 4 or 5 \u00c6, and the Relic costs \u00c6 and Sigils. Sigils you spend no longer count for victory.</li><li><b>The golden tile is the Relic.</b> Gold shows its rank. It is not a wild colour: it has one of the four normal colours, shown by the second symbol at its bottom, and counts as that colour for links and patterns. You can draw it only after you buy it.</li><li>A bought tile goes to your hand. Buying uses no action, and a sold tile is replaced at once. The Conclave is always full. Conclave tiles you sacrifice go back under their deck, so they may appear again.</li></ul>
      ${more('Small rules', `<ul><li>The Rite also starts when every tile you own is already in the Tower.</li><li>If you own fewer than 6 tiles at the end of a Rite turn, you gain up to ${C.renewal} basic tiles, never going past 6. They have the colours you own fewest of.</li></ul>`)}`],

    allies: ['Monsters and Spies', () => `
      <p class="glead">Monsters are strong help for a short time. Spies are cheap trouble for your rivals.</p>
      <h3>Monsters</h3><ul><li>Once each turn you may summon a Monster from <b>The Primal</b> for \u00c6. It uses no action.</li><li>Stronger Monsters need more Nexuses: Tier I needs 1, Tier II needs 2, Tier III needs 3.</li><li>It joins <b>any of your Groups</b>, with or without the Hero, and fights with its own die and ability.</li><li><b>It does not stay forever.</b> It stands on your Primal Time Track of 5 periods and moves one period when your turn ends. After Period 5 it leaves.</li><li>The strongest Monsters enter late and leave soon. A defeated Monster moves 1 extra period.</li></ul>
      ${more('Monsters with their own pace', `<ul>${Object.values(D.PACE).map(p => `<li><b>${p[0]}:</b> ${p[1]}.</li>`).join('')}</ul>`)}
      <h3>Spies</h3><p>You have ${C.spies}. With an Espionage tile you place a Spy on a rival hex, move one, remove an enemy Spy from your own hex, or <b>peek</b>.</p>
      <p><b>Peek:</b> look at all buried secrets of one Realm, anywhere on the map. Only you see them, and no Spy is placed.</p>
      <ul><li><b>On a rival Nexus</b> it steals ${C.spySteal} \u00c6 from its holder at the start of each of your turns.</li><li><b>On a rival Group</b> it makes that Group roll ${C.spyDice} fewer army die against you, in attack and defence.</li><li>On a held Nexus one Spy does both. Spies can enter a Homeland at any time.</li><li>A Spy stays until someone moves or removes it. It returns to you when you take its hex.</li></ul>`],

    look: ['Heroes and limits', () => `
      <h3>Heroes grow</h3><ul><li>On your turn you may <b>pay Sigils</b> to grow your Hero. It uses no action. Level 2 costs ${C.growCost[2]} and level 3 costs ${C.growCost[3]}.</li><li>Each level gives <b>+${C.growStrength} Strength</b> and one better face on the Hero\u2019s die. You choose one of two faces, swords or skulls.</li><li>Sigils you pay no longer count for victory. Growing early helps you win more battles later.</li></ul>
      <h3>Heroes</h3><ul>${Object.values(D.FACTIONS).map(f => `<li><b style="color:${f.color}">${f.hero}, ${f.name}.</b> ${f.power}: ${f.text}</li>`).join('')}</ul>
      <h3>Setup</h3><ul><li>The seven Realms are placed at random each game.</li><li>Starting with the last player, each player puts a lone Hero on a free Nexus${C.neutralCentre ? ', but not the central one' : ''}.</li><li>Everyone starts with ${C.startAether} \u00c6. Some seats and Heroes start with a little more. Nobody starts with armies.</li></ul>
      <h3>Limits</h3><ul><li>Hand: filled to ${C.handLimit} at the start of your turn. +1 Draw and bought tiles may go above it.</li><li>Actions: ${C.playsPerTurn} each turn, plus any +1 Action.</li><li>Each hex: ${C.maxArmies} armies and ${C.maxMonsters} Monsters.</li><li>Summons: 1 each turn. Spies: ${C.spies}.</li></ul>
      <h3>Where does Aether come from?</h3><ul><li>Gather tiles: \u00c6 for the Nexuses you hold, at least 1.</li><li>Realms you rule: ${C.realmAether} \u00c6 each at the start of your turn.</li><li>Spies on rival Nexuses: ${C.spySteal} \u00c6 each at the start of your turn.</li><li>Channelling a tile: 1 \u00c6. Some patterns, sacrifices and links give more.</li></ul>`],
  };
  function page(k, ctx) {
    PAGES.ctx = ctx; const ids = Object.keys(PAGES).filter(x => x !== 'ctx'); if (!ids.includes(k)) k = 'start'; const n = ids.indexOf(k);
    return `<h2>How to play</h2><div class="gtabs">${ids.map(x => `<button class="chip" data-a="gpage" data-k="${x}" aria-pressed="${x === k}">${PAGES[x][0]}</button>`).join('')}</div>
      <div class="guide">${PAGES[k][1]()}</div><div class="row end">${n ? `<button class="btn" data-a="gpage" data-k="${ids[n - 1]}">Back</button>` : ''}${n < ids.length - 1 ? `<button class="btn gold" data-a="gpage" data-k="${ids[n + 1]}">Next: ${PAGES[ids[n + 1]][0]}</button>` : ''}</div>`;
  }

  /* ---------- tips of the guided game: the first one that fits the moment and was not shown yet ---------- */
  const free = (s, u) => s.phase === 'main' && !s.pending.length && !s.retreat && !s.defend && !u.card && u.summon < 0;
  const hold = (s, k) => s.P[s.turn].hand.some(c => D.CARDS[c.c].suit === k), filled = s => s.P[s.turn].tower.filter(Boolean).length;
  const TIPS = [
    ['settle', s => s.phase === 'setup', 'Choose your first castle', () => 'The white spires are Nexuses. Click a glowing one. Your Hero starts there. Near the middle you reach more Nexuses. At the edge you are safer.'],
    ['retreat', s => !!s.retreat, 'You lost this battle', () => 'Your Group must leave. Click a glowing hex beside the battle, or one of your castles. Your Hero never dies, so you can try again.'],
    ['defend', s => !!s.defend, 'You are attacked', () => 'Fight or leave? Look at your chance to win. If it is low, withdraw: click a glowing hex. You lose the hex but no figures, and the attacker gains no Sigil. If you fight and lose, you gain some \u00c6.'],
    ['first', (s, u) => free(s, u) && s.plays > 0 && !filled(s), 'Play your first tile', s => `You play ${C.playsPerTurn} tiles each turn. ${kind('recruit')} brings armies, ${kind('march')} moves them, ${kind('gather')} earns \u00c6 and ${kind('spy')} sends Spies. ${hold(s, 'recruit') ? 'Your Hero is alone, so <b>click a blue Recruit tile</b> in your hand.' : 'You have no Recruit tile now. <b>Click a March tile</b> to walk your Hero to a Nexus, or Gather to earn \u00c6.'}`],
    ['slot', (s, u) => u.card && filled(s) < 1, 'Choose a slot', () => 'Your Tower is glowing. Higher slots make a tile stronger, but they open only when both slots below are filled. For now, click any slot in the bottom row.'],
    ['link', (s, u) => { const P = s.P[s.turn], t = u.card && P.hand.find(c => c.u === u.card); return t && E.openSlots(P).some(i => E.links(P, i, t.c)); }, 'A link bonus', () => 'You already have a tile of this colour. Put the new one beside it and you get a bonus on top of its normal effect.'],
    ['row2', (s, u) => u.card && E.openSlots(s.P[s.turn]).some(i => E.SLOT_TIER[i] === 1), 'A stronger slot is open', () => 'A slot in the second row is free. The same tile does more there. Compare L1 and L2 in the text beside your hand.'],
    ['apex', (s, u) => u.card && E.openSlots(s.P[s.turn]).some(i => E.SLOT_TIER[i] === 2), 'The top of the Tower', () => 'The top slot is level 3, the strongest. Put your most important tile here. It also fills the Tower, and then the Ascension Rite begins.'],
    ['recruit', s => (s.pending[0] || {}).k === 'recruit', 'New armies', () => 'Choose how many armies you want, then click a glowing castle. Keep 1 or 2 \u00c6 if you plan to summon a Monster.'],
    ['from', (s, u) => (s.pending[0] || {}).k === 'march' && u.from < 0, 'Who marches?', () => 'Click a hex with your figures.'],
    ['odds', (s, u) => (s.pending[0] || {}).k === 'march' && u.target >= 0, 'Before you attack', () => `Here you see your chance to win. Above 60% is a good attack. A victory gives you ${C.winSigils} Sigil, or ${C.winSigils + C.nexusSigils} on a Nexus. The defender may withdraw first, but not from a Nexus. Click Attack, or Back to think again.`],
    ['to', (s, u) => (s.pending[0] || {}).k === 'march' && u.from >= 0 && u.target < 0, 'Where to?', () => 'Click figures to leave them behind, then click a glowing hex. <b>An empty Nexus is the best goal:</b> you build a castle there. Red hexes start a battle.'],
    ['secret', (s, u) => free(s, u) && s.plays > 0 && filled(s) > 0 && (s.tok || []).some(Boolean), 'Buried secrets', () => 'The golden tokens with an eye are secrets. They lie on the two hexes of a Realm that have a different terrain. End a March on one to reveal it: treasure, soldiers, Sigil shards, a tunnel or a wild beast. Bring a few armies in case it is the beast.'],
    ['build', s => (s.pending[0] || {}).k === 'build', 'You completed a pattern', () => `Click a glowing hex to raise or upgrade the building. It is yours while you have its Nexus. If you prefer, take ${C.noBuild} \u00c6 instead.`],
    ['spy', s => (s.pending[0] || {}).k === 'spy', 'Send a Spy or peek', () => `<b>Peek</b> shows you the buried secrets of one Realm. To <b>place</b> a Spy, click a rival hex. On a Nexus your Spy steals ${C.spySteal} \u00c6 each turn. It also takes away one of the rival\u2019s dice when you fight there.`],
    ['full', (s, u) => free(s, u) && filled(s) === 5, 'One tile to go', () => 'The next tile completes your Tower. If its colours form a pattern, you raise a building. Then you must sacrifice at least 1 tile. Choose a weak one. It opens the Conclave, where you buy something better.'],
    ['open', (s, u) => free(s, u) && s.round > C.homeTruce, 'The truce is over', () => 'From now on Homelands can be conquered, yours too. Leave an army at home, and look for a rival Homeland with few defenders.'],
    ['monster', (s, u) => free(s, u) && s.round > 1 && !s.summoned && D.MONSTERS.some(M => !E.canSummon(s, M.id)), 'You can summon a Monster', () => 'You have enough \u00c6. Click <b>Summon</b>. A Monster adds a strong die to your battles, uses no action, and leaves after a few turns.'],
    ['grow', (s, u) => free(s, u) && !E.canGrow(s), 'Your Hero can grow', () => `You have enough Sigils. Click <b>Grow Hero</b> to pay ${C.growCost[2]} Sigil for +${C.growStrength} Strength and a better die face. You then need that Sigil again to win, so it is best early in the game.`],
    ['castle', (s, u) => free(s, u) && E.castles(s, s.turn).length > 1, 'A second castle', () => `New armies can now arrive here too. Hold this Nexus and ${C.realmHexes} more hexes inside the same border, and the Realm pays you ${C.realmAether} \u00c6 every turn.`],
    ['end', (s, u) => free(s, u) && !s.plays, 'Your turn is done', () => 'You have no actions left. Click <b>End turn</b>. Your rival plays, and then you draw new tiles.'],
  ];
  // returns { id, html } for this moment, or null
  function tip(s, u, seen) { const t = TIPS.find(x => !seen.includes(x[0]) && x[1](s, u)); return t ? { id: t[0], html: `<b>${t[2]}</b><p>${t[3](s, u)}</p>` } : null; }
  window.SEPH.guide = { page, tip, TIPS };
})();
