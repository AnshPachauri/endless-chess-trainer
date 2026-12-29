// Sign-in for the public site. core.js asks window.claude for a place to keep progress; here that place is /api/account.
{
const KEY='endless-chess-v1',OWN='endless-chess-owner',$=i=>document.getElementById(i);
const read=()=>{try{const v=JSON.parse(localStorage.getItem(KEY));return v&&Array.isArray(v.seen)?v:null}catch{return null}};
const write=s=>{try{s?localStorage.setItem(KEY,JSON.stringify(s)):localStorage.removeItem(KEY)}catch{}};
const owner=v=>{try{if(v===undefined)return localStorage.getItem(OWN);v?localStorage.setItem(OWN,v):localStorage.removeItem(OWN)}catch{return null}};
async function call(body){let r;try{r=await fetch('/api/account',body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'})}catch{return{status:0,error:'No connection. Check your internet and try again.'}}
 let j={};try{j=await r.json()}catch{}return{...j,status:r.status,error:r.ok?null:j.error||'Something went wrong. Try again.'}}

/* join two copies of one person's progress: the busier copy leads, and nothing finished in the other is lost */
const same=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort((p,q)=>p[0]<q[0]?-1:1)):x);
function merge(a,b){if(!a||!b)return a||b;if((a.ep||0)!==(b.ep||0))return(a.ep||0)>(b.ep||0)?a:b;if(a.n===b.n&&same(a)===same(b))return a;
 const[x,y]=a.n>b.n?[a,b]:[b,a],o={...x},max=(p={},q={})=>{const r={...p};for(const k in q)r[k]=Math.max(r[k]||0,q[k]||0);return r},by=(p=[],q=[],f)=>{const m=new Map(q.map(i=>[f(i),i]));for(const i of p)m.set(f(i),i);return[...m.values()]};
 const had=new Set(x.seen);o.seen=[...y.seen.filter(i=>!had.has(i)),...x.seen].slice(-8000);
 o.miss=by(x.miss,(y.miss||[]).filter(m=>!had.has(m[0])),m=>m[0]).slice(-300);o.mine=by(x.mine,y.mine,m=>m.f).slice(-120);
 o.games=by(x.games,y.games,g=>g.d+g.pgn).sort((p,q)=>p.d<q.d?1:p.d>q.d?-1:0).slice(0,20);o.log=by(x.log,y.log,l=>l.d).sort((p,q)=>p.d<q.d?-1:1).slice(-400);
 o.rush=max(x.rush,y.rush);o.vis=max(x.vis,y.vis);o.end=max(x.end,y.end);o.best=Math.max(x.best||0,y.best||0);
 o.days={...x.days};for(const d in y.days||{})o.days[d]=max(o.days[d],y.days[d]);o.op={...y.op,...x.op};for(const k in y.op||{})if(y.op[k].due>(o.op[k]?.due||''))o.op[k]=y.op[k];
 o.n=x.n+1;return o}

let me=null,ver=0,other=null;
const boot=call().then(r=>{if(r.status!==200||!r.ready){if(owner())bar(true);return null}
 if(!r.user){bar(true);return null}
 me=r.user;ver=r.ver;if(owner()!==me.id){write(r.state);owner(me.id);location.reload();return new Promise(()=>{})}
 bar(false);return r});
const doc={async get(){const r=await boot,s=merge(r.state,read());if(r.state&&s.n!==r.state.n)setTimeout(()=>doc.set(s).catch(()=>{}),0);return{exists:!!r.state,data:()=>s,metadata:{}}},
 async set(state){for(let k=0;k<4;k++){const r=await call({a:'save',state:other?merge(state,other):state,ver});if(r.status===200){ver=r.ver;return}
  if(r.status===409){ver=r.ver;other=r.state;continue}if(r.status===401){me=null;bar(true)}throw Error(r.error)}throw Error('busy')}};
if(!window.claude)window.claude={use:async n=>await boot?(n==='db'?{doc:()=>doc}:n==='user'?{id:async()=>me?.id}:null):null};

/* ---------- interface ---------- */
document.head.insertAdjacentHTML('beforeend',`<style>#acct{margin-top:auto;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:none}#keep{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;background:var(--deep);border-radius:8px;padding:14px 18px}#keep p{flex:1 1 260px}
dialog{width:min(420px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;background:var(--deep);color:var(--ink);border:1px solid var(--line);border-radius:10px;padding:22px}dialog::backdrop{background:#000a}dialog form{display:grid;gap:14px}dialog code{display:block;font:700 19px/1.4 ui-monospace,monospace;background:var(--nav);border-radius:8px;padding:14px;text-align:center;overflow-wrap:anywhere;user-select:all}dialog .err{color:var(--no);min-height:1.5em}dialog .lk{background:none;border:0;padding:4px;color:var(--ok);text-align:left}
@media(max-width:900px){#acct{margin:0;order:-1}}</style>`);
const dlg=document.createElement('dialog');dlg.setAttribute('aria-labelledby','dh');document.body.append(dlg);
function bar(out){let b=$('acct');if(!b){b=document.createElement('button');b.id='acct';b.type='button';document.querySelector('nav').append(b)}b.textContent=out?'Sign in':me.name;b.onclick=()=>out?form('login'):account();
 $('keep')?.remove();if(out){const k=document.createElement('div');k.id='keep';k.innerHTML='<p><b>Keep your progress.</b> <span class="soft">Make an account and carry on from any phone or computer.</span></p><button type="button" class="main">Create account</button>';k.lastChild.onclick=()=>form('signup');document.querySelector('#v-home .top').after(k)}}
const F={login:{h:'Sign in',go:'Sign in',p:'current-password'},signup:{h:'Create your account',go:'Create account',p:'new-password'},reset:{h:'Reset your password',go:'Set new password',p:'new-password'}};
function form(a){const f=F[a],guest=!owner()&&(read()?.seen.length||0)>0;
 dlg.innerHTML=`<form><h2 id="dh">${f.h}</h2>${a==='signup'?'<p class="soft">What you have done in this browser goes into the new account.</p>':''}
 <label>Username<input id="an" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="24" required></label>
 ${a==='reset'?'<label>Recovery code<input id="ac" name="code" autocomplete="off" autocapitalize="none" spellcheck="false" required></label>':''}
 <label>${a==='login'?'Password':'Password, 10 characters or more. Use one you use nowhere else'}<input id="ap" name="password" type="password" autocomplete="${f.p}" maxlength="200" required></label>
 ${a==='login'&&guest?'<label class="chk"><input type="checkbox" id="am" checked>Add the progress in this browser to my account</label>':''}
 <p class="err" role="alert"></p><button class="main">${f.go}</button><div class="row">${a!=='signup'?'<button type="button" class="lk" data-to="signup">Create an account</button>':''}${a!=='login'?'<button type="button" class="lk" data-to="login">I have an account</button>':'<button type="button" class="lk" data-to="reset">Forgot password</button>'}<button type="button" class="lk" data-to="">Not now</button></div></form>`;
 if(!dlg.open)dlg.showModal();$('an').focus();dlg.querySelectorAll('[data-to]').forEach(b=>b.onclick=()=>b.dataset.to?form(b.dataset.to):dlg.close());
 dlg.firstChild.onsubmit=async e=>{e.preventDefault();const go=dlg.querySelector('.main'),err=dlg.querySelector('.err'),local=read(),was=owner(),add=$('am')?.checked;err.textContent='';go.disabled=true;go.textContent='One moment';
  const r=await call({a,name:$('an').value,pass:$('ap').value,code:$('ac')?.value,...(a==='signup'&&!was&&local?{state:local}:{})});go.disabled=false;go.textContent=f.go;
  if(r.error){err.textContent=r.error;return}
  write((was===r.user.id||add)?merge(local,r.state):r.state);owner(r.user.id);if(r.code)code(r.code);else location.reload()}}
function code(c){dlg.innerHTML='<form method="dialog"><h2 id="dh">Save your recovery code</h2><p>This is the only way back in if you forget your password. It is shown once.</p><code></code><button type="button" id="cc">Copy code</button><button class="main">I have saved it</button></form>';dlg.querySelector('code').textContent=c;
 $('cc').onclick=async()=>{try{await navigator.clipboard.writeText(c);$('cc').textContent='Copied'}catch{$('cc').textContent='Select the code and copy it'}};dlg.addEventListener('close',()=>location.reload(),{once:true})}
function account(){dlg.innerHTML='<form><h2 id="dh"></h2><p class="soft">Your progress is saved to this account and follows you to any device you sign in on.</p><button type="button" class="main" id="ao">Sign out</button><label>To delete this account and its progress, type your password<input id="ad" type="password" autocomplete="current-password"></label><p class="err" role="alert"></p><div class="row"><button id="ax">Delete account</button><button type="button" id="aq">Close</button></div></form>';$('dh').textContent=me.name;dlg.showModal();
 const err=dlg.querySelector('.err'),leave=()=>{write(null);owner(null);location.reload()};$('aq').onclick=()=>dlg.close();
 $('ao').onclick=async()=>{const s=read();if(s){try{await doc.set(s)}catch{err.textContent='Your latest progress could not be saved, so you are still signed in. Try again.';return}}const r=await call({a:'logout'});r.error?err.textContent=r.error:leave()};
 dlg.firstChild.onsubmit=async e=>{e.preventDefault();if(!$('ad').value){err.textContent='Type your password first.';return}const r=await call({a:'delete',pass:$('ad').value});r.error?err.textContent=r.error:leave()}}
}
