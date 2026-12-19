# Sephturica: digital edition design notes

Your rulebook (`SEPHTURICA.docx`) is the source. This file lists every rule I changed or invented, so you can overrule any of it. Almost all numbers live in `js/data.js`; tile text is generated from those numbers.

**To play:** open `index.html` in a browser. No installation or internet is needed.

## Version 27: a second way to win, and a clearer board

- Upgrading a building or a Citadel to level 2 gives 1 Sigil, to level 3 gives 2. They are kept even if the building is lost.
- A defender who fights and loses gains 2 Aether.
- A Standard game with 4 players ends at 10 Sigils.
- Sacrificed Conclave tiles go back under their deck. 3 copies of each Acolyte instead of 2, so a real box does not run out.
- Tested and not changed: Hero level 3 stays at 2 Sigils. In 192 games with 3 players, the one who never bought it won 42% (33% is even), so a price of 3 would make it a trap.
- White and gold Nexuses, an almost black Void, a blue-grey interface, thin Realm borders, strong owner outlines. Tiles use small pictures and the largest text that fits.

## Version 26: where a tile comes from

- A small symbol at the bottom of every tile: hexagon = common, Hero crest = signature tile, silver temple = Conclave, golden temple = Relic. Colours stay the same.
- A Relic is golden only in the Conclave, where a second symbol now shows its real colour. It is not a wild colour.
- In 15 computer games, Relics were bought only about once in two games.

## Version 25: a new first page, and a 2D/3D button

- The cover art is cut into a logo (`assets/logo.png`) and a scene (`assets/scene.jpg`). The scene fills the first page and the loading screen. The first page only offers Play (or Continue and New game), Learn to play, Rules, Catalog and music.
- Seats, Heroes and length moved to a second page, "New game", with one card per seat.
- **2D map / 3D map** button beside Catalog in the game. The choice is remembered.

## Version 24: calm map music, war drums in battle

- The orchestra recordings sounded like a film. The map now has three quiet pieces without a strong melody, set to the same low loudness. When a battle starts the map music fades out, and then war drums begin. They end with the battle, and the map music continues where it stopped (`battle` in sound.js).

## Version 23: Heroes grow, themed patterns, building levels, Stand or withdraw

- **Heroes grow for Sigils.** On your own turn, with no action: level 2 costs 1 Sigil, level 3 costs 2. Each level gives +1 Strength and one new die face, chosen from two (2 swords or sword and skull; then 3 swords or 2 skulls). The new face replaces the weakest one. Paid Sigils no longer count for victory.
- **One building of each kind.** Watchtower, Shrine, Gate and Hideout stand beside a Nexus. The same pattern again upgrades the building, up to level 3. After that the pattern gives 2 Æ.
- **The fifth pattern upgrades a Nexus** to a Citadel, levels 1 to 3: more Strength for its defender and more Æ each turn. Whoever takes the Nexus takes the Citadel. It replaces the Temple.
- **Patterns look like what they build.** Watchtower: Espionage on top, 2 Recruits below. Shrine: Gather on top, 2 more Gathers. Gate: March in both bottom corners. Hideout: 2 Espionage in the bottom row and a Recruit. Citadel: Gather on top, and Recruit, March and Espionage in the bottom row. The first draft fixed the exact place of every colour, and computers completed only 1 to 5 patterns per game, so most colours may now lie anywhere in their part of the Tower.
- **Stand or withdraw.** Before any dice, the defender may leave with the whole Group to a free or own hex beside it. Nobody dies, the attacker takes the hex and gains no Sigil. Not into the attackers' origin hex, not into a rival castle.
- **Nobody withdraws from a Nexus, and a battle on a Nexus gives 1 more Sigil.** Without these two limits there were only 0 to 5 battles per game and almost no Sigils.
- The computer copies its game state by hand instead of through JSON, which makes it several times faster.

**For the printed game:** give each Hero a die with removable faces, or 6 small face tiles on the Hero board and an ordinary D6. Buildings need a level marker (1 to 3 pips or stacked bases), and each Nexus ring needs a golden crown for the Citadel.

