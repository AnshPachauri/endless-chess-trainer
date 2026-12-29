// Second build step, public site only: adds the Play online page to dist/, which build.mjs has just made.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const SUM = '7233dcccba56690a', out = 'dist/', read = f => fs.readFileSync(f, 'utf8'), code = read('web/online.js');
const SUM2 = '08aa4b7172d06b2c', more = read('web/ladder.js');
for (const [t, h] of [[code, SUM], [more, SUM2]]) if (createHash('sha256').update(t).digest('hex').slice(0, 16) !== h) throw Error('play online files changed since testing');
const edit = (f, pairs) => fs.writeFileSync(out + f, pairs.reduce((p, [a, b]) => { if (p.split(a).length !== 2) throw Error(f + ' text not found: ' + a); return p.replace(a, () => b); }, read(out + f)));
for (const f of ['online.js', 'ladder.js']) fs.rmSync(out + f, { force: true });
const last = '/* ================= moving between areas ================= */';
edit('app.js', [
  [last, code + last],
  ['const ENTER={home,', 'const ENTER={home,online,'],
  ["function route(){const v=ENTER[location.hash.slice(1)]?location.hash.slice(1):'home';", "function route(){const h=location.hash.slice(1).split('/')[0],v=ENTER[h]?h:'home';if(view==='online'&&!location.hash.startsWith('#online/')&&inMatch()){if(v!=='online'){mayLeave();history.replaceState(null,'','#online')}return}if(view==='online'&&!mayLeave()){history.replaceState(null,'','#online');return}"],
  ["['v-puzzles',", "['v-online','v-puzzles',"],
  ['skin();route();connect(', 'skin();route();voxdraw();connect('],
  ["view==='rush'||view==='vision'", "view==='rush'||view==='vision'||view==='online'"],
]);
// ratings and the leaderboard: ladder.js goes inside the section, and these places use it
edit('app.js', [
  ['return{online,mayLeave,inMatch:live}})();', more + 'return{online,mayLeave,inMatch:live}})();'],
  ["'nmoves','nend'])$(id)", "'nmoves','nend','nlad'])$(id)"],
  ["anyone who is looking for a game.');listOpen()}", "anyone who is looking for a game.');listOpen();ladderMe()}"],
  ["open:isOpen,name:typed()", "open:isOpen,name:typed(),rated:$('nrated').checked"],
  ["$('nname2').parentNode.hidden=known}", "$('nname2').parentNode.hidden=known;$('nratedb').hidden=!known;$('nsign').hidden=known}"],
  ["${esc(o.name)}<small>", "${esc(o.name)}${o.r?` (${+o.r})`:''}<small>"],
  ["wants to play you',tcName(r.kind,r.tc)+'.')", "wants to play you',tcName(r.kind,r.tc)+'.'+(r.rated?$('nsign').hidden?' This game is rated.':' It is rated if you sign in first.':''))"],
  ["$('ncl1').firstChild.textContent=him;$('ncl2').firstChild.textContent=me;$('ns1').firstChild.textContent=him;$('ns2').firstChild.textContent=me;", "for(const i of['ncl','ns']){$(i+1).firstChild.textContent=him+rateTag(m,1);$(i+2).firstChild.textContent=me+rateTag(m,0)}"],
  ["return say('nsay',...N.end)}", "return say('nsay',N.end[0],N.end[1]+rateLine(m))}"],
]);
edit('index.html', [
  ['Today</a><a href="#puzzles">', 'Today</a><a href="#online"><i class="br"></i>Play online</a><a href="#puzzles">'],
  ['<section id="v-rush" hidden>', `<section id="v-online" hidden>
  <p class="say" id="nsay" aria-live="polite"></p>
  <div id="nclk" hidden><div id="ncl1"><span></span><b></b></div><div id="ncl2"><span></span><b></b></div></div>
  <div id="nsc" hidden><span class="big" id="nbt"></span><div id="ns1"><span></span><b>0</b><p></p></div><div id="ns2"><span></span><b>0</b><p></p></div></div>
  <div class="row" id="noffer" hidden><button class="main" id="nyes">Accept the draw</button><button id="nnod">Play on</button></div>
  <div class="moves" id="nmoves" hidden></div>
  <div class="row" id="nact" hidden><button id="ndraw">Offer a draw</button><button id="ngive">Resign</button></div>
  <div class="grp" id="nend" hidden><button class="main" id="nagain">Rematch</button><div class="row"><button id="nrev">Review this game</button><button id="nnew">New game</button></div></div>
  <div class="grp" id="nwait" hidden><div class="grp" id="nlinkb"><label>Invite link<input id="nlink" readonly></label><div class="row"><button class="main" id="ncopy">Copy link</button><button class="main" id="nshare">Share</button></div><p class="soft" id="ncodeis"></p></div><button id="ncancel">Cancel</button></div>
  <div class="grp" id="ninv" hidden><label>Your name, if you are not signed in<input id="nname2" maxlength="16" autocomplete="nickname" spellcheck="false" placeholder="Guest"></label><button class="main" id="naccept">Accept and play</button><button id="nno">No thanks</button></div>
  <div class="grp" id="nlad" hidden><div class="seg" id="npool"></div><ol id="ntop"></ol><p class="soft" id="ntopn"></p><button id="nladx">Back to play</button></div>
  <div class="grp" id="nlob" hidden><div id="nmine" hidden></div><div class="seg" id="nkind"><button data-k="game">Chess game</button><button data-k="battle">Puzzle battle</button></div><p class="soft" id="nhow"></p>
   <label id="nchess">Time for each side<select id="ntc"></select></label>
   <div class="two" id="nbattle"><label>Length<select id="nmin"><option value="3">3 minutes</option><option value="5">5 minutes</option></select></label><label>Puzzles start<select id="nlev"><option value="500">Easy, 500</option><option value="1000">Medium, 1000</option><option value="1500">Hard, 1500</option></select></label></div>
   <label>Your name, if you are not signed in<input id="nname" maxlength="16" autocomplete="nickname" spellcheck="false" placeholder="Guest"></label>
   <label class="chk" id="nratedb" hidden><input type="checkbox" id="nrated" checked>Rated game</label><p class="soft fine" id="nsign">Sign in to play rated games and join the leaderboard.</p>
   <button class="main" id="nfriend">Play a friend</button><button id="nfind">Find an opponent</button>
   <button id="nboard">Leaderboard</button>
   <div id="nopen" hidden><h3>Looking for a game now</h3><div class="list" id="nopenl"></div></div>
   <label>Have a game code or link?<span class="row"><input id="ncode" autocomplete="off" autocapitalize="characters" spellcheck="false" style="flex:3 1 120px;width:auto"><button id="ncodego" style="flex:1 1 70px">Open</button></span></label>
   <p class="soft fine" id="nrec"></p></div>
  <p class="soft" id="nnote" role="status"></p>
 </section>
 <section id="v-rush" hidden>`],
]);
