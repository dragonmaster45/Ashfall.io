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
  headers: { Origin: "https://6e68646c.ashfall-io.pages.dev", "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type" }
});
assert.equal(previewOrigin.response.status, 204, "verified staging deployment URL should pass preflight: " + JSON.stringify(previewOrigin.body));
assert.equal(previewOrigin.response.headers.get("Access-Control-Allow-Origin"), "https://6e68646c.ashfall-io.pages.dev");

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

console.log("Ashfall staging smoke tests passed:", { base, roomCode: code, checks: 7 });
