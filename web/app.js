import {Chess,$,S,Board,esc,uci,clamp,any,today,NAMES,save,connect,wipe,syncNote,tick,dayStreak,beep,pool,byId,markMiss,think,stopAll,win,show,why,punish,sanLine,openings,openingOf} from './core.js';
import {LINES,ENDS} from './data.js';
const B=new Board($('board')),COL=['#4c9be8','#f5a623','#b58cf0'];
let tok=0,view='';
const later=(ms,f)=>{const t=tok;setTimeout(()=>t===tok&&f(),ms)};
const say=(id,a,b='')=>{const s=document.createElement('strong'),t=document.createElement('span');s.textContent=a;t.textContent=b;$(id).replaceChildren(s,t)};
const press=(box,k,v)=>document.querySelectorAll(box+' button').forEach(b=>b.setAttribute('aria-pressed',b.dataset[k]===String(v)));
const key=m=>m.from+m.to+(m.promotion||'');
const engineErr=id=>say(id,'The engine did not start','Reload the page and try again. Puzzles, openings and vision work without it.');
function empty(){const g=new Chess();g.clear();return g}
function top3(id,fen,lines,mine,took){$(id).innerHTML=lines.slice(0,3).map((l,k)=>`<div class="${l.pv[0]===mine?'me':''}"><i style="background:${COL[k]}"></i><b>${esc(sanLine(fen,l.pv,1).replace(/^\d+\S*\s/,''))}</b><span>${esc(why(fen,l.pv[0],took))}<br><span class="soft">${esc(sanLine(fen,l.pv,5))}</span></span><b>${show(l,fen.split(' ')[1])}</b></div>`).join('')}
const arrows=l=>l.slice(0,3).map((x,k)=>[x.pv[0].slice(0,2),x.pv[0].slice(2,4),COL[k]]).reverse();
const judge=d=>d<2?['Excellent','up']:d<5?['Good','up']:d<10?['Inaccuracy','mk']:d<20?['Mistake','mk']:['Blunder','bl'];
/* win% lost by a move; lines are the options before it */
async function cost(fen,u,lines){const l=lines.find(x=>x.pv[0]===u),dl=l&&Math.max(0,win(lines[0].cp)-win(l.cp));if(l&&dl<10)return{d:dl};
 const g=new Chess(fen);g.move(uci(u));if(g.isCheckmate())return{d:0};if(g.isGameOver())return{d:Math.max(0,win(lines[0].cp)-50)};
 const r=await think(g.fen(),{multi:1,depth:14,ms:900});if(!r)return null;const hm=g.history({verbose:true}).at(-1);return{d:l?dl:Math.max(0,win(lines[0].cp)-win(-r[0].cp)),reply:r[0],after:g.fen(),took:hm.captured&&hm.to}}
function addMine(f,b,played){S.mine=S.mine.filter(x=>x.f!==f);S.mine.push({f,b,p:played,c:0});S.mine=S.mine.slice(-120)}

/* ================= puzzle player, shared by Puzzles and Rush ================= */
const P={p:null,i:0,state:'',missed:false,hooks:null};
function setPuzzle(p,h,quick){Object.assign(P,{p,i:0,state:'intro',missed:false,hooks:h,alt:null});const f=p.fen.split(' ')[1]==='w';B.set(p.fen,f);B.cursor=f?'e7':'e2';B.onSquare=null;B.onMove=puzzleMove;
 later(quick?300:600,()=>{B.play(uci(p.mv[0]));P.i=1;P.state='play';B.on=true;h.ready()})}
const sideName=()=>B.flip?'Black':'White';
function puzzleMove(mv,slide){const want=P.p.mv[P.i],u=key(mv),m=B.play(mv,slide),right=u===want||B.g.isCheckmate();B.on=false;
 if(right){B.marks[m.to]='good';B.draw();if(u!==want)P.alt=u;P.i++;
  if(P.alt||P.i>=P.p.mv.length){P.state='done';beep('good');P.hooks.done(!P.missed)}
  else{P.state='wait';P.hooks.right(m);later(400,()=>{B.play(uci(P.p.mv[P.i++]));P.state='play';B.on=true;P.hooks.ready(true)})}
 }else{B.marks[m.to]='bad';B.draw();beep('bad');const first=!P.missed;P.missed=true;P.state='wait';P.hooks.wrong(m,first)}}

/* ================= puzzles ================= */
let hints=0,counted=false,sans=[],pos=0;
const fits=p=>{const t=S.theme;return!t||(t==='m'?p.tg.some(x=>x[0]==='m'):t==='m3'?p.tg.some(x=>x[0]==='m'&&+x[1]>2):p.tg.includes(t))};
async function choose(){
 if(S.mode==='missed'){if(!S.miss.length)return null;const l=S.miss.length>1?S.miss.filter(x=>x[0]!==P.p?.id):S.miss;return byId(...l[0])}
 const seen=new Set(S.seen),fresh=a=>a.filter(p=>fits(p)&&!seen.has(p.id));
 if(S.mode==='range'){const a=await pool(S.lo,S.hi),f=fresh(a);return any(f.length?f:a.filter(fits))||null}
 const mid=clamp(S.r+S.lvl,420,2950);let a=[];for(const w of[60,150,350,900,3000]){a=await pool(mid-w,mid+w);const f=fresh(a);if(f.length>3||(w>800&&f.length))return any(f)}return any(a.filter(fits))||null}
function pbtn(){const on=P.state==='play';$('hint').disabled=$('show').disabled=!on;$('hint').textContent=hints?'Show the piece':'Hint'}
async function nextPuzzle(){const t=++tok;$('after').hidden=true;$('acts').hidden=false;$('delta').textContent='';P.state='load';hints=0;counted=false;pbtn();let p;
 try{p=await choose()}catch{if(t===tok)say('psay','The puzzles did not load','Check your connection, then press Skip.');return}
 if(t!==tok)return;if(!p){P.p=null;B.on=false;S.mode==='missed'?say('psay','Nothing to redo','Puzzles you get wrong wait here until you solve them clean.'):say('psay','No puzzle fits that','Widen the range or change the theme.');return}
 say('psay',(p.fen.split(' ')[1]==='w'?'Black':'White')+' to move','Watch the last move first.');
 setPuzzle(p,{ready:more=>{hints=0;pbtn();say('psay',sideName()+' to move',more?'Best defence played. Finish it.':'What did that move leave open? Checks, captures, then threats.')},
  right:m=>{pbtn();say('psay',m.san+' is right','Keep going.')},
  wrong:(m,first)=>{pbtn();score(false);say('psay',m.san+' isn\u2019t it',first?'Before you retry: what is their best answer to that move?':'Try again, or look at the solution.');later(750,()=>{B.undo();P.state='play';B.on=true;pbtn()})},
  done:ok=>{score(ok);donePuzzle()}})}
