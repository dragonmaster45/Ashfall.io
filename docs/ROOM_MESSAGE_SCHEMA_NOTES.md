# Ashfall Multiplayer Message Schema Notes

Source reviewed: `index.html` on `main`, 2026-12-07. These notes describe the current client protocol and are intended to guide staging validation. They do not change the live server.

## Transport envelope

The client sends JSON text shaped as:

```js
{ t: type, d: data }
```

The room server wraps relayed messages for the peer as:

```js
{ t: type, d: { peer: senderSeatId, data: originalData } }
```

The client also sends the literal text `ping`; the server responds with literal `pong`. Do not count these heartbeat frames against gameplay-message budgets in a way that breaks the existing 10-second keepalive.

## Message types observed

### `inp` — gameplay input

The client has a `cleanInp` validator. Observed fields:
- `mid`: integer
- `seq`: optional integer
- `a`: integer, non-negative
- `k`: integer
- `d`: array of at most 32 integers, each from 0 to 4095
- `c`: optional array of exactly 2 integers

The exact semantic ranges for `mid`, `a`, `k`, and `c` need to be confirmed from the game simulation before enforcing tighter bounds. Do not invent these limits. The relay path should validate the observed shape and cap serialized size/frequency while preserving the observed input send cadence (approximately 14–71 messages per second depending on the path).

### `sig` — WebRTC signaling

The client sends objects with:
- `k`: one of `hi`, `offer`, `answer`, `ice`
- `s`: optional string containing JSON-serialized SDP or ICE candidate data for offer/answer/ice

The signaling handler parses `s` as JSON. Staging validation should enforce the known `k` allowlist, bounded string size, valid JSON, and bounded nested candidate/SDP structure. Do not reject `hi` for lacking `s`.

### `lob` — lobby and control events

Observed event names include:
- `ready`
- `pick`
- `delay`
- `bye`
- `ping`
- `pong`
- `lobby`
- `join`
- `rematch`
- `arena`

Additional client-source tracing on 2026-12-07 found the complete currently observed lobby event producers and fields: `join` carries `pick`; `lobby` carries `pick` and `arena`; `pick` carries `pick` and `ready`; `ready` carries `ready` and `pick` in the lobby, and `mid` for the start acknowledgement; `delay` carries `dl`; `ping`/`pong` carry `ts`; `bye` has no payload fields; `rematch` carries `pick`; `arena` carries `arena`; and `start` carries `mid`, `hp`, `gp`, `dl`, and `arena`. The host retransmits `start` every 400 ms for up to 12 retries, so any rate limit must tolerate that burst. The host also emits a `ping` every second. The client currently sends gameplay input no more frequently than about every 14 ms in `netSend`, with a 50 ms timer forcing sends when needed; the transport comment describes a 45 ms cadence, so rate limits must be derived from real observed behaviour and tested rather than guessed. The `start` payload is stored in `NET.startMsg` and retransmitted. Validate known event-specific fields without assuming fighter/arena allowlists until their canonical registries are extracted. `NET.mid` is generated from `Date.now() % 1,000,000,000` and treated as an integer by the receiver; `dl` is clamped by the client to 1–8 frames.

## Staging validation rules

1. Keep the existing `ping` / `pong` heartbeat working.
2. Validate `inp` shape and bounded arrays; do not enforce a message rate below the existing client cadence.
3. Validate `sig.k`, JSON parsing, and bounded `s`; cap pending ICE work and signaling frequency.
4. Validate `lob` using an explicit event allowlist: `join`, `lobby`, `pick`, `ready`, `delay`, `ping`, `pong`, `bye`, `arena`, `rematch`, and `start`. Enforce the observed field types and bounded values for each event.
5. Reject unknown lobby event names, unknown fields on known lobby events, unknown top-level message types, and malformed envelopes.
6. The staging smoke suite now tests rejection of unknown lobby events, invalid numeric input frames, and malformed SDP/ICE JSON; it also tests valid lobby/input relay and reconnect.
7. Fighter and arena strings are currently bounded but not checked against the game's canonical fighter/arena registries. Add those checks only after extracting and sharing the exact registries.
8. Run real two-device matches after every validation change to confirm the lobby, reconnect, WebRTC setup, and relay fallback still work.

## Important limitation

This is a protocol snapshot from the current public client source, not a complete formal schema. Before strict production enforcement, inspect every `NET.room.emit` producer and the receiving gameplay handlers, then freeze the schema in shared tests.