## Version 22: full Towers, an endless Conclave, the Catalog
- **Patterns are full Towers of 6 tiles.** Every picture shows all six hexes. Grey = any colour. The rules are the same: a Tower with an empty slot never raises a building.
- **The Conclave never runs out.** It always shows 3 Acolytes, 2 Masters and 1 Relic. When a deck is empty, a new set with one of each of its designs is shuffled in (`refill` in engine.js, `s.extra` counts these tiles). Before, there were 22 Acolytes and 14 Masters, while one game used up to 44 and 14.
- **For the printed game:** pack at least 4 copies of each Acolyte and 2 of each Master, and shuffle sacrificed Conclave tiles back when a deck runs out.
- **+1 Action and +1 Draw are immediate:** they happen the moment the tile is played (or sacrificed), before its other effects, and count in the current turn (`atOnce` in engine.js).
- **Catalog** button (title screen, top bar and Menu): all Heroes with their own hexes, Monsters, basic hexes, Conclave hexes, patterns and buildings, tokens, figures and dice, and Realms. Code: `js/catalog.js`. Its text comes from data.js.

## Version 21: patterns raise buildings, and Dragons
- **Buildings come only from Tower Patterns.** They replace the old pattern rewards. The Tower is a blueprint: rivals see what you plan.

| Pattern | Building | Effect |
|---|---|---|
| Council | Watchtower | +2 Strength when defending the hex or its Nexus (once, even with two) |
| Three Pairs | Shrine | +1 Aether at the start of the turn |
| Mirror | Gate | March between the Gate and any of your castles or other Gates as if they were neighbours |
| Crown | Hideout | Rivals see a question mark instead of your Group on the hex and on its Nexus, unless their Spy is in that hex |
| Dominion | Temple | 1 Sigil when the pattern is completed |

- **Where:** any free hex around a Nexus the player has: no rival, no building, no secret token. No limit for a player. Without a place, or if the player prefers, 2 Aether instead. (First version: beside the Hero. Only 4 in 10 patterns found a place.)
- **Whose:** the player standing on it. While it is empty, whoever has the Nexus of that Realm. So a Nexus is worth more with every building around it.
- `C.pactHero` can limit the armies Thorne places on the hex of the Hero with one recruitment (0 = no limit).
- A poisoned Hideout may be empty. The computer does not see into a Hideout: it plans as if 4 armies stood there.
- Engine: pending step and action `build`, state `s.b` (the building of each hex).
- **Dragons are only figures.** Every 5 armies in a hex are shown as one Dragon, so a hex holds up to 15 armies (3 Dragons). They roll 5 dice each and march like 5 armies. Losses are exchanged: a Dragon that loses an army becomes 4 armies. The state stores only the number of armies.
- Rule checks: `node tests/buildings.js`.
- **Ishara:** one +2 face of her die became +1, because she won too often.

## Version 20: Monsters in any Group, patterns as Towers
- **Monsters** may be summoned into any of your Groups, with or without the Hero. Limits stay: 2 Monsters per Group, one summon each turn, and the Nexus number for each Tier.
- **Patterns** are drawn as small Towers. Bright hexes are placed tiles, outlined hexes are what is still needed in the likeliest colours, a dot is any tile, and a grey Tower is no longer possible. The engine function is `plans`.

Balance after the Monster change (210 computer games per player count; a gap of about 8 to 13 points can be chance):
2 players: Nyxara 46, Thorne 48, Kael 38, Sera 46, Ishara 70, Morgha 46, Brannoc 61. 3 players: 32, 29, 32, 30, 38, 30, 42. 4 players: 18, 30, 14, 30, 36, 24, 21.
Seats 46/54, 36/37/27, 29/28/27/17. Attacker wins 77-79%. Median rounds 18, 16, 15. Nexus wins 5, 6, 17%.

## Version 19: secret tokens on the odd hexes
- **Where:** the 14 tokens are placed before the game starts, one on each of the two hexes of a Realm that have a different terrain. The contents stay random. Before, the places were random too.
- **Why:** the odd hexes now have a purpose, and players can read the map at a glance. The two tokens of a Realm always lie side by side, beside its Nexus.
- **Looks:** real 3D tokens with a milled golden rim. The hidden face is an eye with a burning violet slit. Each secret has its own face: gem, crossed swords, crystals, claw marks, tunnel gate. A player who peeked sees that face on the map.
- The models are `H.tok_...` in tools/figures.js.

