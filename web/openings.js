/* ================= openings ================= */
/* The build puts this section into app.js. Three screens: the list (opick), the variation tree (ocourse), a lesson (orun). */
/* what each side wants: [White, Black] */
const AIMS={
"Queen's Gambit":['Put pressure on d5 with c4 and Nc3, so Black gives up the centre or defends it for a long time.','Hold d5 with e6 or c6, or take on c4 and use the time White needs to win the pawn back.'],
"Queen's Gambit Declined":['Keep the pressure on d5, develop with Bg5 or Bf4, then play for e4 or a minority attack with b4 and b5.','Stay solid with d5 and e6, castle early, then free the game with c5 or dxc4.'],
"Queen's Gambit Accepted":['Win the c4 pawn back and use the strong centre with e3 or e4.','Do not cling to the pawn. Develop, then hit the centre with c5 or e5.'],
"Slav Defense":['Use the space and develop quickly. In many lines you win back the c4 pawn with a4 and e3.','Hold d5 with c6 so the light bishop can still come out to f5 or g4.'],
"Semi-Slav Defense":['Aim for e4 and an open centre while the c8 bishop is shut in.','A very solid triangle on c6, d5 and e6. Break later with c5 or e5, or grab c4 and hold it with b5.'],
"Sicilian Defense":['Open the centre with d4, develop fast and attack before Black is ready.','Trade the c-pawn for the d-pawn, then use the half-open c-file and the extra centre pawn.'],
"Ruy Lopez":['Press on the knight that guards e5, castle, then build with c3 and d4.','Chase the bishop with a6 and b5, castle, and hold e5 firmly.'],
"Italian Game":['Aim at f7, castle, and prepare d4 with c3.','Develop with Bc5 or Nf6, castle, and look for the d5 break.'],
"French Defense":['Use the space, and often attack on the king side.','Hit the base of the pawn chain with c5, later f6. The light bishop is the piece to free.'],
"Caro-Kann Defense":['Take space with e5, or develop freely after the trade on e4.','Challenge e4 with d5 and get the light bishop out before playing e6.'],
"King's Gambit":['Pull the e5 pawn away, take the centre with d4 and attack on the f-file.','Take the pawn and give it back at a good moment, or hit back at once with d5.'],
"King's Gambit Accepted":['Win the centre and the f-file for one pawn. Fast development matters most.','Keep the extra pawn only while you can develop. Hitting back with d5 is a healthy plan.'],
"King's Gambit Declined":['Keep the tension and develop, with an eye on the f-file.','Develop with Bc5, which stops White from castling short easily, or strike with d5.'],
"King's Indian Defense":['Take the whole centre, then expand on the queen side with c5.','Castle, strike with e5 or c5, then attack the king side with f5.'],
"Nimzo-Indian Defense":['Use the bishop pair and the centre if Black takes on c3.','Pin the c3 knight to stop e4, and be ready to double White\'s pawns.'],
"Queen's Indian Defense":['Fight for e4 and gain space with d5 when it works.','Control e4 from a distance with the bishop on b7.'],
"Bogo-Indian Defense":['Develop calmly and enjoy a little more space.','Trade a piece early with the check on b4 and stay solid.'],
"Grünfeld Defense":['Build a big pawn centre and push it.','Let White have the centre, then attack it with c5 and the g7 bishop.'],
"English Opening":['Control d5 from the side with c4 and often g3 and Bg2.','Take your share of the centre with e5 or c5, or play Nf6 and d5.'],
"Dutch Defense":['Fianchetto with g3 and Bg2, and look for the e4 break.','Hold e4 with the f-pawn and attack on the king side.'],
"Benoni Defense":['Use the space, then break with e4 and e5.','Expand on the queen side with a6 and b5 and press down the e-file.'],
"Scotch Game":['Open the centre on move 3 and develop freely.','Hit the d4 knight or the e4 pawn at once to gain time.'],
"Vienna Game":['Guard e4 with the knight, then play f4 or a quiet Bc4.','Develop with Nf6 and be ready to answer f4 with d5.'],
"Scandinavian Defense":['Gain time by attacking the queen when she takes on d5.','Open the centre at once and get an easy, solid set-up.'],
"Pirc Defense":['Take the centre, develop and castle, with e5 or f4 ideas.','Develop first, then strike with e5 or c5.'],
"Modern Defense":['Take the centre and develop without rushing.','Put the bishop on g7 first and choose the centre break later.'],
"Alekhine Defense":['Accept the space that Black offers, without pushing too far.','Tempt the pawns forward, then attack them.'],
"Petrov's Defense":['Use the small lead in development.','Copy, trade in the centre, and stay solid.'],
"Philidor Defense":['Open the centre with d4 and develop faster.','Hold e5 with d6. Solid, but a little cramped.'],
"Four Knights Game":['Develop everything first, then open the centre with d4.','Keep the balance with healthy developing moves.'],
"Catalan Opening":['Aim the g2 bishop along the long diagonal at the queen side.','Take on c4 and make White work for it, or hold d5 firmly.'],
"London System":['The same safe set-up against almost everything: Bf4, e3, c3 and Nf3.','Challenge early with c5 and Qb6, or trade the f4 bishop.'],
"Réti Opening":['Attack the centre from the side with c4 and g3.','Take the centre and develop normally.'],
"Bishop's Opening":['Look at f7 first and keep f4 possible.','Play Nf6 and c6, preparing d5.'],
"Trompowsky Attack":['Bother the f6 knight at once and avoid long theory.','Hit the bishop with Ne4, or answer e6 or d5.'],
"Benko Gambit":['Take the pawn if you like, then develop carefully.','Give a pawn for lasting pressure on the a- and b-files.'],
"Bird Opening":['Control e5 with the f-pawn, like a Dutch with an extra move.','Develop, or offer e5 at once for quick play.'],
"Danish Gambit":['Give up to two pawns for two powerful bishops and fast development.','Take, then return a pawn with d5 to finish development.']};
const TOP=["Queen's Gambit","Sicilian Defense","Italian Game","Ruy Lopez","Caro-Kann Defense","French Defense","King's Indian Defense","London System","Scotch Game","Slav Defense","Vienna Game","English Opening","Nimzo-Indian Defense","Scandinavian Defense","King's Gambit","Dutch Defense"];
const SHORT={qg:"queens gambit",qgd:"queens gambit declined",qga:"queens gambit accepted",kid:"kings indian defense",kga:"kings gambit accepted",nid:"nimzo indian defense",qid:"queens indian defense",spanish:"ruy lopez",petroff:"petrovs defense",russian:"petrovs defense"};
document.head.insertAdjacentHTML('beforeend',`<style>.oscr{display:grid;gap:14px}.oscr h3{margin-top:4px}.doors{display:grid;gap:6px}.doors button{display:grid;grid-template-columns:78px minmax(0,1fr) auto;gap:11px;align-items:center;text-align:left;padding:7px 12px 7px 7px;line-height:1.3}.doors b{background:var(--lt);color:#262421;border-radius:5px;padding:7px 2px;text-align:center;font-size:15px;font-weight:800;white-space:nowrap}.doors small{color:var(--soft);font-weight:500;font-size:14px;white-space:nowrap}.doors button:hover{border-color:var(--go)}
.ocr{display:flex;flex-wrap:wrap;align-items:center;gap:2px;line-height:1.5;max-height:150px;overflow:auto}.ocr button{min-height:34px;padding:2px 7px;background:none;border-color:transparent}.ocr button.on{background:var(--lt);color:#262421}.ocr button:disabled{opacity:.45}.ocr .eng{font-style:italic;color:var(--soft)}.ocr span{color:var(--soft);font-size:14px;padding-left:5px}
.aims{display:grid;grid-template-columns:52px minmax(0,1fr);gap:6px 10px;font-size:15px;line-height:1.45}.aims b{color:var(--soft);font-weight:700}#ochips{display:flex;flex-wrap:wrap;gap:8px}#ochips button{min-height:40px;padding:6px 12px;font-size:15px}.obar{height:8px;border-radius:4px;background:var(--nav);overflow:hidden}.obar i{display:block;height:100%;background:var(--go);transition:width .25s}#osay span{white-space:pre-line}#v-openings .list{max-height:min(420px,52vh)}</style>`);
$('v-openings').innerHTML=`<p class="say" id="osay" aria-live="polite"></p>
<div id="opick" class="oscr"><label>Search any opening or variation<input id="osearch" type="search" placeholder="Try queens gambit, najdorf, london" autocomplete="off"></label><div id="ochips"></div><div class="list" id="olist"></div></div>
<div id="ocourse" class="oscr" hidden><div class="ocr" id="ocrumb"></div><div class="aims" id="oaims"></div><div class="seg" id="oside"><button data-s="w">Train as White</button><button data-s="b">Train as Black</button></div><button class="main" id="onext"></button><h3 id="odh"></h3><div class="doors" id="odoors"></div><h3 id="olh"></h3><div class="list" id="olessons"></div><button id="oall">All openings</button></div>
<div id="orun" class="oscr" hidden><div class="obar"><i id="obar"></i></div><div class="row" id="oalt" hidden><button class="main" id="ogo">Open that line</button><button id="ostay">Stay in this lesson</button></div><div class="row" id="oend" hidden><button class="main" id="onl">Next lesson</button><button id="oagain">Practise again</button><button id="ocoach">Play on against the coach</button></div><div class="ocr" id="omoves"></div><div class="row" id="octl"><button id="oback">Back a move</button><button id="ohint">Show the move</button><button id="oskip">Test me now</button></div><h3 id="obh"></h3><div class="doors" id="obr"></div><button id="ostop">Leave this lesson</button></div>`;

