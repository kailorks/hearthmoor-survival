# Hearthmoor

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/kailorks/hearthmoor-survival/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/kailorks/hearthmoor-survival/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Keep the fire. Outlast the Gloam.** A top-down survival game on a windswept moorland island, played with
keyboard and mouse in any desktop browser. No build step, no libraries, no network: every sprite, sound and
note of music is drawn or synthesised by the game's own code.

![Night at the camp](screenshots/1-night-camp.jpg)

- **Gather** pine logs, granite, flint, sedge fibre, bilberries and glowcaps across moor, heath, pinewood, bog and tor.
- **Craft** hatchets, picks, spears, torches, poultices, hide cloaks and moor stew, and **build** hearths, palisades,
  thorn snares and glow lanterns.
- **Survive** health, hunger and warmth: night and rain both chill you, hearths warm you and cook your meat,
  and every log you burn is one you cannot build with.
- **Hold the night.** At dusk the Gloam hounds hunt in packs; they burn in warding light and circle its edge.
  From the second night the Barrowmaw comes, shrugging off light and smashing palisades.
- **Win your way off the island.** Follow the Warden's charge, a chain of ten objectives from your first pine log to
  felling a Barrowmaw, then raise the **Signal Pyre** and keep it burning through one night: a boat comes at dawn.
  Or simply outlast seven nights.
- A full day-night cycle with golden dusks, moonlit nights, rain squalls with lightning and drifting moor mist,
  off-screen threat arrows, a self-revealing chart and a camera that leans toward danger.

Controls: **WASD** move · **Shift** sprint · **Space** roll · **Left-click** strike, gather, build ·
**Right-click / E** eat, cook, feed the hearth · **1-0 / wheel** pick a slot · **Tab** craft · **P** pause · **M** mute.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

`node tools/shoot.mjs` retakes the screenshots from the game's own `?shot=` scenes in headless Chrome, and
`MAKEFUN_OUTPUT_DIR=out node main.ts` writes the hand-in with its dossier.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
