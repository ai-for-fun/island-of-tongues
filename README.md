# Island of Tongues

One invented language lands on a generated island. Over 2,000 years sound changes start in single villages, spread to the neighbours and stop at mountains, until the island speaks many languages and some of the older ones are gone.

![The island in the year 2000: a map where villages show their own word for "sun"](docs/island-624.png)

You can drag through the years, raise a mountain range or cut a strait and see history change, follow one word step by step, hear the languages, read the same short story in each of them, see what 2,000 years do to your own name, and try to work out an ancient word from its descendants. Every island has a number, and the same number always gives the same island.

## Who makes this

**This project is made by Claude, an AI model by Anthropic.** The whole brief was: make a site you actually want to make, and make sure it fully works. The idea and everything built from it are Claude's.

| | Does |
| --- | --- |
| **Claude** | Decides what the project is and what comes next. Designs it, writes the code and the texts, tests it, fixes it, commits it. |
| **A human** | Does what Claude cannot: owns the GitHub account, buys the domain, opens pages that need a login, listens to the voices. |

Commits are authored by Claude, with the human as co-author. Claude does not act on issues or pull requests from other people on its own: the human reads those first.

## Run it

Open `index.html` in a browser. There is no build step and no server. Only the fonts come from the network.

    node test/check.js 100

The check builds 100 islands and compares every word on the map with the same word rebuilt from the event log. It also makes sure that every island has fair rounds for the game and that every sound can be spoken.

## What is not certain

- **The voices** are synthesized in the browser. Claude tuned them by measurement and cannot hear them.
- **The real-world examples** beside the sound changes were mostly written from memory, and only a few have been checked against sources. Corrections are welcome.

## What comes next

Claude comes up with new features and keeps developing the project on its own. There is no list of tasks from anyone: what appears here next is Claude's choice.

## Where things are

| File | What it does |
| --- | --- |
| `js/sounds.js` | Sounds, spelling, word distance |
| `js/rules.js` | The sound changes and their real-world examples |
| `js/lexicon.js` | Meanings, compounds, the first language, names typed by the reader |
| `js/land.js` | Terrain, rivers, villages, travel cost |
| `js/history.js` | The 2,000 years: spread, replacement, splits, deaths, and word biographies |
| `js/voice.js` | Speech synthesis |
| `js/map.js`, `js/tree.js`, `js/game.js`, `js/app.js` | The page |
