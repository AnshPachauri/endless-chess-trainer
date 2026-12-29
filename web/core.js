import {Chess} from './chess.js';
export {Chess};
export const $=i=>document.getElementById(i),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),any=a=>a[Math.floor(Math.random()*a.length)];
export const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
export const uci=u=>({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});
export const today=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
export const NAMES={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'},VAL={p:1,n:3,b:3,r:5,q:9,k:99};
const still=matchMedia('(prefers-reduced-motion:reduce)');

/* ---------- saved state ---------- */
const KEY='endless-chess-v1';
const blank=()=>({ep:0,n:0,r:700,rn:0,ok:0,sk:0,best:0,seen:[],miss:[],hist:[700],th:{},mode:'rated',lvl:0,lo:600,hi:900,theme:'',auto:false,
 days:{},mins:30,rush:{},vis:{},op:{},end:{},mine:[],games:[],log:[],goal:1000,skin:'green',sound:true,name:'',bot:1,coach:'guess',game:null});
export let S=blank();
try{const v=JSON.parse(localStorage.getItem(KEY));if(v&&Array.isArray(v.seen))S={...S,...v}}catch{}
let ref=null,busy=false,again=false,timer,note='Progress is kept in this browser.';
export const syncNote=()=>note;
function local(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}}
export function save(){S.n++;local();clearTimeout(timer);timer=setTimeout(push,900)}
async function push(){if(!ref)return;if(busy){again=true;return}busy=true;
 try{await ref.set(JSON.parse(JSON.stringify(S)));note='Progress is saved to your account.'}catch{note='Could not save to your account just now. Progress is kept in this browser.'}
 busy=false;if(again){again=false;push()}}
export async function connect(changed){try{
 const[db,user]=await Promise.all([window.claude?.use?.('db'),window.claude?.use?.('user')]);const id=await user?.id?.();if(!db||!id)throw 0;
 const d=db.doc('data/users/'+id+'/chess'),s=await d.get(),v=s.exists?s.data():null;if(!v&&s.metadata?.fromCache)throw 0;
 const newer=v&&((v.ep||0)>S.ep||((v.ep||0)===S.ep&&v.n>S.n));
 if(newer){S={...blank(),...JSON.parse(JSON.stringify(v))};local()}
 ref=d;note='Progress is saved to your account.';if(!newer&&S.n&&(!v||S.n>v.n))push();changed(newer)
}catch{changed(false)}}
export function wipe(){S={...blank(),ep:Date.now()};save()}
/* one tally per day: puz, rush, miss, op, end, vis, game, rev */
export function tick(k,c=1){const d=today(),o=S.days[d]??={};o[k]=(o[k]||0)+c;const ks=Object.keys(S.days).sort();while(ks.length>120)delete S.days[ks.shift()]}
export function dayStreak(){let n=0;const d=new Date();if(!S.days[today(d)])d.setDate(d.getDate()-1);while(S.days[today(d)]){n++;d.setDate(d.getDate()-1)}return n}

/* ---------- sound ---------- */
let ac;export function beep(kind){if(!S.sound)return;try{ac??=new AudioContext();if(ac.state==='suspended')ac.resume();
 const seq={move:[[190,.05]],take:[[130,.07]],good:[[520,.08],[780,.12]],bad:[[160,.18]]}[kind];let t=ac.currentTime;
 for(const[f,l]of seq){const o=ac.createOscillator(),g=ac.createGain();o.type=kind==='good'?'sine':'triangle';o.frequency.value=f;g.gain.setValueAtTime(.16,t);g.gain.exponentialRampToValueAtTime(.001,t+l);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+l);t+=l*.8}}catch{}}