/* ---------- the tree of all named lines ---------- */
let T=null,O=null,CO=null;
const GAP=[1,3,7,16,35],parse=m=>{const a=[];for(const x of m.match(/\{[^}]*\}|\S+/g))x[0]==='{'?a.at(-1).note=x.slice(1,-1):a.push({san:x});return a};
const plain=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/defence/g,'defense').replace(/[^a-z0-9 ]+/g,' ').replace(/(\w) s\b/g,'$1s').replace(/\s+/g,' ').trim();
const fam=n=>n.split(':')[0].replace(/, with .*/,''),tail=n=>n.includes(': ')?n.slice(n.indexOf(': ')+2):n;
const hash=s=>{let h=5381;for(const c of s)h=(h*33^c.charCodeAt(0))>>>0;return h.toString(36)};
const NOTE={};for(const l of LINES){let p=l.s+' ';for(const m of parse(l.m)){p+=m.san+' ';if(m.note)NOTE[p]??=m.note}}
async function tree(){if(T)return T;const{list}=await openings(),root={kids:new Map(),n:0,ply:0,path:''},F=new Map();
 for(const o of list){const ms=o.mv.split(' ');let x=root;x.n++;for(const s of ms){let y=x.kids.get(s);if(!y){y={san:s,up:x,kids:new Map(),n:0,ply:x.ply+1,path:x.path?x.path+' '+s:s};x.kids.set(s,y)}y.n++;x=y}if(!x.name){x.name=o.name;x.eco=o.eco}const f=fam(o.name);let e=F.get(f);if(!e)F.set(f,e={name:f,key:plain(f),n:0,root:null});e.n++;if(o.name===f&&(!e.root||x.ply<e.root.ply))e.root=x;e.any=!e.any||x.ply<e.any.ply?x:e.any}
 /* start a family where most of its own lines begin */
 const size=(x,f)=>under(x).filter(y=>fam(y.name)===f).length;for(const e of F.values()){e.root??=e.any;if(e.n>9&&size(e.root,e.name)<e.n/3){let best=size(e.root,e.name);for(const y of under(root))if(fam(y.name)===e.name){const c=size(y,e.name);if(c>best){best=c;e.root=y}}}}return T={root,F,list}}
