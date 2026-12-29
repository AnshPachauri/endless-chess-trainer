/* ================= play online ================= */
/* Two people, one board. The server (api/match.js) keeps the moves and clocks; this part shows them and asks for news.
   online.mjs puts this section into app.js on the public site. The coach and the engine stay off here. */
const{online,mayLeave,inMatch}=(()=>{
const N={m:null,at:0,kind:'game',code:'',sending:null,out:[],busy:false,k:0,timer:0,fails:0,since:0,end:''};
const SEAT='chess-seat',TITLE=document.title;
const seat=v=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(SEAT))||{};localStorage.setItem(SEAT,JSON.stringify(v))}catch{return N.mem??={}}};
const myKey=()=>{const s=seat();if(s.key)return s.key;s.key=btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))).replace(/\+/g,'-').replace(/\//g,'_');N.mem=s;seat(s);return s.key};
const OTIMES=[['60','1 min'],['120+1','2 min + 1 sec'],['180','3 min'],['180+2','3 min + 2 sec'],['300','5 min'],['300+3','5 min + 3 sec'],['600','10 min'],['900+10','15 min + 10 sec'],['1800','30 min']];
const OLEV={500:'easy start',1000:'medium start',1500:'hard start'};
const tcName=(kind,tc)=>kind==='game'?'Chess, '+(OTIMES.find(x=>x[0]===tc)||[,tc])[1]:`Puzzle battle, ${tc.split('@')[0]} min, ${OLEV[tc.split('@')[1]]}`;
const nowMs=()=>performance.now(),since=()=>nowMs()-N.at,live=()=>!!N.m&&(N.m.st==='live'||N.m.st==='ready');
document.head.insertAdjacentHTML('beforeend',`<style>#nclk,#nsc{display:grid;gap:8px}#nclk>div{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:12px;background:var(--nav);border-radius:8px;padding:8px 14px;color:var(--soft)}#nclk span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700}#nclk b{font-size:32px;line-height:1.1;font-weight:800;font-variant-numeric:tabular-nums}#nclk .run{background:var(--lt);color:#262421}#nclk .low b{color:var(--no)}#nclk .run.low{background:#c9372c;color:#fff}#nclk .run.low b{color:#fff}
#nsc>div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;align-items:center;background:var(--nav);border-radius:8px;padding:10px 14px}#nsc span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700}#nsc b{font-size:32px;line-height:1;font-weight:800;font-variant-numeric:tabular-nums}#nsc p{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:3px;min-height:14px}#nsc i{width:14px;height:14px;border-radius:3px;background:var(--go)}#nsc i.x{background:#e0523f}
#v-online .grp{display:grid;gap:12px}#nlink{font-size:15px}#nopen h3{margin-bottom:4px}#v-online .fine{font-size:14px}</style>`);
$('ntc').innerHTML=OTIMES.map(([v,n])=>`<option value="${v}">${n}</option>`).join('');$('ntc').value='600';
$('nname').value=seat().name||'';

async function ask(body){let r;try{r=await fetch('/api/match',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({key:myKey(),...body}),signal:AbortSignal.timeout(12000)})}catch{return{status:0,error:'No connection. Trying again.'}}
 let j={};try{j=await r.json()}catch{}return{...j,status:r.status,error:r.ok?null:j.error||'Something went wrong. Try again.'}}
const parts=on=>{for(const id of['nlob','ninv','nwait','nclk','nsc','nact','noffer','nmoves','nend'])$(id).hidden=!on.includes(id)};
const note=t=>{$('nnote').textContent=t||''};

/* ---------- lobby ---------- */
function lobby(msg){clearTimeout(N.timer);N.m=null;N.code='';N.sending=null;N.out=[];N.k++;document.title=TITLE;B.set(new Chess().fen(),false);B.onMove=()=>{};parts(['nlob']);nameBox();kindDraw();note(msg);
 const d=S.duel||{},t=k=>{const x=d[k]||[0,0,0];return`${x[0]} won, ${x[1]} drawn, ${x[2]} lost`};$('nrec').textContent=d.g||d.b?`Chess: ${t('g')}. Battles: ${t('b')}.`:'';
 say('nsay','Play online','Play a friend by link, or anyone who is looking for a game.');listOpen()}
