/* ================= play with the coach ================= */
/* The build puts this section into app.js, so it shares that file's board (B), saved state (S) and helpers. */
/* name, chance of a random move, moves considered, how loosely it picks among them, depth */
const BOTS=[['Beginner',.45,8,160,4],['Novice',.22,8,110,5],['Casual',.09,6,70,6],['Club',.03,5,40,7],['Strong',0,3,12,8],['Full strength',0,1,0,18]];
const TIMES=[['','No timer'],['60','1 min'],['120+1','2 min + 1 sec'],['180','3 min'],['180+2','3 min + 2 sec'],['300','5 min'],['300+3','5 min + 3 sec'],['600','10 min'],['900+10','15 min + 10 sec'],['1800','30 min']];
document.head.insertAdjacentHTML('beforeend',`<style>#gclk{display:grid;grid-template-columns:1fr 1fr;gap:8px}#gclk div{background:var(--nav);border-radius:8px;padding:8px 14px;color:var(--soft);font-size:14px;line-height:1.3}#gclk b{display:block;font-size:34px;line-height:1.1;font-weight:800;font-variant-numeric:tabular-nums}#gclk .run{background:var(--lt);color:#4a463f}#gclk .run b{color:#262421}#gclk .low b{color:var(--no)}#gclk .run.low{background:#c9372c;color:#fff}#gclk .run.low b{color:#fff}</style>`);
$('gsay').insertAdjacentHTML('beforebegin','<div id="gclk" hidden><div id="gck1"><span></span><b></b></div><div id="gck2"><span>You</span><b></b></div></div>');
$('coach').parentNode.insertAdjacentHTML('beforebegin','<label>Timer for each side<select id="tc"></select></label>');
$('tc').innerHTML=TIMES.map(([v,n])=>`<option value="${v}">${n}</option>`).join('');
$('bot').innerHTML=BOTS.map((b,i)=>`<option value="${i}">${b[0]}</option>`).join('');
let G=null;
/* ---------- clocks: G.clk holds milliseconds left, G.run says whose clock is moving ---------- */
const newClock=tc=>{if(!tc)return null;const[a,b=0]=tc.split('+').map(Number);return{w:a*1000,b:a*1000,inc:b*1000}};
const left=c=>Math.max(0,G.clk[c]-(G.run?.c===c?performance.now()-G.run.t:0));
const fmt=ms=>{const s=ms/1000;return s<20?'0:'+(Math.floor(s*10)/10).toFixed(1).padStart(4,'0'):Math.floor(Math.ceil(s)/60)+':'+String(Math.ceil(s)%60).padStart(2,'0')};
function clkDraw(){const on=!!G?.clk;$('gclk').hidden=!on;if(!on)return;for(const[id,c]of[['gck1',G.side==='w'?'b':'w'],['gck2',G.side]]){const e=$(id),ms=left(c);e.lastChild.textContent=fmt(ms);e.className=(G.run?.c===c?'run ':'')+(ms<20000?'low':'')}$('gck1').firstChild.textContent=BOTS[S.bot]?.[0]||'Bot'}
/* nobody's time runs until both sides have made a move */
function clkGo(){if(!G?.clk||G.over)return;G.run=B.g.history().length>1?{c:B.g.turn(),t:performance.now()}:null;clkDraw()}
function clkStop(moved){if(!G?.clk||!G.run)return;const c=G.run.c;G.clk[c]=left(c)+(moved?G.clk.inc:0);G.run=null;clkDraw()}
setInterval(()=>{if(!G?.clk||!G.run)return;if(view!=='play'){clkStop();if(S.game)S.game.clk=G.clk;return}
 const c=G.run.c,ms=left(c);if(ms<=0){G.clk[c]=0;G.run=null;tok++;stopAll();$('promo')?.remove();return over('time',c)}if(c===G.side&&ms<10000&&!G.warned){G.warned=true;beep('bad')}clkDraw()},100);

function gsave(){S.game=G&&!G.over?{pgn:B.g.pgn(),side:G.side,clk:G.clk}:null;save()}
function gmoves(){$('gmoves').textContent=B.g.history().map((s,k)=>(k%2?'':(k/2+1)+'. ')+s).join(' ');$('gmoves').scrollTop=1e6;const h=B.g.history(),t=tok;openingOf(h).then(o=>{if(t===tok&&view==='play')$('gname').textContent=o?'Opening: '+o.name:''})}
function newGame(side,pgn,clk){tok++;stopAll();side=side==='r'?any(['w','b']):side;G={side,over:false,base:null,run:null,clk:pgn?clk||null:newClock(S.tc)};B.set(new Chess().fen(),side==='b');if(pgn){try{const g=new Chess();g.loadPgn(pgn);B.g=g;const h=g.history({verbose:true}).at(-1);B.last=h?[h.from,h.to]:[];B.draw()}catch{}}
 $('gtop').textContent='';$('gdecide').hidden=$('greview').hidden=true;$('gacts').hidden=false;B.onSquare=null;B.onMove=gameMove;gmoves();gsave();clkDraw();turn()}
const took=()=>{const h=B.g.history({verbose:true}).at(-1);return h?.captured&&h.to};
function turn(){if(B.g.isGameOver())return over();B.g.turn()===G.side?myTurn():botTurn()}
async function myTurn(){const t=tok,fen=B.g.fen();B.on=true;clkGo();$('gshow').hidden=S.coach!=='guess';if(!$('gtop').textContent||S.coach!=='guess')say('gsay','Your move','What did their last move threaten?');else $('gsay').insertAdjacentHTML('beforeend',' <span>Your move now. What do they threaten?</span>');
 if(S.coach==='off'){G.base=null;return}G.base=think(fen,{multi:3,depth:18,ms:1000}).catch(()=>{G.base=null;if(t===tok)engineErr('gsay');return null});if(S.coach==='always')reveal()}