## Version 18: buried secrets
- **Why:** only the Nexuses mattered and nothing on the map was unknown. Secrets give every Realm two more places worth visiting, above all in the early game.
- **14 face-down tokens**, two in each Realm (places: see Version 19): 5 Sigil shards, 3 Treasures, 2 Lost soldiers, 2 Wild beasts, 2 Old tunnels.
- **The first Group to end a March on one reveals it.** Passing through, retreating, recruiting and returning to the map do not. Coming out of a tunnel does.
- **Shards:** each gives 1 Æ, and 3 become 1 Sigil. **Treasure:** 3 Æ. **Soldiers:** 2 armies, if there is room. **Tunnel:** the whole Group may come out at any free hex without a Nexus.
- **Beast:** Strength 2 and 2 white dice against the Hero's Strength and all the Group's dice. Only swords count, and a draw is enough. Win: 1 Sigil. Lose: 2 armies.
- **Peek** is a fourth way to use Espionage: look at all secrets of one Realm. Only you see them.
- The computer plans only with secrets it has seen (`blind` in js/engine.js), and the rule checks confirm that.

## Version 17: new music, a clearer rule book and a guided first game
- **Music:** "Zeal Soul", a synth piece that followed the forest track, is gone. After the forest track the game now plays three recordings of real orchestras: two Respighi pieces based on Renaissance lute music, and Debussy's dance for harp and strings. The note button shows the piece and can skip it.
- **Rule book:** seven short chapters in learning order, with pictures and worked examples, instead of one long page. It lives in js/guide.js.
- **Guided first game:** "Learn by playing" on the title screen starts a Skirmish against a Novice computer. A tip explains each new situation once, beside the map.

## Version 16: Homelands can be conquered
- **From round 4, rivals can march into a Homeland and conquer it** like any other castle. In the first 3 rounds it is closed, because everyone starts with a lone Hero.
- The defender keeps the +2 Strength for defending a Nexus. An empty Homeland still counts as your castle, but a rival can simply walk in.
- The owner reclaims a lost Homeland by marching back in.
- **A beaten Group retreats** one hex or to any castle of its owner. Before, it was one hex or home.
- **Nowhere to go:** the Group is lost and its Hero leaves the map. At the start of the owner's next turn the Hero returns on the free hex nearest to the old Homeland.
- **Rally:** a player with no castle at the start of their turn gathers armies at their Hero until they have 2. Nobody is ever eliminated.
- In 42 test games, Homelands changed hands 4 to 8 times per game, and 20 of the 42 winners had lost theirs at the end. So losing it hurts but does not decide the game. No Hero was driven off in those games, so that rule has its own test: tests/homeland.js.

## Version 15: castles on every Nexus you take, music and sounds
- **Taking a Nexus builds a castle ring on it,** the same as in your Homeland and in your colour.
- **Recruits arrive at any of your castles.** The player chooses where each time and may split the armies. This works in the same turn the castle is built. The free army from a Recruit link is also placed by choice.

Choices I made to complete the rule:
- A castle stands while its Nexus is held. A rival who takes the Nexus takes the castle. If the Nexus is left empty, the castle falls.
- Only the Homeland is closed to rivals. A small house marks it, because all castles now look alike.
- Tiles that recruited "at home or your Nexuses" would have lost their advantage. They now recruit **at any hex you hold**: Recruit L3, Levy of the Faithful, Crown of Legions L2 and L3, Shieldwall L3, Aegis Rune L3, and the sacrifices of Levy, Crown and Twin Columns.
- Music and sounds are public domain (CC0). Sources are in audio/CREDITS.md. They start after the first click, because browsers allow no sound before it.

## Version 14: every Rite demands a sacrifice
- **You must sacrifice at least 1 tile in every Ascension Rite.** You may still sacrifice more. Since a sacrifice opens the Conclave, every Rite now opens it.
- **Renewal (my addition):** if you own fewer than 6 tiles at the end of a turn with a Rite, you gain up to 2 basic tiles, never going past 6. They have the colours you own fewest of. Without this rule, 17–47% of players ended test games with fewer than 6 tiles, some with 1, and could never fill a Tower again. With it, 0–9% did, and the smallest bag was 3 tiles.
- **Morgha:** Hero Strength 3 instead of 2. **Nyxara:** starts with 2 extra Æ. Both were weak with 4 players.

## Version 13: Tower Patterns
When a full Tower begins its Ascension Rite, its colours may show a pattern. You gain the reward before you sacrifice. If it shows several patterns, you choose one. A Rite that starts because you own too few tiles to fill the Tower gives no pattern.

| Pattern | What the Tower shows | Reward |
|---|---|---|
| Council | All four colours | +1 Draw |
| Three Pairs | Three colours, two tiles of each | 4 Æ |
| Mirror | The two bottom corners share a colour, and so do the two middle tiles | +2 Draw |
| Crown | The top three tiles are one colour | March: March 2 with +1 Strength. Recruit: 3 free armies at home. Gather: 5 Æ. Espionage: 2 free Spy actions |
| Dominion | Five or six tiles of one colour | 1 Sigil |

