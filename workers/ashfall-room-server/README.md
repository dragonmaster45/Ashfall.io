# Ashfall multiplayer room server

This Worker implements the room API expected by `config.js` and the existing browser transport:

- `GET /health`
- `POST /api/create` with `{ "code": "ABCDEF" }`
- `POST /api/join` with `{ "code": "ABCDEF" }`
- `GET /api/rooms/quick`
- `GET /ws/ABCDEF?id=...&token=...` (WebSocket upgrade)

Durable Objects keep each room's two seats and relay `lob`, `inp`, and `sig` messages. Gameplay inputs can travel directly over the game's existing WebRTC data channel; the Worker relay remains the signalling and fallback path.

Quick matchmaking is not implemented in this first version; `/api/rooms/quick` intentionally returns an empty list. Use Create Room / Join Room by code.

Deploy from this directory with Wrangler after authenticating:
`npx wrangler deploy`

The live game config is deliberately not switched until the Worker has passed browser-based two-player tests.