function score(ok){if(counted)return;counted=true;const redo=S.mode==='missed';markMiss(P.p,ok);tick(redo?'miss':'puz');if(ok){S.ok++;S.sk++;S.best=Math.max(S.best,S.sk)}else S.sk=0;
 if(S.mode==='rated'){const K=S.rn<15?56:S.rn<40?32:18,d=Math.round(K*((ok?1:0)-1/(1+10**((P.p.r-S.r)/400))))||(ok?1:-1),old=S.r;S.r=clamp(S.r+d,300,3300);S.rn++;S.hist.push(S.r);S.hist=S.hist.slice(-300);$('delta').textContent=(ok?'+':'\u2212')+Math.abs(S.r-old);$('delta').className=ok?'up':'down'}
 save();head()}
function head(){$('rating').textContent=S.r;$('streak').textContent=S.sk>1?S.sk+' in a row':''}
function themeText(p){const t=p.tg,m=t.find(x=>x[0]==='m'),a=[];if(m)a.push('mate in '+m.slice(1));if(t.includes('f'))a.push('fork');if(t.includes('p'))a.push('promotion');if(t.includes('e'))a.push('endgame');return a.join(', ')||'winning material or position'}
function donePuzzle(){P.state='done';const c=new Chess(P.p.fen),ms=P.p.mv.slice();if(P.alt){ms.length=P.i-1;ms.push(P.alt)}sans=ms.map((u,k)=>{const w=c.turn()==='w',n=c.moveNumber(),m=c.move(uci(u));return{u,t:(w?n+'. ':k?'':n+'\u2026 ')+m.san}});pos=sans.length;
 say('psay',P.missed?'That\u2019s the solution':'Solved',`Puzzle rated ${P.p.r}. Theme: ${themeText(P.p)}.`+(P.missed?' Saved under Missed.':''));$('acts').hidden=true;$('after').hidden=false;$('li').href='https://lichess.org/training/'+encodeURIComponent(P.p.id);pline();
 if(!P.missed&&S.auto)later(1100,nextPuzzle);else if(document.activeElement!==$('board'))$('next').focus({preventScroll:true})}
function pline(){$('line').replaceChildren(...sans.map((s,k)=>{const b=document.createElement('button');b.textContent=s.t;if(k===pos-1)b.className='on';b.onclick=()=>pgo(k+1);return b}));$('back').disabled=pos<1;$('fwd').disabled=pos>=sans.length}
function pgo(k){if(P.state!=='done')return;tok++;k=clamp(k,0,sans.length);const f=k===pos+1,g=new Chess(P.p.fen);let last=[];for(let j=0;j<k-(f?1:0);j++){const m=g.move(uci(sans[j].u));last=[m.from,m.to]}B.set(g.fen(),undefined,last);if(f)B.play(uci(sans[k-1].u));pos=k;pline()}
$('hint').onclick=()=>{if(P.state!=='play')return;const c=new Chess(B.g.fen()),m=c.move(uci(P.p.mv[P.i]));if(!hints){hints=1;say('psay',m.promotion?'A pawn is ready to do more':c.isCheckmate()?'There is a mate here':c.isCheck()?'Look for a check':m.captured?'Look for a capture':'It is a quiet move',c.isCheckmate()?'Which squares can their king still run to?':c.isCheck()?'Which check also wins something or drives the king somewhere worse?':m.captured?`Which ${NAMES[m.captured]} is short of defenders?`:'No check or capture. What threat can they not answer?')}
 else{P.missed=true;score(false);B.sel=null;B.marks={[m.from]:'ring'};B.draw();say('psay','Move the marked piece','Seeing the piece counts as a miss.')}pbtn()};
$('show').onclick=()=>{if(P.state!=='play')return;P.missed=true;score(false);P.state='wait';B.on=false;pbtn();say('psay','Watch the solution');const step=()=>{B.play(uci(P.p.mv[P.i++]));P.i<P.p.mv.length?later(800,step):later(300,donePuzzle)};step()};
$('skip').onclick=()=>{if(P.p&&P.state!=='done'&&!counted){if(S.mode==='missed'){const x=S.miss.findIndex(m=>m[0]===P.p.id);if(x>=0)S.miss.push(S.miss.splice(x,1)[0])}else S.seen.push(P.p.id);save()}nextPuzzle()};
$('next').onclick=nextPuzzle;$('back').onclick=()=>pgo(pos-1);$('fwd').onclick=()=>pgo(pos+1);
function pcontrols(){press('#mode','m',S.mode);$('lvlbox').hidden=S.mode!=='rated';$('rangebox').hidden=S.mode!=='range';$('thbox').hidden=S.mode==='missed';$('lvl').value=S.lvl;$('lo').value=S.lo;$('hi').value=S.hi;$('theme').value=S.theme;$('auto').checked=S.auto}
$('mode').onclick=e=>{const m=e.target.dataset.m;if(!m||m===S.mode)return;S.mode=m;pcontrols();save();nextPuzzle()};
$('lvl').onchange=e=>{S.lvl=+e.target.value;save();nextPuzzle()};$('theme').onchange=e=>{S.theme=e.target.value;save();nextPuzzle()};$('auto').onchange=e=>{S.auto=e.target.checked;save()};
$('lo').onchange=$('hi').onchange=()=>{let a=clamp(+$('lo').value||400,400,3000),b=clamp(+$('hi').value||a+200,450,3100);if(b<a+50)b=Math.min(3100,a+200);S.lo=a;S.hi=b;save();nextPuzzle();setTimeout(()=>{pcontrols();const f=document.activeElement;if(f===$('lo')||f===$('hi'))f.select()})};

