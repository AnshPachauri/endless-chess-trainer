// Assembles the static site in dist/: our code from web/, plus pinned public data and libraries.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { Chess } from 'chess.js';
const PUZZLES = 'https://raw.githubusercontent.com/FeXd/puzzle-chess/cddfa24b1a5a9013b99622d6d5e7093a64b1d55a/';
const OPENINGS = 'https://raw.githubusercontent.com/lichess-org/chess-openings/48a8c0e733facfdc9a3723fe882e51ec28014074/';
// GitHub sometimes answers 503 for a moment, so try a few times
const get = async (u, n = 1) => {
  try { const r = await fetch(u); if (!r.ok) throw Error(r.status + ' ' + u); return Buffer.from(await r.arrayBuffer()); }
  catch (e) { if (n > 5) throw e; await new Promise(ok => setTimeout(ok, n * 1500)); return get(u, n + 1); }
};
const out = 'dist/', read = f => fs.readFileSync(f, 'utf8');
// stop if our source is not the version that was tested
const SUMS = {"index.html": "7030b5b5d3f7cf9e", "app.js": "daf6b2dd94c37b23", "core.js": "657c3cc293c9e896", "data.js": "90fa40e66ca441c7", "account.js": "908fb3326bf70a29", "chesscom.js": "d4fd76d6180075d8", "review.js": "53f39547da75863e", "play.js": "fe21b2dddd6cd705", "openings.js": "8df9f729e454bf81", "voice.js": "900dc853f012bb09", "speech.js": "9fcbaef1f7cd4db3"};
const bad = Object.keys(SUMS).filter(f => createHash('sha256').update(fs.readFileSync('web/' + f)).digest('hex').slice(0, 16) !== SUMS[f]);
if (bad.length) throw Error('changed since testing: ' + bad.join(', '));
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync('web', out, { recursive: true });
const swap = (page, pairs) => pairs.reduce((p, [a, b]) => { if (p.split(a).length !== 2) throw Error('page text not found: ' + a); return p.replace(a, () => b); }, page);
// newer versions of three areas replace the first version of them inside app.js
let app = read('web/app.js');
const mark = n => { const i = app.indexOf(`/* ================= ${n} ================= */`); if (i < 0) throw Error('no section ' + n); return i; };
for (const [file, a, b] of [['play', 'play with the coach', 'review'], ['review', 'review', 'openings'], ['openings', 'openings', 'endgames']]) {
  app = app.slice(0, mark(a)) + read(`web/${file}.js`) + app.slice(mark(b)); fs.rmSync(`${out}${file}.js`); }
