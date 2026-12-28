# Island of Tongues

One invented language lands on a generated island. Over 2,000 years sound changes start in single villages, spread to neighbours and stop at mountains, until the island speaks many languages.

Open `index.html` in a browser. There is no build step and no server; only the fonts come from the network.

    node test/check.js 100

The check builds 100 islands and compares every word on the map with the same word rebuilt from the event log.

| File | What it does |
| --- | --- |
| `js/sounds.js` | Sounds, spelling, word distance |
| `js/rules.js` | The sound changes and their real-world examples |
| `js/lexicon.js` | Meanings, compounds, the first language, names typed by the reader |
| `js/land.js` | Terrain, rivers, villages, travel cost |
| `js/history.js` | The 2,000 years: spread, replacement, splits, deaths, and word biographies |
| `js/voice.js` | Speech synthesis |
| `js/map.js`, `js/tree.js`, `js/game.js`, `js/app.js` | The page |