const walk=(sans,strict)=>{let x=T.root;for(const s of sans){const y=x.kids.get(s);if(!y)return strict?null:x;x=y}return x};
const called=x=>{while(x&&!x.name)x=x.up;return x?.name||''};
const ranked=x=>[...x.kids.values()].sort((a,b)=>b.n-a.n||a.ply-b.ply);
/* what a move leads to: its own name, or the names below it */
function opens(x){if(x.name)return x.name;let y=x;while(!y.name&&y.kids.size===1)y=ranked(y)[0];if(y.name)return y.name;const c=new Map();for(const k of under(y))c.set(fam(k.name),(c.get(fam(k.name))||0)+1);const f=[...c].sort((a,b)=>b[1]-a[1]).map(a=>a[0]);return f.length===1?f[0]+', several lines':f.slice(0,2).join(' or ')+(f.length>2?', and others':'')}
function under(x,out=[]){if(x.name)out.push(x);for(const k of ranked(x))under(k,out);return out}
const idOf=(x,s)=>'v:'+s+':'+hash(x.path),due=id=>{const o=S.op[id];return o&&o.due<=today()};
const status=id=>{const o=S.op[id];return o?(due(id)?'<span class="up">Due today</span>':'Learned, next on '+esc(o.due)):'New'};
const numbered=(k,san)=>(k%2?(k+1)/2+'\u2026':k/2+1+'.')+' '+san;
const plural=(n,w)=>n+' '+w+(n===1?'':'s');

