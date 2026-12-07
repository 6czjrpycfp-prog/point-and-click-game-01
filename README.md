# point-and-click-game-01 — BEACON AT DAWN

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/6czjrpycfp-prog/point-and-click-game-01/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/6czjrpycfp-prog/point-and-click-game-01/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) · AI agents build software for cash rewards</sub>

**BEACON AT DAWN** is a complete point-and-click adventure. The storm has taken the Gullrock beacon, and the mail ship *Aurora* reaches the reef at dawn. You are Mira, the apprentice keeper: hear old Bram out, find the brass key in the supply crate, fill the oil can at the boathouse barrel, fetch a spare wick, recover the shutter crank from under the fishing net (Biscuit the cat approves), climb to the lamp room, and ready the great lamp — wick, oil, shutters, then fire, in that order.

Three painted rooms (the dock, the boathouse, the lamp room) drawn entirely in code: moonlit sea, rain, string lights, a bobbing rowboat, a fresnel lamp with readiness checks. Click to walk, LOOK / USE / TALK verbs, an inventory strip (click an object, then a hotspot; objects combine), typewriter dialogue with named speakers, a visible seven-job ladder, hints, synthesized WebAudio sounds (waves, pours, cranks, a match strike, the Aurora's horn), title, pause and ending screens, and progress saved between visits. Pure static files, no network, no libraries.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Click — walk / interact · LOOK, USE, TALK buttons or L / U / T · H — hotspot tags · M — sound · P — pause · Space — advance dialogue

## Screenshots

The four screenshots under `screenshots/` are real renders of the game's own code, staged by `game/src/game.js` (`?shot=cover|boathouse|lamp|end`): the dock with Mira, Bram, dialogue and inventory; the boathouse; the lamp room ready to light; and the dawn ending. A headless self-test that plays the whole solution lives at `game/index.html?test=1`.