function kindDraw(){press('#nkind','k',N.kind);const g=N.kind==='game';$('nchess').hidden=!g;$('nbattle').hidden=g;$('nhow').textContent=g?'A normal game with a clock. No coach, no engine, no takebacks.':'You both get the same puzzles, and they get harder. Three wrong moves and you are out. Most solved wins.'}
$('nkind').onclick=e=>{const k=e.target.dataset.k;if(k){N.kind=k;kindDraw()}};
/* people who are signed in play under their account name */
function nameBox(){const a=$('acct'),known=!!a&&a.textContent!=='Sign in';$('nname').parentNode.hidden=$('nname2').parentNode.hidden=known}
async function listOpen(){clearTimeout(N.timer);const k=N.k,r=document.hidden?null:await ask({a:'list'});if(k!==N.k||view!=='online'||N.m)return;nameBox();
 if(r&&!r.error){$('nopen').hidden=!r.open.length;$('nopenl').innerHTML=r.open.map(o=>`<button data-c="${esc(o.code)}">${esc(o.name)}<small>${esc(tcName(o.kind,o.tc))}. Press to play.</small></button>`).join('')}else if(r)note(r.error);
 N.timer=setTimeout(listOpen,6000)}
$('nopenl').onclick=e=>{const b=e.target.closest('button');if(b)joinIt(b.dataset.c)};
const typed=()=>{const s=seat();s.name=$('nname').value.trim();seat(s);return s.name};
const choice=()=>N.kind==='game'?$('ntc').value:$('nmin').value+'@'+$('nlev').value;
async function open(isOpen){if(N.busy)return;N.busy=true;note('');clearTimeout(N.timer);N.k++;for(const i of['nfind','nfriend'])$(i).disabled=true;
 const r=await ask({a:'new',kind:N.kind,tc:choice(),open:isOpen,name:typed()});N.busy=false;for(const i of['nfind','nfriend'])$(i).disabled=false;if(r.error){note(r.error);N.timer=setTimeout(listOpen,3000);return}if(view!=='online'){if(r.st==='wait')ask({a:'cancel',code:r.code});return}start(r)}
$('nfind').onclick=()=>open(true);$('nfriend').onclick=()=>open(false);
$('ncodego').onclick=()=>{const c=($('ncode').value.toUpperCase().match(/[2-9A-HJ-NP-Z]{6}(?![A-Z0-9])/g)||[]).at(-1);c?invite(c):note('A game code has 6 letters and digits.')};
$('ncode').onkeydown=e=>{if(e.key==='Enter')$('ncodego').click()};

/* ---------- someone opened an invite link ---------- */
async function invite(code){clearTimeout(N.timer);const k=++N.k;parts([]);note('');say('nsay','Opening the invite','One moment.');const r=await ask({a:'peek',code});if(k!==N.k||view!=='online')return;
 if(r.error)return lobby(r.error);if(r.you)return resume(code);if(!r.free)return lobby('Someone has already joined that game. Ask for a new link, or start one here.');
 N.code=code;nameBox();parts(['ninv']);$('nname2').value=seat().name||'';say('nsay',r.name+' wants to play you',tcName(r.kind,r.tc)+'.')}
$('naccept').onclick=()=>{$('nname').value=$('nname2').value;joinIt(N.code)};$('nno').onclick=()=>{history.replaceState(null,'','#online');lobby()};
async function joinIt(code){if(N.busy)return;N.busy=true;clearTimeout(N.timer);const k=++N.k,r=await ask({a:'join',code,name:typed()});N.busy=false;if(k!==N.k||view!=='online')return;if(r.error)return lobby(r.error);start(r)}
async function resume(code){const k=++N.k,r=await ask({a:'poll',code});if(k!==N.k||view!=='online')return;
 if(r.status===0||r.status===503){say('nsay','Connecting to your game',r.error);N.timer=setTimeout(()=>resume(code),2000);return}
 if(r.error||(r.st==='over'&&S.duel?.last===r.code))return drop();start(r)}