async function reveal(){const t=tok,fen=B.g.fen(),l=await(G.base??=think(fen,{multi:3,depth:18,ms:1000}).catch(()=>null));if(t!==tok||!l||B.g.fen()!==fen)return;top3('gtop',fen,l,null,took());B.arrows=arrows(l);B.draw();say('gsay','Three good moves','Which one fits a plan you can explain?')}
$('gshow').onclick=()=>{if(B.on)reveal()};
async function gameMove(mv,slide){const fen=B.g.fen(),u=key(mv),base=G.base,tk=took();clkStop(true);const m=B.play(mv,slide);B.on=false;gmoves();gsave();if(!base||S.coach==='off'){$('gtop').textContent='';return turn()}
 const t=tok;say('gsay',m.san,'Comparing it with the best moves.');const l=await base;if(t!==tok)return;if(!l||!l.length)return turn();let c;try{c=await cost(fen,u,l)}catch{return turn()}if(t!==tok||!c)return;
 const[w]=judge(c.d),same=u===l[0].pv[0];top3('gtop',fen,l,u,tk);
 if(c.d<10){say('gsay',same?m.san+' is the best move':`${m.san}: ${w.toLowerCase()}`,same?why(fen,u,tk):c.d<2?'As good as the top choice.':'Playable. Compare it with the first line below.');return turn()}
 addMine(fen,l[0].pv[0],m.san);save();say('gsay',`${m.san}: ${w.toLowerCase()}`,(c.reply?punish(c.after,c.reply,c.took):'There was much better.')+' See the top 3 below, then decide.'+(G.clk?' Your clock is paused.':''));beep('bad');$('gdecide').hidden=false}
$('gundo').onclick=()=>{$('gdecide').hidden=true;B.undo();gmoves();gsave();$('gtop').textContent='';myTurn()};
$('gkeep').onclick=()=>{$('gdecide').hidden=true;turn()};
async function botTurn(){clkGo();const t=tok,b=BOTS[S.bot]||BOTS[1],have=G.clk?G.clk[B.g.turn()]:1e9;let u;try{const legal=B.g.moves({verbose:true});if(Math.random()<b[1])u=key(any(legal));else{const l=await think(B.g.fen(),{multi:b[2],depth:b[4],ms:Math.min(b[4]>12?1200:500,have/25)});if(t!==tok||!l)return;const w=l.map(x=>b[3]?Math.exp((x.cp-l[0].cp)/b[3]):0);w[0]=Math.max(w[0],1);let r=Math.random()*w.reduce((a,c)=>a+c,0),k=0;while(k<w.length-1&&(r-=w[k])>0)k++;u=l[k].pv[0]}}catch{clkStop();return engineErr('gsay')}
 later(Math.min(350,have/10)+(G.clk?Math.random()*Math.min(2500,have/40):0),()=>{clkStop(true);B.play(uci(u));gmoves();gsave();turn()})}
/* how: nothing for a finished board, 'resign', or 'time' with the side that ran out */
function over(how,who){clkStop();G.over=true;B.on=false;const g=B.g,me=G.side,mate=!how&&g.isCheckmate();let win1=mate?(g.turn()==='w'?'b':'w'):how==='resign'?(me==='w'?'b':'w'):null;
 if(how==='time'){const o=who==='w'?'b':'w',men=g.board().flat().filter(p=>p&&p.color===o&&p.type!=='k').map(p=>p.type);win1=men.length&&!(men.length===1&&'nb'.includes(men[0]))?o:null}
 const res=win1?(win1==='w'?'1-0':'0-1'):'1/2-1/2',won=win1===me;S.games.unshift({pgn:g.pgn(),side:me,res,bot:BOTS[S.bot][0],d:today()});S.games.length=Math.min(S.games.length,20);tick('game');S.game=null;save();if(won)beep('good');clkDraw();
 say('gsay',how==='resign'?'You resigned':how==='time'?(who===me?(win1?'Your time ran out. You lost':'Your time ran out, but they cannot give mate. Draw'):won?'Their time ran out. You won':'Their time ran out, but you cannot give mate. Draw'):won?'Checkmate. You won':mate?'Checkmate. You lost':'Draw','Where did the game turn? Review it and check your guess.');$('greview').hidden=false;$('gacts').hidden=$('gdecide').hidden=true}
$('gresign').onclick=()=>{if(!G||G.over)return;tok++;stopAll();over('resign')};
$('gback').onclick=()=>{if(!G||G.over||!B.g.history().length)return;tok++;stopAll();clkStop();$('gdecide').hidden=true;$('gtop').textContent='';if(B.g.turn()!==G.side)B.undo();else{B.undo();B.undo()}gmoves();gsave();turn()};
$('gnew').onclick=()=>newGame($('gside').value);$('greview').onclick=()=>{pending=S.games[0];location.hash='review'};
$('coach').onchange=e=>{S.coach=e.target.value;save();if(G&&!G.over&&B.on){$('gtop').textContent='';B.arrows=[];B.draw();myTurn()}};$('bot').onchange=e=>{S.bot=+e.target.value;save();clkDraw()};
/* a new timer starts at once if no move has been made, otherwise with the next game */
$('tc').onchange=e=>{S.tc=e.target.value;save();if(!G||G.over||B.g.history().length<2)newGame(G?.side||'w');else say('gsay','Timer set for the next game','Press Start a new game to use it now.')};