- The list beside the Tower shows which patterns you can still complete with the tiles you own. For a rival's Tower it looks only at the colours on show, so it gives away nothing about their hidden tiles.
- When you choose a tile, small signs on each open slot show which patterns stay possible there. They appear once the Tower holds two tiles.
- The computer weighs the patterns it can still reach when it places a tile. It does not yet shape its whole bag for Dominion, so a person may reach Dominion more often than the tests show.

**Trims after the first balance test** (Version 13.1): Council gives +1 Draw instead of +1 Action, because it was the most common pattern and sped games up. Sera's Hero Strength is 1 instead of 2, because she won too often.

## Version 12: sacrifice opens the Conclave
Your two changes:
- **The Nexus Tower is in the player area,** beside the hand. A small copy of every player's Tower is in their panel, so you can see when a rival is close to a Rite. On a phone the Tower opens when you choose a tile.
- **The Conclave is closed until you sacrifice a tile** in an Ascension Rite.

Choices I made to complete the rule:
- Each tile you sacrifice opens 1 purchase, for that turn only. Each also still takes 1 Æ off your next purchase.
- Ishara used to buy 2 tiles per turn at 1 Æ less. Now she may buy 1 extra tile in any turn she sacrifices. Her discount was removed after she won 40% of 4-player games in two tests.
- Discounts from tiles such as Sigil Forgery and Sun Caravan are kept until your next purchase, because you can no longer buy every turn.

## Version 11: longer games and Realms

**Length.** Games were too short, and a higher Sigil target alone did not help: two-player games then simply ended by Nexuses.

| Length | Sigils | Nexuses to hold with 2 / 3 / 4 players |
|---|---|---|
| Skirmish (the old Standard) | 8 | 5 / 4 / 4 |
| Standard | 12 | 6 / 5 / 4 |
| Epic | 15 | 6 / 5 / 4 |

**Realms** replace the mixed terrain groups. The golden borders had no rule behind them, and three odd hexes in every group made the map hard to read.
- A Realm is named after its main terrain, which covers 5 of its 7 hexes, the Nexus included. The other 2 are side by side and share one other terrain. Every terrain still appears 7 times.
- You **rule** a Realm while you hold its Nexus and at least 2 more of its hexes. The inner border and the name take your colour.
- Each Realm you rule gives 2 Æ at the start of your turn (`realmAether`, `realmHexes`). With 1 Æ the computer began only 7–17% of its turns ruling a Realm, with 2 Æ 26–40%. Needing only one extra hex made it almost automatic (46–75%). These come from 6 to 10 games per setting.

**Hero changes** after the balance tests of the longer game:
- Sera: −2 Strength instead of −1 when her extra hex starts a battle. Wildfire Charge L3 is March 2 with +1 Strength, then March 1. Stoke the Flames L2 is +2 Æ and +1 Draw. She won 51% of three-player games before the last two changes.
- Nyxara: a Hit replaces the Miss on her die. Brannoc: his Death face also adds 1 Strength.

## Version 10: your battle rules, seven Heroes and mixed terrain

**Battle, as you described it**
1. **Strength** = Hero + terrain + abilities of the Hero, Monsters and tiles, and +2 for defending a Nexus. Armies add nothing.
2. **Dice:** one common die per army (Miss, Miss, +1, +1, +2, Kill 1), the Hero's own die, and one die per Monster.
3. **Swords** add to Strength. **Skulls** only kill enemy armies, 1 each, whoever wins. The difference between the totals no longer kills anybody.
4. The higher total wins 1 Sigil. On a draw the defender holds and nobody gains a Sigil.
5. **The loser chooses:** the whole Group (armies, Hero, Monsters) retreats one hex, to a free hex or one of its own, or goes home.

What I added to make it work:
- A Group with no armies left and no Hero loses, whatever the totals. Its Monsters return to The Primal.
- After a draw, the attacker retreats by the same choice.
- A hex holds 5 armies (15 since Version 21) and 2 Monsters. Armies that do not fit at home are lost, and Monsters that do not fit return to The Primal.
- Defeating a Hero no longer gives a second Sigil (`heroSigils`).
- "One fewer Battle Die" (Frostmarch, Spies, Mammoth, Kraken) now removes one army die.

**Monster dice** are larger, have the Monster's colour, and come in six shapes:

