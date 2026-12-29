/* The commentator's voice. Runs in its own thread: text to sounds (espeak), then sounds to speech (Kokoro, 82 million weights).
   Nothing is sent anywhere; the model is fetched once and kept on the device. */
import * as ort from './ort.wasm.min.mjs';
import{phonemize}from'./phonemizer.js';
const MODEL='https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/468588286ebb2dd77c25b9771e5d165896538cce/onnx/model_quantized.onnx',SIZE=92361271;
const IDS=new Map(["", ";", ":", ",", ".", "!", "?", "", "", "\u2014", "\u2026", "\"", "(", ")", "\u201c", "\u201d", " ", "\u0303", "\u02a3", "\u02a5", "\u02a6", "\u02a8", "\u1d5d", "\uab67", "A", "I", "", "", "", "", "", "O", "", "Q", "", "S", "T", "", "", "W", "", "Y", "\u1d4a", "a", "b", "c", "d", "e", "f", "", "h", "i", "j", "k", "l", "m", "n", "o", "p", "q", "r", "s", "t", "u", "v", "w", "x", "y", "z", "\u0251", "\u0250", "\u0252", "\u00e6", "", "", "\u03b2", "\u0254", "\u0255", "\u00e7", "", "\u0256", "\u00f0", "\u02a4", "\u0259", "", "\u025a", "\u025b", "\u025c", "", "", "\u025f", "", "\u0261", "", "", "", "", "", "", "\u0265", "", "\u0268", "\u026a", "\u029d", "", "", "", "", "", "", "\u026f", "\u0270", "\u014b", "\u0273", "\u0272", "\u0274", "\u00f8", "", "\u0278", "\u03b8", "\u0153", "", "", "\u0279", "", "\u027e", "\u027b", "", "\u0281", "\u027d", "\u0282", "\u0283", "\u0288", "\u02a7", "", "\u028a", "\u028b", "", "\u028c", "\u0263", "\u0264", "", "\u03c7", "\u028e", "", "", "", "\u0292", "\u0294", "", "", "", "", "", "", "", "\u02c8", "\u02cc", "\u02d0", "", "", "", "\u02b0", "", "\u02b2", "", "", "", "", "\u2193", "", "\u2192", "\u2197", "\u2198", "", "", "", "\u1d7b"].map((c,i)=>[c,i]).filter(x=>x[0]));
let run,style,stop=0;const made=new Map();
async function model(){let box,hit;try{box=await caches.open('coach-voice-1');hit=await box.match(MODEL)}catch{}if(hit)return hit.arrayBuffer();
 const r=await fetch(MODEL);if(!r.ok)throw Error('download');const all=+r.headers.get('content-length')||SIZE,rd=r.body.getReader(),parts=[];let got=0,last=0;for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;const p=Math.min(99,Math.floor(got/all*100));if(p!==last)postMessage({t:'load',p:last=p})}
 const b=new Blob(parts);if(b.size<8e7)throw Error('download');try{await box.put(MODEL,new Response(b))}catch{}return b.arrayBuffer()}
async function start(){ort.env.wasm.wasmPaths=new URL('./',self.location.href).href;ort.env.wasm.numThreads=self.crossOriginIsolated?Math.min(4,Math.max(1,(navigator.hardwareConcurrency||2)-1)):1;
 const[m,v]=await Promise.all([model(),fetch('coach.bin').then(r=>{if(!r.ok)throw Error('voice');return r.arrayBuffer()})]);postMessage({t:'load',p:100});style=new Float32Array(v);run=await ort.InferenceSession.create(m,{executionProviders:['wasm'],graphOptimizationLevel:'all'});postMessage({t:'ready',threads:ort.env.wasm.numThreads})}
/* espeak drops punctuation, so put it back: it carries the pauses and the excitement */
async function sounds(s){let o='';for(const x of s.match(/[^.,!?;:]+|[.,!?;:]+/g)||[]){if(/^[.,!?;:]/.test(x))o=o.trimEnd()+x[0]+' ';else for(const[i,y]of x.split('A~').entries()){if(i)o+='\u02c8e\u026a ';if(y.trim())o+=(await phonemize(y.trim(),'en-us')).join(' ')+' '}}
 return o.replace(/\u02b2/g,'j').replace(/r/g,'\u0279').replace(/x/g,'k').replace(/\u026c/g,'l').trim()}
async function say(s,speed){const p=await sounds(s),ids=[...p].map(c=>IDS.get(c)).filter(i=>i!=null).slice(0,508),n=Math.min(ids.length,509);if(!ids.length)return null;
 const f={[run.inputNames[0]]:new ort.Tensor('int64',BigInt64Array.from([0,...ids,0],BigInt),[1,ids.length+2]),style:new ort.Tensor('float32',style.slice(n*256,n*256+256),[1,256]),speed:new ort.Tensor('float32',[speed],[1])};
 const r=await run.run(f);return r[run.outputNames[0]].data}
/* One line at a time. The pause between lines lets a newer message arrive, so lines for a move
   that has been passed are dropped. What is needed now goes before what is only made early (k null). */
let queue=[],busy=false;
const breathe=()=>new Promise(r=>setTimeout(r,0));
async function work(){if(busy)return;busy=true;for(;;){await breathe();queue=queue.filter(m=>m.id>stop);if(!queue.length)break;const at=Math.max(0,queue.findIndex(m=>m.k!=null)),m=queue.splice(at,1)[0];
 try{const t=performance.now(),old=made.get(m.text),a=old||await say(m.text,m.speed);if(!a)throw Error('empty');made.set(m.text,a);if(made.size>60)made.delete(made.keys().next().value);const c=new Float32Array(a);postMessage({t:'audio',id:m.id,k:m.k,text:m.text,a:c,ms:old?0:performance.now()-t},[c.buffer])}catch(x){postMessage({t:'skip',id:m.id,k:m.k,why:String(x&&x.message||x)})}}busy=false}
onmessage=e=>{const m=e.data;if(m.t==='start')start().catch(x=>postMessage({t:'fail',why:String(x&&x.message||x)}));if(m.t==='stop'){stop=m.id;queue=queue.filter(x=>x.id>stop)}if(m.t==='say'){queue.push(m);work()}};