/* ---------- puzzles by rating band ---------- */
const BANDS=[400,600,800,1000,1200,1400,1600,1800,2000,2200,2400,2600,2800],cache={};
function band(b){return cache[b]??=fetch('puzzles/'+b+'.csv').then(r=>{if(!r.ok)throw Error(r.status);return r.text()}).then(t=>t.trim().split('\n').slice(1).map(l=>{const[id,fen,mv,r,tg]=l.split(',');return{id,fen,mv:mv.split(' '),r:+r,tg:tg?tg.split(' '):[]}})).catch(e=>{delete cache[b];throw e})}
export async function pool(lo,hi){const bs=BANDS.filter(b=>b<=hi&&(b===2800?3300:b+199)>=lo);return(await Promise.all(bs.map(band))).flat().filter(p=>p.r>=lo&&p.r<=hi)}
export async function byId(id,r){return(await band(clamp(Math.floor(r/200)*200,400,2800))).find(p=>p.id===id)}
export function markMiss(p,ok){S.seen.push(p.id);if(S.seen.length>8000)S.seen.splice(0,S.seen.length-8000);S.miss=S.miss.filter(x=>x[0]!==p.id);if(!ok){S.miss.push([p.id,p.r]);S.miss=S.miss.slice(-300)}
 const ks=new Set(p.tg.map(t=>t[0]));if(!p.tg.some(t=>'mf'.includes(t[0])))ks.add('o');for(const k of ks){const v=S.th[k]||[0,0];S.th[k]=[v[0]+(ok?1:0),v[1]+1]}}