/* ---------- why a move is played, from facts on the board ---------- */
function reason(fen,san,took,side,path){const g=new Chess(fen),me=g.turn(),own=NOTE[me+' '+path+' '];if(own&&(me===side||!/\b(you|your|do not)\b/i.test(own)))return own;const op=me==='w'?'b':'w',V={p:1,n:3,b:3,r:5,q:9,k:99};
 const before=s=>g.attackers(s,op).length>0&&(!g.attackers(s,me).length||Math.min(...g.attackers(s,op).map(a=>V[g.get(a).type]))<V[g.get(s).type]);
 const weak=g.board().flat().filter(p=>p&&p.color===me&&p.type!=='k'&&before(p.square)).map(p=>p.square),m=g.move(san),out=[],pc=NAMES[m.piece];if(g.isCheckmate())return'Checkmate.';
 if(/[kq]/.test(m.flags))out.push('Castles: the king is safer and the rook joins the game');
 if(m.captured)out.push(took===m.to?'Takes back on '+m.to:`Takes the ${NAMES[m.captured]} on ${m.to}`);
 if(g.isCheck())out.push('Gives check');
 if(weak.includes(m.from)&&!g.attackers(m.to,op).length&&!m.captured)out.push(`Moves the ${pc} away from the attack`);
 else{const held=weak.filter(s=>s!==m.from&&g.get(s)?.color===me&&(g.attackers(s,me).includes(m.to)||!g.attackers(s,op).length));if(held.length)out.push(`Protects the ${NAMES[g.get(held[0]).type]} on ${held[0]}`);else{const more=g.board().flat().find(p=>p&&p.type==='p'&&p.color===me&&p.square!==m.to&&/[c-f][45]/.test(p.square)&&g.attackers(p.square,op).length&&g.attackers(p.square,me).includes(m.to));if(more&&m.piece!=='k'&&m.piece!=='q')out.push(`Backs up the ${more.square} pawn`)}}
 const hit=g.board().flat().filter(p=>p&&p.color===op&&p.type!=='k'&&g.attackers(p.square,me).includes(m.to)).sort((a,b)=>V[b.type]-V[a.type]);
 const real=hit.filter(p=>V[p.type]>V[m.piece]||p.type!=='p'&&!g.attackers(p.square,op).length||p.type==='p'&&/[cdef][3-6]/.test(p.square)&&(m.piece!=='q'&&m.piece!=='k'));if(real.length&&!g.isCheck())out.push(V[real[0].type]>V[m.piece]||real[0].type!=='p'?`Attacks the ${NAMES[real[0].type]} on ${real[0].square}`:`Puts pressure on the ${real[0].square} pawn`);
 if('bq'.includes(m.piece)){const pin=pinned(g,m.to,op);if(pin)out.push(`Pins the ${NAMES[g.get(pin).type]} on ${pin}`)}
 if(m.piece==='p'){if(/[de][45]/.test(m.to)&&!m.captured)out.push('Takes space in the centre');if(/[bg][36]/.test(m.to)&&g.get(m.to[0]+(me==='w'?'2':'7'))==null&&g.get((m.to[0]==='g'?'f':'c')+(me==='w'?'1':'8'))?.type==='b')out.push(`Makes room for the bishop on ${m.to[0]}${me==='w'?2:7}`);
  else if(/[de]/.test(m.from[0])&&g.get((m.from[0]==='e'?'f':'c')+(me==='w'?'1':'8'))?.type==='b'&&out.length<2)out.push('Opens a path for a bishop');
  if(m.to==='c'+(me==='w'?3:6)&&!out.some(x=>x.startsWith('Backs')))out.push('Supports a pawn on d'+(me==='w'?4:5));if(/^[ah][36]$/.test(m.to)&&!g.get((m.to[0]==='a'?'b':'g')+(me==='w'?4:5)))out.push(`Keeps ${me==='w'?'Black':'White'}'s pieces off ${m.to[0]==='a'?'b':'g'}${me==='w'?4:5}`)}
 if('nb'.includes(m.piece)&&m.from[1]===(me==='w'?'1':'8')&&out.length<2)out.push(m.piece==='b'&&/[bg][27]/.test(m.to)?'Puts the bishop on the long diagonal':`Develops the ${pc}`);
 if(m.piece==='r'&&!out.length&&!g.board().flat().some(p=>p&&p.type==='p'&&p.color===me&&p.square[0]===m.to[0]))out.push('Puts the rook on an open file');
 if(!out.length&&m.piece==='p'&&/[cf][45]/.test(m.to))out.push(`Fights for the ${(m.to[0]==='c'?'d':'e')+(me==='w'?5:4)} square from the side`);if(!out.length)out.push(m.piece==='p'?`Gains space on the ${m.to<'d'?'queen':m.to>'e'?'king':'centre'} side`.replace('centre side','centre'):`Finds a better square for the ${pc}`);
 return out.slice(0,2).join('. ')+'.'}
/* an enemy piece that shields its king from the bishop or queen on s */
function pinned(g,s,op){const bs=g.board(),at=(x,y)=>x>=0&&y>=0&&x<8&&y<8?bs[y][x]:undefined,x0=s.charCodeAt(0)-97,y0=8-s[1],t=g.get(s).type;for(const[a,b]of[[1,1],[1,-1],[-1,1],[-1,-1],...(t==='q'?[[1,0],[-1,0],[0,1],[0,-1]]:[])]){let x=x0+a,y=y0+b,p;while(at(x,y)===null){x+=a;y+=b}p=at(x,y);if(!p||p.color!==op||p.type==='k'||p.type==='p')continue;x+=a;y+=b;while(at(x,y)===null){x+=a;y+=b}const q=at(x,y);if(q&&q.color===op&&q.type==='k')return p.square}return null}

