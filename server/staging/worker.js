const CORS_METHODS = "GET,POST,OPTIONS";
const CORS_HEADERS = "Content-Type";
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers }
});
const makeCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => "ABCDEFGHJKLMNPQRSTUVWXYZ"[b % 24]).join("");
const makeToken = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), b => b.toString(16).padStart(2, "0")).join("");
const isPlainObject = value => value !== null && typeof value === "object" && !Array.isArray(value);

function originHeaders(request, env) {
  const origin = request.headers.get("Origin");
  const allowed = (env.ALLOWED_ORIGINS || "").split(",").map(x => x.trim()).filter(Boolean);
  if (!origin) return { ok: true, headers: { "Vary": "Origin" } };
  if (!allowed.includes(origin)) return { ok: false, headers: {} };
  return { ok: true, headers: { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": CORS_METHODS, "Access-Control-Allow-Headers": CORS_HEADERS, "Vary": "Origin" } };
}
function validTree(value, depth = 0, budget = { nodes: 0 }) {
  budget.nodes++;
  if (budget.nodes > 512 || depth > 6) return false;
  if (value === null || typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value === "string") return value.length <= 4096;
  if (Array.isArray(value)) return value.length <= 64 && value.every(v => validTree(v, depth + 1, budget));
  if (!isPlainObject(value)) return false;
  const entries = Object.entries(value);
  return entries.length <= 64 && entries.every(([k, v]) => k.length <= 64 && validTree(v, depth + 1, budget));
}
function validInput(d) {
  if (!isPlainObject(d)) return false;
  if (!Number.isSafeInteger(d.mid) || d.mid < 0 || d.mid > 999999999) return false;
  if (!Number.isSafeInteger(d.a) || d.a < 0 || d.a > 1000000) return false;
  if (!Number.isSafeInteger(d.k) || d.k < 0 || d.k > 1000000) return false;
  if (!Array.isArray(d.d) || d.d.length > 32 || !d.d.every(x => Number.isSafeInteger(x) && x >= 0 && x <= 4095)) return false;
  if (d.seq !== undefined && (!Number.isSafeInteger(d.seq) || d.seq < 0 || d.seq > 2147483647)) return false;
  if (d.c !== undefined && (!Array.isArray(d.c) || d.c.length !== 2 || !d.c.every(x => Number.isSafeInteger(x) && x >= -1000000 && x <= 1000000))) return false;
  return true;
}
function validSignal(d) {
  if (!isPlainObject(d) || !["hi", "offer", "answer", "ice"].includes(d.k)) return false;
  if (d.k === "hi") return d.s === undefined;
  if (typeof d.s !== "string" || d.s.length === 0 || d.s.length > 8192) return false;
  try { return validTree(JSON.parse(d.s)); } catch { return false; }
}
function validLobby(d) {
  if (!isPlainObject(d) || typeof d.t !== "string") return false;
  const keys = (...allowed) => Object.keys(d).every(key => allowed.includes(key));
  const shortString = value => typeof value === "string" && value.length > 0 && value.length <= 64;
  const validMid = value => Number.isSafeInteger(value) && value >= 0 && value <= 999999999;
  switch (d.t) {
    case "join": return keys("t", "pick") && shortString(d.pick);
    case "lobby": return keys("t", "pick", "arena") && shortString(d.pick) && shortString(d.arena);
    case "pick": return keys("t", "pick", "ready") && shortString(d.pick) && typeof d.ready === "boolean";
    case "ready":
      if (keys("t", "mid") && validMid(d.mid)) return true;
      return keys("t", "ready", "pick") && typeof d.ready === "boolean" && shortString(d.pick);
    case "delay": return keys("t", "dl") && Number.isInteger(d.dl) && d.dl >= 1 && d.dl <= 8;
    case "ping":
    case "pong": return keys("t", "ts") && Number.isFinite(d.ts) && d.ts >= 0;
    case "bye": return keys("t");
    case "arena": return keys("t", "arena") && shortString(d.arena);
    case "rematch": return keys("t", "pick") && shortString(d.pick);
    case "start":
      return keys("t", "mid", "hp", "gp", "dl", "arena") &&
        validMid(d.mid) && shortString(d.hp) && shortString(d.gp) &&
        Number.isInteger(d.dl) && d.dl >= 1 && d.dl <= 8 && shortString(d.arena);
    default: return false;
  }
}
async function readJsonLimited(request, maxBytes) {
  if (Number(request.headers.get("Content-Length") || 0) > maxBytes) return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) { await reader.cancel(); return null; }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}
async function applyRateLimit(env, ip, action, max, windowMs) {
  const bucket = Math.floor(Date.now() / windowMs);
  const id = env.ROOMS.idFromName("__rl__:" + action + ":" + ip + ":" + bucket);
  const stub = env.ROOMS.get(id);
  const response = await stub.fetch("https://room.internal/_limit", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ max, expiresAt: (bucket + 1) * windowMs })
  });
  if (!response.ok) return { allowed: false, retryAfter: Math.ceil(windowMs / 1000) };
  return response.json();
}
function clientIp(request) {
  return request.headers.get("CF-Connecting-IP") || "unknown";
}
async function rateGate(request, env, action, max, windowMs, headers = {}) {
  const result = await applyRateLimit(env, clientIp(request), action, max, windowMs);
  return result.allowed ? null : json({ error: "Too many requests", retryAfter: result.retryAfter }, 429, { "Retry-After": String(result.retryAfter), ...headers });
}

