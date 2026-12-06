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

The exact semantic ranges for `mid`, `a`, `k`, and `c` need to be confirmed from the game simulation before enforcing tighter bounds. Do not invent these limits. The relay path should validate the observed shape and cap serialized size/frequency while preserving the 45ms client send cadence.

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

Observed fields include `ready` (boolean), `pick` (fighter identifier), `dl` (delay value), `ts` (timestamp), `mid` (match identifier), and `arena` (arena identifier). Some events are forwarded through variables such as `NET.startMsg`; inspect all producers before enforcing a complete schema. Validate known event-specific fields without assuming the fighter/arena allowlists until their canonical client registries are extracted.

## Staging validation rules

1. Keep the existing `ping` / `pong` heartbeat working.
2. Validate `inp` shape and bounded arrays; do not enforce a message rate below the existing client cadence.
3. Validate `sig.k`, JSON parsing, and bounded `s`; cap pending ICE work and signaling frequency.
4. Validate `lob` event names and event-specific field types; keep a compatibility path for known current event payloads.
5. Reject unknown top-level message types and malformed envelopes.
6. Add negative tests for oversized nested objects, invalid numeric fields, invalid SDP/ICE JSON, and unknown event names.
7. Run real two-device matches after every validation change to confirm the lobby, reconnect, WebRTC setup, and relay fallback still work.

## Important limitation

This is a protocol snapshot from the current public client source, not a complete formal schema. Before strict production enforcement, inspect every `NET.room.emit` producer and the receiving gameplay handlers, then freeze the schema in shared tests.