| Monster | Tier | Die | Faces |
|---|---|---|---|
| Cinderhound | 1 | D6 | Miss, 2 × +1, +2, +1 and Kill 1, Kill 1 |
| Gale Strix | 1 | D4 | Miss, 2 × +1, +2 |
| Stoneback Boar | 1 | D6 | Miss, 3 × +1, 2 × +2 |
| Mirefang Toad | 1 | D4 | Miss, +1, 2 × Kill 1 |
| Veil Fox | 1 | D8 | 2 × Miss, 3 × +1, 2 × +2, Kill 1 |
| Frostmane Mammoth | 2 | D8 | Miss, 2 × +1, 3 × +2, +3, Kill 1 |
| Thornwood Stag | 2 | D8 | Miss, 3 × +1, 2 × +2, 2 × +1 and Kill 1 |
| Dune Leviathan | 2 | D10 | Miss, 2 × +1, 2 × +2, 2 × +3, +1 and Kill 1, Kill 1, Kill 2 |
| Dawn Gryphon | 2 | D10 | Miss, 4 × +1, 3 × +2, +3, +1 and Kill 1 |
| Bog Hydra | 2 | D12 | Miss, 2 × +1, +2, 3 × +1 and Kill 1, 3 × Kill 1, 2 × Kill 2 |
| Voidmaw Wyrm | 3 | D20 | 3 × +1, 4 × +2, 4 × +3, 3 × +1 and Kill 1, 2 × Kill 1, 4 × Kill 2 |
| Cradle Titan | 3 | D12 | 2 × +1, 5 × +2, 4 × +3, Kill 2 |
| Ember Phoenix | 3 | D12 | 3 × +1, 3 × +2, 2 × +3, 3 × +1 and Kill 1, Kill 2 |
| Sunspire Sphinx | 3 | D20 | 4 × +1, 6 × +2, 5 × +3, 4 × +1 and Kill 1, Kill 2 |
| Pale Kraken | 3 | D20 | 3 × +1, 6 × +2, 3 × +3, 3 × +1 and Kill 1, 2 × Kill 1, 3 × Kill 2 |

**Seven Heroes,** chosen at the start. Each has two signature hexes in the starting bag, next to 3 March, 3 Gather, 2 Recruit and 2 Espionage:

| Hero | Strength | Die | Ability | Signature hexes |
|---|---|---|---|---|
| Nyxara, Umbral Covenant | 2 | 2 × +1, +2, 2 × +1 and Kill 1, Kill 1 | Espionage costs you 1 Æ less, and each Spy action gains you 1 Æ. Your Spies steal Æ from any rival hex, not only Nexuses. You gain +2 Strength against a Group you spy on. You start with 2 extra Æ. | Veilwalk, Night Tithe |
| Thorne, Verdant Pact | 2 | 2 × Miss, 2 × +1, 2 × +2 | Whenever you recruit, you may also place armies on your Hero’s hex. | Rootpath, Grove Call |
| Kael Vorn, Frostborn Legion | 3 | 4 × +1, +2, Kill 1 | Your Hero has Strength 3 instead of 2. | Iron Vanguard, Winter Levy |
| Sera Ashwind, Emberborn | 1 | 2 × Miss, +1, +2, +1 and Kill 1, Kill 2 | A Group that includes your Hero marches 1 extra hex. If that extra hex starts a battle, the Group has −2 Strength. | Wildfire Charge, Stoke the Flames |
| Ishara, Sunspire Court | 2 | 2 × +1, 3 × +2, +1 and Kill 1 | Whenever you sacrifice tiles in a Rite, you may buy 1 extra tile from the Conclave that turn. | Sun Caravan, Mirage Step |
| Morgha, Mirekin | 3 | Miss, 2 × +1, +2, Kill 1, Kill 2 | Monsters cost you 1 Æ less. Each Monster that fights beside your Hero gives +1 Strength. Your Hero has Strength 3. | Beast Rite, Poison Fen |
| Brannoc, Cradle Guard | 2 | Miss, +1, 3 × +2, +1 and Kill 1 | Your Groups have +1 Strength while defending, and lose 1 fewer army there. | Shieldwall, Deep Forges |

**Map:** see Version 11.

**Marching:** you click the figures that go. The rest stay and keep the hex.

**Homelands** are marked by a castle ring around the whole Nexus hex.

Where older sections below disagree, this one counts.

## Version 9: Heroes, Spies and the Conclave

