# Sephturica: Thrones of the Seven Nexuses

![Sephturica cover](assets/cover.jpg)

Browser version of the board game Sephturica, for 2 to 4 players. Each seat can be a person at the same screen or the computer.

## Play
**[Play in your browser](https://filip-kocho.github.io/Sephturica/)**

To play offline, download the repository and open `index.html` in a browser. No installation or internet connection is needed.

## The game
- Choose one of seven Heroes, each with its own die, ability and two signature hexes.
- Draw hex tiles from your bag and build them into your 3-2-1 Nexus Tower. Every tile has three levels.
- March armies, rent Monsters from The Primal, place Spies and buy stronger tiles from the Conclave.
- Win battles for Sigils, or hold enough Nexuses until your next turn.

The full rules are in the game under **Guide**. Design decisions and balance results are in [DESIGN.md](DESIGN.md).

## Music and sounds
All music and sounds are in the public domain: congusbongus, Kenney and rubberduck on OpenGameArt, and orchestra recordings by the United States Marine Band on Wikimedia Commons. See [audio/CREDITS.md](audio/CREDITS.md). The note button in the game sets the volume.

## Development
Plain HTML, CSS and JavaScript, with no build step. Node.js is only needed for the tests and for rebuilding the 3D models.

```
node tests/sim.js 100 0 2
node tests/balance.js 200 '{}'
node tools/sculpt.js
```
