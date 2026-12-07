# Room Server Hardening Implementation Plan

Status: isolated staging implementation deployed on 2026-12-07. Production Worker remains unchanged; see `docs/STAGING_DEPLOYMENT_2026-12-07.md`.

## Confirmed live configuration (2026-12-07)

- The game client currently points to `https://ashfall-room-server.aryannangude07.workers.dev` in `config.js`.
- The active room server is `ashfall-room-server`, bound to the SQLite-backed Durable Object namespace `ROOMS` and class `Room`.
- The account also contains `ashfall-multiplayer`; it is not the URL currently configured in the game client.
- The active Worker currently returns wildcard CORS (`Access-Control-Allow-Origin: *`), accepts create/join/quick-match requests without visible application-level throttling, and accepts WebSocket relays with only message-type and size checks.
- WebSocket seat credentials are carried in query parameters. Keep query-string redaction enabled if observability is ever turned on.
- The account has no zones visible to this connection, so zone-level rate-limit rules cannot currently be attached through the available account zones.
- Worker preview URLs are disabled for the active production Worker. A separate `ashfall-room-server-staging` Worker and SQLite Durable Object namespace now exist with no production routes or bindings. The staging origin allowlist is empty until game origins are verified.

## Required implementation before production

### 1. Origin and CORS policy
- Configure an explicit environment allowlist for the real Ashfall web origin(s), local development origin, and CrazyGames preview/production origins only when those origins are confirmed.
- For browser API requests and WebSocket upgrades, reject a present `Origin` not on the allowlist.
- Return the exact allowed origin, never `*`, and add `Vary: Origin`.
- Handle requests without an Origin deliberately: allow only if required for a documented non-browser client path; do not mistake Origin checks for authentication.

### 2. Abuse controls
- Add a Cloudflare Workers Rate Limiting binding (or another explicitly configured shared limiter) for `/api/create`, `/api/join`, and quick matchmaking.
- Use separate keys/limits for create, join attempts, and quick-match requests; ensure room-code guessing is throttled.
- Add per-WebSocket message budgets by message type and close clients that repeatedly exceed limits.
- Keep limits high enough for real-time game inputs; test on mobile networks and do not rate-limit normal input cadence.
- Apply bounded request-body parsing before JSON decoding. Reject malformed, oversized, or unexpected content types.

### 3. Payload validation
- Validate the relay envelope and require `d` to be a bounded JSON object.
- Set separate maximum payload sizes for input, lobby, and signaling messages.
- Validate input fields/ranges against the actual game client's message schema before enforcing strict field-level rules. Do not guess the schema.
- Validate signaling message types and bound SDP/ICE string sizes.
- Never relay arbitrary unknown message types.

### 4. WebSocket credentials
- Preserve cryptographically random seat tokens and seat checks.
- Prefer a browser-compatible authenticated handshake that avoids credentials in URLs if the client can be changed safely; otherwise redact query strings from all logs/diagnostics and keep tokens short-lived.
- Do not log tokens, full signaling payloads, or raw player identifiers.

### 5. Match integrity
- Document that the current P2P/relay model is suitable for casual matches, not cheat-proof ranked play.
- Do not claim server-authoritative combat until the Worker validates match state, timing, damage, cooldowns, and outcomes.

## Staging and test gate

Use a separate staging Worker and a separate Durable Object namespace. Do not point the live client at staging by default. Configure staging-only origins and test accounts.

Required automated and manual tests:
1. Allowed origin succeeds; unlisted origin is rejected for API and WebSocket.
2. Preflight response contains the exact allowed origin and `Vary: Origin`.
3. Invalid room codes, malformed JSON, wrong methods, oversized bodies, and unsupported content types fail safely.
4. Repeated create/join/quick-match requests are throttled without affecting normal play.
5. Valid room creation, join, reconnect, peer join/leave, heartbeat, and cleanup still work.
6. Normal input cadence remains smooth over a sustained match; abusive message floods are closed.
7. Invalid/oversized input, lobby, and signaling payloads are rejected without crashing the Durable Object.
8. Two devices on different networks complete at least 20 matches; measure p50/p95 input relay delay and disconnect rate before/after.
9. A staging rollback is verified before any production rollout.

## Release rule

No production Worker deployment, Durable Object migration, or production client URL change until the staging tests pass and the owner explicitly approves the production rollout. Keep the current live Worker and current game URL unchanged until then.