function drop(msg){const s=seat();delete s.code;seat(s);history.replaceState(null,'','#online');lobby(msg)}

/* ---------- one match ---------- */
function start(r){N.k++;N.m=null;N.sending=null;N.out=[];N.fails=0;N.end='';N.b=null;note('');const s=seat();s.code=r.code;seat(s);history.replaceState(null,'','#online');B.set(new Chess().fen(),r.side==='b');B.onMove=myMove;$('nmoves').textContent='';$('ngive').dataset.sure='';take(r);scrollTo(0,0);plan(r.st==='wait'?1500:300)}
/* how soon to ask again */
function pace1(){const m=N.m;if(!m)return 5000;if(document.hidden&&m.st==='wait')return 4000;if(m.st==='wait')return 2000;if(m.st==='ready')return 1200;if(m.st==='over')return 2500;if(m.kind==='battle')return 1800;return m.run===0||turnMine()?2500:800}
function plan(ms=pace1()){clearTimeout(N.timer);N.timer=setTimeout(poll,ms)}
async function poll(){const m=N.m,k=N.k;if(!m||view!=='online')return;if(m.st==='over'&&nowMs()-N.since>120000)return;if(N.sending||N.busy)return plan(400);
 const r=await ask({a:'poll',code:m.code});if(k!==N.k)return;if(r.status===0||r.status>=500){N.fails++;if(N.fails>1)note('Reconnecting. The clock keeps running on the server.');return plan(1500)}
 if(r.error)return drop(m.st==='over'?'':r.error);if(N.fails>1)note('');N.fails=0;if(!N.sending)take(r);plan()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&view==='online')N.m?plan(50):!$('nlob').hidden&&listOpen()});
const turnMine=()=>N.m?.kind==='game'&&N.m.st==='live'&&B.g.turn()===N.m.side;
/* take in the newest state from the server */
function take(r){const old=N.m;if(old&&old.code===r.code&&r.ver<old.ver)return;if(old&&old.code!==r.code){const s=seat();s.code=r.code;seat(s);B.set(new Chess().fen(),r.side==='b')}
 N.m=r;N.at=nowMs();if(r.next&&r.again[0]){const c=r.next;N.k++;N.m=null;resume(c);return}
 if(old&&old.st==='wait'&&r.st!=='wait'){scrollTo(0,0);beep('good');document.title='Your opponent is here';setTimeout(()=>document.title=TITLE,8000)}
 if(r.kind==='game')sync(r);else battle(r);
 if(r.st==='over'&&old?.st!=='over'){N.since=nowMs();note('');finish(r)}
 draw()}
function sync(r){if(r.st==='wait')return;const have=B.g.history({verbose:true}).map(key),want=r.moves?r.moves.split(' '):[];
 if(have.join()!==want.join()){$('promo')?.remove();if(want.length===have.length+1&&want.slice(0,-1).join()===have.join())B.play(uci(want.at(-1)));else{const g=new Chess();let l;for(const u of want)l=g.move(uci(u));B.set(g.fen(),r.side==='b',l?[l.from,l.to]:[]);B.g=g;B.draw()}
  $('nmoves').textContent=B.g.history().map((s,k)=>(k%2?'':(k/2+1)+'. ')+s).join(' ');$('nmoves').scrollTop=1e6;$('ngive').dataset.sure=''}
 B.flip!==(r.side==='b')&&(B.flip=r.side==='b',B.draw());B.on=r.st==='live'&&B.g.turn()===r.side}
async function myMove(mv,slide){const m=N.m,k=N.k;if(!turnMine()||N.sending)return;const n=B.g.history().length,u=key(mv);B.play(mv,slide);B.on=false;$('nmoves').textContent=B.g.history().map((s,k)=>(k%2?'':(k/2+1)+'. ')+s).join(' ');$('nmoves').scrollTop=1e6;$('ngive').dataset.sure='';
 const c=clocks();N.m={...m,clk:c,run:null,first:null,offer:m.offer==='theirs'?'':m.offer};N.at=nowMs();N.sending=u;draw();
 for(;;){const r=await ask({a:'move',code:m.code,u,n});if(k!==N.k)return;if(r.status===0||r.status>=500){note('Your move has not gone through yet. Trying again.');await new Promise(o=>setTimeout(o,900));if(k!==N.k)return;continue}
  note('');N.sending=null;if(r.code){N.m=m;take(r)}else return drop(r.error);return plan(500)}}
