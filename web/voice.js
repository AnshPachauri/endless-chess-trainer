/* ================= the commentator's voice and fuller reasons ================= */
/* The build puts this section into app.js. say() calls heard() with every message the coach writes.
   speech.js makes the speech on this device, so there is no paid service. It is off until someone turns it on. */
const HEARS=['psay','gsay','vsay','osay','esay'],CANTALK=!!(document.querySelector('script[src="account.js"]')&&window.Worker&&window.AudioContext&&window.WebAssembly);
const keep=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}};
document.head.insertAdjacentHTML('beforeend',`<style>#vox{display:flex;gap:6px;align-items:center}#vox button{min-height:40px;padding:4px 12px;font-size:14px;display:flex;gap:7px;align-items:center}#vox svg{width:18px;height:18px;flex:none}#voxon[aria-pressed=false]{color:var(--soft)}#voxon[aria-pressed=false] .wav{display:none}#voxon[aria-pressed=true] .off{display:none}#vox.talk #voxon{border-color:var(--go);color:var(--ok)}#voxopt{display:grid;gap:12px;padding:12px;border:1px solid var(--line);border-radius:8px}#voxopt p{font-size:15px;line-height:1.45}#vwhy{text-align:left;font-weight:500;line-height:1.5;font-size:15px;padding:10px 12px}#vwhy:empty{display:none}</style>`);
$('panel').insertAdjacentHTML('afterbegin',`<div id="vox" role="group" aria-label="Coach voice"><button id="voxon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path class="wav" d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/><path class="off" d="M17 9l5 6M22 9l-5 6"/></svg><span></span></button><button id="voxre">Say it again</button></div>
<div id="voxopt" hidden><p id="voxnote"></p><div class="row"><button class="main" id="voxget">Download and turn on</button><button id="voxno">Not now</button></div></div>`);
$('vlines').insertAdjacentHTML('afterend','<button id="vwhy" title="Hear this"></button>');
const OFFER='Hear a commentator explain every move. The voice runs on your device, so the first time it downloads about 100 MB. Wi-Fi is best.';
let vs='off',got=0,mouth=null,air=null,said=0,parts=[],nextK=0,playAt=0,live=[],lastSaid='',lastId='',queue1=0,soon=false,pace=1,auto=0;const heardIt=new Map();
function voxdraw(){const on=vs!=='off';$('voxon').setAttribute('aria-pressed',on);$('voxon').lastChild.textContent=vs==='off'?'Coach voice off':vs==='on'?'Coach voice on':got&&got<100?`Getting the voice, ${got}%`:'Starting the voice';$('voxre').hidden=vs!=='on';$('vox').hidden=!CANTALK||view==='rush'||view==='vision';if($('vox').hidden||on)$('voxopt').hidden=true}
function voxstart(hello){vs='load';got=0;voxdraw();air??=new AudioContext({sampleRate:24000});air.resume();mouth=new Worker('speech.js',{type:'module'});const w=mouth,fail=()=>{if(w!==mouth)return;voxstop();$('voxnote').textContent='The voice could not start. Check your connection and free memory, then try again.';$('voxopt').hidden=$('vox').hidden};w.onerror=fail;
 w.onmessage=e=>{const m=e.data;if(w!==mouth)return;if(m.t==='load'){got=m.p;voxdraw()}else if(m.t==='fail')fail();else if(m.t==='ready'){vs='on';keep('coach-voice','on');keep('coach-voice-got','1');voxdraw();if(hello)speak('Welcome! Let us play some chess!'+(lastSaid?' '+lastSaid:''))}
  else if(m.t==='audio'||m.t==='skip'){if(m.a){heardIt.set(m.text,m.a);if(heardIt.size>120)heardIt.delete(heardIt.keys().next().value);if(m.ms>200)pace=pace*.7+m.ms/(m.a.length/24)*.3}if(m.id===said&&m.k!=null){ready1[m.k]=m.a||null;flow()}}};w.postMessage({t:'start'})}
function voxstop(){hush();mouth?.terminate();mouth=null;vs='off';keep('coach-voice','off');voxdraw()}
let ready1={};
/* play the sentences in order as soon as each one is made */
function flow(){while(nextK in ready1){const a=ready1[nextK];delete ready1[nextK++];if(!a)continue;const b=air.createBuffer(1,a.length,24000);b.copyToChannel(a,0);const s=air.createBufferSource();s.buffer=b;s.connect(air.destination);const t=Math.max(air.currentTime+.03,playAt);s.start(t);playAt=t+b.duration-.12;live.push(s);$('vox').classList.add('talk');s.onended=()=>{live=live.filter(x=>x!==s);if(!live.length)$('vox').classList.remove('talk')}}}

