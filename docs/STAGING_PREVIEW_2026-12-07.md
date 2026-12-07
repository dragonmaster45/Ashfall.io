# Ashfall staging preview — 2026-12-07

This branch is an isolated browser preview for multiplayer testing.

- Branch: `crazygames-prep`
- Cloudflare Pages production branch remains: `main`
- Stable preview URL: https://crazygames-prep.ashfall-io.pages.dev
- Latest verified Pages deployment: `ce4d8573f6c70e42240ddf904c5d9fb7bf826632` (deploy stage successful)
- Staging room server: `https://ashfall-room-server-staging.aryannangude07.workers.dev`
- The staging Worker allows only the exact origin `https://crazygames-prep.ashfall-io.pages.dev`; both the production website and unrelated origins are denied.
- The staging branch's `config.js` points to the staging Worker.
- The `main` branch's `config.js` remains pointed at the production Worker.
- PR #3 was merged, but the current post-merge staging branch remains separate; no production client configuration or production Worker code was changed by the staging test updates.
- The staging Worker retains the separate SQLite Durable Object namespace and migration tag `v5`.

## Automated staging coverage

Latest successful run (rerun against the current staging branch):
https://github.com/dragonmaster45/Ashfall.io/actions/runs/47875460452

The 20-check suite covers exact-origin CORS, denial of the production and unrelated origins, room create/join/full handling, quick matchmaking, invalid WebSocket token rejection, two-seat WebSocket connection, valid lobby and input relay, rejection of unknown lobby events and malformed input/signaling payloads, disconnect, and reconnect signaling.

The staging Worker now enforces an explicit allowlist for the lobby event names and observed field types. Fighter and arena values are length/type bounded, but are not yet checked against a canonical registry.

## Remaining release gates

Real-browser WebRTC negotiation, full fighting-game synchronization, two-device latency and reconnect testing, repeated-match testing, and load/abuse tests are still required before production rollout. The current automated relay tests do not prove lag-free gameplay or server-authoritative anti-cheat.

Do not merge the current post-merge staging branch into `main` until browser tests pass, asset licensing is resolved, and a separate production release is approved.
