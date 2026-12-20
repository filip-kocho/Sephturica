<div align="center">

<a href="https://filip-kocho.github.io/Sephturica/"><img src=".github/assets/banner.png" alt="Sephturica: Claim the Thrones of the Seven Nexuses" width="100%"></a>

<a href="https://filip-kocho.github.io/Sephturica/"><img src="https://img.shields.io/badge/Play-in%20your%20browser-dc7dff?style=flat-square&labelColor=1a1030" alt="Play in your browser"></a> <img src="https://img.shields.io/badge/Players-2%E2%80%934-4b3b73?style=flat-square&labelColor=1a1030" alt="Players: 2–4"> <img src="https://img.shields.io/badge/Built%20with-JavaScript-4b3b73?style=flat-square&labelColor=1a1030" alt="Built with: JavaScript"> <img src="https://img.shields.io/badge/Status-in%20playtesting-4b3b73?style=flat-square&labelColor=1a1030" alt="Status: in playtesting">

**[Play now](https://filip-kocho.github.io/Sephturica/)** · [How to play](#how-to-play) · [Run it yourself](#run-it-yourself) · [Development](#development)

</div>

## About

> *Seven thrones. One light to claim.*

At the heart of Sephturica stands a spire of violet light, and around it lie seven Realms, each with a Nexus at its centre. While the Nexuses slept, the Realms lived in peace. Then, in a single night, all seven awoke, and seven empty thrones began to call.

Choose a Hero and draw hex tiles from your bag. Build them into your 3-2-1 Nexus Tower, where each tile acts at once, then march armies, place Spies and rent Monsters from The Primal. Sacrifice tiles in an Ascension Rite to open the Conclave and buy stronger ones. Win battles for Sigils, or hold enough Nexuses until your next turn, to take the throne.

| Players | 2–4 |
| --- | --- |
| **Type** | Bag building, Area control |
| **Ways to play** | Shared screen<br>Computer players |
| **Built with** | JavaScript, HTML, CSS |

## Screenshots

| The seven Realms and their Nexuses | The Heroes look toward the spire |
| --- | --- |
| <img src=".github/assets/screenshot-2.jpg" alt="The seven Realms and their Nexuses"> | <img src=".github/assets/screenshot-1.jpg" alt="The Heroes look toward the spire"> |

## Features

- Seven Heroes, each with their own die, ability and signature hexes
- A 3D map of seven Realms, with armies, Spies and Monsters
- Build your Tower, then choose what to sacrifice
- Play against friends or the computer, in three game lengths

## How to play

1. **Draw** hex tiles from your bag.
2. **Build** them into your 3-2-1 Nexus Tower, where each tile acts at once.
3. **March** armies, place Spies and rent Monsters from The Primal.
4. **Sacrifice** tiles in an Ascension Rite to open the Conclave and buy stronger ones.
5. **Win** battles for Sigils, or hold enough Nexuses until your next turn.

The full rules are in the game under **Rules**, and **Learn to play** teaches them step by step.

## Run it yourself

The quickest way is to **[play online](https://filip-kocho.github.io/Sephturica/)**. To run your own copy:

Download or clone the repository and open `index.html` in a browser. There is nothing to install, and it works without an internet connection.

## Development

Plain HTML, CSS and JavaScript with no build step. [Node.js](https://nodejs.org) is only needed for the tests and for rebuilding the 3D models.

```sh
node tests/sim.js 100 0 2
node tests/balance.js 200 '{}'
node tools/sculpt.js
```

### Project structure

| Path | What it holds |
| --- | --- |
| `index.html`, `css/` | Page and styles |
| `js/data.js` | Heroes, tiles, Monsters and every adjustable number |
| `js/engine.js` | Rules engine |
| `js/ai.js` | Computer players |
| `js/board3d.js`, `js/dice3d.js` | 3D map and dice |
| `tests/`, `tools/` | Simulations, balance tests and 3D model builder |

### Documentation

- [Design decisions and balance results](DESIGN.md)

## Status

Playable and in active development.

Found a bug or have an idea? [Open an issue](https://github.com/filip-kocho/Sephturica/issues).

## Tekton Games

Part of **[Tekton Games](https://filip-kocho.github.io/tekton-games/)**, a collection of original strategy board games playable in the browser: [Chronotechnia](https://github.com/filip-kocho/chronotechnia) · [Quantum Flux](https://github.com/filip-kocho/Quantum-Flux) · [Rogue Miners](https://github.com/filip-kocho/Rogue-Miners) · [The Mirrors](https://github.com/filip-kocho/The-Mirrors) · [Tides of Ruin](https://github.com/filip-kocho/Tides-of-Ruin) · [Hesperia](https://github.com/filip-kocho/Hesperia) · [Sephturica](https://github.com/filip-kocho/Sephturica) · [Cardice](https://github.com/filip-kocho/cardice).

## Credits and license

All music and sounds are in the public domain: [audio/CREDITS.md](audio/CREDITS.md).

Game design, rules and artwork © Filip Kochoski. All rights reserved. You are welcome to play; please ask before reusing or redistributing any part of it.
