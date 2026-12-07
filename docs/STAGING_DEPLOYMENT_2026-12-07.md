# Ashfall Staging Deployment — 2026-12-07

## Deployment

- Worker: `ashfall-room-server-staging`
- URL: https://ashfall-room-server-staging.aryannangude07.workers.dev
- Durable Object class: `Room`
- Separate SQLite namespace: `ashfall-room-server-staging_Room`
- Latest migration tag: `v5`
- Worker deployment confirmed by Cloudflare API on 2026-12-07. The `workers.dev` subdomain was separately enabled for this staging script; preview URLs remain disabled.
- The dedicated `workers.dev` URL is enabled for staging only; preview URLs remain disabled.
- No custom domain, production route, or production namespace is attached.
- The live game client still points to `ashfall-room-server`; no client file or production Worker was changed.

## Staging protections currently deployed

- Exact-origin CORS policy; the `ALLOWED_ORIGINS` variable is intentionally empty, so browser origins are denied until the real game origins are verified and explicitly added.
- Per-IP request limits: create 8/minute, join 12/minute, quick matchmaking 5/minute, WebSocket handshakes 20/minute.
- Request JSON body is read with a 2 KB cap.
- WebSocket frames are capped at 8,192 characters.
- Per-seat WebSocket budgets: 160 frames/second overall, 110 input messages/second, 100 signaling messages/10 seconds, 60 lobby messages/10 seconds. Literal ping/pong remains supported and counts toward the overall frame budget.
- Input message structure and bounded arrays are checked against observed client fields.
- Signaling message kinds are allowlisted and the serialized SDP/ICE value must parse as bounded JSON.
- Nested payloads have depth, node-count, array, and string limits.
- Query strings are redacted in logs/traces because seat tokens are currently sent in the WebSocket URL.
- Logs sample at 10%, traces at 1%; persistence and invocation logs are disabled to limit stored data and usage.

## Important limitations

- This is a staging hardening baseline, not a security certification.
- WebSocket per-seat counters are in-memory per Durable Object instance and can reset on hibernation/restart; they are a supplementary guard, not a globally durable quota.
- The server still relays peer-authoritative gameplay. It does not validate combat simulation, damage, cooldowns, hit outcomes, or match results. Do not use this architecture for ranked/competitive integrity without further server authority.
- The current `lob` payload is bounded structurally but is not yet locked to a complete event-name/field allowlist. This is deliberate until all client producers and receivers are traced.
- The staging Worker has not yet been connected to the game client. No two-device gameplay, WebRTC fallback, reconnect, or load test has been completed.
- The execution environment used for this setup could not make outbound requests to the public Worker URL, so live HTTP smoke tests have not yet been run. A reproducible Node smoke test is in `server/staging/smoke-test.mjs`.

## Next test gate

Run from a machine with Node.js 18+ and network access:

```bash
node server/staging/smoke-test.mjs
```

If successful, test the WebSocket handshake, quick matchmaking, reconnect, WebRTC signaling, relay fallback, and repeated two-device matches. Set `ALLOWED_ORIGINS` only after confirming the exact current game origin(s). Keep the staging URL out of the production game config until these tests pass. A GitHub Actions workflow was added to run this smoke test on pushes to `crazygames-prep`, but no run result has been returned yet.

## Cost note

A separate Worker and SQLite Durable Object namespace now exist for staging. Usage is subject to the Cloudflare account's current plan and billing terms. No paid add-on, custom domain, or zone-level service was intentionally enabled.
