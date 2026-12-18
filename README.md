# missile.io

A **2-minutes-in-space** style HTML5 survival game: your rocket auto-flies upward — steer, dodge everything, and **survive the full 2:00 to win.**

Play it: https://missile-io.omdasg11.workers.dev/ (Cloudflare Workers + D1, deploys to Cloudflare from GitHub main)

Built with **Next.js** (static export). Run `npm install && npm run dev` to hack on it, `npm run build` to verify the export.

## How to play

| Input | Action |
|---|---|
| &#8592; &#8594; or A / D | Hold to turn (release to fly straight) |
| Touch | Hold left / right half of the screen to turn |
| P or Esc | Pause |
| M | Mute |

The rocket **always flies forward** — like the real 2 Minutes in Space, holding a turn key carves a circular path, and releasing it sends you off on the tangent in a straight line. Homing missiles chase you: out-turn them, don't outrun them.

- **Goal:** survive 2:00. The timer counts down.
- **Score:** collect the glowing **cores** laid in arcs ahead of your flight path (+10 each, streak bonus every 8 in a row without taking damage).
- **Difficulty:** pick EASY, NORMAL, or HARD on the menu. You have 5 hearts — except HARD, where a single hit ends the run.
- **Dodge:** asteroids, homing missiles (watch for the INCOMING warning — missiles that cross paths blow each other up, and luring one into an asteroid bursts them both), UFO bolts, proximity mines, and black holes that pull you in.
- **Grab pickups:** shield · heart (+1) · clock (slow-mo), each with its own icon.
- **Graphics settings:** LOW / MED / HIGH on the menu (render scale, glow effects, starfield density, particles) plus an FPS meter toggle, for weaker machines.
- Difficulty ramps the whole flight — the last 10 seconds are a missile storm.
- Best score and best time are saved locally in the browser.
- **Online leaderboard:** sign in with Google (top of the menu) to submit your scores to the global TOP PILOTS leaderboard, powered by Cloudflare Workers + D1.

## Backend

Scores live in Cloudflare D1 (`missile-io-db`: `users`, `sessions`, `runs`,
`leaderboard` tables, see `migrations/0001_init.sql`). Google sign-in is an
OAuth authorization-code flow run by the Worker in `src/worker.js`, which
sets an HttpOnly session cookie. The Worker validates every score
server-side: the run must exist and belong to the signed-in pilot, each run
can submit only once, and the score must be earnable in the run's wall-clock
time (max 100 pts/sec). The game itself is a static Next.js export served by
the same Worker (Workers Static Assets, `out/`).

One manual step in Google Cloud Console: create an OAuth client (Web
application) and add the authorised redirect URI
`<site origin>/api/auth/callback`, then set the Worker secrets
`GOOGLE_OAUTH_CLIENT_ID` and `GOOGLE_OAUTH_CLIENT_SECRET`.

## Deploy

```bash
npm run build
wrangler d1 create missile-io-db        # once: put the id in wrangler.toml
wrangler d1 migrations apply missile-io-db --remote
wrangler secret put GOOGLE_OAUTH_CLIENT_ID
wrangler secret put GOOGLE_OAUTH_CLIENT_SECRET
wrangler deploy
```

Local dev: `npm run dev` for the game; `wrangler dev --local` for the Worker
+ local D1 (put test values in `.dev.vars`, never commit it).

## Files

- `app/` + `components/GameShell.jsx` — Next.js shell, page, HUD, menus
- `lib/game.js` — the whole game (canvas rendering, synthesized WebAudio SFX)
  plus the Cloudflare backend client (auth + leaderboard)
- `lib/cloudflare-init.js` — boots the backend client
- `src/worker.js` — Cloudflare Worker: static assets + /api/* (OAuth, D1)
- `migrations/0001_init.sql` — D1 schema
- `public/assets/` — ship, UFO and meteor sprites from [Kenney's Space Shooter](https://kenney.nl/assets/space-shooter) (CC0 — credited anyway)
