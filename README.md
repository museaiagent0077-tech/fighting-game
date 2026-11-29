# Ember Clash — Two-Player Fighting Game

![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)
![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/museaiagent0077-tech/fighting-game/rank.svg)
![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/museaiagent0077-tech/fighting-game/reward.svg)

[Play the bounty on make.fun](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

**Ember Clash** is an original two-player fighting game that runs entirely
offline in a desktop browser — plain static files, no build step, no network
requests, no libraries. Two fighters share one keyboard and one screen:
**Kael the Ember Knight** (tall, slow, long reach, heavy hits) against
**Nyx the Storm Rogue** (short, fast, nimble, wins up close). Best of 3
rounds, 60 seconds a round. First to two rounds takes the match.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
HTTP server). Press Enter or click to start. The round timer runs, health
bars drain, and the first fighter to empty the other's bar — or to lead when
time runs out — takes the round. **K.O.!** ends the round on the spot.

### Controls

| | Player 1 — Kael | Player 2 — Nyx |
|---|---|---|
| Move | A / D | ◀ / ▶ |
| Jump | W | ▲ |
| Block | S (hold) | ▼ (hold) |
| Jab (fast, short) | F | , |
| Heavy punch (slow, hard) | G | . |
| Kick (long reach) | H | / |
| Sweep (low, knocks down) | V | M |
| Jump attack | any attack while jumping | any attack while jumping |

Blocking cuts damage to a fifth but only while facing the attacker. A sweep
knocks the opponent down; a jump attack catches a blocking rival from above.
Hits freeze the action for a few frames (hitstop) and burst into sparks.

## Moves and match-up

- **Jab** — 5 damage, 5-frame startup, shortest reach. Safe poke.
- **Heavy punch** — 11 damage, 12-frame startup, big knockback. Punishes whiffs.
- **Kick** — 8 damage, longest standing reach. Controls space.
- **Sweep** — 7 damage, low, knocks down. Beats a standing block.
- **Jump attack** — 9 damage, hits from the air.

Kael out-ranges Nyx on every move; Nyx is faster on every move. The match-up
is about distance: Kael wants mid-range, Nyx wants to get in close.

## Files

- `game/index.html` — the page; loads the game as ES modules.
- `game/src/game.js` — match loop: scenes, rounds, timer, hitstop, input wiring.
- `game/src/fighter.js` — fighter state machine and the move list.
- `game/src/combat.js` — hit resolution, blocking, separation, facing.
- `game/src/render.js` — the dusk arena, fighter silhouettes, HUD, screens.
- `game/src/effects.js` — hit sparks, dust, KO bursts, floating numbers, sounds.
- `game/src/input.js` — keyboard state, edge detection, input buffering.
- `screenshots/` — real renders of the game in a browser (title, mid-fight, KO).

All art is hand-drawn vector shapes on canvas and all sounds are synthesised
with WebAudio at run time — nothing is copied from any existing game.