// the coach's voice goes in before the part that opens the first page
const last = app.indexOf('/* ================= moving between areas ================= */');
if (last < 0) throw Error('no last section');
app = app.slice(0, last) + read('web/voice.js') + app.slice(last); fs.rmSync(out + 'voice.js');
// in a reviewed game told() writes the headline and the reason
const say0 = app.indexOf("const ok=['book','best','great','brilliant']"), endOf = "V.L[V.k][0],m.took):'')", say1 = app.indexOf(endOf, say0);
if (say0 < 0 || say1 < 0) throw Error('review message not found');
app = app.slice(0, say0) + "say('vsay',...told(V.k))" + app.slice(say1 + endOf.length);
fs.writeFileSync(out + 'app.js', swap(app, [
  // every message the coach writes is also spoken, and says more about why
  ['$(id).replaceChildren(s,t)};', '$(id).replaceChildren(s,t);heard(id,a,b)};'],
  ["V.free||X?'':V.name?'Opening: '+V.name+'.':'Step through the game with the arrows.'", 'V.free||X?lastWhy():intro()'],
  ["'What did their last move threaten?'", 'theirs()'],
  ["else $('gsay').insertAdjacentHTML('beforeend',' <span>Your move now. What do they threaten?</span>');", "else{const w=theirs();$('gsay').insertAdjacentHTML('beforeend',' <span>'+esc(w)+'</span>');speak(w,true)}"],
  ["(c.reply?punish(c.after,c.reply,c.took):'There was much better.')+' See", "(c.reply?problem(c.after,c.reply,c.took):'There was much better.')+' See"],
  ["m.san+' is right','Keep going.'", "m.san+' is right',explain(m.before,[key(m)])+' Keep going.'"],
  ['l=r;lines(l,fen)}', 'l=r;lines(l,fen);advise(l,fen,depth)}'],
  ["'Which one fits a plan you can explain?'", "`First choice: ${sanOf(fen,l[0].pv[0])}. ${explain(fen,l[0].pv,took(),l[0].mate)}`"],
  ["same?why(fen,u,tk):c.d<2?'As good as the top choice.':'Playable. Compare it with the first line below.'", "same?explain(fen,l[0].pv,tk,l[0].mate):(c.d<2?'As good as the top choice, ':'Playable. The top choice was ')+sanOf(fen,l[0].pv[0])+'. '+explain(fen,l[0].pv,tk,l[0].mate)"],
  ["'There was much better.')+' See the top 3 below, then decide.'", "'There was much better.')+` Better was ${sanOf(fen,l[0].pv[0])}. ${explain(fen,l[0].pv,tk,l[0].mate)} See the top 3 below, then decide.`"],
  ['async function emove(mv,slide){const t=tok;B.play(mv,slide);', 'async function emove(mv,slide){const t=tok,f0=B.g.fen(),m0=B.play(mv,slide);'],
  ["else say('esay','Your move',E.x.t)}catch", "else say('esay','Your move',m0.san+': '+endWhy(f0,m0.san)+(E.n%5===1?' '+E.x.t:''))}catch"],
  ["say('esay',sanLine(f,l[0].pv,1),why(f,l[0].pv[0]))", "say('esay','Play '+sanOf(f,l[0].pv[0]),endWhy(f,sanOf(f,l[0].pv[0]))+(l[0].mate>0?` Mate in ${l[0].mate} from here.`:''))"],
  ["(P.missed?' Saved under Missed.':''))", "(sans[1]?` The key was ${sans[1].t.replace(/^[0-9]+[^ ]* */,'')}. `+explain(keyFen(),[sans[1].u]):'')+(P.missed?' Saved under Missed.':''))"],
  ['pos=k;pline()}', "pos=k;pline();if(k&&f){const q=new Chess(P.p.fen);for(let j=0;j<k-1;j++)q.move(uci(sans[j].u));say('psay',sans[k-1].t,explain(q.fen(),[sans[k-1].u],k>1&&q.history({verbose:true}).at(-1)?.captured?sans[k-2].u.slice(2,4):null))}}"],
  ["newGame(S.game?.side||'w',S.game?.pgn)", "$('tc').value=S.tc||'';newGame(S.game?.side||'w',S.game?.pgn,S.game?.clk)"],
  // the newer engine reaches these depths in the same time
  ['think(fens[k],{multi:3,depth:14,ms:450})', 'think(fens[k],{multi:3,depth:17,ms:450})'],
  ['[[13,350],[18,1500],[24,5000]]', '[[15,350],[21,1500],[30,6000]]'], ['[[18,1500],[24,5000]]', '[[21,1500],[30,6000]]'],
]));
// engine lines arrive in sets; use a set only when all of it came through, so no line is an old copy of another
const core0 = read('web/core.js'), b0 = core0.indexOf('function boot()'), b1 = core0.indexOf('function read(s)');
if (b0 < 0 || b1 < b0) throw Error('engine start not found');
fs.writeFileSync(out + 'core.js', swap(core0.slice(0, b0) + `/* Stockfish 19 first; the older build only where a browser cannot run it. The program part is fetched here and handed over with its type set, so it starts on any host */
const launch=async(f,part)=>{let u='';if(part){const r=await fetch(part);if(!r.ok)throw Error('engine');u='#'+encodeURIComponent(URL.createObjectURL(new Blob([await r.arrayBuffer()],{type:'application/wasm'})))}
 return new Promise((ok,no)=>{const w=new Worker(f+u),stop=()=>{clearTimeout(t);w.terminate();no(Error('engine'))},t=setTimeout(stop,part?9000:25000);w.onerror=stop;
 w.onmessage=e=>{if(!String(e.data).split('\\n').some(s=>s.startsWith('uciok')))return;clearTimeout(t);W=w;w.onmessage=x=>String(x.data).split('\\n').forEach(read);w.onerror=()=>{const j=job;W=job=ready=null;w.terminate();j?.no(Error('engine'));pump()};if(!part)w.postMessage('setoption name Contempt value 0');ok()};w.postMessage('uci')})};
function boot(){return ready??=launch('stockfish-19-lite-single.js','stockfish-19-lite-single.wasm').catch(()=>launch('stockfish.js')).catch(e=>{ready=null;throw e})}
` + core0.slice(b1), [
  ["if(/bound/.test(m[5]))return;const k=+m[2]-1;job.lines[k]={", "const k=+m[2]-1;if(!k)job.set=[];if(/bound/.test(m[5]))job.set=null;if(!job.set)return;job.set[k]={"],
  ["m[6].trim().split(' ')}}", "m[6].trim().split(' ')};if(k+1>=job.lines.length)job.lines=job.set.slice()}"],
]));
fs.writeFileSync(out + 'chesscom.js', swap(read('web/chesscom.js'), [["busy?'Loading your games.'", "busy||!checked&&!err?'Loading your games.'"]]));
// credits panel, page notes, and the scripts only the public site needs
const tag = '<script type="module" src="app.js"></script>', page = read('web/index.html');
const from1 = page.indexOf('Not connected to or made by chess.com.'), to1 = page.indexOf('</p>', from1);
if (from1 < 0 || to1 < 0) throw Error('credits text not found');
const link = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const credits = `<style>.crl{background:none;border:0;min-height:44px;padding:4px 10px;font-size:14px;font-weight:500;color:var(--soft);text-align:left}.crl:hover{color:var(--ink);text-decoration:underline}nav .crl{order:9}nav:not(:has(#acct)) .crl{margin-top:auto}#foot{display:none}@media(max-width:900px){nav .crl{display:none}#foot{display:block;text-align:center;padding:8px 0 16px}#foot .crl{text-align:center}}
#cred{width:min(440px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;margin:auto;padding:28px;background:var(--deep);color:var(--ink);border:1px solid var(--line);border-radius:12px}#cred::backdrop{background:#000a}#cred h2{font-size:18px;margin:0 0 22px}#cred .who{color:var(--soft);font-size:15px}#cred .name{font-size:32px;line-height:1.15;font-weight:800;margin:2px 0 24px}#cred dl{display:grid;grid-template-columns:88px minmax(0,1fr);gap:9px 14px;font-size:14px;line-height:1.5;border-top:1px solid var(--line);padding-top:18px;margin:0 0 16px}#cred dt{color:var(--soft)}#cred dd{margin:0}#cred .fine{font-size:13px;line-height:1.5;color:var(--soft);margin:0 0 20px}#cred form button{width:100%}</style>
<dialog id="cred" aria-labelledby="credh"><h2 id="credh">Endless Chess</h2><p class="who">Designed and developed by</p><p class="name">Ansh Pachauri</p>
<dl><dt>Engine</dt><dd>${link('https://github.com/nmrugg/stockfish.js', 'Stockfish 19 lite')}, GPL v3</dd><dt>Puzzles</dt><dd>Lichess database, CC0</dd><dt>Openings</dt><dd>Lichess, CC0</dd><dt>Pieces</dt><dd>Cburnett, ${link('https://creativecommons.org/licenses/by-sa/3.0/', 'CC BY-SA 3.0')}</dd><dt>Rules</dt><dd>chess.js, BSD 2-Clause</dd><dt>Voice</dt><dd>${link('https://huggingface.co/hexgrad/Kokoro-82M', 'Kokoro')}, Apache 2.0, with eSpeak NG, GPL v3</dd></dl>
<p class="fine">Not connected to or made by chess.com.</p><form method="dialog"><button>Close</button></form></dialog>
`;
const core = swap(page.slice(0, from1) + 'Puzzle ratings use the Lichess scale. Use the coach here, never during a live game against a person.' + page.slice(to1), [
  ['</i>Progress</a></nav>', '</i>Progress</a><button type="button" class="crl">Credits</button></nav>'],
  ['</main>', '</main><footer id="foot"><button type="button" class="crl">Credits</button></footer>'],
  [tag, credits + tag],
]);
fs.appendFileSync(out + 'app.js', `
/* credits panel */
for (const b of document.querySelectorAll('.crl')) b.onclick = () => $('cred').showModal();
$('cred').onclick = e => { if (e.target === $('cred')) $('cred').close(); };
`);
fs.writeFileSync('claude.html', core);
fs.writeFileSync(out + 'index.html', swap(core, [
  ['<meta name="viewport"', '<meta name="author" content="Ansh Pachauri">\n<meta name="viewport"'],
  [tag, '<script src="account.js"></script>\n' + tag + '\n<script type="module" src="chesscom.js"></script>'],
  ['Not connected to or made by chess.com.', 'Not made or endorsed by chess.com. Ratings and games shown for a chess.com username come from its public data.'],
]));
fs.mkdirSync(out + 'puzzles'); fs.mkdirSync(out + 'licenses');