/* ---------- the board ---------- */
export class Board{
 constructor(el){this.el=el;this.g=new Chess();this.flip=false;this.sel=null;this.marks={};this.last=[];this.arrows=[];this.on=false;this.cursor='e2';this.kb=false;this.drag=null;this.slid=false;this.onMove=()=>{};this.onSquare=null;this.blind=false;
  el.addEventListener('pointerdown',e=>this.dn(e));el.addEventListener('pointermove',e=>this.mv(e));el.addEventListener('pointerup',e=>this.up(e));el.addEventListener('pointercancel',()=>{this.drag=null;this.draw()});el.addEventListener('keydown',e=>this.key(e))}
 xy(s){const x=s.charCodeAt(0)-97,y=8-s[1];return this.flip?[7-x,7-y]:[x,y]}
 sq(x,y){if(this.flip){x=7-x;y=7-y}return x<0||y<0||x>7||y>7?null:String.fromCharCode(97+x)+(8-y)}
 at(s){const[x,y]=this.xy(s);return`translate(${x*100}%,${y*100}%)`}
 set(fen,flip,last=[]){this.g=new Chess(fen);if(flip!==undefined)this.flip=flip;this.last=last;this.sel=null;this.marks={};this.arrows=[];this.on=false;this.draw()}
 draw(slides=[]){const E=this.el,els=this.els={};E.textContent='';
  const put=(s,c)=>{const d=document.createElement('div');d.className=c;d.style.transform=this.at(s);E.append(d);return d};
  this.last.forEach(s=>put(s,'last'));if(this.sel)put(this.sel,'sel');for(const s in this.marks)put(s,this.marks[s]);
  if(!this.blind)for(let i=0;i<8;i++)for(const rank of[1,0]){const d=document.createElement('div');d.className='co '+((rank?i%2:(i+1)%2)?'ond':'onl');d.textContent=rank?(this.flip?i+1:8-i):String.fromCharCode(97+(this.flip?7-i:i));d.style.cssText=rank?`left:.8%;top:${i*12.5+.8}%`:`left:auto;right:${(7-i)*12.5+.6}%;top:auto;bottom:1px`;E.append(d)}
  for(const r of this.g.board())for(const p of r)if(p)els[p.square]=put(p.square,'pc '+p.color+p.type);
  if(this.sel)for(const m of this.g.moves({square:this.sel,verbose:true}))put(m.to,'dot'+(m.captured?' cap':''));
  if(this.kb)put(this.cursor,'cur');
  if(this.arrows.length){const c=s=>this.xy(s).map(v=>v*12.5+6.25),v=document.createElementNS('http://www.w3.org/2000/svg','svg');v.setAttribute('viewBox','0 0 100 100');
   v.innerHTML=this.arrows.map(([f,t,col])=>{const[a,b]=c(f),[x,y]=c(t),L=Math.hypot(x-a,y-b)||1,ux=(x-a)/L,uy=(y-b)/L,hx=x-ux*4.2,hy=y-uy*4.2;return`<g fill="${col}" stroke="${col}" opacity=".85"><line x1="${a+ux*3}" y1="${b+uy*3}" x2="${hx}" y2="${hy}" stroke-width="2"/><path stroke="none" d="M${x} ${y}L${hx-uy*2.7} ${hy+ux*2.7}L${hx+uy*2.7} ${hy-ux*2.7}Z"/></g>`}).join('');E.append(v)}
  if(!still.matches)for(const[f,t]of slides)els[t]?.animate([{transform:this.at(f)},{transform:this.at(t)}],{duration:190,easing:'ease-out'})}
 play(mv,slide=true){const m=this.g.move(mv),r=m.from[1],cs=m.flags.includes('k')?[['h'+r,'f'+r]]:m.flags.includes('q')?[['a'+r,'d'+r]]:[];this.last=[m.from,m.to];this.sel=null;this.marks={};this.arrows=[];this.draw(slide?[[m.from,m.to],...cs]:cs);beep(m.captured?'take':'move');return m}
 undo(){const m=this.g.undo(),h=this.g.history({verbose:true}).at(-1);this.last=h?[h.from,h.to]:[];this.marks={};this.arrows=[];this.sel=null;this.draw(m?[[m.to,m.from]]:[]);return m}
 try(from,to){const l=this.g.moves({square:from,verbose:true}).filter(m=>m.to===to);if(!l.length)return false;const slide=!this.slid;this.slid=false;
  if(l[0].promotion){this.promo(from,to);return true}this.sel=null;this.onMove({from,to},slide);return true}
 promo(from,to){const c=this.g.turn(),d=document.createElement('section');d.id='promo';this.draw();for(const[k,n]of[['q','Queen'],['n','Knight'],['r','Rook'],['b','Bishop']]){const b=document.createElement('button');b.className=c+k;b.setAttribute('aria-label','Promote to '+n);b.onclick=e=>{e.stopPropagation();d.remove();this.sel=null;this.onMove({from,to,promotion:k},true)};d.append(b)}
  d.onpointerdown=e=>e.stopPropagation();d.onclick=e=>{if(e.target===d){this.sel=null;this.draw()}};this.el.append(d);d.firstChild.focus()}
 hit(e){const r=this.el.getBoundingClientRect();return[(e.clientX-r.left)/r.width*8,(e.clientY-r.top)/r.height*8]}
 mine(s){const p=s&&this.g.get(s);return p&&p.color===this.g.turn()}
 dn(e){if(e.button||$('promo'))return;this.kb=false;const[x,y]=this.hit(e),s=this.sq(Math.floor(x),Math.floor(y));if(this.onSquare){if(s)this.onSquare(s);return}if(!this.on)return;
  if(this.sel&&s!==this.sel&&this.try(this.sel,s))return;
  if(this.mine(s)){this.drag={s,was:this.sel===s,x:e.clientX,y:e.clientY,on:false};this.sel=s;this.draw();try{this.el.setPointerCapture(e.pointerId)}catch{}}else{this.sel=null;this.draw()}}
 mv(e){const d=this.drag;if(!d||(!d.on&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<5))return;d.on=true;const el=this.els[d.s],[x,y]=this.hit(e);if(el){el.classList.add('drag');el.style.transform=`translate(${(x-.5)*100}%,${(y-.5)*100}%) scale(1.12)`}}
 up(e){const d=this.drag;this.drag=null;if(!d)return;if(d.on){const[x,y]=this.hit(e),s=this.sq(Math.floor(x),Math.floor(y));this.slid=true;if(!this.on||!s||s===d.s||!this.try(d.s,s)){this.slid=false;this.draw()}}else if(d.was){this.sel=null;this.draw()}}
 key(e){const a={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!this.on&&!this.onSquare)return;
  if(a){this.kb=true;const[x,y]=this.xy(this.cursor);this.cursor=this.sq(clamp(x+a[0],0,7),clamp(y+a[1],0,7));this.draw();e.preventDefault();e.stopPropagation()}
  else if((e.key==='Enter'||e.key===' ')&&e.target===this.el){e.preventDefault();e.stopPropagation();this.kb=true;const c=this.cursor;if(this.onSquare){this.onSquare(c);return}if(this.sel&&this.sel!==c&&this.try(this.sel,c))return;this.sel=this.mine(c)&&this.sel!==c?c:null;this.draw()}
  else if(e.key==='Escape'){this.sel=null;this.draw()}}
}