/* ================= rush ================= */
let R=null,rint;
const RN={180:'3 minutes',300:'5 minutes',0:'Survival'};
function rbest(){$('rbest').textContent='Best: '+[180,300,0].map(t=>`${RN[t]} ${S.rush[t]??'none yet'}`).join(', ')+'.'}
function rushIdle(){R=null;clearInterval(rint);$('rstart').hidden=false;$('rquit').hidden=$('rredo').hidden=true;$('rscore').textContent='0';$('rclock').textContent='';$('rushsq').textContent='';rbest();B.set(new Chess().fen(),false);say('rsay','Puzzle rush','Puzzles start easy and get harder. Three wrong moves end the run.')}
$('rstart').onclick=e=>{const t=e.target.dataset.t;if(t===undefined)return;tok++;R={t:+t,end:Date.now()+t*1000,score:0,x:0,r:450,used:new Set};$('rstart').hidden=$('rredo').hidden=true;$('rquit').hidden=false;$('rushsq').textContent='';$('rscore').textContent='0';clearInterval(rint);rint=setInterval(clock,200);clock();rushNext()};
function clock(){if(!R)return;if(!R.t){$('rclock').textContent=3-R.x+' left';return}const s=Math.max(0,Math.ceil((R.end-Date.now())/1000));$('rclock').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');if(!s)rushEnd()}
async function rushNext(){const t=++tok,run=R;let p;try{const seen=new Set(S.seen),a=(await pool(R.r-40,R.r+40)).filter(p=>!run.used.has(p.id)),f=a.filter(p=>!seen.has(p.id));p=any(f.length?f:a)}catch{say('rsay','The puzzles did not load','Check your connection.');return rushEnd()}
 if(t!==tok||R!==run)return;R.used.add(p.id);const done=ok=>{markMiss(P.p,ok);$('rushsq').insertAdjacentHTML('beforeend',`<i class="${ok?'':'x'}" title="${+P.p.r}"></i>`);if(ok){R.score++;R.r=Math.min(3000,R.r+35);$('rscore').textContent=R.score}else R.x++;save();if(R.x>2)later(600,rushEnd);else later(ok?250:650,rushNext)};
 setPuzzle(p,{ready:()=>say('rsay',sideName()+' to move'),right:()=>{},wrong:()=>done(false),done:()=>done(true)},true)}
function rushEnd(){if(!R)return;const r=R;R=null;tok++;clearInterval(rint);B.on=false;P.state='';const old=S.rush[r.t]??-1,rec=r.score>old;if(rec)S.rush[r.t]=r.score;tick('rush');save();$('rstart').hidden=false;$('rquit').hidden=true;$('rredo').hidden=!r.x;rbest();say('rsay',rec&&r.score?'New best: '+r.score:'You solved '+r.score,r.x?'What did the wrong ones have in common? Redo them while they are fresh.':'No mistakes at all.')}
$('rquit').onclick=rushEnd;$('rredo').onclick=()=>{S.mode='missed';save();location.hash='puzzles'};

/* ================= play with the coach ================= */
const BOTS=[['Beginner',.45,8,160,4],['Novice',.22,8,110,5],['Casual',.09,6,70,6],['Club',.02,5,35,8],['Strong',0,3,10,11],['Full strength',0,1,0,15]];
$('bot').innerHTML=BOTS.map((b,i)=>`<option value="${i}">${b[0]}</option>`).join('');
let G=null;
function gsave(){S.game=G&&!G.over?{pgn:B.g.pgn(),side:G.side}:null;save()}
function gmoves(){$('gmoves').textContent=B.g.history().map((s,k)=>(k%2?'':(k/2+1)+'. ')+s).join(' ');const h=B.g.history(),t=tok;openingOf(h).then(o=>{if(t===tok&&view==='play')$('gname').textContent=o?'Opening: '+o.name:''})}
function newGame(side,pgn){tok++;stopAll();side=side==='r'?any(['w','b']):side;G={side,over:false,base:null};B.set(new Chess().fen(),side==='b');if(pgn){try{const g=new Chess();g.loadPgn(pgn);B.g=g;const h=g.history({verbose:true}).at(-1);B.last=h?[h.from,h.to]:[];B.draw()}catch{}}
 $('gtop').textContent='';$('gdecide').hidden=$('greview').hidden=true;$('gacts').hidden=false;B.onSquare=null;B.onMove=gameMove;gmoves();gsave();turn()}
const took=()=>{const h=B.g.history({verbose:true}).at(-1);return h?.captured&&h.to};
function turn(){if(B.g.isGameOver())return over();B.g.turn()===G.side?myTurn():botTurn()}
async function myTurn(){const t=tok,fen=B.g.fen();B.on=true;$('gshow').hidden=S.coach!=='guess';if(!$('gtop').textContent||S.coach!=='guess')say('gsay','Your move','What did their last move threaten?');else $('gsay').insertAdjacentHTML('beforeend',' <span>Your move now. What do they threaten?</span>');
 if(S.coach==='off'){G.base=null;return}G.base=think(fen,{multi:3,depth:15,ms:1300}).catch(()=>{G.base=null;if(t===tok)engineErr('gsay');return null});if(S.coach==='always')reveal()}
async function reveal(){const t=tok,fen=B.g.fen(),l=await(G.base??=think(fen,{multi:3,depth:15,ms:1300}).catch(()=>null));if(t!==tok||!l||B.g.fen()!==fen)return;top3('gtop',fen,l,null,took());B.arrows=arrows(l);B.draw();say('gsay','Three good moves','Which one fits a plan you can explain?')}
$('gshow').onclick=()=>{if(B.on)reveal()};
async function gameMove(mv,slide){const fen=B.g.fen(),u=key(mv),base=G.base,tk=took(),m=B.play(mv,slide);B.on=false;gmoves();gsave();if(!base||S.coach==='off'){$('gtop').textContent='';return turn()}
 const t=tok;say('gsay',m.san,'Comparing it with the best moves.');const l=await base;if(t!==tok)return;if(!l||!l.length)return turn();let c;try{c=await cost(fen,u,l)}catch{return turn()}if(t!==tok||!c)return;
 const[w]=judge(c.d),same=u===l[0].pv[0];top3('gtop',fen,l,u,tk);
 if(c.d<10){say('gsay',same?m.san+' is the best move':`${m.san}: ${w.toLowerCase()}`,same?why(fen,u,tk):c.d<2?'As good as the top choice.':'Playable. Compare it with the first line below.');return turn()}
 addMine(fen,l[0].pv[0],m.san);save();say('gsay',`${m.san}: ${w.toLowerCase()}`,(c.reply?punish(c.after,c.reply,c.took):'There was much better.')+' See the top 3 below, then decide.');beep('bad');$('gdecide').hidden=false}
$('gundo').onclick=()=>{$('gdecide').hidden=true;B.undo();gmoves();gsave();$('gtop').textContent='';myTurn()};
$('gkeep').onclick=()=>{$('gdecide').hidden=true;turn()};
async function botTurn(){const t=tok,b=BOTS[S.bot]||BOTS[1];let u;try{const legal=B.g.moves({verbose:true});if(Math.random()<b[1])u=key(any(legal));else{const l=await think(B.g.fen(),{multi:b[2],depth:b[4],ms:b[4]>12?1200:500});if(t!==tok||!l)return;const w=l.map(x=>b[3]?Math.exp((x.cp-l[0].cp)/b[3]):0);w[0]=Math.max(w[0],1);let r=Math.random()*w.reduce((a,c)=>a+c,0),k=0;while(k<w.length-1&&(r-=w[k])>0)k++;u=l[k].pv[0]}}catch{return engineErr('gsay')}
 later(350,()=>{B.play(uci(u));gmoves();gsave();turn()})}
function over(resigned){G.over=true;B.on=false;const g=B.g,mate=g.isCheckmate(),won=mate&&g.turn()!==G.side,res=resigned||(mate&&!won)?(G.side==='w'?'0-1':'1-0'):won?(G.side==='w'?'1-0':'0-1'):'1/2-1/2';
 S.games.unshift({pgn:g.pgn(),side:G.side,res,bot:BOTS[S.bot][0],d:today()});S.games.length=Math.min(S.games.length,20);tick('game');S.game=null;save();if(won)beep('good');
 say('gsay',resigned?'You resigned':won?'Checkmate. You won':mate?'Checkmate. You lost':'Draw','Where did the game turn? Review it and check your guess.');$('greview').hidden=false;$('gacts').hidden=$('gdecide').hidden=true}
$('gresign').onclick=()=>{if(!G||G.over)return;tok++;stopAll();over(true)};
$('gback').onclick=()=>{if(!G||G.over||!B.g.history().length)return;tok++;stopAll();$('gdecide').hidden=true;$('gtop').textContent='';if(B.g.turn()!==G.side)B.undo();else{B.undo();B.undo()}gmoves();gsave();turn()};
$('gnew').onclick=()=>newGame($('gside').value);$('greview').onclick=()=>{pending=S.games[0];location.hash='review'};
$('coach').onchange=e=>{S.coach=e.target.value;save();if(G&&!G.over&&B.on){$('gtop').textContent='';B.arrows=[];B.draw();myTurn()}};$('bot').onchange=e=>{S.bot=+e.target.value;save()};

/* ================= review ================= */
const OPERA='[White "Morphy"]\n[Black "Duke and Count"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0';
let V=null,pending=null,D=null;
function vhome(){V=D=null;tok++;stopAll();$('vin').hidden=false;$('vout').hidden=$('vdr').hidden=true;$('uname').value=S.name;B.set(new Chess().fen(),false);$('vdrill').textContent=`Practise my own mistakes (${S.mine.length})`;$('vdrill').disabled=!S.mine.length;
 $('vgames').innerHTML=S.games.map((g,k)=>`<button data-k="${k}">${esc(g.res)} against ${esc(g.bot)}<small>${esc(g.d)}, you were ${g.side==='w'?'White':'Black'}</small></button>`).join('');say('vsay','Review a finished game','See the three best moves at every turn, then replay your mistakes.')}
$('vgames').onclick=e=>{const b=e.target.closest('button');if(b){const g=S.games[b.dataset.k];review(g.pgn,g.side)}};
$('vsample').onclick=()=>review(OPERA,'w');$('vgo').onclick=()=>{S.name=$('uname').value.trim();save();review($('pgn').value)};$('vclose').onclick=vhome;
async function review(pgn,side){const g=new Chess();try{if(!pgn.trim())throw 0;g.loadPgn(pgn.trim())}catch{return say('vsay','That did not read as a game','Paste the whole PGN, with the move list.')}
 const h=g.history({verbose:true});if(!h.length)return say('vsay','No moves in that game','Paste the whole PGN, with the move list.');
 const H=g.getHeaders?.()||{},nm=S.name.toLowerCase();if(!side)side=nm&&(H.Black||'').toLowerCase()===nm?'b':'w';if(/^(\*)$/.test(H.Result||'')&&/chess\.com|lichess/i.test(H.Site||''))return say('vsay','That game is still going','Finish it first, then review it here.');
 const t=++tok;stopAll();$('vin').hidden=true;$('vdr').hidden=true;B.onMove=()=>{};B.onSquare=null;const fens=[...h.map(m=>m.before),h.at(-1).after],L=[];B.set(fens[0],side==='b');
 for(let k=0;k<fens.length;k++){say('vsay','Reading the game',`Position ${k+1} of ${fens.length}.`);const c=new Chess(fens[k]);if(k%3===0)B.set(fens[k],undefined);if(c.isGameOver()){L.push([{cp:c.isCheckmate()?-100000:0,mate:c.isCheckmate()?0:null,pv:[]}]);continue}let l;try{l=await think(fens[k],{multi:3,depth:13,ms:420})}catch{$('vin').hidden=false;return engineErr('vsay')}if(t!==tok||!l)return;L.push(l)}
 const mv=h.map((m,k)=>{const u=key(m),i=L[k].find(x=>x.pv[0]===u),after=win(-L[k+1][0].cp),d=u===L[k][0].pv[0]?0:Math.max(0,win(L[k][0].cp)-(i?Math.max(after,win(i.cp)):after));return{san:m.san,u,d,c:m.color,took:m.captured&&m.to}});
 const acc=c=>{const a=mv.filter(m=>m.c===c).map(m=>clamp(103.1668*Math.exp(-.04354*m.d)-3.1669,0,100));return a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):0};
 V={fens,L,mv,side,k:0,acc:[acc('w'),acc('b')]};const bad=mv.map((m,k)=>[m,k]).filter(([m])=>m.c===side&&m.d>=10);for(const[m,k]of bad)addMine(fens[k],L[k][0].pv[0],m.san);tick('rev');save();
 const o=await openingOf(mv.map(m=>m.san));if(t!==tok)return;V.name=o?.name||'';$('vout').hidden=false;$('vfix').disabled=!bad.length;$('vfix').textContent=bad.length?`Fix my mistakes (${bad.length})`:'No mistakes to fix';V.bad=bad.map(x=>x[1]);
 const cnt=(a,b)=>mv.filter(m=>m.c===side&&m.d>=a&&m.d<b).length;$('vsum').innerHTML=`<span><b>${V.acc[0]}%</b> White</span><span><b>${V.acc[1]}%</b> Black</span><span class="soft">Your moves: inaccuracies ${cnt(5,10)}, mistakes ${cnt(10,20)}, blunders ${cnt(20,101)}</span>`;graph();vgo(0)}