// rules library and engine, unmodified apart from a licence header
const lic = read('node_modules/chess.js/LICENSE');
fs.writeFileSync(out + 'chess.js', '/* chess.js 1.4.0, github.com/jhlywa/chess.js, BSD-2-Clause licence:\n' + lic + '*/\n' +
  read('node_modules/chess.js/dist/esm/chess.js').split('\n').filter(l => !l.includes('sourceMappingURL')).join('\n'));
fs.copyFileSync('node_modules/stockfish.js/stockfish.js', out + 'stockfish.js');
// Stockfish 19 for browsers (GPL v3) and the parts of the coach's voice, checked against the copies that were tested
const part = {};
for (const [f, where, sum] of [
  ['stockfish-19-lite-single.js', 'stockfish@19.0.2/bin/', '2ecba87750dc4dbd47085c1975610980f0cedba87ebab2e47a91f43ba5c3404c'],
  ['stockfish-19-lite-single.wasm', 'stockfish@19.0.2/bin/', 'ee4f115bdb2d32cadf96cada104a05b5ec257d7ad6f57582190b49bc71f096de'],
  ['ort.wasm.min.mjs', 'onnxruntime-web@1.31.1/dist/', 'c21d9c326d453a4a61398270c804d5979e118540597cb0c07f7b3d64e6098234'],
  ['ort-wasm-simd-threaded.mjs', 'onnxruntime-web@1.31.1/dist/', '30ed0b5cd1182ede931fea448afb567d4dc705ec957af09f108a2be5f770dac3'],
  ['ort-wasm-simd-threaded.wasm', 'onnxruntime-web@1.31.1/dist/', '4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d'],
  ['phonemizer.js', 'phonemizer@1.2.1/dist/', '193481f474f7c1ea81df3195d18b45df8ef7254dbdccb3f193d60215c4897bec'],
  ['am_fenrir.bin', 'kokoro-js@1.2.1/voices/', 'c27989f741f7ee34d273a39d8a595cc0837d35f5ced9a29b7cc162614616df43'],
  ['am_puck.bin', 'kokoro-js@1.2.1/voices/', 'fcf73c989033e9233e0b98713eca600c8c74dcc1614b37009d5450ff4a2274a0'],
]) {
  part[f] = fs.existsSync('vendor/' + f) ? fs.readFileSync('vendor/' + f) : await get('https://unpkg.com/' + where + f);
  if (createHash('sha256').update(part[f]).digest('hex') !== sum) throw Error('file differs: ' + f);
  if (!f.endsWith('.bin')) fs.writeFileSync(out + f, part[f]); }
