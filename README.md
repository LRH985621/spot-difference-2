# Twinlight Atelier

[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/LRH985621/spot-difference-2/rank.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/LRH985621/spot-difference-2/reward.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400)

An original spot-the-difference game for the [Make the best spot the difference game](https://make.fun/c/best-spot-the-difference-game-20261215-0400) bounty. Two near-identical paintings hang side by side in a lamplit atelier; one of them is quietly lying. Click either painting where they disagree, and find every difference before the lamp burns down.

## How to play

- **Mouse** — click either painting on a difference; gold rings mark each find on both panels, and the counter up top always says how many are left
- **H** — ask the atelier cat for a hint (it stares at the right quarter; costs 40 points, never points exactly)
- **Arrow keys + Space** — move the brass magnifier and mark with the keyboard
- **P** pause · **M** mute · **R** restart · **Q** back to the gallery
- A wrong guess costs 5 seconds of lamp oil; chained finds build a combo worth up to +225 a find

## What is inside

- **6 painted worlds**, all drawn procedurally on Canvas 2D — Lantern Harbor, Moth Garden, Saffron Market, Pineglass Alps, Amber Oasis, Firefly Festival — each with its own palette, sky props and ground props, gently animated (bobbing boats, flapping birds, waving flags)
- **12 levels**, two visits per world; differences climb from 5 to 10 while the clock tightens from 150s to 115s
- **7 kinds of difference**: vanished, recolored, resized, mirrored, shifted, appeared, repatterned — every find names what changed
- **Fair by construction**: each level is seeded, targets are spread across the panel, and both panels are painted by the same code, so the only differences on screen are the intended ones
- **Feel**: wax-seal markers with a pulse, particle bursts, floating score, screen shake and a time penalty on a miss, a lamp-oil timer bar that reddens under 20 seconds, stars and unlocks saved locally
- **Sound with no files**: a synthesized music-box loop, combo chimes that climb the scale, a wooden knock for a wrong guess
- **Zero network**: system fonts, no images, no libraries — open `game/index.html` from any static server and play offline

## Run it

Serve `game/` with any static server and open it in a desktop browser:

```sh
cd game && python3 -m http.server 8080
# then open http://localhost:8080
```

## Layout

- `game/index.html` — the page shell
- `game/style.css` — the gallery wall around the canvas
- `game/src/worlds.js` — the six worlds, the twelve-level ladder, the seven difference kinds
- `game/src/scenes.js` — seeded scene building, difference mutation, and all painting
- `game/src/game.js` — game state, input, HUD, title/clear screens, the main loop
- `game/src/audio.js` — synthesized music and sound effects
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the output and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — real renders of the game in a browser