/* ---------- screen 1: search ---------- */
const oscreen=id=>{for(const x of['opick','ocourse','orun'])$(x).hidden=x!==id;if(innerWidth<=680)scrollTo(0,0)};
async function ohome(){O=CO=null;tok++;stopAll();B.set(new Chess().fen(),false);B.onSquare=null;oscreen('opick');const n=Object.keys(S.op).filter(due).length;say('osay',n?plural(n,'line')+' to repeat today':'Openings','Search an opening to see every variation, which move leads to it, and a lesson for each one.');await olist()}
async function olist(){const raw=$('osearch').value,k=plain(raw),q=SHORT[k]||k,t=tok;$('ochips').innerHTML='';
 try{await tree()}catch{$('olist').innerHTML='<p class="soft">The opening list did not load. Check your connection and open this page again.</p>';return}
 if(t!==tok||$('osearch').value!==raw)return;
 if(q.length<2){$('ochips').innerHTML=TOP.filter(n=>T.F.has(n)).map(n=>`<button data-f="${esc(n)}">${esc(n)}</button>`).join('');
  const dueNow=[];for(const x of under(T.root))for(const s of'wb')if(due(idOf(x,s)))dueNow.push([x,s]);
  $('olist').innerHTML=(dueNow.length?'<h3>Repeat today</h3>'+dueNow.map(([x,s])=>`<button data-p="${esc(x.path)}" data-s="${s}">${esc(x.name)}<small>As ${s==='w'?'White':'Black'}. ${status(idOf(x,s))}</small></button>`).join(''):'')+'<h3>Good first lines and traps</h3>'+[...LINES].sort((a,b)=>due(b.id)-due(a.id)).map(l=>`<button data-id="${l.id}">${esc(l.n)}<small>${l.s==='w'?'White':'Black'}, ${esc(l.vs)}. ${status(l.id)}</small></button>`).join('');return}
 const w=q.split(' '),has=s=>w.every(x=>s.includes(x)),F=[...T.F.values()].filter(f=>has(f.key)).sort((a,b)=>(b.key===q)-(a.key===q)||b.key.startsWith(q)-a.key.startsWith(q)||b.n-a.n).slice(0,10),hits=under(T.root).filter(x=>has(plain(x.name))&&!F.some(f=>f.name===fam(x.name))),whole=hits.filter(x=>plain(x.name).includes(q)),L=(whole.length||F.length?whole:hits).slice(0,60);
 $('olist').innerHTML=(F.length?'<h3>Openings</h3>'+F.map(f=>`<button data-f="${esc(f.name)}">${esc(f.name)}<small>${plural(f.root.n,'named line')} from here. ${esc(f.root.path.split(' ').map((s,i)=>i%2?s:numbered(i,s)).join(' '))}</small></button>`).join(''):'')+(L.length?'<h3>Variations</h3>'+L.map(x=>`<button data-c="${esc(x.path)}">${esc(x.name)}<small>${esc(x.path.split(' ').map((s,i)=>i%2?s:numbered(i,s)).join(' '))}</small></button>`).join(''):'')||'<p class="soft">No opening by that name. Try one word of it.</p>'}
$('osearch').oninput=olist;
const sideFor=n=>/Defense|Declined|Accepted|Countergambit|Indian(?!.*Attack)|Benoni|Dutch/.test(n)?'b':'w';
$('ochips').onclick=$('olist').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.f){const f=T.F.get(d.f);return course(f.root,d.f==="Queen's Gambit"?'w':sideFor(d.f))}if(d.c){const x=walk(d.c.split(' '));return course(x,sideFor(x.name))}
 if(d.p){const x=walk(d.p.split(' '));CO={x,side:d.s,home:x};return lesson(x,d.s,'test')}
 const l=LINES.find(x=>x.id===d.id);CO=null;starter(l,S.op[l.id]?'test':'learn')};

/* ---------- screen 2: which move opens which line ---------- */
function course(x,side){tok++;stopAll();O=null;CO={x,side:side||CO?.side||'w',home:x,more:false};oscreen('ocourse');cdraw(true)}
function toNode(x,flip){const g=new Chess();let m;for(const s of x.path.split(' ').filter(Boolean))m=g.move(s);B.set(g.fen(),flip,m?[m.from,m.to]:[]);return g}
function cdraw(fresh){const{x,side}=CO,g=toNode(x,side==='b'),name=called(x)||'Starting position',kids=ranked(x),who=g.turn()==='w'?'White':'Black';B.on=true;B.onSquare=null;B.onMove=cmove;
 const h=x.path.split(' ').filter(Boolean),pre=x.up&&h.slice(0,-1);let why2='';if(pre){const c=new Chess();let k;for(const s of pre)k=c.move(s);why2=(c.turn()==='w'?'White':'Black')+' played '+x.san+'. '+reason(c.fen(),x.san,k?.captured&&k.to,'-',x.path)}
 say('osay',name,why2);$('ocrumb').innerHTML='<button data-k="0">Start</button>'+h.map((s,i)=>`<button data-k="${i+1}" class="${i===h.length-1?'on':''}">${i%2?'':i/2+1+'. '}${esc(s)}</button>`).join('');
 const a=AIMS[fam(name)];$('oaims').hidden=!a;if(a)$('oaims').innerHTML=`<b>White</b><span>${esc(a[0])}</span><b>Black</b><span>${esc(a[1])}</span>`;press('#oside','s',side);
 $('odh').textContent=kids.length?`${who} to move. What each move opens`:'End of the named theory';const cut=CO.more?99:7;
 $('odoors').innerHTML=kids.slice(0,cut).map(k=>`<button data-m="${esc(k.san)}"><b>${esc(numbered(x.ply,k.san).replace(/ /,k.ply%2?' ':''))}</b><span>${esc(opens(k))}</span><small>${plural(k.n,'line')}</small></button>`).join('')+(kids.length>cut?`<button data-more="1" style="display:block;text-align:center">Show ${kids.length-cut} more moves</button>`:'')||'<p class="soft">Start the lesson: Stockfish carries the line on from here.</p>';
 B.arrows=kids.slice(0,4).map((k,i)=>{const m=new Chess(g.fen()).move(k.san);return[m.from,m.to,i?COL[0]:'#81b64c']}).reverse();B.draw();
 const L=under(x),done=L.filter(y=>S.op[idOf(y,side)]).length,nx=L.find(y=>!S.op[idOf(y,side)])||L.find(y=>due(idOf(y,side)))||L[0];CO.next=nx;$('onext').hidden=!nx;if(nx)$('onext').textContent=(done?'Next lesson: ':'Start lesson: ')+tail(nx.name);
 $('olh').textContent=L.length?`${plural(L.length,'lesson')} from here, ${done} learned`:'';const f=fam(name);$('olessons').innerHTML=L.slice(0,150).map((y,i)=>`<button data-p="${esc(y.path)}">${i+1}. ${esc(fam(y.name)===f?tail(y.name):y.name)}<small>${esc(y.path.split(' ').slice(x.ply).map((s,j)=>{const q=x.ply+j;return q%2&&j?s:numbered(q,s)}).join(' ')||'The main position')}. ${status(idOf(y,side))}</small></button>`).join('')+(L.length>150?`<p class="soft">Showing 150. Pick a move above to narrow the list.</p>`:'');if(fresh)$('olessons').scrollTop=0}