// the coach's own voice is a blend of two Kokoro voices
const [va, vb] = ['am_fenrir.bin', 'am_puck.bin'].map(f => new Float32Array(new Uint8Array(part[f]).buffer));
fs.writeFileSync(out + 'coach.bin', Buffer.from(va.map((x, i) => x * .6 + vb[i] * .4).buffer));
fs.writeFileSync(out + 'licenses/chess.js-BSD-2-Clause.txt', lic);
fs.copyFileSync('node_modules/stockfish.js/Copying.txt', out + 'licenses/stockfish-GPL-3.0.txt');

// puzzles (Lichess, CC0) with our theme labels, split by rating
const V = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 99 }, bands = {};
function label(fen, moves) {
  const g = new Chess(fen), ms = moves.split(' '), tags = new Set(), mv = u => g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  mv(ms[0]);
  const me = g.turn(), op = me === 'w' ? 'b' : 'w', men = () => g.board().flat().filter(Boolean);
  if (men().reduce((s, p) => s + ('pk'.includes(p.type) ? 0 : V[p.type]), 0) <= 26) tags.add('e');
  ms.slice(1).forEach((u, k) => {
    const m = mv(u);
    if (k % 2) return;
    if (m.promotion) tags.add('p');
    const t = m.promotion || m.piece;
    if (t !== 'k' && k < ms.length - 2 && !g.attackers(m.to, op).length &&
      men().filter(q => q.color === op && q.type !== 'p' && g.attackers(q.square, me).includes(m.to) &&
        (V[q.type] > V[t] || !g.attackers(q.square, op).length)).length > 1) tags.add('f');
  });
  if (g.isCheckmate()) { tags.delete('f'); tags.add('m' + ms.length / 2); }
  return [...tags].sort().join(' ');
}
const rows = (await get(PUZZLES + 'puzzles/offline/puzzles.csv')).toString().trim().split(/\r?\n/);
for (const l of rows) { const [, fen, moves, r] = l.split(','); (bands[Math.min(Math.floor(r / 200) * 200, 2800)] ??= []).push(l + ',' + label(fen, moves)); }
for (const b in bands) fs.writeFileSync(out + `puzzles/${b}.csv`, 'id,fen,moves,rating,tags\n' + bands[b].join('\n') + '\n');

// opening names (Lichess, CC0)
let o = 'eco,moves,name\n';
for (const f of 'abcde') for (const l of (await get(OPENINGS + f + '.tsv')).toString().trim().split(/\r?\n/).slice(1)) {
  const [eco, name, pgn] = l.split('\t'); o += `${eco},${pgn},${/[",]/.test(name) ? '"' + name.replaceAll('"', '""') + '"' : name}\n`; }
fs.writeFileSync(out + 'openings.csv', o);

// pieces (Cburnett, CC BY-SA 3.0)
let css = '/* Chess pieces by Cburnett, CC BY-SA 3.0, via Wikimedia Commons */\n';
for (const n of ['king', 'queen', 'rook', 'bishop', 'knight', 'pawn']) for (const [s, c] of [['light', 'w'], ['dark', 'b']])
  css += `.${c}${n === 'knight' ? 'n' : n[0]}{background-image:url(data:image/svg+xml;base64,${(await get(PUZZLES + `media/chess_${n}_${s}.svg`)).toString('base64')})}\n`;
fs.writeFileSync(out + 'pieces.css', css);
console.log('built', rows.length, 'puzzles');