function graph(){const n=V.fens.length,pts=V.L.map((l,k)=>{const c=V.fens[k].split(' ')[1]==='w'?l[0].cp:-l[0].cp;return[k/(n-1||1)*300,84-win(c)*.84]});$('graph').setAttribute('viewBox','0 0 300 84');$('graph').innerHTML=`<path fill="#eee" d="M0 84L${pts.map(p=>p.map(x=>x.toFixed(1)).join(' ')).join('L')}L300 84Z"/><line x1="0" x2="300" y1="42" y2="42" stroke="#888" stroke-width=".6"/><line id="gcur" y1="0" y2="84" stroke="#81b64c" stroke-width="2"/>`}
$('graph').onclick=e=>{if(!V)return;const r=$('graph').getBoundingClientRect();vgo(Math.round((e.clientX-r.left)/r.width*(V.fens.length-1)))};
function vgo(k){if(!V||D)return;k=V.k=clamp(k,0,V.fens.length-1);const f=V.fens[k],m=V.mv[k],l=V.L[k],p=V.mv[k-1];B.set(f,undefined,p?[p.u.slice(0,2),p.u.slice(2,4)]:[]);
 if(m){const[w]=judge(m.d),same=m.u===l[0].pv[0];B.arrows=arrows(l);if(!l.some(x=>x.pv[0]===m.u))B.arrows.push([m.u.slice(0,2),m.u.slice(2,4),'#e0523f']);B.draw();top3('vtop',f,l,m.u,p?.took);say('vsay',`${m.c==='w'?'White':'Black'} played ${m.san}: ${same?'best move':w.toLowerCase()}`,same||m.d<5?why(f,m.u,p?.took):V.L[k+1][0].pv.length?punish(V.fens[k+1],V.L[k+1][0],m.took):'')}
 else{$('vtop').textContent='';say('vsay','End of the game',V.name?'Opening: '+V.name+'.':'')}
 const x=k/(V.fens.length-1||1)*300;$('gcur').setAttribute('x1',x);$('gcur').setAttribute('x2',x);
 $('vmoves').replaceChildren(...V.mv.map((m,j)=>{const b=document.createElement('button');b.textContent=(m.c==='w'?new Chess(V.fens[j]).moveNumber()+'. ':'')+m.san;b.className=(m.d>=20?'bl':m.d>=10?'mk':'')+(j===k?' on':'');b.onclick=()=>vgo(j);return b}));const on=$('vmoves').querySelector('.on');if(on)$('vmoves').scrollTop=on.offsetTop-$('vmoves').offsetTop-50}
