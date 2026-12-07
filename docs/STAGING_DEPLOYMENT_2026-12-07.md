# Ashfall Staging Deployment — 2026-12-07

## Deployment

- Worker: `ashfall-room-server-staging`
- URL: https://ashfall-room-server-staging.aryannangude07.workers.dev
- Durable Object class: `Room`
- Separate SQLite namespace: `ashfall-room-server-staging_Room`
- Latest migration tag: `v5`
- Staging has its own dedicated `workers.dev` endpoint and Durable Object namespace.
- No custom domain, production route, or production Durable Object namespace is attached to the staging Worker.

## Browser preview isolation

- Cloudflare Pages project: `ashfall-io`
- Production branch remains `main`.
- Preview deployment setting is `custom`, with only `crazygames-prep` included.
- Stable staging preview: https://crazygames-prep.ashfall-io.pages.dev
- The `crazygames-prep` branch's `config.js` points to the staging Worker.
- The `main` branch's `config.js` still points to `https://ashfall-room-server.aryannangude07.workers.dev`.
- Staging Worker `ALLOWED_ORIGINS` is exactly `https://crazygames-prep.ashfall-io.pages.dev`. The production website origin is deliberately denied by staging.
- An unapproved origin is rejected with HTTP 403.
- Production Worker `ashfall-room-server` and its Durable Object namespace were not changed by staging setup.

## Staging protections currently deployed

- Exact-origin CORS allowlist for the verified production Pages origin and the isolated `crazygames-prep` preview.
- Per-IP request limits: create 8/minute, join 12/minute, quick matchmaking 5/minute, WebSocket handshakes 20/minute.
- Request JSON body is read with a 2 KB cap.
- WebSocket frames are capped at 8,192 characters.
- Per-seat WebSocket budgets: 160 frames/second overall, 110 input messages/second, 100 signaling messages/10 seconds, 60 lobby messages/10 seconds. Literal ping/pong remains supported and counts toward the overall frame budget.
- Input message structure and bounded arrays are checked against observed client fields.
- Signaling message kinds are allowlisted and the serialized SDP/ICE value must parse as bounded JSON.
- Nested payloads have depth, node-count, array, and string limits.
- Query strings are redacted in logs/traces because seat tokens are currently sent in the WebSocket URL.
- Logs sample at 10%, traces at 1%; persistence and invocation logs are disabled.

## Automated tests completed

The GitHub Actions staging smoke test passed on 2026-12-07:
https://github.com/dragonmaster45/Ashfall.io/actions/runs/47874885600

The test suite verifies:
- Staging health endpoint returns HTTP 200 and identifies itself as staging.
- Only the staging preview origin passes CORS preflight; both the production website origin and an unrelated origin are denied.
- Room creation succeeds, a second seat joins, and a third seat is rejected.
- Two simultaneous quick-match requests are assigned to the same room with different seat IDs.
- Invalid WebSocket seat tokens are rejected.
- Two authenticated WebSocket seats connect and exchange lobby and input relay messages.
- Disconnect and reconnect signaling succeeds using the same seat credentials.

These are automated server/API integration checks. They do not prove successful real-browser WebRTC negotiation, actual fighting-game synchronization, or real-world latency.

## Important limitations and remaining gates

- This is a staging hardening baseline, not a security certification.
- WebSocket per-seat counters are in-memory per Durable Object instance and can reset on hibernation/restart; they are supplementary guards, not globally durable quotas.
- The server still relays peer-authoritative gameplay. It does not validate combat simulation, damage, cooldowns, hit outcomes, or match results. Do not use this architecture for ranked/competitive integrity without further server authority.
- The current `lob` payload is bounded structurally but is not yet locked to a complete event-name/field allowlist. This is deliberate until all client producers and receivers are traced.
- Still required: real-browser two-device tests, WebRTC negotiation and fallback, real-client reconnect, repeated matches, latency measurement, and staging-only abuse/load tests.
- Verify all character, music, art, and sound assets have commercial distribution rights before CrazyGames submission. Replace unlicensed franchise characters or obtain the necessary rights.
- Keep CrazyGames ads in a separate build using the CrazyGames SDK. Do not introduce third-party ads or interrupt active fights.

## Cost note

A separate Worker and SQLite Durable Object namespace now exist for staging. Usage is subject to the Cloudflare account's current plan and billing terms. No paid add-on or custom domain was intentionally enabled.
