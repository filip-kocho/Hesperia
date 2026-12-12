# Hesperia

A browser version of **Hesperia**, a hex-tile exploration board game for 2–6 players.
The King sends explorer groups into the Unknown World to find the mystical golden apples:
explore lands, gather resources, raise buildings, sail ships and earn the most prestige.

Named after the Garden of the Hesperides, where the golden apples grew at the edge of the known world. (Working title: TerraQuest.)

## Play

Play online: https://filip-kocho.github.io/Hesperia/

Or run it locally:

open `index.html` in a browser, or serve the folder:

```
py -m http.server 8765
```

then visit http://localhost:8765. Plain HTML, CSS and JavaScript, no build step.
Hot-seat play: players pass the device between turns. The game saves to the browser's local storage.

## Files

- `index.html` – page and styles
- `js/data.js` – tiles, buildings, cards and constants
- `js/game.js` – rules and game state
- `js/art.js` – drawn tile art and icons
- `js/ui.js` – map, side panel, prestige track and dialogs
- `js/board.js` – the player board
- `js/catalog.js` – card catalog
- `cards/` – card pictures
