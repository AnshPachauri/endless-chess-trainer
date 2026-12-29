// Games between two people: chess and puzzle battles. The server keeps the moves and the clocks; browsers ask for news.
// Each player holds a secret seat key for the match, so no account is needed. Same database as api/account.js.
// When both players are signed in the game can be rated; see settle().
import postgres from 'postgres';
import { Chess } from 'chess.js';
import { randomBytes, randomInt, createHash } from 'node:crypto';
const URL_ = process.env.DATABASE_URL || process.env.POSTGRES_URL;
const TIMES = ['60', '120+1', '180', '180+2', '300', '300+3', '600', '900+10', '1800'], MINS = [3, 5], LEVELS = [500, 1000, 1500];
const FIRST = 60_000, GONE = 120_000, BASE = 800, PAIR = 10, LAG = 2000, COUNT = 4000, AWAY = 20_000;
const sha = s => createHash('sha256').update(String(s)).digest('hex');
let db, made;
const sql = () => db ??= postgres(URL_, { max: 3, idle_timeout: 20, connect_timeout: 15, prepare: false, onnotice() {} });
const tables = () => made ??= (async () => {
  const q = sql();
  await q`create table if not exists chess_users (id text primary key, name text not null, lname text not null unique, pass text not null, recovery text not null, state jsonb, ver int not null default 0, created timestamptz not null default now())`;
  await q`create table if not exists chess_matches (code text primary key, kind text not null, tc text not null, st text not null default 'wait', open boolean not null default false, ip text not null,
    k1 text not null, k2 text, n1 text not null, n2 text, white int not null default 1, moves text not null default '', ms1 int not null default 0, ms2 int not null default 0, at timestamptz not null default now(),
    offer int not null default 0, win int, why text not null default '', seed int not null default 0, m1 text not null default '', m2 text not null default '', again int not null default 0, next text,
    seen1 timestamptz not null default now(), seen2 timestamptz, ver int not null default 0, made timestamptz not null default now())`;
  await q`alter table chess_matches add column if not exists pool text not null default '', add column if not exists u1 text, add column if not exists u2 text, add column if not exists want1 boolean not null default false, add column if not exists want2 boolean not null default false,
    add column if not exists rated boolean not null default false, add column if not exists r1 int, add column if not exists r2 int, add column if not exists d1 int, add column if not exists d2 int`;
  await q`create table if not exists chess_ratings (user_id text not null references chess_users(id) on delete cascade, pool text not null, r int not null default 800, n int not null default 0, w int not null default 0, d int not null default 0, l int not null default 0, at timestamptz not null default now(), primary key (user_id, pool))`;
  await q`create index if not exists chess_ratings_top on chess_ratings (pool, r desc)`;
  await q`create index if not exists chess_matches_open on chess_matches (kind, tc) where st = 'wait' and open`;
  await q`create index if not exists chess_matches_made on chess_matches (made)`;
})().catch(e => { made = null; throw e; });
const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const fail = (status, error) => reply(status, { error });
const newCode = () => Array.from({ length: 6 }, () => '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[randomInt(32)]).join('');
const clock = tc => { const [a, b = 0] = tc.split('+').map(Number); return { ms: a * 1000, inc: b * 1000 }; };
const list = r => r.moves ? r.moves.split(' ') : [];
const uci = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const board = r => { const g = new Chess(); for (const u of list(r)) g.move(uci(u)); return g; };
const count = (m, c) => m.split(c).length - 1;
const out3 = m => count(m, '0') > 2;

// signed-in players use their account name; everyone else is marked as a guest
async function whoIs(req) {
  const t = (req.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-chess=([\w-]{43})/)?.[1];
  if (t) try { const [u] = await sql()`select u.id, u.name from chess_sessions s join chess_users u on u.id = s.user_id where s.hash = ${sha(t)} and s.expires > now()`; if (u) return u; } catch {}
  return null;
}
async function nameOf(req, typed) {
  const u = await whoIs(req); if (u) return u;
  const n = String(typed ?? '').replace(/[^A-Za-z0-9_.-]/g, '').slice(0, 16);
  return { id: null, name: n ? n + ' (guest)' : 'Guest' };
}
const load = async code => (await sql()`select *, now() as t from chess_matches where code = ${code}`)[0];
// write only if nobody changed the match since it was read; returns the fresh row, or null when someone did
async function put(r, set) {
  const save = async q => (await q`update chess_matches set ${q({ ...set, ver: r.ver + 1 })} where code = ${r.code} and ver = ${r.ver} returning *, now() as t`)[0] || null;
  if (set.st !== 'over' || set.win == null || !r.rated) return save(sql());
  // the result and both ratings are saved together or not at all, so a game can never count twice
  return sql().begin(async q => { const n = await save(q); return n && await settle(q, n); });
}

/* ---------- ratings ---------- */
const POOLS = ['rapid', 'blitz', 'bullet', 'battle'];
const poolOf = (kind, tc) => { if (kind === 'battle') return 'battle'; const s = clock(tc).ms / 1000; return s < 180 ? 'bullet' : s < 600 ? 'blitz' : 'rapid'; };
const ratingOf = async (u, pool) => (await sql()`select r from chess_ratings where user_id = ${u} and pool = ${pool}`)[0]?.r ?? BASE;
// decided once, when the game starts: both signed in, two different accounts, both want it, and not the same pair all day long
async function terms(r) {
  if (!r.u1 || !r.u2 || r.u1 === r.u2 || !r.want1 || !r.want2) return {};
  const [c] = await sql()`select count(*)::int as n from chess_matches where rated and win is not null and made > now() - interval '1 day' and least(u1, u2) = least(${r.u1}, ${r.u2}) and greatest(u1, u2) = greatest(${r.u1}, ${r.u2})`;
  if (c.n >= PAIR) return {};
  return { rated: true, r1: await ratingOf(r.u1, r.pool), r2: await ratingOf(r.u2, r.pool) };
}
// Elo: new players move faster for their first 20 games
async function settle(q, m) {
  const ids = [m.u1, m.u2].sort(); if ((await q`select id from chess_users where id in ${q(ids)}`).length < 2) return m;
  for (const id of ids) await q`insert into chess_ratings (user_id, pool, r) values (${id}, ${m.pool}, ${BASE}) on conflict do nothing`;
  const rows = await q`select * from chess_ratings where pool = ${m.pool} and user_id in ${q(ids)} order by user_id for update`, a = rows.find(x => x.user_id === m.u1), b = rows.find(x => x.user_id === m.u2);
  const got = m.win === 1 ? 1 : m.win === 2 ? 0 : .5, hope = 1 / (1 + 10 ** ((b.r - a.r) / 400)), out = {};
  for (const [k, x, s, e] of [[1, a, got, hope], [2, b, 1 - got, 1 - hope]]) {
    let d = Math.round((x.n < 20 ? 40 : 20) * (s - e)); if (s === 1) d = Math.max(1, d); if (s === 0) d = Math.min(-1, d);
    const r = Math.max(100, x.r + d); out['r' + k] = x.r; out['d' + k] = r - x.r;
    await q`update chess_ratings set r = ${r}, n = n + 1, w = w + ${s === 1 ? 1 : 0}, d = d + ${s === .5 ? 1 : 0}, l = l + ${s === 0 ? 1 : 0}, at = now() where user_id = ${x.user_id} and pool = ${m.pool}`;
  }
  const [n] = await q`update chess_matches set ${q(out)} where code = ${m.code} returning *, now() as t`; return n;
}
async function ladder(req, pool) {
  const q = sql(), u = await whoIs(req);
  const top = await q`select u.name, r.r, r.n, r.w, r.d, r.l, r.user_id = ${u?.id || ''} as me from chess_ratings r join chess_users u on u.id = r.user_id where r.pool = ${pool} and r.n > 0 order by r.r desc, r.n desc, r.at limit 50`;
  const me = u ? await q`select a.pool, a.r, a.n, (select count(*)::int + 1 from chess_ratings b where b.pool = a.pool and b.n > 0 and b.r > a.r) as rank from chess_ratings a where a.user_id = ${u.id} and a.n > 0` : null;
  return { pool, top, base: BASE, me: me && Object.fromEntries(me.map(x => [x.pool, { r: x.r, n: x.n, rank: x.rank }])) };
}

const mover = r => (list(r).length % 2 ? 3 - r.white : r.white);
const spent = r => Math.max(0, r.t - r.at);
const over = (win, why) => ({ st: 'over', win, why, offer: 0 });
const endOf = r => r.at.getTime() + +r.tc.split('@')[0] * 60_000;
function battleEnd(r) {
  const a = count(r.m1, '1'), b = count(r.m2, '1'), late = r.t.getTime() > endOf(r) + 1500, d1 = late || out3(r.m1), d2 = late || out3(r.m2);
  if (!(d1 && d2) && !(d1 && b > a) && !(d2 && a > b)) return null;
  return over(a > b ? 1 : b > a ? 2 : 0, late ? 'time' : 'strikes');
}
// what has become true just because time passed
function due(r) {
  if (r.st === 'ready' && r.t - r.at > 600_000) return over(null, 'abort');
  if (r.st !== 'live') return null;
  if (r.kind === 'battle') return battleEnd(r);
  const p = mover(r), n = list(r).length;
  if (n < 2) return spent(r) > FIRST ? over(null, 'abort') : null;
  if (spent(r) >= r['ms' + p]) {
    const c = 3 - p === r.white ? 'w' : 'b', men = board(r).board().flat().filter(x => x && x.color === c && x.type !== 'k').map(x => x.type);
    return { ...over(men.length && !(men.length === 1 && 'nb'.includes(men[0])) ? 3 - p : 0, 'time'), ['ms' + p]: 0 };
  }
  return r.t - r['seen' + p] > GONE && spent(r) > GONE ? over(3 - p, 'left') : null;
}
function view(r, p) {
  const o = 3 - p, v = { code: r.code, ver: r.ver, kind: r.kind, tc: r.tc, st: r.st, open: r.open, you: p, names: [r['n' + p], r['n' + o]], win: r.win, why: r.why, again: [!!(r.again & p), !!(r.again & o)], next: r.next, away: r['seen' + o] ? r.t - r['seen' + o] > AWAY : false, rated: r.rated, pool: r.pool, rate: r.rated ? [r['r' + p], r['r' + o]] : null, delta: r.rated ? [r['d' + p], r['d' + o]] : null };
  if (r.kind === 'game') {
    const m = mover(r), n = list(r).length, run = r.st === 'live' && n > 1, ms = k => Math.max(0, r['ms' + k] - (run && m === k ? spent(r) : 0));
    Object.assign(v, { side: r.white === p ? 'w' : 'b', moves: r.moves, clk: [ms(p), ms(o)], run: run ? (m === p ? 0 : 1) : null, first: r.st === 'live' && n < 2 ? Math.max(0, FIRST - spent(r)) : null, offer: r.offer ? (r.offer === p ? 'mine' : 'theirs') : '' });
  } else Object.assign(v, { seed: r.seed, marks: [r['m' + p], r['m' + o]], wait: r.st === 'live' ? Math.max(0, r.at - r.t) : null, left: r.st === 'live' ? Math.max(0, endOf(r) - r.t) : null });
  return v;
}
async function create(o) {
  const q = sql(), c = o.kind === 'game' ? clock(o.tc).ms : 0;
  for (let k = 0; k < 4; k++) {
    const row = { pool: poolOf(o.kind, o.tc), white: randomInt(2) + 1, ...o, code: newCode(), ms1: c, ms2: c, seed: randomInt(2 ** 31 - 1) };
    const [r] = await q`insert into chess_matches ${q(row)} on conflict (code) do nothing returning *, now() as t`; if (r) return r;
  }
  throw Error('no free code');
}

export async function POST(req) {
  if (!URL_) return fail(503, 'Online games are not set up yet.');
  const origin = req.headers.get('origin'), host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  let from; try { from = new URL(origin).host; } catch {}
  if (from !== host || !/^application\/json/.test(req.headers.get('content-type') || '')) return fail(403, 'That request was refused.');
  const text = await req.text(); if (text.length > 2000) return fail(413, 'That request was too long.');
  let b; try { b = JSON.parse(text); } catch {} if (!b || typeof b !== 'object') return fail(400, 'That request was not readable.');
  const code = String(b.code ?? '').toUpperCase(), key = /^[\w-]{20,64}$/.test(b.key) ? sha(b.key) : null;
  try {
    await tables(); const q = sql();
    if (b.a === 'list') return reply(200, { open: await q`select m.code, m.kind, m.tc, m.n1 as name, case when m.want1 and m.u1 is not null then coalesce(x.r, ${BASE}) end as r from chess_matches m left join chess_ratings x on x.user_id = m.u1 and x.pool = m.pool where m.st = 'wait' and m.open and m.seen1 > now() - interval '12 seconds' and m.k1 <> ${key || ''} order by m.made desc limit 12` });
    if (b.a === 'board') return reply(200, await ladder(req, POOLS.includes(b.pool) ? b.pool : 'rapid'));
    if (!key) return fail(400, 'That request was not readable.');

    if (b.a === 'new') {
      const kind = b.kind === 'battle' ? 'battle' : 'game', open = b.open === true, [m, l] = String(b.tc).split('@').map(Number);
      if (kind === 'game' ? !TIMES.includes(b.tc) : !(MINS.includes(m) && LEVELS.includes(l))) return fail(400, 'Pick one of the listed times.');
      const { name, id } = await nameOf(req, b.name), want = b.rated !== false && !!id, tc = kind === 'game' ? b.tc : `${m}@${l}`;
      if (open) {
        // take someone who is already waiting; a battle needs only the same length, and starts at the level they chose
        const [r] = await q`update chess_matches set k2 = ${key}, n2 = ${name}, u2 = ${id}, want2 = ${want}, st = 'ready', at = now(), seen2 = now(), ver = ver + 1 where st = 'wait' and code = (
          select code from chess_matches where st = 'wait' and open and kind = ${kind} and (tc = ${tc} or (kind = 'battle' and tc like ${m + '@%'})) and k1 <> ${key} and seen1 > now() - interval '12 seconds' order by made limit 1 for update skip locked) returning *, now() as t`;
        if (r) return reply(200, view(r, 2));
      }
      const ip = sha('m:' + (req.headers.get('x-real-ip') || 'local')).slice(0, 24);
      const [c] = await q`select count(*) filter (where ip = ${ip} and made > now() - interval '1 hour')::int as mine, count(*)::int as total from chess_matches`;
      if (c.mine >= 60) return fail(429, 'Too many new games from here. Wait a little.');
      if (c.total > 300) await q`delete from chess_matches where made < now() - interval '2 days' or (st in ('wait', 'over') and made < now() - interval '1 day')`;
      if (c.total > 5000) return fail(503, 'The site is full right now. Try again later.');
      return reply(200, view(await create({ kind, tc, open, ip, k1: key, n1: name, u1: id, want1: want }), 1));
    }

    if (!/^[2-9A-HJ-NP-Z]{6}$/.test(code)) return fail(404, 'That game code is not right.');
    // a clash with the other player's request is settled by reading again
    for (let turn = 0; turn < 5; turn++) {
      let r = await load(code); if (!r) return fail(404, 'That game is no longer here. Ask for a new link.');
      let p = key === r.k1 ? 1 : key === r.k2 ? 2 : 0;
      if (b.a === 'peek') return reply(200, { code, kind: r.kind, tc: r.tc, name: r.n1, you: p, free: r.st === 'wait', rated: r.want1 && !!r.u1 });
      if (b.a === 'join' && !p) {
        if (r.st !== 'wait') return fail(409, 'Someone has already joined this game.');
        const u = await nameOf(req, b.name); r = await put(r, { k2: key, n2: u.name, u2: u.id, want2: !!u.id, st: 'ready', at: r.t, seen2: r.t }); if (!r) continue; p = 2;
      }
      if (!p) return fail(403, 'You are not in this game.');
      const late = due(r); if (late) { r = await put(r, late); if (!r) continue; }
      // the match starts when the person who made it is here, so nobody loses time while sharing the link
      if (r.st === 'ready' && p === 1) { r = await put(r, { st: 'live', at: r.kind === 'battle' ? new Date(r.t.getTime() + COUNT) : r.t, seen1: r.t, ...await terms(r) }); if (!r) continue; }
      if (r.t - (r['seen' + p] || 0) > 5000) await q`update chess_matches set ${q({ ['seen' + p]: r.t })} where code = ${code}`;
      const mine = r.kind === 'game' && r.st === 'live' && mover(r) === p, n = list(r).length;
      // a player's clock starts when their browser has the other side's move, two seconds later at most
      if (mine && r.at > r.t) { await q`update chess_matches set at = now() where code = ${code} and ver = ${r.ver} and at > now()`; r.at = r.t; }
      // two people who start searching at the same moment both end up waiting: the later one joins the earlier one
      if (b.a === 'poll' && r.st === 'wait' && r.open) {
        const [e] = await q`update chess_matches set k2 = ${key}, n2 = ${r.n1}, u2 = ${r.u1}, want2 = ${r.want1}, st = 'ready', at = now(), seen2 = now(), ver = ver + 1 where st = 'wait' and code = (
          select code from chess_matches where st = 'wait' and open and kind = ${r.kind} and (tc = ${r.tc} or (kind = 'battle' and tc like ${r.tc.split('@')[0] + '@%'})) and k1 <> ${key} and (made, code) < (${r.made}, ${code}) and seen1 > now() - interval '12 seconds' order by made limit 1 for update skip locked) returning *, now() as t`;
        if (e) { await q`delete from chess_matches where code = ${code} and st = 'wait'`; return reply(200, view(e, 2)); }
      }
      let set = null;
      if (b.a === 'cancel' && r.st === 'wait') { await q`delete from chess_matches where code = ${code} and st = 'wait'`; return reply(200, { gone: true }); }
      if (r.st === 'live' && r.kind === 'game') {
        if (b.a === 'move') {
          if (Number.isInteger(b.n) && b.n < n && list(r)[b.n] === b.u) return reply(200, view(r, p)); // sent twice
          if (!mine || b.n !== n) return reply(409, { ...view(r, p), error: 'It is not your move.' });
          const g = board(r); let m; try { m = g.move(uci(String(b.u))); } catch {} if (!m) return reply(409, { ...view(r, p), error: 'That move is not legal.' });
          set = { moves: (r.moves + ' ' + m.from + m.to + (m.promotion || '')).trim(), at: new Date(r.t.getTime() + (n ? LAG : 0)), offer: r.offer === p ? r.offer : 0 };
          if (n > 1) set['ms' + p] = r['ms' + p] - spent(r) + clock(r.tc).inc;
          if (g.isGameOver()) Object.assign(set, over(g.isCheckmate() ? p : 0, g.isCheckmate() ? 'mate' : g.isStalemate() ? 'stalemate' : g.isInsufficientMaterial() ? 'material' : g.isThreefoldRepetition() ? 'repetition' : 'fifty'));
        }
        if (b.a === 'resign') set = n < 2 ? over(null, 'abort') : { ...over(3 - p, 'resign'), ...(mover(r) ? { ['ms' + mover(r)]: Math.max(0, r['ms' + mover(r)] - spent(r)) } : {}) };
        if (b.a === 'draw' && n > 1) { if (r.offer === 3 - p) set = over(0, 'agreed'); else if (!r.offer) set = { offer: p }; }
        if (b.a === 'nodraw' && r.offer === 3 - p) set = { offer: 0 };
      } else if (r.st === 'live') {
        const at = 'm' + p, m = r[at];
        if (b.a === 'solve' && b.i === m.length && !out3(m) && m.length < 200 && r.t - r.at > m.length * 300) { set = { [at]: m + (b.ok ? '1' : '0') }; const end = battleEnd({ ...r, ...set }); if (end) Object.assign(set, end); }
        if (b.a === 'resign') set = over(3 - p, 'resign');
      } else if (r.st === 'ready' && b.a === 'resign') set = over(null, 'abort');
      else if (r.st === 'over' && b.a === 'again' && !(r.again & p) && !r.next) {
        const again = r.again | p; set = { again };
        if (again === 3) { // same two people, colours swapped
          const c = await create({ kind: r.kind, tc: r.tc, open: false, ip: r.ip, k1: r.k1, k2: r.k2, n1: r.n1, n2: r.n2, u1: r.u1, u2: r.u2, want1: r.want1, want2: r.want2, white: 3 - r.white, st: 'ready', seen2: r.t }); set.next = c.code; }
      }
      if (set) { r = await put(r, set); if (!r) continue; }
      return reply(200, view(r, p));
    }
    return fail(503, 'The game is busy. Try again.');
  } catch (e) { console.error(e.code || e.message); return fail(503, 'The game server is not answering. Trying again.'); }
}
