# lantern-bay-grand-prix

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/srakart28/lantern-bay-grand-prix/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/srakart28/lantern-bay-grand-prix/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**Lantern Bay Grand Prix** — a festival kart racer on a lantern-lit harbour
boardwalk at dusk. Eight racers, three laps, two cups (Lantern Bay and Coral
Docks), and a pack that never lets you relax: leaders draw bubble shields and
ink slicks from the glowing crates, tail-enders draw homing firework rockets,
so first place is never safe and last place is never hopeless.

![Cover: mid-race pack under the lantern strings](screenshots/1-cover.jpg)

## The race

- **Track** — a pseudo-3D boardwalk circuit over the water: lantern-pole
  straights, a lighthouse hairpin, S-bends between market stalls, hills, and
  a pale **sandbar shortcut** inside the hairpin that keeps full speed
  off-road if you dare the inside line. Teal boost pads reward the brave.
- **Grid** — eight named rivals (Captain Brine, Duchess Violet, Old Lantern…)
  with their own colours, scarves and driving styles, rubber-banding gently
  so the festival pack stays together.
- **Items** — Starfruit Boost, homing Firework Rocket, Ink Slick, Bubble
  Shield, Lantern Bomb and Coin Magnet, dealt by race position for comebacks.
  Coins charge a mini-boost every ten.
- **Feel** — hold Shift through a bend to drift; release for a boost whose
  strength follows the charge bar. Hits spin you exactly once, shields pop
  instead of you, and the ink is slippery for everyone.
- **HUD** — position, lap counter, race clock and best lap, live standings
  with gaps, a minimap with every kart, item slot, speed and coin count.
- **Sound** — synthesized engine, chimes, fireworks and a pentatonic festival
  loop; no audio files, no network, everything drawn on canvas.

## Controls

| Key | Action |
| --- | --- |
| ↑ / W | Accelerate |
| ↓ / S | Brake / reverse |
| ← → / A D | Steer |
| Shift / Space | Hold to drift, release for boost |
| E / Enter | Use item |
| P | Pause |
| M | Mute |
| R | Restart race |

Mouse works too: hold the button and lean toward the pointer to steer.

## Run it

```sh
node serve.ts
# then open http://localhost:8080/
```

Node.js 22.18 or later; the game itself is static files under `game/` and
plays offline in a desktop browser. `node main.ts` validates the entry and
writes the hand-in dossier (set `MAKEFUN_OUTPUT_DIR` outside the grader).

## Layout

- `game/src/config.js` — palette, racers, items, cups
- `game/src/track.js` — segment track builder, scenery, crates, shortcut
- `game/src/state.js` — race simulation: AI, items, laps, positions
- `game/src/sprites.js` — canvas-drawn karts, lanterns, boats, lighthouse
- `game/src/render.js` — pseudo-3D road renderer and particles
- `game/src/hud.js` — HUD, minimap, standings, title and results screens
- `game/src/audio.js` — WebAudio synthesis
- `game/src/shots.js` — deterministic screenshot staging (`?shot=cover` etc.)

Entered in the make.fun bounty
[Make the best kart racer game](https://make.fun/bounty/best-kart-racer-game-20261222-1600).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
