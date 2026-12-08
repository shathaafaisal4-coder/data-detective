// Local stand-in for a Supabase project, for automated browser tests only.
//  • Serves the project's static files (and the published original under /orig/).
//  • Implements the few endpoints supabase-js uses here: anonymous sign-up, token refresh,
//    logout, and PostgREST RPC calls — executed against the REAL migration on PGlite,
//    as role anon/authenticated with JWT claims, exactly like Supabase does.
//  • /js/player/config.js is answered with this server's URL (the file on disk stays empty).
// Never used in production. No real credentials involved.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { join, normalize, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { createDb } from "../db/harness.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const orig = join(root, "..", "data-detective-launch", "game");
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json",
  ".woff2": "font/woff2", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".md": "text/plain; charset=utf-8" };
const TABLE_FNS = new Set(["get_leaderboard"]);
const b64 = o => Buffer.from(JSON.stringify(o)).toString("base64url");

export async function startMock({ port = 0, configured = true } = {}) {
  const db = await createDb();
  const refresh = new Map();                     // refresh token → uid
  const state = { configured, failRpc: false, down: false, calls: [] };   // down: Supabase unreachable (auth + database), the site still loads
  const jwt = uid => { const now = Math.floor(Date.now() / 1000); return `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: uid, role: "authenticated", aud: "authenticated", is_anonymous: true, iat: now, exp: now + 3600 })}.mock`; };
  const session = uid => { const rt = randomUUID(); refresh.set(rt, uid); const now = Math.floor(Date.now() / 1000);
    return { access_token: jwt(uid), token_type: "bearer", expires_in: 3600, expires_at: now + 3600, refresh_token: rt,
      user: { id: uid, aud: "authenticated", role: "authenticated", is_anonymous: true, app_metadata: {}, user_metadata: {}, identities: [], created_at: new Date().toISOString() } }; };
  const uidOf = req => { const a = req.headers.authorization || ""; const t = a.replace(/^Bearer /, "").split(".");
    if (t.length !== 3) return null; try { return JSON.parse(Buffer.from(t[1], "base64url").toString()).sub || null; } catch { return null; } };

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://x");
    const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS" };
    const send = (code, body, type = "application/json") => { res.writeHead(code, { ...cors, "Content-Type": type, "Cache-Control": "no-store" }); res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };
    if (req.method === "OPTIONS") return send(204, "");
    const body = await new Promise(r => { let d = ""; req.on("data", c => d += c); req.on("end", () => { try { r(d ? JSON.parse(d) : {}); } catch { r({}); } }); });
    if (state.down && /^\/(auth|rest)\/v1\//.test(url.pathname)) { req.socket.destroy(); return; }
    try {
      if (url.pathname === "/auth/v1/signup" && req.method === "POST") {
        const uid = randomUUID(); await db.query("insert into auth.users (id) values ($1)", [uid]);
        state.calls.push("signup"); return send(200, session(uid));
      }
      if (url.pathname === "/auth/v1/token") {
        const uid = refresh.get(body.refresh_token); if (!uid) return send(400, { error: "invalid_grant", error_description: "Invalid Refresh Token" });
        return send(200, session(uid));
      }
      if (url.pathname === "/auth/v1/logout") return send(204, "");
      if (url.pathname === "/auth/v1/user") { const uid = uidOf(req); return uid ? send(200, session(uid).user) : send(401, { msg: "no user" }); }
      if (url.pathname.startsWith("/rest/v1/rpc/") && req.method === "POST") {
        const fn = url.pathname.split("/").pop();
        if (!/^[a-z_]+$/.test(fn)) return send(404, { code: "PGRST202", message: "not found" });
        state.calls.push(fn);
        if (state.failRpc) { req.socket.destroy(); return; }
        const uid = uidOf(req), role = uid ? "authenticated" : "anon";
        const keys = Object.keys(body).filter(k => /^p_[a-z_]+$/.test(k));
        const args = keys.map((k, i) => `${k} => $${i + 1}`).join(", ");
        const vals = keys.map(k => body[k]);
        const sql = TABLE_FNS.has(fn) ? `select * from public.${fn}(${args})` : `select public.${fn}(${args}) as v`;
        try {
          const rows = await db.transaction(async tx => {
            await tx.query(`set local role ${role}`);
            await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(uid ? { sub: uid, role } : { role })]);
            return (await tx.query(sql, vals)).rows;
          });
          const out = TABLE_FNS.has(fn) ? rows.map(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === "bigint" ? Number(v) : v]))) : rows[0].v;
          return send(200, out === undefined ? null : out);
        } catch (e) {
          return send(e.code === "42501" ? 401 : 400, { code: e.code || "P0001", message: e.message, details: null, hint: null });
        }
      }
      // static files
      let p = decodeURIComponent(url.pathname); if (p.endsWith("/")) p += "index.html";
      if (p === "/js/player/config.js" && state.configured) {
        const host = req.headers.host;
        return send(200, `window.DD_SUPABASE = { url: "http://${host}", key: "sb_publishable_mock_for_tests" };`, MIME[".js"]);
      }
      const base = p.startsWith("/orig/") ? orig : root, rel = p.startsWith("/orig/") ? p.slice(5) : p;
      const file = normalize(join(base, rel));
      if (!file.startsWith(base)) return send(403, "no");
      const data = await readFile(file);
      return send(200, data, MIME[extname(file)] || "application/octet-stream");
    } catch (e) {
      return send(e.code === "ENOENT" ? 404 : 500, String(e.message || e), "text/plain");
    }
  });
  await new Promise(r => server.listen(port, "127.0.0.1", r));
  const url = `http://127.0.0.1:${server.address().port}`;
  return { url, db, state, close: () => new Promise(r => server.close(r)) };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const m = await startMock({ port: +(process.argv[2] || 8787), configured: process.argv[3] !== "off" });
  console.log("mock Supabase + static server on", m.url);
}