export class Room {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.messageRates = new Map();
  }
  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === "POST" && url.pathname === "/_limit") {
      const body = await request.json().catch(() => ({}));
      const max = Number(body.max);
      const expiresAt = Number(body.expiresAt);
      if (!Number.isInteger(max) || max < 1 || max > 1000 || !Number.isFinite(expiresAt)) return json({ error: "Bad limit config" }, 400);
      const count = await this.state.storage.transaction(async tx => {
        const next = (await tx.get("rate_count") || 0) + 1;
        await tx.put("rate_count", next);
        await tx.put("rate_expires", expiresAt);
        return next;
      });
      await this.state.storage.setAlarm(expiresAt + 30000);
      return json({ allowed: count <= max, remaining: Math.max(0, max - count), retryAfter: Math.max(1, Math.ceil((expiresAt - Date.now()) / 1000)) });
    }

    if (request.method === "POST" && url.pathname === "/quick") {
      const code = makeCode();
      const ownStub = this.env.ROOMS.get(this.env.ROOMS.idFromName(code));
      const ownRes = await ownStub.fetch(new Request("https://room.internal/create", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code })
      }));
      if (!ownRes.ok) return new Response(ownRes.body, { status: ownRes.status, headers: { "Content-Type": "application/json" } });
      const ownSeat = await ownRes.json();
      const now = Date.now();
      const waiting = await this.state.storage.transaction(async tx => {
        const current = await tx.get("quick_waiting");
        if (current && now - current.createdAt < 60000) { await tx.delete("quick_waiting"); return current; }
        await tx.put("quick_waiting", { code, createdAt: now }); return null;
      });
      if (!waiting) return json(ownSeat);
      const peerStub = this.env.ROOMS.get(this.env.ROOMS.idFromName(waiting.code));
      const joined = await peerStub.fetch(new Request("https://room.internal/join", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: waiting.code })
      }));
      if (joined.ok) return new Response(joined.body, { status: joined.status, headers: { "Content-Type": "application/json" } });
      const next = await this.state.storage.transaction(async tx => {
        const current = await tx.get("quick_waiting");
        if (!current || now - current.createdAt >= 60000) { await tx.put("quick_waiting", { code, createdAt: now }); return null; }
        await tx.delete("quick_waiting"); return current;
      });
      if (next) {
        const nextStub = this.env.ROOMS.get(this.env.ROOMS.idFromName(next.code));
        const retry = await nextStub.fetch(new Request("https://room.internal/join", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: next.code })
        }));
        if (retry.ok) return new Response(retry.body, { status: retry.status, headers: { "Content-Type": "application/json" } });
      }
      return json(ownSeat);
    }

    if (request.method === "POST" && (url.pathname === "/create" || url.pathname === "/join")) {
      const body = await request.json().catch(() => ({}));
      const code = String(body.code || "").toUpperCase();
      if (!/^[A-Z]{6}$/.test(code)) return json({ error: "Invalid room code" }, 400);
      const result = await this.state.storage.transaction(async tx => {
        const seats = await tx.get("seats") || {};
        if (url.pathname === "/create") {
          if (seats.p1) return { error: "Room already exists", status: 409 };
          const id = crypto.randomUUID(), token = makeToken();
          seats.p1 = { id, token, lastSeen: Date.now() };
          await tx.put("seats", seats);
          return { seat: { code, id, token } };
        }
        if (!seats.p1) return { error: "Room not found", status: 404 };
        if (seats.p2) return { error: "Room is full", status: 409 };
        const id = crypto.randomUUID(), token = makeToken();
        seats.p2 = { id, token, lastSeen: Date.now() };
        await tx.put("seats", seats);
        return { seat: { code, id, token } };
      });
      if (result.error) return json({ error: result.error }, result.status);
      await this.state.storage.setAlarm(Date.now() + 900000);
      return json(result.seat);
    }

    if (url.pathname === "/ws") {
      if (request.headers.get("Upgrade") !== "websocket") return json({ error: "WebSocket upgrade required" }, 426);
      const id = url.searchParams.get("id"), token = url.searchParams.get("token");
      const seats = await this.state.storage.get("seats") || {};
      const seat = Object.values(seats).find(x => x.id === id && x.token === token);
      if (!seat) return json({ error: "Invalid room seat" }, 401);
      const pair = new WebSocketPair(), client = pair[0], server = pair[1];
      server.serializeAttachment({ id });
      this.state.acceptWebSocket(server, [id]);
      seat.lastSeen = Date.now();
      await this.state.storage.put("seats", seats);
      for (const peer of this.state.getWebSockets()) {
        const attachment = peer.deserializeAttachment();
        if (attachment && attachment.id !== id) {
          try {
            server.send(JSON.stringify({ t: "peerjoin", d: { peer: attachment.id } }));
            peer.send(JSON.stringify({ t: "peerjoin", d: { peer: id } }));
          } catch {}
        }
      }
      server.send(JSON.stringify({ t: "welcome", d: {} }));
      return new Response(null, { status: 101, webSocket: client });
    }
    return json({ error: "Not found" }, 404);
  }

  async webSocketMessage(ws, message) {
    if (typeof message !== "string") { try { ws.close(1003, "text messages only"); } catch {} return; }
    if (message.length > 8192) { try { ws.close(1009, "message too large"); } catch {} return; }
    const attachment = ws.deserializeAttachment();
    if (!attachment?.id) return;

    const now = Date.now();
    const allKey = attachment.id + ":all";
    let allBucket = this.messageRates.get(allKey);
    if (!allBucket || now - allBucket.start >= 1000) allBucket = { start: now, count: 0 };
    allBucket.count++;
    this.messageRates.set(allKey, allBucket);
    if (allBucket.count > 160) { try { ws.close(1013, "message rate exceeded"); } catch {} return; }

    if (message === "ping") { try { ws.send("pong"); } catch {} return; }
    let parsed;
    try { parsed = JSON.parse(message); } catch { return; }
    if (!parsed || !["lob", "inp", "sig"].includes(parsed.t) || !isPlainObject(parsed.d)) return;
    if (!validTree(parsed.d)) return;
    if (parsed.t === "inp" && !validInput(parsed.d)) return;
    if (parsed.t === "sig" && !validSignal(parsed.d)) return;
    if (parsed.t === "lob" && !validLobby(parsed.d)) return;

    const key = attachment.id + ":" + parsed.t;
    const config = parsed.t === "inp" ? { window: 1000, max: 110 } : parsed.t === "sig" ? { window: 10000, max: 100 } : { window: 10000, max: 60 };
    let bucket = this.messageRates.get(key);
    if (!bucket || now - bucket.start >= config.window) bucket = { start: now, count: 0 };
    bucket.count++;
    this.messageRates.set(key, bucket);
    if (bucket.count > config.max) { try { ws.close(1013, "message rate exceeded"); } catch {} return; }

    const output = JSON.stringify({ t: parsed.t, d: { peer: attachment.id, data: parsed.d } });
    for (const peer of this.state.getWebSockets()) {
      const other = peer.deserializeAttachment();
      if (other && other.id !== attachment.id) { try { peer.send(output); } catch {} }
    }
  }

  async webSocketClose(ws) {
    const attachment = ws.deserializeAttachment();
    if (!attachment) return;
    for (const peer of this.state.getWebSockets()) {
      const other = peer.deserializeAttachment();
      if (other && other.id !== attachment.id) {
        try { peer.send(JSON.stringify({ t: "peerleft", d: { peer: attachment.id } })); } catch {}
      }
    }
    await this.state.storage.transaction(async tx => {
      const seats = await tx.get("seats") || {};
      for (const seat of Object.values(seats)) if (seat.id === attachment.id) seat.lastSeen = Date.now();
      await tx.put("seats", seats);
    });
    await this.state.storage.setAlarm(Date.now() + 900000);
  }
  async webSocketError(ws) { await this.webSocketClose(ws); }

  async alarm() {
    const rateExpires = await this.state.storage.get("rate_expires");
    if (rateExpires && Date.now() >= rateExpires + 30000) {
      await this.state.storage.delete("rate_count");
      await this.state.storage.delete("rate_expires");
    }
    const active = new Set();
    for (const socket of this.state.getWebSockets()) {
      const attachment = socket.deserializeAttachment();
      if (attachment?.id) active.add(attachment.id);
    }
    const remainingSeats = await this.state.storage.transaction(async tx => {
      const seats = await tx.get("seats") || {};
      for (const key of ["p1", "p2"]) {
        if (seats[key] && !active.has(seats[key].id) && Date.now() - seats[key].lastSeen > 900000) delete seats[key];
      }
      await tx.put("seats", seats);
      return Object.keys(seats).length;
    });
    if (remainingSeats || (rateExpires && Date.now() < rateExpires + 30000)) {
      await this.state.storage.setAlarm(Date.now() + 900000);
    }
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = originHeaders(request, env);
    if (!origin.ok) return json({ error: "Origin not allowed" }, 403);
    if (request.method === "OPTIONS") {
      if (!request.headers.get("Origin")) return new Response(null, { status: 204 });
      return new Response(null, { status: 204, headers: origin.headers });
    }
    if (url.pathname === "/health" && request.method === "GET") {
      return json({ ok: true, service: "ashfall-room-server-staging", version: 1, staging: true }, 200, origin.headers);
    }
    if (url.pathname === "/api/rooms/quick" && request.method === "GET") return json([], 200, origin.headers);

    if (url.pathname === "/api/create" || url.pathname === "/api/join") {
      if (request.method !== "POST") return json({ error: "POST required" }, 405, origin.headers);
      const body = await readJsonLimited(request, 2048);
      if (!isPlainObject(body)) return json({ error: "Invalid or oversized JSON body" }, 400, origin.headers);
      const quick = url.pathname === "/api/create" && body.quick === true;
      const code = String(body.code || "").toUpperCase();
      if (!quick && !/^[A-Z]{6}$/.test(code)) return json({ error: "Invalid room code" }, 400, origin.headers);

      const action = quick ? "quick" : url.pathname === "/api/create" ? "create" : "join";
      const limited = await rateGate(request, env, action, quick ? 5 : action === "join" ? 12 : 8, 60000, origin.headers);
      if (limited) return limited;

      if (quick) {
        const lobby = env.ROOMS.get(env.ROOMS.idFromName("__ASHFALL_QUICK_MATCHMAKER__"));
        const response = await lobby.fetch(new Request("https://room.internal/quick", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }));
        return new Response(response.body, { status: response.status, headers: { "Content-Type": "application/json", ...origin.headers } });
      }
      const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
      const path = action === "create" ? "/create" : "/join";
      const response = await stub.fetch("https://room.internal" + path, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code })
      });
      return new Response(response.body, { status: response.status, headers: { "Content-Type": "application/json", ...origin.headers } });
    }

    if (url.pathname.startsWith("/ws/")) {
      if (request.method !== "GET") return json({ error: "GET required" }, 405, origin.headers);
      const code = decodeURIComponent(url.pathname.slice(4)).toUpperCase();
      if (!/^[A-Z]{6}$/.test(code)) return json({ error: "Invalid room code" }, 400, origin.headers);
      const limited = await rateGate(request, env, "websocket", 20, 60000, origin.headers);
      if (limited) return limited;
      const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
      const target = new URL("https://room.internal/ws");
      target.search = url.search;
      const headers = new Headers(request.headers);
      return stub.fetch(new Request(target.toString(), { method: "GET", headers }));
    }
    return json({ error: "Not found" }, 404, origin.headers);
  }
};