$('vb').onclick=()=>vgo(V.k-1);$('vf').onclick=()=>vgo(V.k+1);$('vn').onclick=()=>{const n=V.mv.findIndex((m,j)=>j>V.k&&m.d>=10);n<0?say('vsay','No more mistakes after this','Go back to the start to see them again.'):vgo(n)};
/* drill own mistakes */
function drill(list){D={list,i:0};$('vin').hidden=$('vout').hidden=true;$('vdr').hidden=false;dstep()}
$('vfix').onclick=()=>drill(V.bad.map(k=>S.mine.find(x=>x.f===V.fens[k])).filter(Boolean));$('vdrill').onclick=()=>drill([...S.mine].sort((a,b)=>a.c-b.c).slice(0,10));
function dstep(){tok++;stopAll();const x=D.list[D.i];if(!x){const v=V;D=null;if(v){$('vdr').hidden=true;$('vout').hidden=false;return vgo(v.k)}return vhome()}
 D.base=think(x.f,{multi:3,depth:15,ms:1500}).catch(()=>null);B.set(x.f,x.f.split(' ')[1]==='b');B.on=true;B.onSquare=null;B.onMove=dmove;D.miss=false;$('dshow').hidden=false;$('dnext').textContent=D.i<D.list.length-1?'Skip':'Finish';say('vsay',`You played ${x.p} here`,`${D.i+1} of ${D.list.length}. What was wrong with it, and what is better?`)}
async function dmove(mv,slide){const t=tok,x=D.list[D.i],u=key(mv),m=B.play(mv,slide);B.on=false;const l=await D.base;if(t!==tok)return;if(!l)return engineErr('vsay');const c=await cost(x.f,u,l);if(t!==tok||!c)return;
 if(c.d<5){B.marks[m.to]='good';B.draw();beep('good');say('vsay',m.san+' is much better',why(x.f,u));if(!D.miss){x.c++;S.mine=S.mine.filter(y=>y.f!==x.f||x.c<2);const y=S.mine.find(y=>y.f===x.f);if(y)y.c=x.c}tick('rev');save();$('dshow').hidden=true;$('dnext').textContent=D.i<D.list.length-1?'Next position':'Finish'}
 else{D.miss=true;B.marks[m.to]='bad';B.draw();beep('bad');say('vsay',m.san+' still has a problem',c.reply?punish(c.after,c.reply,c.took):'Look for something stronger.');later(1300,()=>{B.undo();B.on=true})}}
$('dshow').onclick=async()=>{const t=tok,x=D.list[D.i],l=await D.base;if(t!==tok||!l)return;D.miss=true;if(B.g.fen()!==x.f)return;B.arrows=arrows(l);B.draw();say('vsay','Three better moves','Best: '+sanLine(x.f,l[0].pv,3)+'. '+why(x.f,l[0].pv[0])+' Now play one.')};
$('dnext').onclick=()=>{D.i++;dstep()};$('dstop').onclick=()=>{D.i=1e9;dstep()};

/* ================= openings ================= */
let O=null,opick=null;
const GAP=[1,3,7,16,35],parse=m=>{const a=[];for(const x of m.match(/\{[^}]*\}|\S+/g))x[0]==='{'?a.at(-1).note=x.slice(1,-1):a.push({san:x});return a};
const due=id=>{const o=S.op[id];return o&&o.due<=today()};
async function olist(){const q=$('osearch').value.trim().toLowerCase();$('oside').hidden=true;opick=null;
 if(q.length<2){$('olist').innerHTML=[...LINES].sort((a,b)=>due(b.id)-due(a.id)).map(l=>{const o=S.op[l.id];return`<button data-id="${l.id}">${esc(l.n)}<small>${l.s==='w'?'White':'Black'}, ${esc(l.vs)}. ${o?(due(l.id)?'<span class="up">Due today</span>':'Next on '+esc(o.due)):'New'}</small></button>`}).join('');return}
 try{const{list}=await openings();if($('osearch').value.trim().toLowerCase()!==q)return;const r=list.filter(o=>o.name.toLowerCase().includes(q)&&o.mv.split(' ').length>2).slice(0,60);$('olist').innerHTML=r.map(o=>`<button data-mv="${esc(o.mv)}" data-n="${esc(o.name)}">${esc(o.name)}<small>${esc(o.eco)}: ${esc(o.mv)}</small></button>`).join('')||'<p class="soft">No opening by that name.</p>'}catch{$('olist').innerHTML='<p class="soft">The opening list did not load.</p>'}}
$('osearch').oninput=olist;
$('olist').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.id){const l=LINES.find(x=>x.id===b.dataset.id);ostart({id:l.id,n:l.n,s:l.s,idea:l.idea,mv:parse(l.m)},S.op[l.id]?'test':'learn')}
 else{opick={n:b.dataset.n,mv:parse(b.dataset.mv)};$('oside').hidden=false;say('osay',opick.n,'Which side do you want to train?')}};
$('oside').onclick=e=>{const s=e.target.dataset.s;if(s&&opick)ostart({id:'x:'+opick.n,s,idea:'Play the moves in order.',...opick},'learn')};
function ohome(){O=null;tok++;B.set(new Chess().fen(),false);$('opick').hidden=false;$('orun').hidden=true;$('omoves').textContent='';olist();const n=LINES.filter(l=>due(l.id)).length;say('osay',n?n+' to repeat today':'Openings','Learn the idea behind each move, then play the line from memory. Lines come back after 1, 3, 7, 16 and 35 days.')}
function ostart(l,ph){tok++;O={l,ph,i:0,err:0};$('opick').hidden=true;$('orun').hidden=false;$('oagain').hidden=true;$('ohint').hidden=false;B.set(new Chess().fen(),l.s==='b');B.onSquare=null;B.onMove=omove;say('osay',ph==='learn'?l.n:'From memory: '+l.n,ph==='learn'?l.idea:'Find each move yourself.');ostep(true)}
function ostep(first){const{l,i}=O;$('omoves').textContent=l.mv.slice(0,i).map((m,k)=>(k%2?'':(k/2+1)+'. ')+m.san).join(' ');if(i>=l.mv.length||(i===l.mv.length-1&&B.g.turn()!==l.s))return odone();
 if(B.g.turn()===l.s){B.on=true;if(O.ph==='learn')oarrow()}else later(first?700:600,()=>{B.play(l.mv[O.i].san);O.i++;ostep()})}