/* ---------- Stockfish, one job at a time ---------- */
let W=null,ready,queue=[],job=null;
function boot(){return ready??=new Promise((ok,no)=>{const w=new Worker('stockfish.js');w.onerror=()=>{ready=null;no(Error('engine'))};w.onmessage=e=>{const s=String(e.data);if(s.startsWith('uciok')){W=w;w.onmessage=x=>read(String(x.data));w.postMessage('setoption name Contempt value 0');w.postMessage('setoption name Analysis Contempt value Off');ok()}};w.postMessage('uci');setTimeout(()=>{if(!W){ready=null;no(Error('engine'))}},25000)})}
function read(s){if(!job)return;let m;
 if(s.startsWith('info')&&(m=s.match(/ depth (\d+).* multipv (\d+) score (cp|mate) (-?\d+)(.*?) pv (.+)/))){if(/bound/.test(m[5]))return;const k=+m[2]-1;job.lines[k]={d:+m[1],cp:m[3]==='cp'?+m[4]:(+m[4]>0?100000-+m[4]*100:-100000-+m[4]*100),mate:m[3]==='mate'?+m[4]:null,pv:m[6].trim().split(' ')}}
 else if(s.startsWith('bestmove')){const j=job;job=null;j.ok(j.dead?null:j.lines.filter(Boolean));pump()}}
async function pump(){if(job||!queue.length)return;const j=job=queue.shift();if(j.dead){job=null;j.ok(null);pump();return}
 try{await boot()}catch(e){job=null;j.no(e);return pump()}
 W.postMessage('setoption name MultiPV value '+j.multi);W.postMessage('position fen '+j.fen);W.postMessage('go depth '+j.depth+' movetime '+j.ms);if(j.dead)W.postMessage('stop')}
/* lines are scored for the side to move; null means cancelled */
export function think(fen,{multi=3,depth=14,ms=1200}={}){return new Promise((ok,no)=>{queue.push({fen,multi,depth,ms,ok,no,lines:[]});pump()})}
export function stopAll(){queue.forEach(j=>j.dead=true);if(job){job.dead=true;W?.postMessage('stop')}}
export const win=cp=>100/(1+Math.exp(-.00368208*clamp(cp,-1500,1500)));
export function show(l,turn='w'){const s=turn==='w'?1:-1;if(l.mate!=null){const m=l.mate*s;return(m<0?'\u2212':'')+'M'+Math.abs(m)}const v=l.cp*s/100;return(v<0?'\u2212':'+')+Math.abs(v).toFixed(1)}

