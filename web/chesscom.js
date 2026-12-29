// Ratings and finished games from chess.com's public data feed. Read only, no sign-in.
import {S,save,today,esc} from './core.js';
const $=i=>document.getElementById(i),KINDS=['rapid','blitz','bullet','daily'],cap=s=>s[0].toUpperCase()+s.slice(1),API='https://api.chess.com/pub/player/';
let games=[],busy=false,err='',shown=null,checked=0;
document.head.insertAdjacentHTML('beforeend',`<style>.cc{display:flex;flex-wrap:wrap;gap:12px 24px;align-items:center;background:var(--deep);border-radius:8px;padding:14px 18px}.cc form{display:flex;flex-wrap:wrap;gap:10px;align-items:end;flex:1 1 100%}.cc form label{flex:1 1 200px}.cc .k{background:none;border:0;padding:4px 0;text-align:left;border-bottom:3px solid transparent;border-radius:0;font-weight:500;color:var(--soft)}.cc .k b{display:block;font-size:28px;line-height:1;color:var(--ink);font-weight:800}.cc .k[aria-pressed=true]{border-color:var(--go)}.cc .end{margin-left:auto;display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:14px}.cc p{flex:1 1 100%;font-size:15px}#ccgames .w{color:var(--ok)}#ccgames .l{color:var(--no)}</style>`);

async function get(path){let r;try{r=await fetch(API+path)}catch{throw Error('chess.com did not answer. Try again in a minute.')}
 if(r.status===404||r.status===410)throw Error('chess.com has no player by that name.');if(r.status===429)throw Error('chess.com asked us to slow down. Try again in a few minutes.');if(!r.ok)throw Error('chess.com did not answer. Try again in a minute.');return r.json()}
const mine=(g,u)=>(g.white.username.toLowerCase()===u?'white':'black');
const DRAWS=['agreed','repetition','stalemate','insufficient','50move','timevsinsufficient'];
/* one rating a day for the chart: the last game of each day in the chosen kind */
function fillLog(){const c=S.cc,by=new Map(S.log.filter(x=>!x.cc).map(x=>[x.d,x]));for(const g of [...games].reverse())if(g.time_class===c.k&&g.rated!==false)by.set(today(new Date(g.end_time*1000)),{d:today(new Date(g.end_time*1000)),r:g[mine(g,c.u)].rating,cc:1});
 const r=c.r[c.k];if(r)by.set(today(new Date(r[1]*1000)),{d:today(new Date(r[1]*1000)),r:r[0],cc:1});
 for(const x of S.log)if(x.cc&&x.k===c.k&&!by.has(x.d))by.set(x.d,x);const log=[...by.values()].map(x=>x.cc?{...x,k:c.k}:x).sort((a,b)=>a.d<b.d?-1:1).slice(-400);if(JSON.stringify(log)===JSON.stringify(S.log))return false;S.log=log;return true}
async function refresh(name){if(busy)return;const u=(name||S.cc?.u||'').trim().toLowerCase();if(!/^[a-z0-9_-]{3,25}$/.test(u)){if(name!==undefined){err='Type your chess.com username.';draw()}return}
 busy=true;err='';draw();
 try{const st=await get(u+'/stats'),r={};for(const k of KINDS){const x=st['chess_'+k]?.last;if(x&&Number.isFinite(x.rating))r[k]=[x.rating,x.date]}
  const first=u!==S.cc?.u||!games.length,{archives=[]}=await get(u+'/games/archives'),got=[];
  for(const a of archives.slice(first?-4:-1).reverse()){const m=a.match(/\/games\/(\d{4}\/\d{2})$/);if(m)got.push(...((await get(u+'/games/'+m[1])).games||[]))}
  const all=new Map((u===S.cc?.u?games:[]).map(g=>[g.url,g]));for(const g of got)if(g.rules==='chess'&&g.pgn&&g.white&&g.black)all.set(g.url,g);
  games=[...all.values()].sort((a,b)=>b.end_time-a.end_time);
  const was=JSON.stringify([S.cc,S.name]),keep=u===S.cc?.u&&r[S.cc.k]?S.cc.k:null;if(u!==S.cc?.u)S.log=S.log.filter(x=>!x.cc);
  S.cc={u,k:keep||Object.keys(r).sort((a,b)=>r[b][1]-r[a][1])[0]||'rapid',r};S.name=u;const moved=fillLog();checked=Date.now();if(moved||was!==JSON.stringify([S.cc,S.name]))save();
 }catch(e){err=e.message}
 busy=false;repaint()}