**Rules you asked for**
- **The game starts with one Hero per player and no armies.** Each player chooses a free Nexus, the last player first. Nobody may choose the central Nexus: it touches every region, and whoever chose first won too often (`neutralCentre`). That Nexus becomes the Homeland: recruits arrive there, a defeated Hero returns there, and rival Groups cannot enter it.
- **Every Hero has Strength, an ability and a die of its own,** all shown on the player board. The die is rolled whenever the Hero fights.

| Hero | Strength | Die |
|---|---|---|
| Nyxara | 2 | Miss, +1, +1, +1, Deadly, Deadly |
| Thorne | 2 | Miss, +1, +1, +1, +2, +2 |
| Kael Vorn | 3 | Miss, +1, +1, +1, +2, Deadly |
| Sera Ashwind | 2 | Miss, Miss, +1, +2, Deadly, Double Deadly |

- **Dice colours:** Battle Dice are white, Hero dice have the player's colour, Monster dice are gray.
- **Espionage has three uses:** place a Spy on a rival hex, move one of your Spies to another rival hex, or remove an enemy Spy from your own hex.
- **What Spies do:** on a rival Nexus, a Spy steals 1 Æ from its holder at the start of each of your turns. On a rival Group, that Group rolls 1 Battle Die fewer against you, both when you attack it and when it attacks you from that hex. Only Spies can enter a Homeland. A Spy returns to you when you take its hex.
- **The Conclave sells tiles** without using an action (one per turn then; since Version 12 only after a sacrifice). It is shaped like a Tower: 3 Acolyte tiles (2–3 Æ), 2 Master tiles (4–5 Æ) and 1 Relic (2–3 Æ and 1–2 Sigils). Sigils you spend no longer count towards victory.
- **Sacrificing makes buying cheaper:** each tile sacrificed in a Rite takes 1 Æ off your next tile that turn, and a Rite allows one more purchase. This replaces the free claim.
- **Sigils come only from battles:** 1 for winning, 1 more for defeating a Hero. Tiles no longer give Sigils directly. Blood Banner and the Sunspire Sphinx add 1 to a won battle.

**Balance change:** the Emberborn now lose 1 Attack, not 2, when their extra hex starts a battle.

**New tiles:** six Relics, one of each: Thronebreaker, Eternal War, Crown of Legions, Heart of the Nexus, The Primal Gate and Shadow Regent. Tiles that used to give Sigils have new effects, and Sigil Forgery now makes your next tile cheaper. The starting bag has 3 Gather and 3 Recruit instead of 4 and 2, because players start without armies.

Prices, dice, Spy strength and Sigil rewards are all in `js/data.js`. Where older sections below disagree, this one counts.

## Version 8: dice, mystical Monsters and your new rules

**Rules you asked for**
- **Hand limit 4, two actions per turn.** Tiles with +1 Draw, and tiles claimed in a Rite, can take you past 4.
- **+1 Action and +1 Draw** now appear on Espionage, Quickening, Hearthfire Muster, Hero's Call, Aether Well, Nexus Hymn, Veil of Whispers and Thief's Ledger. Tithe of Stars already drew a tile.
- **The attacker decides when to roll.** The battle waits until the attacker clicks single dice or Roll the dice. The defender's dice answer. Computer attackers roll by themselves.
- **Each Monster has its own entry period and pace**, and several Monsters may share a period:

| Monster | Tier | Cost (Æ) | Enters at period | Pace |
|---|---|---|---|---|
| Cinderhound | 1 | 2 | 2 | Frenzied |
| Gale Strix | 1 | 2 | 1 | |
| Stoneback Boar | 1 | 2 | 1 | Steadfast |
| Mirefang Toad | 1 | 3 | 2 | |
| Veil Fox | 1 | 2 | 1 | Feeding |
| Frostmane Mammoth | 2 | 4 | 2 | Steadfast |
| Thornwood Stag | 2 | 3 | 2 | |
| Dune Leviathan | 2 | 4 | 3 | |
| Dawn Gryphon | 2 | 3 | 2 | Frenzied |
| Bog Hydra | 2 | 4 | 3 | Feeding |
| Voidmaw Wyrm | 3 | 3 | 4 | Frenzied |
| Cradle Titan | 3 | 4 | 3 | Steadfast |
| Ember Phoenix | 3 | 4 | 3 | Feeding |
| Sunspire Sphinx | 3 | 3 | 4 | |
| Pale Kraken | 3 | 3 | 4 | |

Frenzied: moves 1 extra period when it attacks. Feeding: moves back 1 when it wins a battle. Steadfast: loses no period when defeated. Every other Monster moves 1 extra period when its Group is defeated. All Monsters move 1 period at the end of your turn and leave after Period 5.