/* ---------- plain-words reasons for a move ---------- */
export function why(fen,u,took){
 const g=new Chess(fen),me=g.turn(),op=me==='w'?'b':'w';let m;const at=g.get(u.slice(0,2)),hung=at&&at.type!=='k'&&g.attackers(u.slice(0,2),op).length&&!g.attackers(u.slice(0,2),me).length;
 try{m=g.move(uci(u))}catch{return''}const r=[],pc=NAMES[m.piece];
 if(g.isCheckmate())return'Checkmate.';
 if(m.promotion)r.push('promotes to a '+NAMES[m.promotion]);
 if(m.captured&&took===m.to)r.push('takes back on '+m.to);else if(m.captured){const free=!g.attackers(m.to,op).length;r.push((free?'wins a free ':VAL[m.captured]>VAL[m.piece]?'wins a ':'takes the ')+NAMES[m.captured]+(!free&&VAL[m.captured]>VAL[m.piece]?' for a '+pc:''))}
 if(g.isCheck())r.push('gives check');
 if(/[kq]/.test(m.flags))r.push('castles the king to safety');
 const hits=[];for(const row of g.board())for(const p of row)if(p&&p.color===op&&p.type!=='k'&&g.attackers(p.square,me).includes(m.to)&&(VAL[p.type]>VAL[m.piece]||!g.attackers(p.square,op).length)&&p.type!=='p')hits.push(NAMES[p.type]);
 const safe=!g.attackers(m.to,op).length||g.attackers(m.to,me).length;
 if(hits.length>1&&safe)r.push('attacks the '+hits.slice(0,2).join(' and ')+' together');else if(hits.length&&safe)r.push('attacks the '+hits[0]);
 if(hung&&!m.captured&&g.attackers(m.to,op).length===0)r.push('moves the '+pc+' out of danger');
 if(!r.length){const home=me==='w'?'1':'8',n=g.moveNumber();
  if('nb'.includes(m.piece)&&m.from[1]===home&&n<16)r.push('develops the '+pc);
  else if(m.piece==='p'&&'de'.includes(m.to[0])&&'45'.includes(m.to[1])&&n<16)r.push('takes space in the centre');
  else if(m.piece==='r'&&!g.board().flat().some(p=>p&&p.type==='p'&&p.color===me&&p.square[0]===m.to[0]))r.push('puts the rook on an open file');
  else if(m.piece==='k')r.push(n>30?'brings the king into play':'steps the king to a better square');
  else if(m.piece==='p')r.push('gains space or asks a piece to move');
  else r.push('improves the '+pc)}
 const t=r.slice(0,2).join(' and ');return t[0].toUpperCase()+t.slice(1)+'.'}
/* what a bad move allowed, from the engine's best reply */
export function punish(fenAfter,line,took){if(!line)return'';const g=new Chess(fenAfter);let m;try{m=g.move(uci(line.pv[0]))}catch{return''}
 if(line.mate>0)return line.mate===1?'It allows '+m.san+', which is mate.':'It allows a forced mate starting with '+m.san+'.';
 const w=why(fenAfter,line.pv[0],took).replace(/\.$/,'');return'The answer is '+m.san+': it '+w[0].toLowerCase()+w.slice(1)+'. Likely line: '+sanLine(fenAfter,line.pv,4)+'.'}
export function sanLine(fen,pv,n=5){const g=new Chess(fen);let s='';for(const u of pv.slice(0,n)){const w=g.turn()==='w',k=g.moveNumber();let m;try{m=g.move(uci(u))}catch{break}s+=(w?k+'. ':s?'':k+'\u2026 ')+m.san+' '}return s.trim()}
let names;export const openings=()=>names??=fetch('openings.csv').then(r=>r.text()).then(t=>{const L=t.trim().split('\n').slice(1).map(l=>{const i=l.indexOf(','),j=l.indexOf(',',i+1);return{eco:l.slice(0,i),name:l.slice(j+1).replace(/^"|"$/g,'').replace(/""/g,'"'),mv:l.slice(i+1,j).replace(/\d+\.\s*/g,'').trim()}});return{list:L,map:new Map(L.map(o=>[o.mv,o]))}}).catch(e=>{names=null;throw e});
export async function openingOf(sans){try{const{map}=await openings();for(let k=Math.min(sans.length,24);k>0;k--){const o=map.get(sans.slice(0,k).join(' '));if(o)return o}}catch{}return null}