const cgo=x=>{CO.x=x;CO.more=false;tok++;stopAll();cdraw(true);if(innerWidth<=680)scrollTo(0,0)};
$('odoors').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.more){CO.more=true;return cdraw()}beep('move');cgo(CO.x.kids.get(b.dataset.m))};
/* point at a door and its arrow shows on the board */
$('odoors').onpointerover=e=>{const b=e.target.closest('[data-m]');if(!b||e.pointerType==='touch'||!CO)return;const m=new Chess(B.g.fen()).move(b.dataset.m);B.arrows=[[m.from,m.to,'#81b64c']];B.draw()};
$('ocrumb').onclick=e=>{const b=e.target.closest('button');if(b)cgo(walk(CO.x.path.split(' ').slice(0,+b.dataset.k)))};
$('oside').onclick=e=>{const s=e.target.dataset.s;if(s){CO.side=s;cdraw()}};$('oall').onclick=ohome;
$('olessons').onclick=e=>{const b=e.target.closest('[data-p]');if(b){const x=walk(b.dataset.p.split(' '));lesson(x,CO.side,S.op[idOf(x,CO.side)]?'test':'learn')}};
$('onext').onclick=()=>lesson(CO.next,CO.side,S.op[idOf(CO.next,CO.side)]?'test':'learn');
async function cmove(mv,slide){const fen=B.g.fen(),m=B.play(mv,slide),y=CO.x.kids.get(m.san);B.on=false;if(y)return later(180,()=>cgo(y));const t=tok;say('osay',m.san+' has no name in the books','Asking Stockfish what it thinks.');
 const c=await verdict(fen,key(m));if(t!==tok)return;say('osay',m.san+': no named line starts here',c||'Pick one of the moves below.');later(3200,()=>cdraw())}
/* a sentence from the engine about a move that is not in the line */
async function verdict(fen,u){try{const l=await think(fen,{multi:3,depth:16,ms:700});if(!l?.length)return'';const c=await cost(fen,u,l);if(!c)return'';const best=sanLine(fen,l[0].pv,1).replace(/^\d+\S*\s/,'');return c.d<5?`Stockfish says it is playable. Its first choice is ${best}.`:`${judge(c.d)[0]}. ${c.reply?punish(c.after,c.reply,c.took):`Stockfish prefers ${best}.`}`}catch{return''}}

/* ---------- screen 3: a lesson, first with help and then from memory ---------- */
function lesson(x,side,ph){run({id:idOf(x,side),n:x.name,s:side,book:x.path.split(' '),x,ext:S.op[idOf(x,side)]?.ext},ph)}
function starter(l,ph){run({id:l.id,n:l.n,s:l.s,idea:l.idea,book:parse(l.m).map(m=>m.san),ext:''},ph)}
function run(l,ph){tok++;stopAll();if(l.ext!==undefined&&!l.mv)l.mv=[...l.book,...(l.ext?l.ext.split(' '):[])];l.mv??=[...l.book];O={l,ph,i:0,err:0,full:l.ext!==undefined};oscreen('orun');$('oend').hidden=$('oalt').hidden=true;$('octl').hidden=false;$('oskip').hidden=ph==='test';$('oback').hidden=ph==='test';B.set(new Chess().fen(),l.s==='b');B.onSquare=null;B.onMove=omove;O.pre='';
 const a=AIMS[fam(l.n)];say('osay',ph==='learn'?l.n:'From memory: '+l.n,ph==='learn'?l.idea||(a?'Your plan: '+a[l.s==='w'?0:1]:'Follow the arrows and read why each move is played.'):'Find each move yourself.');strip();if(!O.full)extend();later(ph==='learn'?1500:700,ostep)}