**Look**
- 3D dice: sword = +1 Attack, crossed swords = +2, skull = +1 and kills 1 army, faint cross = Miss. Monster dice are coloured stone.
- All 15 Monsters resculpted, each with glowing veins, a rune circle and sparks in its own colour.
- Every hex tile has its own sculpted object. Player panels and the hand take less space, so the board is larger.

## Version 7: 3D board and figurines
No rules changed in this version.
- 23 sculpted figures: 4 army types, 4 Heroes, 15 Monsters, each on a stand in its owner's colour. One soldier stands on the board for every army, and a number shows the count.
- A 3D board with shadows and seven terrains. Nexuses are crystals whose light takes the holder's colour. Homelands are castles.
- Groups walk along their path. Battles show both groups on the terrain they fight for, and lost armies fall.
- Controls: drag turns the board, right-drag slides it, the wheel or the + and - buttons zoom, Reset shows everything. Menu > Switch to the flat map brings back the 2D map, which is also used when a browser cannot draw 3D.
- Turning the board runs at about 30 frames a second on an Intel UHD graphics chip.

## Version 6: balance pass

| Change | Why |
|---|---|
| Whoever defends a Nexus gets +2 Attack | Attackers won about 82% of battles; now 75–78% |
| Sera Ashwind (Emberborn): if the extra hex starts a battle, –2 Attack | Won 48% of three-player games; now 34% |
| Nyxara (Umbral Covenant): each Spy action gains 1 Æ | Won 16–20% with 3 and 4 players; now 23–34% |
| With 4 players, the third and fourth seats start with 3 extra Æ | The last two seats trailed |

All of these are single numbers in `js/data.js`.

## Version 5: Tower links
When you place a hex, each hex of the same colour it touches in the Tower is a **link**. Each link gives the placed hex a bonus:

| Colour | Bonus per link |
|---|---|
| March (red) | +1 Attack on its first March |
| Recruit (blue) | 1 free army at your Homeland, if there is room |
| Gather (violet) | +1 Æ |
| Espionage (green) | Steal 1 Æ from the richest rival |

- Only the hex being placed gets the bonus. Channelled hexes make no links.
- The middle L1 slot and both L2 slots touch four others, so they are the best places to build around. The outer L1 slots and the Apex touch two.
- One placement can make up to 3 links. A Tower of one colour makes 9 in total.
- Computer players make about one link for every two hexes placed. Games became about a round shorter, and attackers win about 82% of battles instead of 78%.

## Version 4: every hex has three levels
- **Every hex carries an L1, L2 and L3 effect and fits any open slot.** The slot decides which effect you get.
- **Hexes no longer have a level of their own,** so the 6-4-2 split is gone. The starting bag is still 12 hexes, with the same actions: 4 March, 4 Gather, 2 Recruit, 2 Espionage.
- **The Conclave holds 36 hexes:** 18 designs, two of each.
- **Channelling** is still allowed but is now only a choice, never forced by a bad draw.
- **The Emberborn's extra hex may start a battle again.** Version 6 adds a cost to this.

Versions tried before: fixed levels (a level 2 hex fit only L2) wasted 16–22% of plays. Levels as a maximum reach (a level 3 hex fit anywhere, a level 1 hex only L1) wasted 2–4%.

## Version 2: your hex-tile changes
- **Cards are hex tiles,** drawn at random from each player's own bag. This replaces the never-shuffled deck in §10.
- **Starting bag of 12 hexes.** That is exactly two full Towers.
- **The Nexus Tower is 3-2-1 hexes.**
- **Each player has their own Primal Time Track** of five periods. The 15 Monsters are still shared, so a rented one is unavailable to others.
- **All seven regions are placed at random,** including the Voidlands and the land under each Homeland.

What I decided to make that work:
- **Hand of 5** (now 4, see Version 8). Chosen in version 2, when a hand of 4 left about 30% of plays to channelling.
- **Channelling spends a tile for 1 Æ without using a slot.**
- **The Rite also starts when every tile you own is in the Tower,** so a very small bag never locks the game. If you own no tiles at all after a Rite, you receive a basic March.
- **You can look in your bag** to see what is left, but not the order.

## Changes to written rules