function oarrow(){const m=new Chess(B.g.fen()).move(O.l.mv[O.i].san);B.arrows=[[m.from,m.to,COL[1]]];B.draw()}
function omove(mv,slide){const want=O.l.mv[O.i],m=B.play(mv,slide);if(m.san===want.san){B.on=false;O.i++;say('osay',m.san,want.note||'Right.');return later(want.note&&O.ph==='learn'?1500:350,()=>ostep())}
 O.err++;B.on=false;B.marks[m.to]='bad';B.draw();beep('bad');say('osay',m.san+' leaves the line','Look at the arrow. Why is that move better here?');later(850,()=>{B.undo();B.on=true;oarrow()})}
$('ohint').onclick=()=>{if(!O||!B.on)return;O.err++;oarrow();say('osay','Play '+O.l.mv[O.i].san,O.l.mv[O.i].note||'')};
function odone(){B.on=false;beep('good');if(O.ph==='learn'){say('osay','Now from memory','Same line, no arrows.');return later(1500,()=>ostart(O.l,'test'))}
 const id=O.l.id,o=S.op[id]||{lv:0};if(!O.err)o.lv=Math.min(GAP.length,o.lv+1);else o.lv=Math.max(0,o.lv-1);const d=new Date();d.setDate(d.getDate()+GAP[Math.max(0,o.lv-1)]);o.due=today(d);if(id[1]!==':')S.op[id]=o;tick('op');save();$('oagain').hidden=false;$('ohint').hidden=true;
 say('osay',O.err?`Finished with ${O.err} slip${O.err>1?'s':''}`:'Perfect recall',O.l.idea+(id[1]!==':'?' It comes back on '+o.due+'.':''))}
$('oagain').onclick=()=>ostart(O.l,'test');$('ostop').onclick=ohome;

/* ================= endgames ================= */
let E=null;
const GO={mate:'Give checkmate.',promote:'Promote and keep the win.',draw:'Hold the draw.'};
function ehome(){E=null;tok++;stopAll();B.set(new Chess().fen(),false);$('erun').hidden=true;$('elist').hidden=false;$('elist').innerHTML=ENDS.map(e=>`<button data-id="${e.id}">${esc(e.n)}<small>${GO[e.g]} ${S.end[e.id]?`<span class="up">Done ${+S.end[e.id]} time${S.end[e.id]>1?'s':''}</span>`:'Not done yet'}</small></button>`).join('');say('esay','Endgames','Play these out against the engine until they feel easy.')}
$('elist').onclick=e=>{const b=e.target.closest('button');if(b)estart(ENDS.find(x=>x.id===b.dataset.id))};
function estart(x){tok++;stopAll();E={x,n:0,help:false,over:false};$('elist').hidden=true;$('erun').hidden=false;B.set(x.f,x.f.split(' ')[1]==='b');E.me=x.f.split(' ')[1];B.on=true;B.onSquare=null;B.onMove=emove;say('esay',x.n,x.t+' '+GO[x.g])}
function ewin(){E.over=true;B.on=false;beep('good');if(!E.help)S.end[E.x.id]=(S.end[E.x.id]||0)+1;tick('end');save();say('esay','Done in '+E.n+' moves',E.help?'You used help, so it is not counted as solved. Restart and do it alone.':'Can you say the rule in one sentence?')}
function elose(t){E.over=true;B.on=false;beep('bad');say('esay',t,'Undo the last move or restart. '+E.x.t)}
function eend(){const g=B.g;if(!g.isGameOver())return false;if(g.isCheckmate())g.turn()!==E.me?ewin():elose('You were mated');else E.x.g==='draw'?ewin():elose(g.isStalemate()?'Stalemate':'That is a draw');return true}
async function emove(mv,slide){const t=tok;B.play(mv,slide);B.on=false;E.n++;if(eend())return;try{const l=await think(B.g.fen(),{multi:1,depth:14,ms:600});if(t!==tok||!l)return;B.play(uci(l[0].pv[0]));if(eend())return;
 const r=await think(B.g.fen(),{multi:1,depth:16,ms:600});if(t!==tok||!r)return;const cp=r[0].cp,q=B.g.board().flat().some(p=>p&&p.color===E.me&&p.type==='q');
 if(E.x.g==='promote'&&q&&cp>600)return ewin();if(E.x.g==='draw'&&cp<-600)return elose('The position is lost now');if(E.x.g==='draw'&&E.n>=15&&cp>-300)return ewin();
 B.on=true;if(E.x.g!=='draw'&&cp<100)say('esay','The win has slipped','Undo and look for the move that keeps control.');else say('esay','Your move',E.x.t)}catch{engineErr('esay')}}
$('ebest').onclick=async()=>{if(!E||E.over||!B.on)return;const t=tok,f=B.g.fen();E.help=true;const l=await think(f,{multi:1,depth:18,ms:1200}).catch(()=>null);if(t!==tok||!l||B.g.fen()!==f)return;B.arrows=arrows(l);B.draw();say('esay',sanLine(f,l[0].pv,1),why(f,l[0].pv[0]))};
$('eundo').onclick=()=>{if(!E||!E.n)return;tok++;stopAll();B.undo();if(B.g.turn()!==E.me)B.undo();E.n--;E.over=false;B.on=true;say('esay','Try again',E.x.t)};
$('eagain').onclick=()=>estart(E.x);$('estop').onclick=ehome;