const clocks=()=>N.m.clk.map((v,i)=>Math.max(0,v-(N.m.run===i&&N.m.st==='live'?since():0)));
async function act(a){const m=N.m,k=N.k;if(!m||N.busy)return;N.busy=true;const r=await ask({a,code:m.code});N.busy=false;if(k!==N.k)return;if(r.gone)return drop();if(r.code)take(r);else note(r.error);plan(400)}
$('ncancel').onclick=()=>act('cancel');$('ndraw').onclick=()=>act('draw');$('nyes').onclick=()=>act('draw');$('nnod').onclick=()=>act('nodraw');$('nagain').onclick=()=>act('again');
$('ngive').onclick=e=>{const b=e.target;if(!b.dataset.sure){b.dataset.sure='1';b.textContent='Press again to confirm';setTimeout(()=>{b.dataset.sure='';if(N.m)draw()},4000);return}b.dataset.sure='';act('resign')};
$('nnew').onclick=()=>drop();$('nrev').onclick=()=>{const g=S.games.find(g=>g.on===N.m?.code)||S.games[0];if(!g)return;pending=g;const s=seat();delete s.code;seat(s);location.hash='review'};
$('ncopy').onclick=async()=>{try{await navigator.clipboard.writeText($('nlink').value);$('ncopy').textContent='Copied'}catch{$('nlink').select();$('ncopy').textContent='Select and copy it'}setTimeout(()=>$('ncopy').textContent='Copy link',2500)};
$('nshare').hidden=!navigator.share;$('nshare').onclick=()=>navigator.share({title:'Play me on Endless Chess',text:N.m?.kind==='battle'?'Puzzle battle?':'Game of chess?',url:$('nlink').value}).catch(()=>{});