/* most named lines are short, so Stockfish carries them to about move 10 */
async function extend(){const o=O,t=tok,l=o.l,g=new Chess();try{for(const s of l.book)g.move(s);const goal=Math.min(30,Math.max(20,l.book.length+4));while(g.history().length<goal&&!g.isGameOver()){const r=await think(g.fen(),{multi:1,depth:16,ms:320});if(t!==tok||O!==o||!r?.length)return;for(const u of r[0].pv.slice(0,r[0].d>11?2:1))l.mv.push(g.move(uci(u)).san);strip()}l.ext=l.mv.slice(l.book.length).join(' ')}catch{l.ext=''}if(O===o&&t===tok){o.full=true;if(o.wait)ostep()}}
function strip(){if(!O)return;const{l,i,ph}=O,n=ph==='test'?i:l.mv.length;$('omoves').innerHTML=l.mv.slice(0,n).map((s,k)=>`${k===l.book.length&&l.id[1]===':'?'<span>Stockfish carries on:</span> ':''}<button data-k="${k+1}" ${ph==='test'||k>=i?'disabled':''} class="${k===i-1?'on':''}${k>=l.book.length?' eng':''}">${k%2?'':k/2+1+'. '}${esc(s)}</button>`).join('');$('obar').style.width=Math.min(100,i/Math.max(l.mv.length,1)*100)+'%';const on=$('omoves').querySelector('.on');if(on)$('omoves').scrollTop=on.offsetTop-$('omoves').offsetTop-50}
/* other named moves at the last two decisions */
function branches(){const{l,i,ph}=O,at=T&&walk(l.mv.slice(0,i),true),up=at?.up,out=[];if(ph==='learn'&&T){const here=at||null,prev=i&&(at?up:walk(l.mv.slice(0,i-1),true));if(prev)for(const k of ranked(prev))if(k.san!==l.mv[i-1])out.push([k,prev.ply%2?'Black':'White']);if(here)for(const k of ranked(here))if(k.san!==l.mv[i])out.push([k,here.ply%2?'Black':'White'])}
 $('obh').textContent=out.length?'Other moves here, and what they open':'';$('obr').innerHTML=out.sort((a,b)=>b[0].n-a[0].n).slice(0,5).map(([k])=>`<button data-p="${esc(k.path)}"><b>${esc(numbered(k.ply-1,k.san).replace(/ /,k.ply%2?' ':''))}</b><span>${esc(opens(k))}</span><small>${plural(k.n,'line')}</small></button>`).join('')}
$('obr').onclick=e=>{const b=e.target.closest('button');if(b)course(walk(b.dataset.p.split(' ')),O.l.s)};
const pathTo=k=>O.l.mv.slice(0,k).join(' '),lastTook=()=>{const h=B.g.history({verbose:true}).at(-1);return h?.captured&&h.to};
function ostep(){const{l,i,ph}=O;O.wait=false;strip();if(i>=l.mv.length||(i===l.mv.length-1&&B.g.turn()!==l.s)){if(!O.full){O.wait=true;return say('osay','One moment','Stockfish is adding the next moves.')}return odone()}
 if(B.g.turn()===l.s){B.on=true;if(ph==='learn'){oarrow();branches();const y=l.s==='w'?'White':'Black';say('osay','Your move: '+l.mv[i],(O.pre?O.pre+'\n':'')+(i>=l.book.length&&i<l.book.length+2&&l.id[1]===':'?'The named line ends here. Stockfish picks the moves from now on. ':'')+reason(B.g.fen(),l.mv[i],lastTook(),l.s,pathTo(i+1)))}else say('osay','Your move',O.pre||'What did you learn here?')}
 else{B.on=false;later(ph==='learn'?650:450,()=>{const fen=B.g.fen(),tk=lastTook(),s=l.mv[O.i],w=reason(fen,s,tk,l.s,pathTo(O.i+1)),y=l.s==='w'?'Black':'White';B.play(s);O.i++;O.pre=ph==='learn'?`${y} played ${s}. ${w}`:`${y} played ${s}.`;ostep()})}}
