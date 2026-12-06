# Ashfall Live Multiplayer Security Review

Review date: 2026-12-07  
Scope: read-only review of the deployed Cloudflare Worker `ashfall-room-server`, its Worker settings, and the public game client in `index.html`.  
Outcome: findings recorded; no production resources or game code changed.

## Executive summary

The room service has useful foundations: each room is a Durable Object, seat tokens are generated from 24 cryptographically random bytes, and WebSocket upgrades require a matching seat ID and token. However, the service is a signaling / relay service rather than an authoritative fighting-game server. The current design should not be represented as cheat-proof or production-hardened for ranked competition.

The most important abuse risks are missing rate limits on public room creation/joining and WebSocket relay messages, plus unrestricted cross-origin access to the public endpoints. These should be addressed and tested before a wider monetized launch.

## Confirmed positive controls

- Room state is isolated per Durable Object.
- Seat tokens are generated using `crypto.getRandomValues(new Uint8Array(24))` (192 bits before hex encoding).
- WebSocket upgrade checks that both the seat ID and token match a stored seat.
- WebSocket messages are capped at 8,192 JavaScript string characters.
- Only `lob`, `inp`, and `sig` message types are relayed.
- Abandoned seats are cleaned up by a Durable Object alarm after 15 minutes without an active socket.
- The inspected Worker source did not contain hard-coded API keys or credentials.
- Cloudflare reported no Worker secrets configured for this script; this is not evidence about other services or account secrets.
- Worker Logpush was off and script observability settings were null at the time of review.

## Findings

### High — Public room endpoints have no rate limiting

The Worker accepts public `POST /api/create` and `POST /api/join` requests and the quick-match route without a visible per-IP, per-origin, or per-seat rate limit. The global quick-match Durable Object can also be repeatedly invoked. This creates an abuse path for room-creation spam, room-code guessing, excess Durable Object activity, and service disruption.

Recommended action:
- Add rate limits at the edge for room creation, joining, and quick matchmaking.
- Add per-seat WebSocket message-rate limits inside each Room Durable Object.
- Bound request-body sizes and reject malformed or oversized payloads early.
- Monitor abuse and set alerts before broad promotion.

### High — Competitive match state is peer-authoritative

The browser client sends gameplay input over WebRTC peer-to-peer data channels, with the Worker acting as signaling / relay fallback. The Worker forwards `inp` payloads to the other peer but does not validate game simulation, damage, cooldowns, hit results, or match outcomes.

Impact:
- A modified client may send impossible inputs or manipulate its own local state.
- A malicious peer may lie about combat state.
- This is unsuitable for claiming server-authoritative anti-cheat or for high-stakes ranked play.

Recommended action:
- Keep casual friend matches clearly labeled as peer-to-peer.
- For ranked / tournament modes, move the authoritative simulation and outcome validation server-side, or introduce a trusted deterministic validation design. Do not claim P2P is cheat-proof.

### Medium — Cross-origin access is unrestricted

The Worker returns `Access-Control-Allow-Origin: *` and does not visibly validate the browser `Origin` header for room creation, joining, or WebSocket upgrades.

Impact:
- Any website can attempt to call the public room endpoints from a browser.
- Origin filtering alone is not authentication and does not stop non-browser clients, but it can reduce unwanted cross-site browser use.

Recommended action:
- Define the exact approved origins for the Cloudflare build, CrazyGames preview, and CrazyGames production.
- Enforce an origin allowlist for browser-originated API and WebSocket requests, while retaining a safe development path.
- Keep rate limiting and seat-token authentication; do not treat CORS as a security boundary.

### Medium — WebSocket seat token is placed in the URL query string

The game client connects using `/ws/{room}?id=...&token=...`. The token is random and required for the upgrade, but URL query values can be exposed through request logs, diagnostics, or future observability if query-string redaction is not configured.

Recommended action:
- Move authentication to a supported WebSocket subprotocol or another handshake mechanism compatible with browser WebSocket APIs.
- Redact query strings from logs/traces before enabling observability.
- Never log full WebSocket URLs or reconnect tokens.

### Medium — Relayed message payloads are not schema-validated or rate-limited

The Worker checks that a message is JSON, has one of three allowed type names, and is under the size limit. It does not validate the shape, numeric ranges, or frequency of each event's `data` payload before relaying it.

Recommended action:
- Define strict schemas and maximum sizes per message type.
- Rate-limit messages per connected seat and close abusive sockets.
- Validate signaling payload structure and allowed SDP/ICE sizes.
- Keep relay backpressure handling and avoid unbounded queues.

### Low — Six-character room codes need abuse controls

Room codes use a restricted alphabet and cryptographic randomness in the Worker, but the code space is still finite and the join endpoint has no visible throttling. The browser client also generates manual room codes.

Recommended action:
- Apply join-attempt throttling and temporary lockouts.
- Keep the seat token requirement for WebSocket access.
- Avoid returning distinguishable errors that make large-scale room enumeration easier than necessary.

## Configuration observations

- Worker: `ashfall-room-server`
- Durable Object binding: `ROOMS` -> class `Room`, SQLite-backed namespace.
- Compatibility date: `2026-12-04`.
- Logpush: disabled.
- Script observability: not configured / null.
- No secrets were listed for this Worker.
- The GitHub client config points to this Worker at `https://ashfall-room-server.aryannangude07.workers.dev`.

## CrazyGames release gate

Do not deploy ad integration to the live Cloudflare game as part of this review. Prepare a separate CrazyGames build and test it in CrazyGames' preview environment. Before Full Launch:
- resolve or explicitly accept the public endpoint abuse risks;
- make ad failures non-fatal and keep ads out of active fights;
- test multiplayer with ads disabled, blocked, and unavailable;
- verify all character, music, art, and sound assets have commercial distribution rights;
- ensure the game works with the CrazyGames SDK's required gameplay and mute events.

## What this review does not prove

- It does not prove that the Worker is free of all vulnerabilities.
- It does not inspect Cloudflare account-level WAF, rate-limiting rules, firewall rules, DNS, or billing limits.
- It does not inspect third-party signaling, STUN/TURN infrastructure, browser storage, or any external backend not included in the reviewed source.
- It does not simulate attacks or load-test production.
- It does not certify legal rights to game assets.

## Recommended order of work

1. Export and version-control the deployed Worker source without secrets.
2. Create a separate staging Worker and isolated Durable Object namespace.
3. Implement origin controls, request limits, and per-seat message validation in staging.
4. Test room creation/joining, quick match, reconnect, WebRTC signaling, and relay fallback across two devices.
5. Run abuse and load tests against staging only.
6. Only then schedule a controlled production deployment with a rollback version ready.
7. Build and submit the separate CrazyGames client after rights and platform QA checks pass.