/* chess notation as a person would say it */
const sq=s=>(s[0]==='a'?'A~':s[0].toUpperCase())+' '+['one','two','three','four','five','six','seven','eight'][s[1]-1];
const fl=f=>f==='a'?'A~':f.toUpperCase();
function aloud(t){const P={K:'king',Q:'queen',R:'rook',B:'bishop',N:'knight'},end=c=>c==='#'?', checkmate':c==='+'?', check':'';
 return t.replace(/It comes back on [\d-]+\./g,'').replace(/Likely line: ((?:\d+[.\u2026]\s*|[KQRBNOa-h][\w=+#-]*\s*)+)/g,(_,l)=>'Likely line: '+l.trim().split(/\s+/).filter(x=>!/^\d+[.\u2026]$/.test(x)).join(', ')).replace(/(?<!\w)\d+(\.|\u2026)\s*(?=O-O|[KQRBN][a-h1-8x]|[a-h][1-8x])/g,'').replace(/O-O-O([+#]?)/g,(_,c)=>'castles queen side'+end(c)).replace(/O-O([+#]?)/g,(_,c)=>'castles king side'+end(c))
 .replace(/\b([KQRBN])([a-h])?([1-8])?(x)?([a-h][1-8])([+#]?)/g,(_,p,f,r,x,s,c)=>P[p]+(f?' '+fl(f):r?' '+r:'')+(x?' takes ':' to ')+sq(s)+end(c)+',')
 .replace(/\b([a-h])x([a-h][1-8])(=([QRBN]))?([+#]?)/g,(_,f,s,q,p,c)=>fl(f)+' takes '+sq(s)+(p?', becoming a '+P[p]:'')+end(c)+',').replace(/\b([a-h][18])=([QRBN])([+#]?)/g,(_,s,p,c)=>sq(s)+', becoming a '+P[p]+end(c)+',')
 .replace(/\b([a-h])-(file|pawn)/g,(_,f,w)=>fl(f)+' '+w).replace(/\b([a-h][1-8])\b/g,(_,s)=>sq(s)).replace(/[\u2212-](\d)/g,'minus $1').replace(/\+(\d)/g,'plus $1').replace(/\bM(\d)/g,'mate in $1')
 .replace(/,\s*([.,:;?!])/g,'$1').replace(/,(\s+(?:and|or|is|was|has|would|leaves|opens|isn)\b)/g,'$1').replace(/\u2026/g,' ').replace(/\s+/g,' ').trim()}
function hush(){clearTimeout(queue1);soon=false;mouth?.postMessage({t:'stop',id:said});said++;for(const s of live)try{s.onended=null;s.stop()}catch{}live=[];parts=[];ready1={};nextK=0;playAt=0;$('vox').classList.remove('talk')}
const mood=x=>/!$/.test(x)?1.13:1.08,lines1=t=>(hype(t,pace>1.6).match(/(?:[^.?!]|\.(?=\d))+[.?!]*/g)||[]).map(x=>aloud(x)).filter(x=>/\w/.test(x));
/* on a device that makes speech slowly, say the most important part only */
function speak(text,add){if(!text)return;if(!add)hush();lastSaid=add?lastSaid+' '+text:text;if(vs!=='on')return;air.resume();const L=lines1(text).slice(0,pace>1.6?4:9),id=said;if(!L.length)return;soon=true;
 const go=()=>{if(id!==said)return;soon=false;for(const x of L){const k=parts.push(x)-1;if(heardIt.has(x)){ready1[k]=heardIt.get(x);flow()}else mouth.postMessage({t:'say',id,k,text:x,speed:mood(x)})}};if(add)go();else queue1=setTimeout(go,90)}
/* make the next move's speech while this one is being heard */
function warm(text){if(vs!=='on')return;for(const x of lines1(text).slice(0,pace>1.6?4:9))if(!heardIt.has(x))mouth.postMessage({t:'say',id:said,k:null,text:x,speed:mood(x)})}
const talking=()=>soon||live.length>0||nextK<parts.length;
/* the commentator's way of putting it: a reaction first, the move, the reasons, and nothing that is only useful to read */
const REACT=[[/is brilliant/,['Oh, what a move!','Oh, that is brilliant!']],[/is a great move/,['Oh, I like that!','Now that is a great find!']],[/is the best move|is right$|is right\./,['Yes!','There it is!']],[/a blunder|: blunder/,['Oh no!','Oh, that hurts!']],[/a mistake|: mistake|isn.t it|leaves the line/,['Ooh, careful!','Oh, not that one!']],[/a missed chance/,['Oh, there was a chance there!']],[/^Checkmate|^Done in|^Solved|^Perfect recall/,['Absolutely beautiful!','What a finish!']],[/^You were mated|^Stalemate|^That is a draw|slipped/,['Oh no!']]];
const CALL={brilliant:'',good:'A good move.',excellent:'An excellent move.',right:'','the best move':'The best move.'};
function hype(t,slow){const r=REACT.find(x=>x[0].test(t)),pick=r&&!slow?r[1][t.length%r[1].length]+' ':'';t=t.replace(/Likely line: [^!?]*?(?=\. (?=[A-Z][a-z]+ )|\.$|$)\.?/g,'').replace(/See the top 3 below, then decide\.|Saved under Missed\.|Your clock is paused\.|Puzzle rated \d+\.|Now play the first move\.|It comes back on [\d-]+\./g,'').replace(/\bIt is checkmate\./,'').replace(/ \(-?[\d.]+\)/g,'')
 .replace(/^(White|Black) to move\.\s*/,'').replace(/^(Your move|Three good moves)\.\s*/,'').replace(view==='review'?/(White|Black) played (\S+)\. /:/$^/,'$2! ').replace(/^(?!This )(\S+?)(?: is |: )([a-z][^.!?:]*)\.\s*/,(_,m,w)=>m+'! '+(slow&&!/blunder|mistake|brilliant/.test(w)?'':(CALL[w]??w[0].toUpperCase()+w.slice(1)+'.'))+' ');
 let n=0;t=t.replace(/((?:[^.?!]|\.(?=\d))+)\.(?=\s|$)/g,(_,x)=>n++<2||/threat|mate|winning|forces|Better was|problem/.test(x)?x+'!':x+'.');return pick+t}
const WAITING=/^(Reviewing the game|One moment)|^(Openings|Endgames|Review and analysis)$|^(Checking it with Stockfish|Comparing it with the best moves|Asking Stockfish)/;
function heard(id,a,b=''){if(id==='vsay')$('vwhy').textContent='';if(!HEARS.includes(id)||id[0]!=={puzzles:'p',play:'g',review:'v',openings:'o',endgames:'e'}[view])return;if(WAITING.test(a)||WAITING.test(b))return;
 /* in a lesson their move comes first, then yours */
 const[x,...y]=String(b).split('\n'),text=id==='osay'&&y.length&&a.startsWith('Your move')?`${x} ${a}. ${y.join(' ')}`:`${a}${/[.?!]$/.test(a)?'':'.'} ${String(b).replace(/\n/g,' ')}`;if(text===lastSaid&&id===lastId)return;lastId=id;speak(text);
 if(id==='vsay')$('vauto').hidden=!V||!!V.free;if(vs==='on')setTimeout(()=>{if(text!==lastSaid)return;try{if(id==='vsay'&&V&&!V.free&&!X&&V.mv[V.k]){const[a,b]=told(V.k+1);warm(`${a}. ${b}`)}if(id==='osay'&&a.startsWith('Your move:'))warm(ahead())}catch{}},400)}
$('voxon').onclick=()=>{if(vs!=='off')return voxstop();if(keep('coach-voice-got'))return voxstart(true);$('voxnote').textContent=OFFER;$('voxopt').hidden=!$('voxopt').hidden};
$('voxget').onclick=()=>voxstart(true);$('voxno').onclick=()=>$('voxopt').hidden=true;$('voxre').onclick=()=>{if(lastSaid)speak(lastSaid)};$('vwhy').onclick=()=>speak($('vwhy').textContent);
addEventListener('hashchange',()=>{stopAuto();hush();setTimeout(voxdraw)});document.addEventListener('visibilitychange',()=>{if(document.hidden)hush()});addEventListener('pointerdown',()=>air?.resume());
/* turned on earlier on this device: start quietly, the voice is already stored here */
if(CANTALK&&keep('coach-voice')==='on'&&keep('coach-voice-got'))setTimeout(()=>{if(vs==='off')voxstart(false)},1200);

/* ---------- fuller reasons: what the move does, what it threatens, how the plan goes on ---------- */
const WORTH={p:1,n:3,b:3,r:5,q:9,k:99};
function explain(fen,pv,took,mate){const g=new Chess(fen);let m;try{m=g.move(uci(pv[0]))}catch{return''}if(g.isCheckmate())return'It is checkmate.';const w=why(fen,pv[0],took),out=[m.captured&&took!==m.to||/together/.test(w)?w:reason(fen,m.san,took,'-','')];
 if(mate>0)out.push(`It forces mate in ${mate}.`);else if(!g.isCheck()){const f=g.fen().split(' ');f[1]=f[1]==='w'?'b':'w';f[3]='-';try{const k=new Chess(f.join(' ')).moves().find(s=>s.endsWith('#'));if(k)out.push(`It threatens ${k.replace('#','')}, which would be mate.`);else{const n=new Chess(f.join(' ')),him=n.turn()==='w'?'b':'w',c=n.moves({verbose:true}).filter(x=>x.from===m.to&&x.captured&&(!n.attackers(x.to,him).length||WORTH[x.captured]>WORTH[x.piece])).sort((x,y)=>WORTH[y.captured]-WORTH[x.captured])[0],near=n.board().flat().filter(p=>p&&p.color===him&&p.type!=='k'&&n.attackers(p.square,n.turn()).includes(m.to)).sort((x,y)=>WORTH[y.type]-WORTH[x.type])[0];if(!c&&near&&out[0].startsWith('Finds'))out[0]=`Puts pressure on the ${NAMES[near.type]} on ${near.square}.`;if(c)out[0]=out[0].startsWith('Finds')?`It threatens ${c.san}, winning a ${NAMES[c.captured]}.`:/Attacks|together/i.test(out[0])?out[0]:out[0]+` It threatens ${c.san}, winning a ${NAMES[c.captured]}.`}}catch{}}
 if(pv.length>2)try{const a=g.move(uci(pv[1])).san,b=g.move(uci(pv[2])).san;out.push(`If they answer ${a}, go on with ${b}.`)}catch{}
 return out.join(' ')}
const sanOf=(fen,u)=>new Chess(fen).move(uci(u)).san;
/* what goes wrong after a bad move */
const problem=(fen,l,took)=>`The problem is ${sanOf(fen,l.pv[0])}. `+explain(fen,[l.pv[0]],took,l.mate>1?l.mate:null);
/* a brilliant move offers a piece: say so, and what follows if it is taken */
function gift(k){const m=V.mv[k-1],pv=V.L[k][0].pv;if(m.k!=='brilliant')return'';let then='';if(pv.length>1&&pv[0].slice(2,4)===m.u.slice(2,4))try{const g=new Chess(V.fens[k]);g.move(uci(pv[0]));then=` If they take it, go on with ${g.move(uci(pv[1])).san}.`}catch{}return` It offers the ${NAMES[new Chess(V.fens[k]).get(m.u.slice(2,4)).type]} on purpose.`+then}
/* review: the headline and the reason for move k */
function told(k){const m=V.mv[k-1],fen=V.fens[k-1],t=V.mv[k-2]?.took,l=V.L[k][0],ok=['book','best','great','brilliant'].includes(m.k)||m.d<5,name={book:'a book move',best:'the best move',great:'a great move',brilliant:'brilliant',excellent:'excellent',good:'good',inaccuracy:'an inaccuracy',mistake:'a mistake',miss:'a missed chance',blunder:'a blunder'}[m.k];
 return[`${m.san} is ${name}`,ok?explain(fen,[m.u],t)+gift(k)+(m.k==='book'&&k===V.mv.filter(x=>x.k==='book').length?` The opening is the ${V.name}.`:''):(l.pv.length?problem(V.fens[k],l,m.took):'It allows checkmate.')+better(k-1)]}
const intro=()=>`${V.name?`This is the ${V.name}. `:''}White was ${Math.round(V.acc[0])} percent accurate, Black ${Math.round(V.acc[1])}. ${V.bad.length?`I found ${plural(V.bad.length,'move')} for you to fix`:'You made no big mistakes'}. Step forward, and I will explain every move.`;
/* opening lesson: their reply and your next move, so the speech is ready in time */
function ahead(){const{l,i}=O,s=l.mv[i+1],n=l.mv[i+2];if(O.ph!=='learn'||!n)return'';const g=new Chess();for(const x of l.mv.slice(0,i))g.move(x);const a=g.move(l.mv[i]),f1=g.fen(),b=g.move(s),f2=g.fen();return`${l.s==='w'?'Black':'White'} played ${s}. ${reason(f1,s,a.captured&&a.to,l.s,pathTo(i+2))} Your move: ${n}. ${reason(f2,n,b.captured&&b.to,l.s,pathTo(i+3))}`}
/* the coach game: why the bot played that */
function theirs(){if(S.coach==='off')return'';const h=B.g.history({verbose:true}),m=h.at(-1),p=h.at(-2);return m?`They played ${m.san}. `+explain(m.before,[key(m)],p?.captured&&p.to):'Take space in the centre and bring your pieces out.'}
/* step through a reviewed game by itself, moving on when the commentator has finished */
$('vnav').insertAdjacentHTML('afterend','<button id="vauto" hidden>Play the game with commentary</button>');
function stopAuto(){clearInterval(auto);auto=0;$('vauto').textContent='Play the game with commentary'}
$('vauto').onclick=()=>{if(auto)return stopAuto();if(X)jump(X.at);if(V.k>=V.mv.length)jump(0);else vgo(V.k+1);let t=Date.now();$('vauto').textContent='Pause';auto=setInterval(()=>{const d=Date.now()-t;if(!V||V.free||X||D||view!=='review'||V.k>=V.mv.length)return stopAuto();if(vs==='on'?d<1500||(talking()&&d<30000):d<4500)return;t=Date.now();vgo(V.k+1)},200)};
addEventListener('pointerdown',e=>{if(auto&&!e.target.closest('#vauto,#vox'))stopAuto()},true);
/* review: what should have been played instead */
function better(j){const m=V.mv[j],l=V.L[j][0];return!l.pv.length||l.pv[0]===m.u?'':` Better was ${sanOf(V.fens[j],l.pv[0])}. `+explain(V.fens[j],l.pv,V.mv[j-1]?.took,l.mate)}
/* analysis: why the move that was just tried makes sense */
function lastWhy(){const L=X?X.mv:V.mv,i=X?X.i:V.k;if(!i)return'';const m=L[i-1],fen=X?(i>1?X.mv[i-2].fen:V.fens[X.at]):V.fens[i-1],t=i>1?L[i-2].took:X?V.mv[X.at-1]?.took:null;return`${fen.split(' ')[1]==='w'?'White':'Black'} played ${m.san}. `+explain(fen,[m.u],t)}
function advise(l,fen,depth){if(!l[0]?.pv.length)return;const L=X?X.mv:V.mv,i=X?X.i:V.k,t=i?L[i-1].took:null,text=`Best move now: ${sanOf(fen,l[0].pv[0])}. `+explain(fen,l[0].pv,t,l[0].mate);$('vwhy').textContent=text;if(depth===21&&(X||V.free))speak(text,true)}
/* endgames: king work, opposition, squares taken away, pawns running */
function endWhy(fen,san){const g=new Chess(fen),me=g.turn(),op=me==='w'?'b':'w',K=(x,c)=>x.board().flat().find(p=>p&&p.type==='k'&&p.color===c).square,far=(a,b)=>Math.max(Math.abs(a.charCodeAt(0)-b.charCodeAt(0)),Math.abs(a[1]-b[1])),room=x=>{const f=x.fen().split(' ');f[1]=op;f[3]='-';try{return new Chess(f.join(' ')).moves({verbose:true}).filter(m=>m.piece==='k').length}catch{return null}},r0=room(g),m=g.move(san),out=[];
 if(g.isCheckmate())return'Checkmate.';if(m.promotion)out.push('Promotes to a '+NAMES[m.promotion]);if(m.captured)out.push(`Takes the ${NAMES[m.captured]} on ${m.to}`);if(g.isCheck())out.push('Gives check');const his=K(g,op),r1=room(g);
 if(m.piece==='k'){const dx=Math.abs(m.to.charCodeAt(0)-his.charCodeAt(0)),dy=Math.abs(m.to[1]-his[1]),ps=g.board().flat().filter(p=>p&&p.type==='p').map(p=>p.square);if(dx+dy===2&&(!dx||!dy))out.push('Takes the opposition: the kings face each other with one square between, and it is their turn to give way');else if(ps.some(p=>far(m.to,p)<far(m.from,p)))out.push('Brings the king closer to the pawn');else if(far(m.to,his)<far(m.from,his))out.push('Brings the king up to help')}
 if(m.piece==='p'&&!m.promotion){const n=me==='w'?8-m.to[1]:m.to[1]-1;out.push(`The pawn is now ${n===1?'one step':n+' steps'} from promoting`)}
 if(r0!=null&&r1!=null&&r1<r0&&!g.isCheck())out.push(r1?`It cuts their king down from ${r0} squares to ${r1}`:'Their king has no square left, so watch for stalemate');
 if(!out.length)out.push(m.piece==='k'?'Moves the king and keeps the position under control':`Repositions the ${NAMES[m.piece]}`);return out.slice(0,3).join('. ')+'.'}
const keyFen=()=>{const q=new Chess(P.p.fen);q.move(uci(sans[0].u));return q.fen()};
voxdraw();