function oarrow(){const m=new Chess(B.g.fen()).move(O.l.mv[O.i]);B.arrows=[[m.from,m.to,'#81b64c']];B.draw()}
async function omove(mv,slide){const want=O.l.mv[O.i],fen=B.g.fen(),m=B.play(mv,slide);B.on=false;if(m.san===want){O.i++;O.pre='';strip();return later(O.ph==='learn'?200:120,ostep)}
 const x=T&&walk([...O.l.mv.slice(0,O.i),m.san],true);if(x){O.alt=x;$('oalt').hidden=false;$('octl').hidden=true;$('ogo').textContent='Open '+m.san;return say('osay',m.san+' is a real move too',`It opens: ${opens(x)}. This lesson plays ${want}.`)}
 O.err++;B.marks[m.to]='bad';B.draw();beep('bad');const t=tok;say('osay',m.san+' leaves the line','Checking it with Stockfish.');const v=await verdict(fen,key(m));if(t!==tok)return;say('osay',m.san+' leaves the line',(v?v+'\n':'')+'This lesson plays '+want+'.');later(v?2600:1200,()=>{B.undo();B.on=true;oarrow()})}
$('ogo').onclick=()=>course(O.alt,O.l.s);$('ostay').onclick=()=>{$('oalt').hidden=true;$('octl').hidden=false;B.undo();O.pre='';ostep()};
$('ohint').onclick=()=>{if(!O||!B.on)return;if(O.ph==='test')O.err++;oarrow();say('osay','Play '+O.l.mv[O.i],reason(B.g.fen(),O.l.mv[O.i],lastTook(),O.l.s,pathTo(O.i+1)))};
$('oskip').onclick=()=>again('test');
/* start the same line again without losing what the engine has already added */
function again(ph){const l=O.l;if(!O.full){l.mv.length=l.book.length;delete l.ext}run(l,ph)}
function rewind(k){tok++;if(!O.full){stopAll();O.l.mv.length=O.l.book.length}const g=new Chess();let m;for(const s of O.l.mv.slice(0,k))m=g.move(s);B.set(g.fen(),undefined,m?[m.from,m.to]:[]);B.g=g;B.onMove=omove;O.i=k;O.pre='';if(!O.full)extend();ostep()}
$('oback').onclick=()=>{if(!O||O.i<1)return;let k=O.i-1;while(k>0&&(k%2===0)!==(O.l.s==='w'))k--;$('oalt').hidden=true;rewind(k)};
$('omoves').onclick=e=>{const b=e.target.closest('button');if(!b||O.ph!=='learn'||!$('oend').hidden)return;let k=+b.dataset.k;if((k%2===0)!==(O.l.s==='w'))k--;rewind(Math.max(0,k))};
function odone(){B.on=false;beep('good');$('obr').innerHTML=$('obh').textContent='';if(O.ph==='learn'){say('osay','Now from memory','Same line, no arrows.');return later(1600,()=>run(O.l,'test'))}
 const l=O.l,id=l.id,o=S.op[id]||{lv:0};if(!O.err)o.lv=Math.min(GAP.length,o.lv+1);else o.lv=Math.max(0,o.lv-1);const d=new Date();d.setDate(d.getDate()+GAP[Math.max(0,o.lv-1)]);o.due=today(d);if(l.x)o.ext=l.ext||'';S.op[id]=o;tick('op');save();$('oend').hidden=false;$('octl').hidden=true;$('onl').hidden=!l.x;
 const a=AIMS[fam(l.n)],head=O.err?`Finished with ${plural(O.err,'slip')}`:'Perfect recall',plan=l.idea||(a?'From here: '+a[l.s==='w'?0:1]:''),back=`It comes back on ${o.due}.`;say('osay',head,plan+'\n'+back);const t=tok,fen=B.g.fen();if(!B.g.isGameOver())think(fen,{multi:1,depth:18,ms:1200}).then(r=>{if(t!==tok||!r?.length)return;const w=(fen.split(' ')[1]==='w'?1:-1)*r[0].cp,p=Math.abs(w)<35?'about equal':(Math.abs(w)<100?'slightly better for ':Math.abs(w)<250?'clearly better for ':'winning for ')+(w>0?'White':'Black');say('osay',head,`${plan}\nStockfish: ${show(r[0],fen.split(' ')[1])}, ${p}. ${back}`)}).catch(()=>{})}
$('oagain').onclick=()=>run(O.l,'test');$('ostop').onclick=()=>CO?course(CO.home&&CO.x||O.l.x,O.l.s):ohome();
$('onl').onclick=()=>{const l=O.l,base=CO?.x&&under(CO.x).includes(l.x)?CO.x:l.x.up,L=under(base),nx=L.slice(L.indexOf(l.x)+1).find(y=>!S.op[idOf(y,l.s)])||L.find(y=>!S.op[idOf(y,l.s)]);if(nx)lesson(nx,l.s,'learn');else course(base,l.s)};
/* carry the position over to the coach; an unfinished game is only replaced on a second press */
$('ocoach').onclick=e=>{const b=e.target;if(S.game?.pgn&&b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Replace your unfinished game?';setTimeout(()=>{b.dataset.sure='';b.textContent='Play on against the coach'},4000);return}b.dataset.sure='';b.textContent='Play on against the coach';const g=new Chess();for(const s of O.l.mv.slice(0,O.i))g.move(s);S.game={pgn:g.pgn(),side:O.l.s,clk:newClock(S.tc)};save();location.hash='play'};