/* ================= board vision ================= */
let Z=null,zint;
const SQ=[...'abcdefgh'].flatMap(f=>[1,2,3,4,5,6,7,8].map(r=>f+r));
const hops=(a,b)=>{const d=Math.abs(a.charCodeAt(0)-b.charCodeAt(0)),e=Math.abs(a[1]-b[1]);return d*e===2};
function dist(a,b){let s=[a],n=0;const see=new Set(s);while(!s.includes(b)){s=SQ.filter(x=>!see.has(x)&&s.some(y=>hops(x,y)));s.forEach(x=>see.add(x));n++}return n}
function zhome(){Z=null;tok++;clearInterval(zint);B.blind=false;B.onSquare=null;B.set(new Chess().fen(),$('bside').value==='b');$('blist').hidden=false;$('bstop').hidden=true;$('bclock').textContent='';$('bscore').textContent='0';const b=S.vis;say('bsay','Board vision',`Best scores: squares ${b.sq??'none'}, knight ${b.kn??'none'}, loose pieces ${b.lo??'none'}.`)}
function zend(t,sub){const k=Z.k,s=Z.s,rec=s>(S.vis[k]??-1);if(rec)S.vis[k]=s;tick('vis');save();zhome();$('bscore').textContent=s;say('bsay',rec&&s?'New best: '+t:t,sub)}
$('blist').onclick=e=>{const k=e.target.closest('button')?.dataset.b;if(!k)return;tok++;Z={k,s:0,n:0};$('blist').hidden=true;$('bstop').hidden=false;$('bscore').textContent='0';B.on=false;B.flip=$('bside').value==='b';B.marks={};B.last=[];B.arrows=[];
 if(k==='sq'){B.blind=true;B.g=empty();B.draw();Z.end=Date.now()+30000;zint=setInterval(()=>{const s=Math.ceil((Z.end-Date.now())/1000);$('bclock').textContent=Math.max(0,s)+'s';if(s<=0)zend(Z.s+' squares','Notation gets easier when the board has names.')},200);const nx=()=>{let q;do q=any(SQ);while(q===Z.q);Z.q=q;say('bsay','Click '+q)};nx();B.onSquare=s=>{const ok=s===Z.q;if(ok){Z.s++;$('bscore').textContent=Z.s}B.marks={[s]:ok?'good':'bad'};B.draw();beep(ok?'move':'bad');if(ok)nx()}}
 if(k==='kn')knight();if(k==='lo')loose()};
$('bstop').onclick=zhome;$('bside').onchange=()=>zhome();
function knight(){if(Z.n++>=5)return zend(Z.s+' of 5 shortest routes','Which squares did you jump to first: near the target, or toward the centre?');let a,b;do{a=any(SQ);b=any(SQ)}while(a===b||dist(a,b)<2);let c=0,at=a;const min=dist(a,b);const dr=()=>{B.g=empty();B.g.put({type:'n',color:'w'},at);B.marks={[b]:'ring'};B.draw()};$('bclock').textContent=Z.n+' of 5';dr();say('bsay','Reach '+b,`The shortest way takes ${min} jumps.`);
 B.onSquare=s=>{if(!hops(at,s))return;at=s;c++;beep('move');dr();if(s===b){B.onSquare=null;const ok=c===min;if(ok)Z.s++;$('bscore').textContent=Z.s;beep(ok?'good':'bad');say('bsay',ok?'Shortest route':`${c} jumps, ${min} was possible`);later(1100,knight)}}}
async function loose(){if(Z.n++>=8)return zend(Z.s+' of 8 positions','Loose pieces are what most forks and pins are aimed at.');const t=tok;let g,want,me;try{const a=await pool(500,1300);if(t!==tok)return;for(let q=0;q<60;q++){const p=any(a);g=new Chess(p.fen);g.move(uci(p.mv[0]));me=g.turn();const op=me==='w'?'b':'w';want=g.board().flat().filter(x=>x&&x.color===op&&!'kp'.includes(x.type)&&!g.attackers(x.square,op).length).map(x=>x.square);if(want.length>1)break}}catch{return say('bsay','The positions did not load')}
 B.set(g.fen(),me==='b');$('bclock').textContent=Z.n+' of 8';const got=new Set;let bad=0;const left=()=>say('bsay',`Find ${want.length-got.size} loose ${me==='w'?'black':'white'} piece${want.length-got.size===1?'':'s'}`,'Loose means no other piece protects it. Pawns and kings do not count.');left();
 B.onSquare=s=>{const p=g.get(s);if(!p||p.color===me||got.has(s))return;if(want.includes(s)){got.add(s);B.marks[s]='good';beep('move')}else{bad++;B.marks[s]='bad';beep('bad');B.arrows=g.attackers(s,p.color).slice(0,1).map(f=>[f,s,'#e0523f'])}B.draw();if(got.size===want.length){B.onSquare=null;if(!bad)Z.s++;$('bscore').textContent=Z.s;say('bsay',bad?'Found them, with a miss':'All of them');later(1000,loose)}else left()}}

/* ================= today ================= */
const PLANS={15:{puz:8,miss:3,vis:1},30:{puz:12,miss:3,op:1,end:1,vis:1},60:{puz:20,miss:5,rush:1,op:1,end:1,game:1,rev:1}};
const TASK={puz:['Rated puzzles','wn','puzzles','Slow and accurate. Say your move and their best reply before you touch a piece.'],miss:['Redo missed puzzles','bn','puzzles','The patterns you miss are the ones to repeat.'],vis:['Board vision','bk','vision','Two minutes to stop hanging pieces.'],op:['One opening line','wp','openings','Learn why each move is played.'],end:['One endgame','wk','endgames','Turn winning positions into wins.'],rush:['One puzzle rush','wq','rush','Speed for the patterns you already know.'],game:['A game with the coach','wr','play','Choose first, then compare with the top 3.'],rev:['Review a game','wb','review','Paste your last chess.com loss and fix one mistake.']};
const weakest=()=>{const a=['m','f','e','p','o'].map(k=>[k,...(S.th[k]||[0,0])]).filter(x=>x[2]>=5).sort((x,y)=>x[1]/x[2]-y[1]/y[2]);return a[0]};
const TH={m:'Checkmate',f:'Fork',e:'Endgame',p:'Promotion',o:'Other tactics'};
function home(){$('mins').value=S.mins;const d=S.days[today()]||{},plan=Object.entries(PLANS[S.mins]||PLANS[30]).map(([k,n])=>{let c=Math.min(n,d[k]||0),none=k==='miss'&&!S.miss.length&&c<n;return{k,n,c,none,ok:c>=n||none}}),left=plan.filter(p=>!p.ok).length;
 $('planline').textContent=left?`${left} of ${plan.length} left. Start at the top.`:'All done. Play a real game now and try one thing you practised.';const last=S.log.at(-1),ds=dayStreak();
 $('cards').innerHTML=[[S.r,'puzzle rating'],[ds,ds===1?'day in a row':'days in a row'],[last?last.r:'\u2013','chess.com, goal '+S.goal],[S.rush[180]??'\u2013','best 3 minute rush']].map(([a,b])=>`<div><b>${esc(a)}</b><span class="soft">${esc(b)}</span></div>`).join('');
 $('tasks').innerHTML=plan.map(p=>{const[n,i,v,t]=TASK[p.k];return`<div class="task ${p.ok?'done':''}"><i class="${i}"></i><div><h3>${n}${p.none?': nothing waiting':`: ${p.c} of ${p.n}`}</h3><p>${t}</p></div><div class="m" style="--w:${p.none?100:p.c/p.n*100}%"></div><button data-k="${p.k}" data-v="${v}" class="${!p.ok&&plan.find(q=>!q.ok)===p?'main':''}">${p.ok?'More':'Start'}</button></div>`}).join('');
 const r=last?.r||S.r;$('habits').innerHTML=(r<1000?['Before every move, check: can they take something for free?','Count attackers and defenders before any capture.','Castle by move 10 and bring out every piece once.','Play 10 minute games or longer, so there is time to check.']:r<1500?['Look at their checks, captures and threats before your own plan.','Trade pieces when ahead, pawns when behind.','Learn one opening for White and two for Black, then stop switching.','Review every loss and name the move where it turned.']:['Ask which piece is worst placed, and improve that one.','Calculate forcing lines to the end before you stop.','Study rook endings, since they come up the most.','Keep a list of the mistakes you repeat.']).map(x=>`<li>${x}</li>`).join('');
 const w=weakest();$('weak').textContent=w?`${TH[w[0]]}: ${w[1]} of ${w[2]} solved first try${w[1]===w[2]?'. Nothing weak yet, so raise the difficulty':''}.`:'Solve a few more puzzles and your weakest theme shows up here. Until then, mates in one are the best start.';$('weakgo').dataset.t=w?({o:''}[w[0]]??w[0]):'m1'}
