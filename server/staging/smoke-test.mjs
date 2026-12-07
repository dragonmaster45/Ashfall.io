import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

const base = (process.env.STAGING_URL || "https://ashfall-room-server-staging.aryannangude07.workers.dev").replace(/\/$/, "");
const request = async (path, init = {}) => {
  const response = await fetch(base + path, init);
  const text = await response.text();
  let body;
  try { body = JSON.parse(text); } catch { body = text; }
  return { response, body };
};
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const code = Array.from(randomBytes(6), b => alphabet[b % alphabet.length]).join("");

const health = await request("/health");
assert.equal(health.response.status, 200, "health endpoint should respond 200");
assert.equal(health.body.ok, true, "health response should report ok");
assert.equal(health.body.staging, true, "must hit the staging Worker");

const allowedOrigin = await request("/api/create", {
  method: "OPTIONS",
  headers: { Origin: "https://ashfall-io.pages.dev", "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type" }
});
assert.equal(allowedOrigin.response.status, 204, "verified Ashfall website origin should pass preflight");
assert.equal(allowedOrigin.response.headers.get("Access-Control-Allow-Origin"), "https://ashfall-io.pages.dev", "allowlist must return only the exact verified origin");

const previewOrigin = await request("/api/create", {
  method: "OPTIONS",
  headers: { Origin: "https://crazygames-prep.ashfall-io.pages.dev", "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type" }
});
assert.equal(previewOrigin.response.status, 204, "isolated staging Pages preview should pass preflight");
assert.equal(previewOrigin.response.headers.get("Access-Control-Allow-Origin"), "https://crazygames-prep.ashfall-io.pages.dev");

const deniedOrigin = await request("/api/create", {
  method: "OPTIONS",
  headers: { Origin: "https://not-allowed.example", "Access-Control-Request-Method": "POST" }
});
assert.equal(deniedOrigin.response.status, 403, "unlisted browser origin must be denied");

const invalid = await request("/api/create", {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: "bad" })
});
assert.equal(invalid.response.status, 400, "invalid room code should be rejected");

const created = await request("/api/create", {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code })
});
assert.equal(created.response.status, 200, "room creation should succeed");
assert.equal(created.body.code, code);
assert.match(created.body.token, /^[a-f0-9]{48}$/);
assert.ok(created.body.id);

const joined = await request("/api/join", {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code })
});
assert.equal(joined.response.status, 200, "second seat should join");
assert.notEqual(joined.body.id, created.body.id);
assert.match(joined.body.token, /^[a-f0-9]{48}$/);

const full = await request("/api/join", {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code })
});
assert.equal(full.response.status, 409, "third seat must be rejected");

if (typeof WebSocket !== "function") throw new Error("Node WebSocket support is required for relay tests");
const waitForSocketMessage = (socket, predicate, label, timeoutMs = 5000) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => {
    socket.removeEventListener("message", onMessage);
    reject(new Error("Timed out waiting for WebSocket " + label));
  }, timeoutMs);
  const onMessage = event => {
    let value;
    try { value = JSON.parse(String(event.data)); } catch { value = String(event.data); }
    if (!predicate(value)) return;
    clearTimeout(timer);
    socket.removeEventListener("message", onMessage);
    resolve(value);
  };
  socket.addEventListener("message", onMessage);
});
const connectSeat = seat => {
  const wsUrl = base.replace(/^https:/, "wss:") + "/ws/" + code +
    "?id=" + encodeURIComponent(seat.id) + "&token=" + encodeURIComponent(seat.token);
  const socket = new WebSocket(wsUrl);
  const opened = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("WebSocket connection timed out")), 5000);
    socket.addEventListener("open", () => { clearTimeout(timer); resolve(); }, { once: true });
    socket.addEventListener("error", () => { clearTimeout(timer); reject(new Error("WebSocket connection failed")); }, { once: true });
  });
  const welcomed = waitForSocketMessage(socket, message => message?.t === "welcome", "welcome");
  return { socket, opened, welcomed };
};

const first = connectSeat(created.body);
let second;
try {
  await first.opened;
  await first.welcomed;
  const firstPeerJoin = waitForSocketMessage(first.socket, message => message?.t === "peerjoin" && message.d?.peer === joined.body.id, "peer join");
  second = connectSeat(joined.body);
  await second.opened;
  await second.welcomed;
  await firstPeerJoin;

  const firstRelay = waitForSocketMessage(second.socket, message =>
    message?.t === "lob" && message.d?.peer === created.body.id && message.d?.data?.probe === "staging-relay", "relayed game message");
  first.socket.send(JSON.stringify({ t: "lob", d: { probe: "staging-relay" } }));
  await firstRelay;

  const peerLeft = waitForSocketMessage(first.socket, message => message?.t === "peerleft" && message.d?.peer === joined.body.id, "peer disconnect");
  second.socket.close();
  await peerLeft;
  await new Promise(resolve => setTimeout(resolve, 200)); // let the Durable Object close handler finish before reconnecting

  const rejoined = waitForSocketMessage(first.socket, message => message?.t === "peerjoin" && message.d?.peer === joined.body.id, "peer reconnect");
  const secondAgain = connectSeat(joined.body);
  second = secondAgain;
  await secondAgain.opened;
  await secondAgain.welcomed;
  await rejoined;

  const reconnectRelay = waitForSocketMessage(first.socket, message =>
    message?.t === "lob" && message.d?.peer === created.body.id && message.d?.data?.probe === "reconnect-relay", "message after reconnect");
  first.socket.send(JSON.stringify({ t: "lob", d: { probe: "reconnect-relay" } }));
  await reconnectRelay;
} finally {
  try { first.socket.close(); } catch {}
  try { second?.socket.close(); } catch {}
}

console.log("Ashfall staging smoke tests passed:", { base, roomCode: code, checks: 12, websocket: "two-seat relay and reconnect passed" });
