// Local Postgres (PGlite, WebAssembly) set up like a Supabase project, then the real migration.
// Used by the database tests and by the browser end-to-end mock server.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

// The parts of Supabase the migration relies on: roles, auth schema, auth.uid(),
// and Supabase's DEFAULT PRIVILEGES (new tables/functions in public are granted to
// anon + authenticated). Emulating those defaults is important: the migration must
// actively revoke them, and the tests prove it does.
const SUPABASE_STUB = `
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key, is_anonymous boolean not null default true, created_at timestamptz default now());
create or replace function auth.uid() returns uuid language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''),
                  (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'))::uuid
$$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
`;

export async function createDb() {
  const db = new PGlite();
  await db.exec(SUPABASE_STUB);
  const dir = join(root, "supabase", "migrations");
  for (const f of readdirSync(dir).filter(f => f.endsWith(".sql")).sort()) await db.exec(readFileSync(join(dir, f), "utf8"));
  return db;
}

/** create an auth user (what Supabase anonymous sign-in does) */
export async function newUser(db) {
  const id = randomUUID();
  await db.query("insert into auth.users (id) values ($1)", [id]);
  return id;
}

/** Run one statement as a browser role. uid = null → anon visitor. Returns rows or throws. */
export async function as(db, uid, sql, params = []) {
  const role = uid ? "authenticated" : "anon";
  const claims = JSON.stringify(uid ? { sub: uid, role } : { role });
  return db.transaction(async tx => {
    await tx.query(`set local role ${role}`);
    await tx.query("select set_config('request.jwt.claims', $1, true)", [claims]);
    const r = await tx.query(sql, params);
    return r.rows;
  });
}

/** call a function as a role and return its single value */
export async function rpc(db, uid, fn, args = []) {
  const ph = args.map((_, i) => "$" + (i + 1)).join(", ");
  const rows = await as(db, uid, `select public.${fn}(${ph}) as v`, args);
  return rows[0].v;
}

/** move the server clock for a player's rate limit (test-only, runs as owner) */
export async function rewindRateLimit(db, uid) {
  await db.query("update public.players set last_complete_at = last_complete_at - interval '1 minute' where id = $1", [uid]);
}
