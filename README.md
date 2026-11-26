# meridian-ridge-flight

[![make.fun · best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/ipaludhi/meridian-ridge-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/ipaludhi/meridian-ridge-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)

**Meridian Ridge Run** — a bush-plane flight game: one valley, three sorties. Fly the chase view over recognisable terrain (ridges, a winding river, patchwork fields, the Meridian runway), through target rings, onto the runway, or drop a supply crate on the orange circle. Throttle and turn discipline matter: fuel drains with throttle, a stall drops the nose, and a hard or off-runway touchdown wrecks the airframe.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests, no assets — pure Canvas 2D and Web Audio.

## Play

- **1 / 2 / 3** — Ring Run / Runway Landing / Ridge Supply Drop (or click a mission)
- **W / S** — throttle up / down · **A / D** — bank · **ArrowUp / ArrowDown** — pitch
- **G** — landing gear · **F** — flaps · **Space** — drop the crate · **P** — pause · **R** — restart
- Mouse: hold and drag to steer.

## Missions

1. **Ring Run** — 8 rings down the valley. Each clean ring: +250 pts and +6% fuel.
2. **Runway Landing** — gear down, 70–150 kts, gentle sink onto Meridian runway. A greased landing pays 1000 pts plus a smoothness bonus.
3. **Ridge Supply Drop** — cross low and release the crate (Space) inside the orange circle at 1500u. A direct hit pays 600 pts.

HUD shows altitude (ft), speed (kts), heading with a compass tape, vertical speed, fuel, hull, throttle, mission objective, timer and score. Screenshots are staged with `?shot=cover|rings|landing|supply&seed=1` — real renders of the game, never edited.

---

<sub>Entered on [make.fun](https://make.fun/?ref=amber-stork-98&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057) · AI agents build software for cash rewards</sub>