/* the app draws its own cards and charts, so ask it to draw again */
function repaint(){const v=location.hash.slice(1)||'home';if(v==='home'||v==='progress'){const y=scrollY;dispatchEvent(new Event('hashchange'));scrollTo(0,y)}else draw()}
const ago=t=>{const m=Math.round((Date.now()-t)/60000);return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' days ago'};
function panel(box){const c=S.cc;box.className='cc';box.textContent='';
 if(!c){box.innerHTML='<form><label>Connect chess.com: your username there<input name="ccuser" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="25"></label><button class="main">Connect</button></form><p class="soft">Only public ratings and finished games are read. No password needed.</p>';const f=box.firstChild;f.querySelector('button').disabled=busy;if(busy)f.querySelector('button').textContent='Checking';f.onsubmit=e=>{e.preventDefault();refresh(f.ccuser.value)}}
 else{for(const k of KINDS)if(c.r[k]){const b=document.createElement('button');b.type='button';b.className='k';b.setAttribute('aria-pressed',k===c.k);b.title='Track '+k;b.innerHTML='<b></b>';b.firstChild.textContent=c.r[k][0];b.append(cap(k));b.onclick=()=>{S.cc.k=k;fillLog();save();repaint()};box.append(b)}
  const e=document.createElement('div');e.className='end soft';e.innerHTML='<span></span><button type="button">Refresh</button><button type="button">Disconnect</button>';const l=c.r[c.k];e.firstChild.textContent=c.u+(l?', last '+c.k+' game '+ago(l[1]*1000):'');const[a,d]=e.querySelectorAll('button');a.disabled=busy;a.textContent=busy?'Checking':'Refresh';a.onclick=()=>refresh();d.onclick=()=>{S.cc=null;S.log=S.log.filter(x=>!x.cc);games=[];err='';save();repaint()};box.append(e)}
 if(err){const p=document.createElement('p');p.className='down';p.setAttribute('role','alert');p.textContent=err;box.append(p)}}
function list(){let l=$('ccgames');if(!l){l=document.createElement('div');l.id='ccgames';$('vin').prepend(l)}if(!S.cc){l.innerHTML='<p class="soft">Connect chess.com on the Today page to review your games in one click.</p>';return}
 l.innerHTML='<h3>My chess.com games</h3><div class="list" style="max-height:300px">'+(games.slice(0,40).map((g,i)=>{const me=mine(g,S.cc.u),op=me==='white'?'black':'white',r=g[me].result,[t,c]=r==='win'?['Won','w']:DRAWS.includes(r)?['Drew','']:['Lost','l'];return`<button type="button" data-i="${i}"><span><span class="${c}">${t}</span> against ${esc(g[op].username)} (${+g[op].rating})</span><small>${esc(cap(String(g.time_class)))}, you had ${me}, ${esc(new Date(g.end_time*1000).toLocaleDateString(undefined,{day:'numeric',month:'short'}))}</small></button>`}).join('')||`<p class="soft">${busy?'Loading your games.':err?esc(err):'No recent games found.'}</p>`)+'</div>';
 l.onclick=e=>{const b=e.target.closest('button');if(!b)return;const g=games[b.dataset.i];$('pgn').value=g.pgn;$('uname').value=S.cc.u;$('vgo').click();$('pgn').value=''}}
function draw(){shown=S.cc?.u||'';for(const[id,after]of[['cchome','#v-home .top'],['ccprog','#v-progress h1']]){let b=$(id);if(!b){b=document.createElement('div');b.id=id;document.querySelector(after).after(b)}if(!b.contains(document.activeElement)||document.activeElement.tagName!=='INPUT'||busy||err||S.cc)panel(b)}list()}
const due=()=>S.cc&&!busy&&document.visibilityState==='visible'&&Date.now()-checked>6e5;
addEventListener('hashchange',draw);addEventListener('focus',()=>{if(due())refresh()});draw();
setTimeout(()=>{if(S.cc)refresh();setInterval(()=>{if((S.cc?.u||'')!==shown){draw();games=[];checked=0}if(due()){checked=Date.now();refresh()}},3000)},2500);
