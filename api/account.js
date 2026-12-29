// Accounts and saved progress. Needs a Postgres connection string in DATABASE_URL.
import postgres from 'postgres';
import { randomBytes, scrypt as scryptCb, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
const scrypt = promisify(scryptCb), COST = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const URL_ = process.env.DATABASE_URL || process.env.POSTGRES_URL, DAYS = 60, MAX_USERS = 500, MAX_STATE = 400_000;
const sha = s => createHash('sha256').update(s).digest('hex');
let db, made;
function sql() { return db ??= postgres(URL_, { max: 1, idle_timeout: 20, connect_timeout: 15, prepare: false, onnotice() {} }); }
function tables() {
  return made ??= (async () => {
    const q = sql();
    await q`create table if not exists chess_users (id text primary key, name text not null, lname text not null unique, pass text not null, recovery text not null, state jsonb, ver int not null default 0, created timestamptz not null default now())`;
    await q`create table if not exists chess_sessions (hash text primary key, user_id text not null references chess_users(id) on delete cascade, expires timestamptz not null)`;
    await q`create table if not exists chess_tries (k text not null, at timestamptz not null default now())`;
    await q`create index if not exists chess_tries_k on chess_tries (k, at)`;
  })().catch(e => { made = null; throw e; });
}
const reply = (status, body, cookie) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...(cookie ? { 'set-cookie': cookie } : {}) } });
const fail = (status, error, more) => reply(status, { error, ...more });
const cookie = (v, age) => `__Host-chess=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;
const tokenOf = r => (r.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-chess=([\w-]{43})/)?.[1];

async function hashPass(p) { const salt = randomBytes(16); return salt.toString('hex') + ':' + (await scrypt(p, salt, 32, COST)).toString('hex'); }
async function checkPass(p, stored) { const [salt, h] = stored.split(':'), got = await scrypt(p, Buffer.from(salt, 'hex'), 32, COST); return timingSafeEqual(got, Buffer.from(h, 'hex')); }
const DUMMY = '00'.repeat(16) + ':' + '00'.repeat(32);
const newCode = () => randomBytes(12).toString('hex').match(/.{6}/g).join('-');
const codeHash = c => sha(String(c).toLowerCase().replace(/[^0-9a-f]/g, ''));

async function session(id) {
  const t = randomBytes(32).toString('base64url');
  await sql()`insert into chess_sessions (hash, user_id, expires) values (${sha(t)}, ${id}, now() + ${DAYS + ' days'}::interval)`;
  return cookie(t, DAYS * 86400);
}
async function who(req) {
  const t = tokenOf(req); if (!t) return null;
  const [u] = await sql()`select u.* from chess_sessions s join chess_users u on u.id = s.user_id where s.hash = ${sha(t)} and s.expires > now()`;
  return u || null;
}
// true when this key has been used too often lately; every call counts as one use
async function tooMany(k, limit, minutes) {
  const [r] = await sql()`with a as (insert into chess_tries (k) values (${k})) select count(*)::int as n from chess_tries where k = ${k} and at > now() - ${minutes + ' minutes'}::interval`;
  return r.n >= limit;
}
const pub = u => ({ user: { id: u.id, name: u.name }, state: u.state, ver: u.ver });
const goodState = s => s && typeof s === 'object' && Array.isArray(s.seen) && Number.isFinite(s.n);

export async function GET(req) {
  if (!URL_) return reply(200, { ready: false });
  try { await tables(); const u = await who(req); return reply(200, { ready: true, ...(u ? pub(u) : { user: null }) }); }
  catch (e) { console.error(e.code || e.message); return fail(503, 'The account service is not answering. Try again in a minute.'); }
}

export async function POST(req) {
  if (!URL_) return fail(503, 'Accounts are not set up yet.');
  // only this site may call: other sites cannot send JSON here with a matching Origin
  const origin = req.headers.get('origin'), host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  let from; try { from = new URL(origin).host; } catch {}
  if (from !== host || !/^application\/json/.test(req.headers.get('content-type') || '')) return fail(403, 'That request was refused.');
  const text = await req.text(); if (text.length > MAX_STATE) return fail(413, 'That is too much data to save.');
  let b; try { b = JSON.parse(text); } catch { return fail(400, 'That request was not readable.'); }
  if (!b || typeof b !== 'object') return fail(400, 'That request was not readable.');
  const ip = sha('ip:' + (req.headers.get('x-real-ip') || 'local')).slice(0, 24);
  try {
    await tables(); const q = sql();
    if (b.a === 'save') {
      const u = await who(req); if (!u) return fail(401, 'You are signed out.');
      if (!goodState(b.state) || !Number.isInteger(b.ver)) return fail(400, 'That progress was not readable.');
      const [r] = await q`update chess_users set state = ${q.json(b.state)}, ver = ver + 1 where id = ${u.id} and ver = ${b.ver} returning ver`;
      if (r) return reply(200, { ver: r.ver });
      const [now] = await q`select state, ver from chess_users where id = ${u.id}`; return reply(409, now);
    }
    if (b.a === 'logout') { const t = tokenOf(req); if (t) await q`delete from chess_sessions where hash = ${sha(t)}`; return reply(200, {}, cookie('', 0)); }

    const name = String(b.name ?? '').trim(), lname = name.toLowerCase(), pass = String(b.pass ?? '');
    if (pass.length > 200) return fail(400, 'Use a password under 200 characters.');
    if (b.a === 'delete') {
      const u = await who(req); if (!u) return fail(401, 'You are signed out.');
      if (await tooMany('d:' + u.id, 8, 15)) return fail(429, 'Too many tries. Wait 15 minutes.');
      if (!await checkPass(pass, u.pass)) return fail(403, 'That password is not right.');
      await q`delete from chess_users where id = ${u.id}`; return reply(200, {}, cookie('', 0));
    }
    if (!/^[A-Za-z0-9_.-]{3,24}$/.test(name)) return fail(400, 'Usernames are 3 to 24 letters, digits, dots, dashes or underscores.');
    if (b.a === 'login') {
      if (await tooMany('l:' + ip, 40, 15) || await tooMany('l:' + ip + lname, 10, 15) || await tooMany('l:' + lname, 60, 15)) return fail(429, 'Too many tries. Wait 15 minutes.');
      const [u] = await q`select * from chess_users where lname = ${lname}`;
      const ok = await checkPass(pass, u?.pass || DUMMY);
      if (!u || !ok) return fail(403, 'That username and password do not match.');
      await q`delete from chess_tries where k = ${'l:' + ip + lname} or at < now() - interval '1 day'`; await q`delete from chess_sessions where expires < now()`;
      return reply(200, pub(u), await session(u.id));
    }
    if (pass.length < 10) return fail(400, 'Use at least 10 characters for the password.');
    if (pass.toLowerCase().includes(lname)) return fail(400, 'Leave your username out of the password.');
    const code = newCode();
    if (b.a === 'signup') {
      if (await tooMany('s:' + ip, 6, 60)) return fail(429, 'Too many new accounts from here. Wait an hour.');
      const [{ n }] = await q`select count(*)::int as n from chess_users`; if (n >= MAX_USERS) return fail(403, 'This site is not taking new accounts right now.');
      const state = goodState(b.state) ? q.json(b.state) : null;
      const [u] = await q`insert into chess_users (id, name, lname, pass, recovery, state) values (${randomBytes(12).toString('hex')}, ${name}, ${lname}, ${await hashPass(pass)}, ${codeHash(code)}, ${state}) on conflict (lname) do nothing returning *`;
      if (!u) return fail(409, 'That username is taken.');
      return reply(200, { ...pub(u), code }, await session(u.id));
    }
    if (b.a === 'reset') {
      if (await tooMany('r:' + ip, 10, 60) || await tooMany('r:' + lname, 20, 60)) return fail(429, 'Too many tries. Wait an hour.');
      const [u] = await q`update chess_users set pass = ${await hashPass(pass)}, recovery = ${codeHash(code)} where lname = ${lname} and recovery = ${codeHash(b.code ?? '')} returning *`;
      if (!u) return fail(403, 'That username and recovery code do not match.');
      await q`delete from chess_sessions where user_id = ${u.id}`; return reply(200, { ...pub(u), code }, await session(u.id));
    }
    return fail(400, 'Unknown request.');
  } catch (e) { console.error(e.code || e.message); return fail(503, 'The account service is not answering. Try again in a minute.'); }
}
