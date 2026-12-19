/* SEPHTURICA - all tunable content lives here. Change numbers here to rebalance. */
(function (root) {
  'use strict';

  const CONFIG = {
    handLimit: 4,            // you draw up to this; +1 Draw effects and claimed tiles may go above it
    playsPerTurn: 2,         // actions per turn
    // the bag every player starts with: 12 hexes, exactly two full Towers
    startBag: { march: 3, gather: 3, recruit: 2, spy: 2 },   // plus the Hero's two signature hexes
    marketCopies: { 1: 3, 2: 2, 3: 1 },   // of each Conclave design, by rank
    marketRows: { 1: 3, 2: 2, 3: 1 },     // the Conclave is shaped like the Tower: 3 Acolyte, 2 Master, 1 Relic
    buysPerSacrifice: 1,     // Conclave purchases each sacrificed tile opens, for that turn only
    riteMinimum: 1,          // tiles you must sacrifice in every Rite
    renewal: 2,              // basic tiles you gain at the end of a Rite turn, while you own fewer than 6
    offering: 1,             // Aether off your next tile for each tile sacrificed in a Rite
    startAether: 3,
    seatAether: { 2: [0, 1], 3: [0, 1, 0], 4: [0, 1, 2, 0] },   // extra starting Aether by turn order
    startArmies: 0,          // the game starts with a lone Hero on the Nexus you choose
    factionAether: { covenant: 2 },       // extra or missing starting Aether by faction
    neutralCentre: 1,        // 1 = nobody may settle on the central Nexus
    noBuild: 2, hideGuess: 4,      // \u00c6 when there is nothing to build or upgrade; armies the computer expects in a Hideout
    buildMax: 3, watchStrength: [0, 2, 3, 4], shrineAether: [0, 1, 2, 3], gateHops: [0, 0, 1, 2], hideDice: [0, 0, 1, 2], citadelStrength: [0, 1, 2, 3], citadelAether: [0, 1, 2, 3],      // by level
    heroMax: 3, growCost: { 2: 1, 3: 2 }, growFaces: { 2: [2, 'HD'], 3: [3, 'DD'] }, growStrength: 1,      // a Hero grows for Sigils: the price, the new die faces to choose from, Strength for each level
    secrets: { shard: 5, treasure: 3, soldiers: 2, beast: 2, tunnel: 2 },   // the 14 face-down tokens: one on each hex whose terrain differs from its Realm
    treasureAether: 3, soldierArmies: 2, shardAether: 1, shardsPerSigil: 3,
    beastStrength: 2, beastDice: 2, beastLoss: 2,      // the wild beast: its Strength, its dice, and the armies it kills when it wins
    homeTruce: 3,            // rounds in which no rival may enter a Homeland
    rallyArmies: 2,          // armies a player without any castle has at least, at the start of a turn
    pactHero: 0,      // most armies that Living March places on the hex of the Hero with one recruitment; 0 = no limit
    maxArmies: 15, dragon: 5,      // every 5 armies in a hex are shown as one Dragon
    maxMonsters: 2,          // per group
    spies: 3,
    nexusDefense: 2,         // Strength bonus for whoever defends a Nexus
    outriderPenalty: 2,      // Strength lost when the Emberborn's extra hex starts a battle
    whisperStrength: 2,      // Strength the Covenant gains against a Group it spies on
    whisperAether: 1,        // Aether the Covenant gains per Spy action
    spySteal: 1,             // Aether each Spy on a rival Nexus steals at the start of your turn
    spyDice: 1,              // Battle Dice a Group loses when the enemy has a Spy on it
    winSigils: 1,            // for winning a battle
    nexusSigils: 1,          // more for a battle on a Nexus, where nobody may withdraw
    heroSigils: 0,           // more for defeating a Group with a Hero
    nexusMajority: { 2: 6, 3: 5, 4: 4 },   // Nexuses to hold, by player count
    nexusShort: { 2: 5, 3: 4, 4: 4 },      // the same for a Skirmish
    targets: { skirmish: 8, standard: 12, epic: 15 }, crowdTargets: { 4: { standard: 10 } },      // with 4 players a Standard game is shorter
    buildSigils: [0, 0, 1, 2],      // Sigils for raising a building or a Citadel to each level
    standAether: 2,          // for a defender who fights and loses
    recycle: 1,              // sacrificed Conclave tiles go back under their deck
    realmHexes: 2,           // hexes you need besides its Nexus to rule a Realm
    realmAether: 2,          // Aether each Realm you rule gives at the start of your turn
  };

  // Die faces: 0 miss; 1, 2, 3 Hits (swords, each adds 1); 'D', 'DD' Deaths (skulls, each kills 1 enemy army, adds nothing); 'HD' one of each
  const BATTLE_DIE = [0, 0, 1, 1, 2, 'D'];      // the common die: one for each army
  const VOID_DIE = [0, 'D', 1, 1, 2, 'D'];
  const hits = f => (f === 'HD' ? 1 : typeof f === 'number' ? f : 0), deaths = f => (f === 'DD' ? 2 : f === 'D' || f === 'HD' ? 1 : 0);

  const TERRAIN = {
    ember:  { name: 'Ember Wastes', text: 'Attacker gains +1 Strength.', atk: 1, def: 0 },
    frost:  { name: 'Frostmarch', text: 'Both sides roll one fewer army die.', atk: 0, def: 0, dice: -1 },
    verdant:{ name: 'Verdant Reach', text: 'Defender gains +1 Strength.', atk: 0, def: 1 },
    desert: { name: 'Sunspire Wastes', text: 'A Group that enters a Desert hex must stop there.', atk: 0, def: 0, stop: true },
    mire:   { name: 'Mirelands', text: 'Each Monster gives +1 Strength.', atk: 0, def: 0, monster: 1 },
    stone:  { name: 'Stonecradle', text: 'Defender +1 Strength, attacker \u20131 Strength.', atk: -1, def: 1 },
    void:   { name: 'Voidlands', text: 'One Miss on every army die becomes a Death.', atk: 0, def: 0, void: true },
  };

  // strength and die belong to the Hero: the die is rolled whenever the Hero fights. short = the line on the player board
  const FACTIONS = {
    covenant: { name: 'Umbral Covenant', hero: 'Nyxara', title: 'the Veilweaver', color: '#a56bff', dark: '#3d1d73',
      power: 'Whisper Network', text: 'Espionage costs you 1 \u00c6 less, and each Spy action gains you 1 \u00c6. Your Spies steal \u00c6 from any rival hex, not only Nexuses. You gain +2 Strength against a Group you spy on. You start with 2 extra \u00c6.',
      strength: 2, die: [1, 1, 2, 'D', 'HD', 'HD'], short: 'Spies steal from any hex, +2 Strength against Groups you spy on, each Spy action +1 \u00c6' },
    pact: { name: 'Verdant Pact', hero: 'Thorne', title: 'the Rootwarden', color: '#58c46a', dark: '#17492a',
      power: 'Living March', text: 'Whenever you recruit, you may also place armies on your Hero\u2019s hex.',
      strength: 2, die: [0, 0, 1, 1, 2, 2], short: 'Recruits may also arrive at your Hero' },
    legion: { name: 'Frostborn Legion', hero: 'Kael Vorn', title: 'the Pale Warlord', color: '#a9cfe8', dark: '#2b4a63',
      power: 'Unbroken', text: 'Your Hero has Strength 3 instead of 2.',
      strength: 3, die: [1, 1, 1, 1, 2, 'D'], short: 'Hero Strength 3 instead of 2' },
    emberborn: { name: 'Emberborn', hero: 'Sera Ashwind', title: 'the Wildfire', color: '#ff7a33', dark: '#6e2a0c',
      power: 'Outrider', text: 'A Group that includes your Hero marches 1 extra hex. If that extra hex starts a battle, the Group has \u22122 Strength.',
      strength: 1, die: [0, 0, 1, 2, 'HD', 'DD'], short: 'Hero\u2019s Group marches +1 hex (\u22122 Strength if that hex starts a battle)' },
    sunspire: { name: 'Sunspire Court', hero: 'Ishara', title: 'the Sunseer', color: '#ffd84d', dark: '#6b4d08',
      power: 'Golden Tongue', text: 'Whenever you sacrifice tiles in a Rite, you may buy 1 extra tile from the Conclave that turn.',
      strength: 2, die: [1, 1, 1, 2, 2, 'HD'], short: '1 extra Conclave purchase when you sacrifice' },
    mirekin: { name: 'Mirekin', hero: 'Morgha', title: 'the Beastcaller', color: '#2fc9b8', dark: '#0b4a45',
      power: 'Beastbond', text: 'Monsters cost you 1 \u00c6 less. Each Monster that fights beside your Hero gives +1 Strength. Your Hero has Strength 3.',
      strength: 3, die: [0, 1, 1, 2, 'D', 'DD'], short: 'Monsters cost 1 \u00c6 less, +1 Strength each beside the Hero' },
    cradle: { name: 'Cradle Guard', hero: 'Brannoc', title: 'the Stonefather', color: '#ee5d86', dark: '#641c36',
      power: 'Bulwark', text: 'Your Groups have +1 Strength while defending, and lose 1 fewer army there.',
      strength: 2, die: [0, 1, 2, 2, 2, 'HD'], short: 'Defending: +1 Strength and lose 1 fewer army' },
  };

  // what a buried secret can be
  // what a completed Tower Pattern raises, beside a Nexus. It serves whoever stands on it; while it is empty, whoever has that Nexus
  const BUILDINGS = (() => {
    const c = CONFIG, three = f => [1, 2, 3].map(f), dice = n => (n > 1 ? n + ' fewer army dice' : '1 fewer army die');
    const K = {
      tower: { name: 'Watchtower', levels: three(l => `+${c.watchStrength[l]} Strength when you defend this hex or its Nexus.`) },
      shrine: { name: 'Shrine', levels: three(l => `+${c.shrineAether[l]} \u00c6 at the start of your turn.`) },
      gate: { name: 'Gate', levels: three(l => 'March between this hex and any of your castles or other Gates as if they were neighbours.' + (l > 1 ? ` Groups that start here or on its Nexus march ${c.gateHops[l]} ${c.gateHops[l] > 1 ? 'hexes' : 'hex'} further.` : '')) },
      hideout: { name: 'Hideout', levels: three(l => 'Rivals cannot see your Group here or on its Nexus, unless they have a Spy in that hex.' + (l > 1 ? ` Whoever attacks it rolls ${dice(c.hideDice[l])}.` : '')) },
      citadel: { name: 'Citadel', nexus: 1, levels: three(l => `This Nexus gives +${c.citadelStrength[l]} Strength to its defender and +${c.citadelAether[l]} \u00c6 at the start of your turn.`) },
    };
    for (const k in K) K[k].text = K[k].levels[0]; return K;
  })();
  const SECRETS = {
    treasure: { name: 'Treasure', text: `Gain ${CONFIG.treasureAether} \u00c6.` },
    soldiers: { name: 'Lost soldiers', text: `${CONFIG.soldierArmies} armies join your Group, if there is room.` },
    shard: { name: 'Sigil shard', text: `Gain ${CONFIG.shardAether} \u00c6 and keep the shard. ${CONFIG.shardsPerSigil} shards become 1 Sigil.` },
    beast: { name: 'Wild beast', text: `It attacks with Strength ${CONFIG.beastStrength} and ${CONFIG.beastDice} white dice. Your Group fights with its Hero\u2019s Strength and all its dice. Reach its total or more: gain 1 Sigil. If not, lose ${CONFIG.beastLoss} armies.` },
    tunnel: { name: 'Old tunnel', text: 'Your whole Group may come out at any free hex without a Nexus. If a secret is buried there, you reveal it too.' },
  };

  const SUITS = { march: 'March', recruit: 'Recruit', gather: 'Gather', spy: 'Espionage' };

  // Tower links: placing a hex next to hexes of its own colour gives this bonus once per touching hex
  const LINKS = { march: { atk: 1 }, recruit: { k: 'muster', n: 1 }, gather: { k: 'aether', n: 1 }, spy: { k: 'steal', n: 1 } };

  const m = (n, o) => Object.assign({ k: 'march', n }, o);
  const r = (n, o) => Object.assign({ k: 'recruit', n, cost: 1, at: 'home' }, o);
  const g = (x, o) => Object.assign({ k: 'gather', x: x || 0 }, o);
  const ae = n => ({ k: 'aether', n });
  const sp = cost => ({ k: 'spy', cost });
  const kill = cost => ({ k: 'kill', cost: cost || 0 });
  const steal = n => ({ k: 'steal', n });
  const draw = n => ({ k: 'draw', n });
  const sig = (n, o) => Object.assign({ k: 'sigil', n }, o);
  const ward = n => ({ k: 'ward', n });
  const surge = n => ({ k: 'surge', n });
  const pact = (n, o) => Object.assign({ k: 'pact', n }, o);

  const free = (n, at) => r(n, { cost: 0, at: at || 'home' });
  const deal = n => ({ k: 'deal', n });

  // Every hex has all three levels and fits any open slot; the slot picks the effect.
  // tiers: [in an L1 slot, in an L2 slot, in an L3 slot], sac: Sacrifice effect
  // rank: Conclave row (1 Acolyte, 2 Master, 3 Relic), price in Aether, sigils in Sigils
  const CARDS = {
    // --- the basic hexes in every starting bag
    march:   { name: 'March', suit: 'march', basic: 1, tiers: [[m(1)], [m(2)], [m(3, { atk: 1 })]], sac: [m(1)] },
    recruit: { name: 'Recruit', suit: 'recruit', basic: 1, tiers: [[r(2)], [r(3)], [r(5, { at: 'field' })]], sac: [free(2)] },
    gather:  { name: 'Gather', suit: 'gather', basic: 1, tiers: [[g(0)], [g(1)], [g(3)]], sac: [ae(3)] },
    spy:     { name: 'Espionage', suit: 'spy', basic: 1, tiers: [[sp(1)], [sp(0), draw(1)], [sp(0), sp(0)]], sac: [sp(0)] },

    // --- signature hexes: each Hero starts with two of their own
    veilwalk:   { name: 'Veilwalk', suit: 'spy', hero: 'covenant', tiers: [[sp(0)], [sp(0), sp(0)], [sp(0), sp(0), kill(0)]], sac: [sp(0), sp(0)] },
    nighttithe: { name: 'Night Tithe', suit: 'gather', hero: 'covenant', tiers: [[steal(2)], [steal(2), draw(1)], [steal(4), surge(1)]], sac: [steal(4)] },
    rootpath:   { name: 'Rootpath', suit: 'march', hero: 'pact', tiers: [[free(1, 'hero'), m(1)], [free(1, 'hero'), m(2)], [free(2, 'hero'), m(3)]], sac: [m(2)] },
    grovecall:  { name: 'Grove Call', suit: 'recruit', hero: 'pact', tiers: [[free(1), ae(1)], [free(2), ae(1)], [free(4), draw(1)]], sac: [free(3)] },
    vanguard:   { name: 'Iron Vanguard', suit: 'march', hero: 'legion', tiers: [[m(1, { atk: 1 })], [m(2, { atk: 1 })], [m(3, { atk: 3 })]], sac: [m(1, { atk: 2 })] },
    winterlevy: { name: 'Winter Levy', suit: 'recruit', hero: 'legion', tiers: [[r(2), ward(1)], [free(2), ward(1)], [free(4), ward(2)]], sac: [free(2), ward(1)] },
    wildcharge: { name: 'Wildfire Charge', suit: 'march', hero: 'emberborn', tiers: [[m(2)], [m(1), m(1)], [m(2, { atk: 1 }), m(1)]], sac: [m(2)] },
    stoke:      { name: 'Stoke the Flames', suit: 'gather', hero: 'emberborn', tiers: [[ae(1), draw(1)], [ae(2), draw(1)], [ae(3), surge(1)]], sac: [ae(2), draw(1)] },
    caravan:    { name: 'Sun Caravan', suit: 'gather', hero: 'sunspire', tiers: [[ae(1), deal(1)], [ae(2), deal(1)], [ae(4), deal(2), draw(1)]], sac: [ae(2), deal(2)] },
    mirage:     { name: 'Mirage Step', suit: 'march', hero: 'sunspire', tiers: [[m(1), draw(1)], [m(2), draw(1)], [m(3), surge(1)]], sac: [m(1), draw(1)] },
    beastrite:  { name: 'Beast Rite', suit: 'gather', hero: 'mirekin', tiers: [[ae(1), pact(1)], [ae(1), pact(2, { any: 1 })], [ae(2), pact(5, { any: 1 })]], sac: [ae(4)] },
    poisonfen:  { name: 'Poison Fen', suit: 'spy', hero: 'mirekin', tiers: [[kill(1)], [kill(0)], [kill(0), kill(0)]], sac: [kill(0)] },
    shieldwall: { name: 'Shieldwall', suit: 'recruit', hero: 'cradle', tiers: [[ward(2), r(2)], [ward(2), free(2)], [ward(3), free(3, 'field')]], sac: [ward(2), free(1)] },
    deepforge:  { name: 'Deep Forges', suit: 'gather', hero: 'cradle', tiers: [[ae(2)], [ae(2), free(1)], [ae(3), free(2)]], sac: [ae(3), free(1)] },

    // --- Conclave, Acolyte row
    stormstride: { name: 'Stormstride', suit: 'march', rank: 1, price: 3, tiers: [[m(2)], [m(3)], [m(4, { atk: 1 })]], sac: [m(2)] },
    warhorn:     { name: 'Warhorn of Ash', suit: 'march', rank: 1, price: 3, tiers: [[m(1, { atk: 1 })], [m(2, { atk: 1 })], [m(2, { atk: 3 })]], sac: [m(1, { atk: 2 })] },
    levy:        { name: 'Levy of the Faithful', suit: 'recruit', rank: 1, price: 3, tiers: [[r(2, { at: 'field' })], [r(3, { at: 'field' })], [free(4, 'field')]], sac: [free(2, 'field')] },
    muster:      { name: 'Hearthfire Muster', suit: 'recruit', rank: 1, price: 3, tiers: [[free(1), draw(1)], [free(2)], [free(4)]], sac: [free(3)] },
    aegis:       { name: 'Aegis Rune', suit: 'recruit', rank: 1, price: 2, tiers: [[ward(1), ae(1)], [ward(2), r(2)], [ward(3), free(3, 'field')]], sac: [ward(2), free(1)] },
    well:        { name: 'Aether Well', suit: 'gather', rank: 1, price: 3, tiers: [[ae(2)], [ae(2), draw(1)], [ae(4), surge(1)]], sac: [ae(5)] },
    tithe:       { name: 'Tithe of Stars', suit: 'gather', rank: 1, price: 2, tiers: [[g(0)], [g(0), draw(1)], [g(1), draw(2)]], sac: [draw(2)] },
    primalpact:  { name: 'Primal Pact', suit: 'gather', rank: 1, price: 2, tiers: [[ae(1), pact(1)], [ae(1), pact(3)], [pact(5, { any: 1 })]], sac: [ae(4)] },
    whispers:    { name: 'Veil of Whispers', suit: 'spy', rank: 1, price: 2, tiers: [[sp(1), draw(1)], [sp(0), draw(1)], [sp(0), sp(0), surge(1)]], sac: [sp(0), ae(1)] },
    ledger:      { name: 'Thief\u2019s Ledger', suit: 'spy', rank: 1, price: 2, tiers: [[steal(1)], [steal(2), draw(1)], [steal(3), surge(1)]], sac: [steal(3)] },
    forgery:     { name: 'Sigil Forgery', suit: 'spy', rank: 1, price: 2, tiers: [[deal(2)], [deal(2), sp(0)], [deal(4), surge(1)]], sac: [deal(3)] },

    // --- Conclave, Master row
    columns:     { name: 'Twin Columns', suit: 'march', rank: 2, price: 5, tiers: [[m(2)], [m(1), m(1)], [m(2), m(2)]], sac: [free(3, 'field')] },
    bloodbanner: { name: 'Blood Banner', suit: 'march', rank: 2, price: 5, tiers: [[m(1, { atk: 1 })], [m(2, { atk: 2 })], [m(3, { atk: 2, glory: 1 })]], sac: [m(1, { atk: 1, glory: 1 })] },
    quickening:  { name: 'Quickening', suit: 'march', rank: 2, price: 5, tiers: [[m(1), draw(1)], [m(1), surge(1)], [m(2), surge(1), draw(1)]], sac: [m(1), draw(1)] },
    herocall:    { name: 'Hero\u2019s Call', suit: 'recruit', rank: 2, price: 4, tiers: [[r(2, { at: 'hero' })], [free(2, 'hero'), surge(1)], [free(4, 'hero'), surge(1)]], sac: [free(3, 'hero')] },
    hymn:        { name: 'Nexus Hymn', suit: 'gather', rank: 2, price: 4, tiers: [[g(1)], [g(1), draw(1)], [g(1, { mul: 2 }), draw(1)]], sac: [ae(6)] },
    decree:      { name: 'Ascendant Decree', suit: 'gather', rank: 2, price: 5, tiers: [[ae(2)], [ae(2), surge(1)], [ae(4), draw(1), surge(1)]], sac: [ae(4), draw(1)] },
    chalice:     { name: 'Poisoned Chalice', suit: 'spy', rank: 2, price: 4, tiers: [[kill(1)], [kill(0), draw(1)], [kill(0), kill(0)]], sac: [kill(0)] },

    // --- Conclave, Relics: one of each, paid for with Sigils as well
    thronebreaker: { name: 'Thronebreaker', suit: 'march', rank: 3, price: 3, sigils: 1, tiers: [[m(2, { atk: 1 })], [m(3, { atk: 3 })], [m(4, { atk: 5 })]], sac: [m(3, { atk: 3 })] },
    eternalwar:    { name: 'Eternal War', suit: 'march', rank: 3, price: 3, sigils: 2, tiers: [[m(2), surge(1)], [m(2, { atk: 1 }), m(2, { atk: 1 })], [m(3, { atk: 2 }), m(3, { atk: 2 }), surge(1)]], sac: [m(2), m(2)] },
    legioncrown:   { name: 'Crown of Legions', suit: 'recruit', rank: 3, price: 3, sigils: 1, tiers: [[free(3)], [free(4, 'field'), draw(1)], [free(5, 'field'), surge(1)]], sac: [free(5, 'field')] },
    nexusheart:    { name: 'Heart of the Nexus', suit: 'gather', rank: 3, price: 2, sigils: 1, tiers: [[g(2)], [g(1, { mul: 2 }), draw(1)], [g(2, { mul: 3 }), surge(1)]], sac: [ae(8)] },
    primalgate:    { name: 'The Primal Gate', suit: 'gather', rank: 3, price: 2, sigils: 1, tiers: [[pact(2), draw(1)], [pact(4, { any: 1 }), surge(1)], [pact(9, { any: 1 }), ae(3), surge(1)]], sac: [ae(6)] },
    shadowregent:  { name: 'Shadow Regent', suit: 'spy', rank: 3, price: 3, sigils: 1, tiers: [[sp(0), draw(1)], [sp(0), kill(0), draw(1)], [kill(0), kill(0), steal(4), surge(1)]], sac: [kill(0), kill(0)] },
  };
  const RANKS = { 1: 'Acolyte', 2: 'Master', 3: 'Relic' };
  // 15 Monsters. ab = abilities used by the engine, text = shown to players.
  // die = its own shape: 4, 6, 8, 10, 12 or 20 faces. enter = the period of the Primal Time Track it starts on (it leaves after 5), pace = what else moves it
  const MONSTERS = [
    { id: 0,  name: 'Cinderhound',      tier: 1, cost: 2, enter: 2, pace: {rush: 1}, die: [0, 1, 1, 2, 'D', 'HD'],      ab: { atk: 1 }, text: '+1 Strength while attacking.' },
    { id: 1,  name: 'Gale Strix',       tier: 1, cost: 2, enter: 1, pace: {}, die: [0, 1, 1, 2],        ab: { move: 1 }, text: 'Its Group marches 1 extra hex.' },
    { id: 2,  name: 'Stoneback Boar',   tier: 1, cost: 2, enter: 1, pace: {steady: 1}, die: [0, 1, 1, 1, 2, 2],        ab: { def: 1 }, text: '+1 Strength while defending.' },
    { id: 3,  name: 'Mirefang Toad',    tier: 1, cost: 3, enter: 2, pace: {}, die: [0, 1, 'D', 'D'],  ab: {}, text: 'Venomous: half of its die is Deaths.' },
    { id: 4,  name: 'Veil Fox',         tier: 1, cost: 2, enter: 1, pace: {feed: 1}, die: [0, 0, 1, 1, 1, 2, 2, 'D'],        ab: { loot: 2 }, text: 'When its Group wins, steal 2 \u00c6 from the loser.' },
    { id: 5,  name: 'Frostmane Mammoth',tier: 2, cost: 4, enter: 2, pace: {steady: 1}, die: [0, 1, 1, 2, 2, 2, 3, 'D'],        ab: { chill: 1 }, text: 'The enemy rolls one fewer army die.' },
    { id: 6,  name: 'Thornwood Stag',   tier: 2, cost: 3, enter: 2, pace: {}, die: [0, 1, 1, 1, 2, 2, 'HD', 'HD'],      ab: { regrow: 1 }, text: 'When its Group wins, add 1 army to it.' },
    { id: 7,  name: 'Dune Leviathan',   tier: 2, cost: 4, enter: 3, pace: {}, die: [0, 1, 1, 2, 2, 3, 3, 'D', 'HD', 'DD'],   ab: { move: 1, dune: 1 }, text: 'Its Group marches 1 extra hex and ignores the Desert stop.' },
    { id: 8,  name: 'Dawn Gryphon',     tier: 2, cost: 3, enter: 2, pace: {rush: 1}, die: [0, 1, 1, 1, 1, 2, 2, 2, 3, 'HD'],      ab: { move: 1 }, text: 'Its Group marches 1 extra hex.' },
    { id: 9,  name: 'Bog Hydra',        tier: 2, cost: 4, enter: 3, pace: {feed: 1}, die: [0, 1, 1, 2, 'D', 'D', 'D', 'HD', 'HD', 'HD', 'DD', 'DD'], ab: {}, text: 'Many heads: two thirds of its die kill.' },
    { id: 10, name: 'Voidmaw Wyrm',     tier: 3, cost: 3, enter: 4, pace: {rush: 1}, die: [1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 'D', 'D', 'HD', 'HD', 'HD', 'DD', 'DD', 'DD', 'DD'], ab: { atk: 2 }, text: '+2 Strength while attacking.' },
    { id: 11, name: 'Cradle Titan',     tier: 3, cost: 4, enter: 3, pace: {steady: 1}, die: [1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 'DD'],     ab: { def: 2 }, text: '+2 Strength while defending.' },
    { id: 12, name: 'Ember Phoenix',    tier: 3, cost: 4, enter: 3, pace: {feed: 1}, die: [1, 1, 1, 2, 2, 2, 3, 3, 'HD', 'HD', 'HD', 'DD'],   ab: { guard: 2, move: 1 }, text: 'Its Group loses up to 2 fewer armies in battle and marches 1 extra hex.' },
    { id: 13, name: 'Sunspire Sphinx',  tier: 3, cost: 3, enter: 4, pace: {}, die: [1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 'HD', 'HD', 'HD', 'HD', 'DD'],   ab: { glory: 1 }, text: 'When its Group wins, gain 1 extra Sigil.' },
    { id: 14, name: 'Pale Kraken',      tier: 3, cost: 3, enter: 4, pace: {}, die: [1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 'D', 'D', 'HD', 'HD', 'HD', 'DD', 'DD', 'DD'],  ab: { chill: 1 }, text: 'The enemy rolls one fewer army die.' },
  ];

  const plural = (n, w) => n + ' ' + (n === 1 ? w : w === 'army' ? 'armies' : w === 'hex' ? 'hexes' : w === 'Spy' ? 'Spies' : w + 's');
  // Rules text is generated from the effect data, so the card can never disagree with the engine.
  function describe(steps) {
    const out = [];
    for (let i = 0; i < steps.length; i++) {
      const e = steps[i];
      let times = 1;
      while (i + 1 < steps.length && JSON.stringify(steps[i + 1]) === JSON.stringify(e)) { times++; i++; }
      const tw = times > 1 ? ', twice' : '';
      switch (e.k) {
        case 'march': out.push('March ' + plural(e.n, 'hex') + (e.atk ? ', +' + e.atk + ' Strength' : '') + (e.glory ? ', +1 Sigil if you win' : '') + tw); break;
        case 'recruit': out.push((e.cost ? 'Recruit up to ' + e.n + ' (1 \u00c6 each)' : 'Recruit ' + e.n + ' free')
          + (e.at === 'field' ? ' at any hex you hold' : e.at === 'hero' ? ' at a castle or your Hero' : ' at your castles') + tw); break;
        case 'gather': out.push('Gain ' + (e.mul ? e.mul + ' \u00c6' : '1 \u00c6') + ' per Nexus' + (e.x ? ', +' + e.x : '')); break;
        case 'aether': out.push('Gain ' + e.n + ' \u00c6'); break;
        case 'spy': out.push((e.cost ? 'Spy action (' + e.cost + ' \u00c6)' : 'Free Spy action') + tw); break;
        case 'kill': out.push('Poison 1 army' + (e.cost ? ' (' + e.cost + ' \u00c6)' : '') + tw); break;
        case 'deal': out.push('Your next Conclave tile costs ' + e.n + ' \u00c6 less'); break;
        case 'steal': out.push('Steal ' + e.n + ' \u00c6 from the richest rival'); break;
        case 'muster': out.push('Gain ' + e.n + ' free ' + (e.n === 1 ? 'army' : 'armies') + ' at one of your castles'); break;
        case 'build': out.push('Build a ' + BUILDINGS[e.b].name); break;
        case 'draw': out.push('+' + e.n + ' Draw'); break;
        case 'sigil': out.push('Gain ' + plural(e.n, 'Sigil') + (e.spies ? ' if ' + e.spies + ' Spies are placed' : '')); break;
        case 'ward': out.push('+' + e.n + ' Strength defending until your next turn'); break;
        case 'surge': out.push('+' + e.n + ' Action'); break;
        case 'pact': out.push('Next summon \u2013' + e.n + ' \u00c6' + (e.any ? ', any tier' : '')); break;
      }
    }
    return out.join('; ');
  }

  // the same effects in the few words that fit on a hex
  function brief(steps) {
    const out = [];
    for (let i = 0; i < steps.length; i++) {
      const e = steps[i]; let n = 1;
      while (i + 1 < steps.length && JSON.stringify(steps[i + 1]) === JSON.stringify(e)) { n++; i++; }
      const x = n > 1 ? ' \u00d7' + n : '', at = e.at === 'field' ? ', any hex' : e.at === 'hero' ? ', at Hero' : '';
      out.push({
        march: () => 'March ' + e.n + (e.atk ? ', +' + e.atk + ' Strength' : '') + (e.glory ? ', Sigil if won' : ''),
        recruit: () => 'Recruit ' + e.n + (e.cost ? '' : ' free') + at,
        gather: () => (e.mul || 1) + ' \u00c6 per Nexus' + (e.x ? ' +' + e.x : ''),
        aether: () => '+' + e.n + ' \u00c6', spy: () => 'Spy' + (e.cost ? ' (' + e.cost + ' \u00c6)' : ' free'),
        kill: () => 'Poison' + (e.cost ? ' (' + e.cost + ' \u00c6)' : ' free'), deal: () => 'Conclave \u2013' + e.n + ' \u00c6', steal: () => 'Steal ' + e.n + ' \u00c6',
        muster: () => '+' + e.n + (e.n === 1 ? ' army' : ' armies'), draw: () => '+' + e.n + ' Draw', sigil: () => '+' + e.n + ' Sigil' + (e.spies ? ' with ' + e.spies + ' Spies' : ''),
        ward: () => 'Defend +' + e.n, surge: () => '+' + e.n + ' Action', pact: () => 'Summon \u2013' + e.n + ' \u00c6' + (e.any ? ', any tier' : ''),
      }[e.k]() + x);
    }
    return out.join('; ');
  }

  // text for n links of one colour
  function linkText(suit, n, short) {
    const L = LINKS[suit];
    if (L.atk) return '+' + L.atk * n + ' Strength';
    const e = [Object.assign({}, L, { n: L.n * n })];
    return short ? brief(e) : describe(e);
  }

  // Tower Patterns: checked when a full Tower begins its Rite. c holds the six colours: slots 0-2 at the bottom, 3-4 in the middle, 5 on top
  const kinds = c => Object.values(c.reduce((t, x) => { t[x] = (t[x] || 0) + 1; return t; }, {}));
  const count = (c, k) => c.filter(x => x === k).length, below = c => c.slice(0, 5), base = c => c.slice(0, 3);
  const PATTERNS = [
    // Each pattern is a picture of what it builds. It needs a full Tower of 6 tiles. show: one example, slots 1-3 are the bottom row, 4-5 the middle, 6 the top; * = any colour, drawn grey
    { id: 'tower',   show: ['*', '*', '*', 'recruit', 'recruit', 'spy'], text: 'A lookout above the soldiers. Espionage on top, and 2 Recruits anywhere below', test: c => c[5] === 'spy' && count(below(c), 'recruit') > 1 },
    { id: 'shrine',  show: ['*', '*', '*', 'gather', 'gather', 'gather'], text: 'A crystal of Aether. Gather on top, and 2 more Gathers anywhere below', test: c => c[5] === 'gather' && count(below(c), 'gather') > 1 },
    { id: 'gate',    show: ['march', '*', 'march', '*', '*', '*'], text: 'Two pillars beside the road. March in both bottom corners', test: c => c[0] === 'march' && c[2] === 'march' },
    { id: 'hideout', show: ['spy', 'recruit', 'spy', '*', '*', '*'], text: 'Soldiers hidden by Spies. 2 Espionage in the bottom row, and 1 Recruit anywhere', test: c => count(base(c), 'spy') > 1 && count(c, 'recruit') > 0 },
    { id: 'citadel', show: ['recruit', 'march', 'spy', '*', '*', 'gather'], text: 'All powers carry the white spire. Gather on top, and Recruit, March and Espionage in the bottom row in any order', test: c => c[5] === 'gather' && base(c).sort().join() === 'march,recruit,spy' },
  ].map(x => Object.assign({ build: x.id, name: BUILDINGS[x.id].name, gain: () => [{ k: 'build', b: x.id }] }, x));

  // how a Monster behaves on the Primal Time Track
  const PACE = { rush: ['Frenzied', 'moves 1 extra period when it attacks'], feed: ['Feeding', 'moves back 1 period when it wins a battle'], steady: ['Steadfast', 'loses no period when defeated'] };
  // the arcane light of each Monster, used by its figure and its die
  const AURA = ['#ff5a1f', '#4fc3ff', '#ff4f6a', '#b4ff3c', '#c46bff', '#6fd8ff', '#54ffb0', '#ffa52e', '#ffd75a', '#3dffa0', '#9a4dff', '#ffc24a', '#ff6a22', '#ffcf3d', '#6f8cff'];
  const paceOf = M => PACE[Object.keys(M.pace)[0]];

  root.SEPH = root.SEPH || {};
  root.SEPH.data = { BUILDINGS, SECRETS, CONFIG, hits, deaths, BATTLE_DIE, VOID_DIE, TERRAIN, FACTIONS, SUITS, CARDS, RANKS, MONSTERS, describe, brief, LINKS, linkText, PATTERNS, PACE, paceOf, AURA };
  if (typeof module !== 'undefined') module.exports = root.SEPH.data;
})(typeof window !== 'undefined' ? window : globalThis);
