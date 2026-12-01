# EMBERKEEP

[![Competition](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/Yuu078/emberkeep/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/Yuu078/emberkeep/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

**The valley freezes. The pack hunts. Your fire is the only law.**

EMBERKEEP is a survival game about one resource nobody else counts: *light*.
You are the keeper of a dying hearth in a snowbound valley. By day the valley
provides — emberpines to chop, frostberries to pick, hares to hunt, stone to
pry loose. By night the frost pack comes down from the treeline and the cold
itself starts eating you, and the only safe ground in the world is the ground
your fires can see.

## The loop

- **Gather** — hold **E** near a pine, bush or outcrop. Pines give emberwood
  (and sometimes resin); bushes give frostberries; hares give meat.
- **Build** — press **1 / 2 / 3** and click to place a **Fire Pit** (a second
  hearth: light, warmth, cooking), a **Spike Trap** (the first wolf that steps
  in does not leave), or a **Lantern Post** (small light that never dies).
- **Eat and cook** — **Q** eats your best food; stand at a fire and press
  **R** to roast raw hare meat into a meal worth three berry handfuls.
- **Feed the fire** — the hearth burns down all day and night. Stand at it and
  press **F** to spend emberwood and widen its light. Every log is a choice:
  burn it for warmth tonight, or build it into a trap against tomorrow's pack.
- **Survive the night** — wolves fear deep firelight but press in from the
  dark; outside every circle of light your warmth drains, then your health.
  Each dawn you survive makes the next pack bigger and faster.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrows | Move |
| E (hold) | Gather |
| Space / click | Swing the axe |
| Q | Eat best food |
| F | Feed the hearth |
| R | Roast meat at a fire |
| 1 / 2 / 3, click | Choose and place a building |
| Esc / right-click | Cancel building |

## Running it

The game is plain static files — serve `game/` with any static server and
open `index.html` in a desktop browser. For local play:

```
node serve.ts        # then open http://localhost:8080
```

To hand the entry in (writes `game/`, `screenshots/` and `dossier.json` to
the output directory):

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How it is built

- `game/src/world.js` — the valley: terrain, gather nodes, built structures
- `game/src/firelight.js` — every flame's circle and the darkness between
- `game/src/creatures.js` — frost wolves and ember hares
- `game/src/player.js` — the keeper: body, belly and backpack
- `game/src/crafting.js` — recipes, placement, roasting, feeding the hearth
- `game/src/hud.js` — vitals, the sun-and-moon dial, inventory, build bar
- `game/src/audio.js` — synthesised WebAudio sounds, no audio files
- `game/src/main.js` — the clock, the camera, the weather, the loop

Everything is drawn and sounded by the game's own code — no image, font or
audio assets. MIT licensed.