| Rulebook | Digital edition | Why |
|---|---|---|
| §7.1 March moves to an adjacent hex | 1, 2 or 3 hexes at L1, L2, L3 | Gives the Desert rule a purpose and the tiers a meaning |
| §7.2 Pay 1 Æ for 1 army | Same price, but one tile recruits up to 2, 3 or 5 | One army per tile was too slow |
| §7.3 Gather 1 Æ per Nexus | Minimum 1 Æ | Keeps the "never eliminated" promise in §17 |
| §7.4 Espionage costs 2 Æ | 2 Æ at L1, 1 Æ at L2, two free actions at L3 | Tier scaling |
| §5 Frostmarch, both sides –1 Attack | Both sides roll one fewer army die | The two penalties cancelled out |
| §12 Monsters advance each turn | They advance at the end of their renter's turn | A rental lasts the same with 2 or 4 players |
| §18 Majority of Nexuses wins at once | Hold them until your next turn starts: the number is in Version 11 | Rivals get a reply. With 4, two-player games became a race that favoured the fast faction |

## Gaps I filled

**Turn:** hand limit 4, two actions, one summon.

**Nexus Tower:** a slot opens when the two below it are filled.

**Ascension Rite:** after sacrificing, you may buy from the Conclave at a discount, 1 tile for each sacrifice (Version 12). Kept tiles are spent, and return to the bag when it is empty.

**Setup:** see Version 9. Players start with 3 Æ, and some seats get a little more (`seatAether`).

**Homelands are sanctuaries:** rivals cannot enter them.

**Battle:** see Version 10. In the Voidlands, one Miss on each army die becomes a Death.

**Exhausted Monsters (§12):** a Monster whose Group loses a battle moves 1 extra period, unless it is Steadfast.

**Sigils:** 1 for winning a battle. Targets: see Version 11.

**Monsters:** at most 2 per Group. They join any of your Groups, with or without the Hero, and can never be left alone.

**Spies:** 3 each. See Version 9.

## Invented content
- **Seven Heroes and factions.** Four are based on the cover: Nyxara, Thorne, Kael Vorn, Sera Ashwind. Ishara, Morgha and Brannoc are new in Version 10. None has a fixed home region.
- **15 Monsters**, five per tier, each with its own die and most with an ability.
- **24 Conclave designs** on top of the four basic actions: 18 with two copies each, and six Relics with one. Fourteen signature hexes, two per Hero, never appear in the Conclave.

## Balance
Measured for Version 21 (buildings, and the weaker die of Ishara) with the computer playing itself on Standard length, 210 fresh games per player count. These are computer results, not proof of how people will play.

| Win rate | 2 players | 3 players | 4 players |
|---|---|---|---|
| Even | 50% | 33% | 25% |
| Nyxara | 59% | 39% | 23% |
| Thorne | 48% | 34% | 31% |
| Kael Vorn | 41% | 43% | 24% |
| Sera Ashwind | 46% | 29% | 25% |
| Ishara | 56% | 30% | 21% |
| Morgha | 55% | 26% | 25% |
| Brannoc | 44% | 31% | 26% |
| Median rounds | 17 | 16 | 14 |
| Won by holding Nexuses | 7% | 4% | 17% |

Things to watch with real players:
- Each Hero played only part of these games, so a gap of about 8 to 13 points can still be chance.
- Win rate by seat: 52/48 with 2 players, 35/33/31 with 3, 25/29/26/20 with 4.
- The attacker wins 77-79% of battles.
- The computer builds 2 to 4 Shrines per game, under 1 Watchtower or Hideout, and almost no Gates. One Gate alone does nothing.
- In an earlier test, 1 of 630 games had no winner after 60 rounds. A rare stalemate is possible.

## Files
- Before publishing an update, raise every `v=` number in `index.html` by one. Otherwise returning visitors can get a mix of old and new files for 10 minutes
- `js/data.js` content and numbers · `js/engine.js` rules · `js/ai.js` computer players · `js/art.js` drawings · `js/ui.js` interface
- `js/board3d.js` 3D renderer · `js/dice3d.js` 3D dice · `js/models/` finished models (generated, do not edit) · `js/unpack.js` model format · `js/boot.js` loading screen · `js/guide.js` rule book and tips · `js/sound.js` music and sounds (files and credits in `audio/`)
- `tools/figures.js` describes every figure in code. After a change run `node tools/sculpt.js` to rebuild the models
- `tests/sim.js` self-play and rule checks: `node tests/sim.js 100 0 2` (games, Sigil target, players)
- `tests/balance.js` pools games over several processes and compares settings: `node tests/balance.js 200 '{"nexusDefense":1}'`
- `tests/homeland.js` conquest, exile and return of a Hero
- `tests/ui-bot.js` plays through the real interface