/* ---------- puzzle battle: the same list for both, made from the match's number ---------- */
const rnd=(a,b)=>{let t=(a+Math.imul(b+1,0x9E3779B1))|0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
async function battlePuzzle(b,i){for(let j=b.list.length;j<=i;j++){const r=Math.min(2960,b.lo+j*35),used=new Set(b.list.map(p=>p.id)),a=(await pool(r-40,r+40)).filter(p=>!used.has(p.id));b.list[j]=a[Math.floor(rnd(b.seed,j)*a.length)]}return b.list[i]}
function battle(r){if(r.st!=='live')return;if(!N.b||N.b.code!==r.code){N.b={code:r.code,seed:r.seed,lo:+r.tc.split('@')[1],list:[],mine:r.marks[0],on:false};battlePuzzle(N.b,r.marks[0].length).catch(()=>{});B.set(new Chess().fen(),false)}
 const b=N.b;if(!b.on){b.on=true;clearTimeout(b.t);b.t=setTimeout(()=>{if(N.b===b&&N.m?.st==='live')nextB()},r.wait)}}
const bx=m=>m.split('0').length-1,bs=m=>m.split('1').length-1;
async function nextB(){const b=N.b,t=++tok;if(bx(b.mine)>2)return draw();let p;for(;;){try{p=await battlePuzzle(b,b.mine.length);break}catch{note('The next puzzle did not load. Trying again.');await new Promise(o=>setTimeout(o,1200));if(N.b!==b||t!==tok)return}}
 if(N.b!==b||t!==tok||N.m?.st!=='live')return;note('');const done=ok=>{markMiss(p,ok);save();N.out.push([b.mine.length,ok]);b.mine+=ok?'1':'0';B.on=false;send();draw();if(bx(b.mine)<3)later(ok?250:650,nextB)};
 setPuzzle(p,{ready:()=>draw(),right:()=>{},wrong:()=>done(false),done:()=>done(true)},true)}
async function send(){if(N.sending)return;const k=N.k,m=N.m;N.sending='b';while(N.out.length&&k===N.k){const[i,ok]=N.out[0],r=await ask({a:'solve',code:m.code,i,ok});if(k!==N.k)return;if(r.status===0||r.status>=500){await new Promise(o=>setTimeout(o,900));continue}
  if(r.code){if(r.st==='live'&&r.marks[0].length<=i){await new Promise(o=>setTimeout(o,350));continue}N.out.shift();N.sending=null;take(r);N.sending=N.out.length?'b':null}else{N.out=[];N.sending=null;return drop(r.error)}}N.sending=null;plan(600)}

/* ---------- what is on the screen ---------- */
const mmss=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
function draw(){const m=N.m;if(!m||view!=='online')return;const[me,him]=m.names,game=m.kind==='game';
 if(m.st==='wait'){parts(['nwait']);$('nlinkb').hidden=m.open;$('nlink').value=location.origin+'/#online/'+m.code;$('ncodeis').textContent='Or give them this code: '+m.code;
  return m.open?say('nsay','Looking for an opponent',tcName(m.kind,m.tc)+'. Keep this page open. If nobody comes, send a link to a friend instead.'):say('nsay','Send this link to your friend',tcName(m.kind,m.tc)+'. The game starts when they join and you are back on this page.')}
 const on=m.st!=='over';parts([game?'nclk':'nsc',...(game?['nmoves']:[]),...(on?['nact']:['nend']),...(on&&m.offer==='theirs'?['noffer']:[])]);
 $('ngive').textContent=$('ngive').dataset.sure?'Press again to confirm':game&&m.moves.split(' ').filter(Boolean).length<2?'Leave the game':game?'Resign':'Give up';$('ndraw').hidden=!game||m.offer==='theirs';$('ndraw').disabled=!on||!!m.offer||(m.moves||'').split(' ').length<2;$('ndraw').textContent=m.offer==='mine'?'Draw offered':'Offer a draw';
 $('ncl1').firstChild.textContent=him;$('ncl2').firstChild.textContent=me;$('ns1').firstChild.textContent=him;$('ns2').firstChild.textContent=me;tick1();
 if(m.st==='ready')return say('nsay','Waiting for '+him,'The game starts when they are back on the page.');
 if(!on){$('nagain').disabled=m.again[0];$('nagain').textContent=m.again[0]?'Waiting for their answer':m.again[1]?'Accept the rematch':'Rematch';$('nrev').hidden=!game||m.why==='abort';$('nagain').hidden=m.why==='abort';return say('nsay',...N.end)}
 const gone=m.away?` ${him} may have lost the connection.`:'';
 if(game){const mine=B.g.turn()===m.side;return say('nsay',mine?'Your move':him+' to move',(B.g.isCheck()?mine?'You are in check.':'Check.':m.first!=null?mine?'Make your first move within a minute. The clocks start after both have moved.':'The clocks start after both have moved.':m.offer==='mine'?'You offered a draw.':'')+gone)}
 const b=N.b;if(!b)return;if(m.wait-since()>0)return say('nsay','Get ready','Both of you get the same puzzles.');if(bx(b.mine)>2)return say('nsay','Three wrong. You solved '+bs(b.mine),`${him} is still going.`);
 say('nsay',P.state==='play'?sideName()+' to move':'Next puzzle',gone.trim())}
/* the parts that change many times a second */
function tick1(){const m=N.m;if(!m)return;
 if(m.kind==='game'){const c=clocks();for(const[id,i]of[['ncl1',1],['ncl2',0]]){const e=$(id);e.lastChild.textContent=fmt(c[i]);e.className=(m.st==='live'&&m.run===i?'run ':'')+(c[i]<20000?'low':'')}return}
 const w=Math.max(0,(m.wait||0)-since()),l=Math.max(0,(m.left||0)-since());$('nbt').textContent=m.st==='live'?w>0?Math.ceil(w/1000):mmss(Math.ceil(Math.min(l,+m.tc.split('@')[0]*60000)/1000)):'';
 const mine=N.b?.code===m.code&&N.b.mine.length>m.marks[0].length?N.b.mine:m.marks[0];for(const[id,k]of[['ns1',m.marks[1]],['ns2',mine]]){const e=$(id);e.children[1].textContent=bs(k);const h=[...k].map(x=>x==='1'?'<i></i>':'<i class="x"></i>').join('');if(e.lastChild.innerHTML!==h)e.lastChild.innerHTML=h}}
setInterval(()=>{const m=N.m;if(!m||view!=='online'||m.st!=='live')return;tick1();
 if(m.kind==='game'){if(m.run!=null&&clocks()[m.run]<=0&&!N.sending){B.on=false;$('promo')?.remove();if(!N.zero||nowMs()-N.zero>700){N.zero=nowMs();plan(60)}}else if(m.run===0&&clocks()[0]<10000&&N.warned!==m.code){N.warned=m.code;beep('bad')}}
 else if(m.left-since()<=0&&m.wait-since()<=0&&P.state!=='over'){tok++;P.state='over';B.on=false;plan(1700)}},100);
function finish(r){B.on=false;$('promo')?.remove();const him=r.names[1],won=r.win===r.you,drew=r.win===0,game=r.kind==='game';if(!game){tok++;P.state='over'}
 if(r.why==='abort'){N.end=['Game called off','It did not count for either of you.'];return}
 if(game){const l={mate:'Checkmate.',time:drew?'Time ran out, but the other side cannot give mate.':won?`${him} ran out of time.`:'Your time ran out.',resign:won?`${him} resigned.`:'You resigned.',left:won?`${him} left the game.`:'You were away too long.',agreed:'You agreed a draw.',stalemate:'Stalemate.',material:'Neither side can give mate.',repetition:'The same position came up three times.',fifty:'Fifty moves without a capture or pawn move.'}[r.why]||'';N.end=[drew?'Draw':won?'You won':'You lost',l]}
 else{const a=bs(r.marks[0]),c=bs(r.marks[1]);N.end=[drew?`Draw, ${a} each`:won?`You won ${a} to ${c}`:`You lost ${a} to ${c}`,r.why==='resign'?won?`${him} gave up.`:'You gave up.':'The puzzles you missed are waiting under Puzzles, Missed.']}
 if(S.duel?.last===r.code)return;const d=S.duel={...S.duel,last:r.code},k=game?'g':'b',x=d[k]=[...(d[k]||[0,0,0])];x[won?0:drew?1:2]++;
 if(game){const g=B.g,res=drew?'1/2-1/2':(won?r.side:r.side==='w'?'b':'w')==='w'?'1-0':'0-1',nm=r.side==='w'?r.names:[...r.names].reverse();g.setHeader?.('White',nm[0]);g.setHeader?.('Black',nm[1]);g.setHeader?.('Result',res);S.games.unshift({pgn:g.pgn(),side:r.side,res,bot:him,d:today(),on:r.code});S.games.length=Math.min(S.games.length,20)}
 tick(game?'game':'rush');save();if(won)beep('good')}
/* entering the page: go back to a match in progress, open an invite, or show the lobby */
function online(){const c=(location.hash.split('/')[1]||'').toUpperCase(),s=seat();if(!$('nname').value)$('nname').value=s.name||'';B.set(new Chess().fen(),false);parts([]);note('');N.m=null;
 if(s.code){N.k++;say('nsay','Back to your game','One moment.');const k=N.k;ask({a:'poll',code:s.code}).then(r=>{if(k!==N.k||view!=='online')return;if(r.status===0||r.status>=500)return resume(s.code);if(!r.error&&(r.st==='live'||r.st==='ready'||(r.st==='wait'&&(!c||c===s.code))))return start(r);if(!r.error&&r.st==='wait')ask({a:'cancel',code:s.code});delete s.code;seat(s);c?invite(c):lobby()});return}
 c?invite(c):lobby()}
/* a game against a person cannot be left for the coach or the engine; a search is dropped when you leave */
function mayLeave(){if(live()){$('nnote').textContent='Finish or resign this game first. The coach stays off while you play a person.';clearTimeout(N.nt);N.nt=setTimeout(note,6000);return false}
 if(N.m?.st==='wait'){ask({a:'cancel',code:N.m.code});const s=seat();delete s.code;seat(s)}N.k++;N.m=null;N.sending=null;clearTimeout(N.timer);document.title=TITLE;return true}
return{online,mayLeave,inMatch:live}})();

