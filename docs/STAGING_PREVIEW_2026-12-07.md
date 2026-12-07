# Ashfall staging preview — 2026-12-07

This branch is an isolated browser preview for multiplayer testing.

- Branch: `crazygames-prep`
- Cloudflare Pages production branch remains: `main`
- Preview deployment allowlist: `crazygames-prep` only
- Stable preview URL: https://crazygames-prep.ashfall-io.pages.dev
- Staging room server: `https://ashfall-room-server-staging.aryannangude07.workers.dev`
- Verified production website origin: `https://ashfall-io.pages.dev`
- Staging Worker allows only this exact branch-preview origin; the production website origin is deliberately denied.
- The staging branch's `config.js` points to the staging Worker.
- The `main` branch's `config.js` remains pointed at the production Worker.
- Production Worker and production Durable Object namespace are unchanged by this staging setup.

## Automated staging coverage

Latest successful run:
https://github.com/dragonmaster45/Ashfall.io/actions/runs/47875460452

The test covers exact-origin CORS, room create/join/full handling, quick matchmaking, invalid WebSocket token rejection, two-seat WebSocket connection, lobby/input relay, disconnect and reconnect signaling.

Real-browser WebRTC negotiation, full fighting-game synchronization, two-device latency, and load/abuse tests are still required before any production rollout.

Do not merge the current staging branch into `main` until browser tests pass, asset licensing is resolved, and a separate production release is approved.