$('mins').onchange=e=>{S.mins=+e.target.value;save();home()};$('tasks').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.k==='miss')S.mode='missed';if(b.dataset.k==='puz'){S.mode='rated'}location.hash=b.dataset.v};
$('weakgo').onclick=e=>{S.mode='rated';S.theme=e.target.dataset.t;save();location.hash='puzzles'};

/* ================= progress ================= */
function chart(id,a,goal){const s=$(id),w=s.clientWidth,h=170;if(!w)return;s.setAttribute('viewBox',`0 0 ${w} ${h}`);if(!a.length){s.innerHTML=`<text x="0" y="60" fill="var(--soft)" font-size="16">No ratings logged yet. Add today's below.</text>`;return}
 const all=goal?[...a,goal]:a,lo=Math.floor((Math.min(...all)-30)/50)*50,hi=Math.ceil((Math.max(...all)+30)/50)*50,X=k=>46+(a.length<2?0:k/(a.length-1)*(w-56)),Y=v=>12+(hi-v)/(hi-lo)*(h-28);
 s.innerHTML=[lo,hi].map(v=>`<line x1="46" x2="${w}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="0" y="${Y(v)+5}" fill="var(--soft)" font-size="14">${v}</text>`).join('')+(goal?`<line x1="46" x2="${w}" y1="${Y(goal)}" y2="${Y(goal)}" stroke="var(--warn)" stroke-dasharray="5 5"/><text x="${w}" y="${Y(goal)-6}" text-anchor="end" fill="var(--warn)" font-size="14">Goal ${goal}</text>`:'')+`<polyline points="${a.map((v,k)=>X(k).toFixed(1)+','+Y(v).toFixed(1)).join(' ')}" fill="none" stroke="var(--go)" stroke-width="3" stroke-linejoin="round"/><circle cx="${X(a.length-1)}" cy="${Y(a.at(-1))}" r="5" fill="var(--go)"/>`}
const charts=()=>{if(view!=='progress')return;chart('c1',S.hist.map(Number));chart('c2',S.log.map(x=>+x.r),+S.goal)};
function progress(){charts();$('sync').textContent=syncNote();$('goal').value=S.goal;$('skin').value=S.skin;$('sound').checked=S.sound;const l=S.log.at(-1);$('logline').textContent=l?`${l.r} on ${l.d}. ${S.goal>l.r?S.goal-l.r+' to go.':'Goal reached. Set a new one.'}`:'';
 $('bars').innerHTML=Object.entries(TH).map(([k,n])=>{const[a,b]=(S.th[k]||[0,0]).map(Number);return`<div class="bar"><span>${n}</span><div class="m" style="--w:${b?a/b*100:0}%"></div><span>${b?a+' of '+b:'none yet'}</span></div>`}).join('');
 $('days').innerHTML=Array.from({length:28},(_,k)=>{const d=new Date();d.setDate(d.getDate()-27+k);const o=S.days[today(d)],n=o?Object.values(o).reduce((a,b)=>a+Number(b),0):0;return`<i title="${today(d)}: ${n} done" style="${n?`background:color-mix(in srgb,var(--go) ${clamp(30+n*4,30,100)}%,var(--up))`:''}"></i>`}).join('')}
$('logadd').onclick=()=>{S.goal=clamp(+$('goal').value||S.goal,100,3300);const r=+$('logr').value;if(r){const d=today();S.log=S.log.filter(x=>x.d!==d);S.log.push({d,r:clamp(r,100,3300)});S.log=S.log.slice(-400);$('logr').value=''}save();progress()};
$('skin').onchange=e=>{S.skin=e.target.value;save();skin()};$('sound').onchange=e=>{S.sound=e.target.checked;save()};
$('apply').onclick=()=>{const v=+$('setr').value;if(!v)return $('setr').focus();S.r=clamp(v,400,3000);S.hist.push(S.r);$('setr').value='';save();progress()};
let sure;$('reset').onclick=e=>{const b=e.target;if(b.textContent==='Erase progress'){b.textContent='Tap again to erase';sure=setTimeout(()=>b.textContent='Erase progress',4000);return}clearTimeout(sure);b.textContent='Erase progress';wipe();G=null;skin();progress()};
const skin=()=>document.documentElement.dataset.skin=S.skin;const ro=new ResizeObserver(charts);ro.observe($('c1'));

/* ================= moving between areas ================= */
const ENTER={home,progress,puzzles(){B.blind=false;pcontrols();head();nextPuzzle()},rush:rushIdle,play(){$('coach').value=S.coach;$('bot').value=S.bot;newGame(S.game?.side||'w',S.game?.pgn)},review(){vhome();if(pending){const p=pending;pending=null;review(p.pgn,p.side)}},openings:ohome,endgames:ehome,vision:zhome};
function route(){const v=ENTER[location.hash.slice(1)]?location.hash.slice(1):'home';if(R)rushEnd();clearInterval(zint);tok++;stopAll();view=v;B.blind=false;B.onSquare=null;B.on=false;B.arrows=[];
 const page=v==='home'||v==='progress';$('stage').hidden=page;document.querySelectorAll('[id^=v-]').forEach(s=>{if(['v-puzzles','v-rush','v-play','v-review','v-openings','v-endgames','v-vision','v-home','v-progress'].includes(s.id))s.hidden=s.id!=='v-'+v});
 document.querySelectorAll('nav a').forEach(a=>{const on=a.hash==='#'+v;on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');if(on&&innerWidth<=900)a.parentNode.scrollLeft=a.offsetLeft-60});ENTER[v]();scrollTo(0,0)}
addEventListener('hashchange',route);
addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(!d)return;if(view==='puzzles'&&P.state==='done'){pgo(pos+d);e.preventDefault()}if(view==='review'&&V&&!D){vgo(V.k+d);e.preventDefault()}});
skin();route();connect(newer=>{if(newer){skin();if(view==='home'||view==='progress'||(view==='puzzles'&&P.state!=='done'&&!counted)||(view==='play'&&!B.g.history().length))route()}else if(view==='progress')$('sync').textContent=syncNote()});
