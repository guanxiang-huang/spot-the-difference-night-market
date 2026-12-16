# Second Glance — Night Market Twins

[![make.fun competition](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/guanxiang-huang/spot-the-difference-night-market/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/guanxiang-huang/spot-the-difference-night-market/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)

A spot-the-difference game set in a lantern-lit night market. Two stalls stand
side by side and look identical — almost. Find every difference before your
hearts run out.

## How to play

- **Three stalls**: Lantern Noodle Stall (7 differences), Flower & Tea Corner
  (9), and the Riverside Snack Boat (11). Lanterns change colour, prices
  change, cats lose their bows, ducks appear on the water…
- **Click either twin** where they differ. Found spots get a green ring and
  tick on both panels; the big counter tracks **FOUND x / y** and
  **REMAINING n**.
- **Wrong clicks** cost a heart, 50 points and +5 seconds. Three hearts per
  stall.
- **Hints** (3 per stall, −100 points) pulse a ring around one unfound spot.
- **Combos** pay extra for consecutive finds; finishing fast with hearts to
  spare earns bonus points and up to three stars per stall.
- **Keyboard**: arrows / WASD move the magnifier, Enter/Space confirms,
  H hint, P pause, M mute, R restart, 1–3 pick a stall on the title screen.
- Sound is synthesised with WebAudio — no audio files, no network requests.

Every scene is drawn procedurally on a canvas (stalls, lantern strings, steam,
cats, reflections), and each difference is a real branch in the drawing code.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Or just open `game/index.html` in a desktop browser — it works from `file://`.

To build the make.fun dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — page shell
- `game/src/scenes.js` — the three twin scenes and their difference tables
- `game/src/main.js` — game flow, HUD, input, WebAudio sound, screenshot presets
- `main.ts` — copies `game/` + `screenshots/` to the output and writes `dossier.json`
- `serve.ts` — tiny local static server
- `shots.json` / `screenshots/` — the four entry screenshots (`?shot=level1|level2|level3|title`)
- `vendor/makefun-game.ts` — vendored make.fun dossier library

## License

MIT — see [LICENSE](LICENSE).
