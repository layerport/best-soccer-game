# Striker Bay Soccer

[![Make.fun bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/layerport/best-soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/layerport/best-soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

An original 5-a-side soccer game for the make.fun "Make the best soccer game"
bounty. Coral Strikers (red) host Azure Rovers (blue) at Striker Bay: a full
90-minute match compressed into 3 minutes of play, with a scoreboard, match
clock, goals, celebrations, a cheering crowd and a full-time results screen.

## Play

Open `game/index.html` in desktop Chrome (or run `node serve.ts` and visit
http://localhost:8080). No network request is made; all art is drawn on
canvas and all sounds are synthesized with WebAudio.

- **WASD / Arrow keys** — move your player (yellow ring)
- **SHIFT** — sprint (drains stamina; tired players slow down)
- **X** — pass to the best-placed teammate
- **SPACE** — shoot (the ball rises)
- **Click the pitch** — pass toward that spot
- **Q** — switch to the nearest teammate; control auto-switches to the
  player nearest the ball
- **P** pause, **R** restart, **M** mute, **ENTER** kick off

## Depth

Passing rewards build-up play: the pass picker finds a teammate ahead of the
ball in space. Pressing works: the nearest defender chases the carrier and can
poke the ball loose. Shooting from range is weaker than a worked opening, and
stamina punishes endless sprinting — walk the ball up, then burst. The AI
runs the opponents and your teammates: keepers hold their line and rush loose
balls, defenders press, attackers make supporting runs.

## Structure

| File | Job |
| --- | --- |
| `game/index.html` | Page shell and canvas |
| `game/style.css` | Page styling around the canvas |
| `game/src/config.js` | Every tunable number and the squads |
| `game/src/input.js` | Keyboard + mouse state |
| `game/src/physics.js` | Ball movement, bounces, posts, goals |
| `game/src/players.js` | Footballers: movement, stamina, dribbling |
| `game/src/ai.js` | Opponent and teammate decisions |
| `game/src/render.js` | Pitch, crowd, players, ball, scoreboard, screens |
| `game/src/audio.js` | Synthesized whistle, kicks and crowd (WebAudio) |
| `game/src/match.js` | Match state machine, goals, stats |
| `game/src/main.js` | Bootstrap, game loop, screenshot scenes |

Everything — club names, player names, art and sounds — is original, invented
for this game. No commercial game, club or player is copied.

## Hand in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with `buildDossier` from
`vendor/makefun-game.ts`:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are staged through the game's own render path with
`?shot=cover|goal|save|fulltime`.

## License

MIT — see [LICENSE](LICENSE).
