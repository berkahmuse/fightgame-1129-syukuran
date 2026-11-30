# Pasar Malam Clash — Sinta vs Darma

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/berkahmuse/fightgame-1129-syukuran/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/berkahmuse/fightgame-1129-syukuran/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

An original two-player fighting game for the [make.fun competition](https://make.fun/c/best-two-player-fighting-game-20261129-1200). Two silat fighters — **Sinta, Penari Silat** and **Darma, Jagoan Pasar** — duel under the neon string lights of a night market, ferris wheel turning behind the food stalls. Best of 3 rounds, 60 seconds each.

## How to play

Open `game/index.html` via any static server (`node serve.ts` → http://localhost:8085) and click **MULAI DUEL**, or press Enter.

| | P1 — Sinta | P2 — Darma |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block / Parry | S | ↓ |
| Jab (fast, short) | F | , |
| Kick (long reach) | G | . |
| Sweep (low, knockdown) | V | / |
| Overhead (guard break) | H | Right Shift |
| Special — Kembang Api | J | ' |
| Jump kick | attack in the air | attack in the air |
| Dash | double-tap a direction | double-tap a direction |

`C` toggles a CPU opponent for P2, `R` restarts, `P` pauses, `M` mutes. Mouse: click the title-screen buttons.

## Depth

- **Six moves with distinct reach and recovery**: jab (74px, 5 dmg), kick (98px, 8 dmg), sweep (92px, 9 dmg, low — beats a standing block and knocks down), overhead (88px, 12 dmg, slow — **guard break**: smashes a block and stuns the blocker), jump kick (80px, 10 dmg), and a firework-rocket special (14 dmg, costs 50 meter).
- **Parry**: tap block in the 9 frames before a hit lands and you take no damage, gain 15 meter, and stagger the attacker.
- **Dizzy**: heavy hits build a stun meter — fill it and your opponent sways with stars overhead.
- **Meter** builds when you attack, land hits, or block — spend 50 on a kembang api rocket.
- **Feel**: hitstop freezes the action on every clean hit, sparks burst, damage numbers float, the screen shakes on heavies, and a K.O. ends the round in slow motion.
- **Rounds**: best of 3, round pips above the health bars, timer decides a tied round by remaining health, then meter.

## Sound

All sound is synthesized live with WebAudio — a slendro-ish gamelan loop (metallophone plucks + low gong), whooshes, thuds, block clinks, parry chimes and a K.O. boom. No audio files, no network requests.

## Layout

- `game/index.html` — the page; `game/src/` — one file per job: `config.js` (tuning, fighters, move table), `fighter.js` (state machine + physics + poses), `combat.js` (hits, parry, projectiles, sparks), `render.js` (night-market stage, fighters, HUD), `input.js` (keyboard + mouse, buffered inputs, dash), `audio.js` (synth), `world.js` (match flow, rounds, CPU), `shots.js` (staged screenshot scenes), `random.js` (seeded RNG), `main.js` (loop).
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes `dossier.json` with the vendored `vendor/makefun-game.ts`.
- `screenshots/` — 4 real renders of the game in a browser (title, mid-fight, special, K.O.).

## License

MIT — see [LICENSE](LICENSE).
