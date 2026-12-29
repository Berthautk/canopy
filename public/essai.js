const j=document.getElementById('j'),b=document.getElementById('b'),dit=(...x)=>{j.textContent+=x.map(v=>typeof v==='string'?v:JSON.stringify(v)).join(' ')+'\n'};
const poser=async(e)=>{await (await caches.open('essai')).put('/essai-etat',new Response(JSON.stringify(e)));dit('réglage',e)};
const pre=async()=>(await caches.keys()).filter(n=>/precache/.test(n));
const principal=async()=>{const h=await fetch('/index.html?x='+Date.now(),{cache:'no-store'}).then(r=>r.text());return h.match(/src="(\/app\/[^"]+)"/)[1]};
const estPage=r=>/text\/html/.test(r.headers.get('content-type')||'');
const html=()=>new Response('<!doctype html><p>mauvais',{headers:{'content-type':'text/html; charset=utf-8'}});
async function donnees(){const o={ls:{...localStorage}};for(const d of await indexedDB.databases()){const db=await new Promise((ok,ko)=>{if(d.name==='workbox-expiration')return ok(null);const q=indexedDB.open(d.name);q.onsuccess=()=>ok(q.result);q.onerror=ko});if(!db)continue;for(const s of db.objectStoreNames){const st=db.transaction(s).objectStore(s);const [k,v]=await Promise.all(['getAllKeys','getAll'].map(m=>new Promise(ok=>{const q=st[m]();q.onsuccess=()=>ok(q.result)})));o[d.name+'/'+s]=k.map((x,i)=>[x,v[i]])}db.close()}
 return o}
const A={
 async etat(){const reg=await navigator.serviceWorker.getRegistration();dit('SW actif',!!reg?.active,'attente',!!reg?.waiting,'installe',!!reg?.installing,'contrôle',!!navigator.serviceWorker.controller);
  for(const n of await caches.keys()){const c=await caches.open(n),k=await c.keys();let m=0,code=0;for(const q of k){if(!/^\/(app|contenus)\//.test(new URL(q.url).pathname))continue;code++;const r=await c.match(q);if(estPage(r))m++}dit(n,k.length,'fichiers, code',code,'abîmés',m)}},
 async donnees(){const o=await donnees();const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(o))))].slice(0,6).map(x=>x.toString(16).padStart(2,'0')).join('');dit('données',h,Object.fromEntries(Object.entries(o).map(([k,v])=>[k,Array.isArray(v)?v.map(x=>x[0]):Object.keys(v).length])));dit('témoin',o.ls['essai:temoin']||'non')},
 async temoin(){localStorage.setItem('essai:temoin','mon journal');dit('témoin écrit')},
 async abimerPrincipal(){const p=await principal();for(const n of await pre()){const c=await caches.open(n);for(const q of await c.keys())if(new URL(q.url).pathname===p){await c.put(q,html());dit('abîmé',n,q.url)}}},
 async abimerLecon(){for(const n of await pre()){const c=await caches.open(n);for(const q of await c.keys())if(/contenus\/(adorer|meme-le-vent)/.test(q.url)){await c.put(q,html());dit('abîmé',q.url)}}},
 async abimeEtAbsent12s(){await A.abimerPrincipal();await poser({absent:await principal(),jusque:Date.now()+12000})},
 async abimeEtAbsent(){await A.abimerPrincipal();await poser({absent:await principal()})},
 async accueilAncien(){for(const n of await pre()){const c=await caches.open(n);for(const q of await c.keys())if(new URL(q.url).pathname==='/index.html'){const t=await (await c.match(q)).text();const v=t.replace(/\/app\/index-[^"]+\.js/,'/app/index-ANCIEN.js');await c.put(q,new Response(v,{headers:{'content-type':'text/html; charset=utf-8'}}));dit('page ancienne mise',v!==t)}}},
 async page(){for(const n of await pre()){const c=await caches.open(n);for(const q of await c.keys())if(new URL(q.url).pathname==='/index.html')dit('page gardée',(await (await c.match(q)).text()).match(/\/app\/index-[^"]+\.js/)[0])}},
 async absent12s(){const p=await principal();for(const n of await pre()){const c=await caches.open(n);for(const q of await c.keys())if(new URL(q.url).pathname===p)await c.delete(q)}await poser({absent:p,jusque:Date.now()+12000})},
 async absentToujours(){const p=await principal();for(const n of await pre()){const c=await caches.open(n);for(const q of await c.keys())if(new URL(q.url).pathname===p)await c.delete(q)}await poser({absent:p})},
 async misAJourCassee(){await A.absentToujours();const avant=(await navigator.serviceWorker.getRegistration()).active.scriptURL;try{const reg=await navigator.serviceWorker.register('/sw.js?essai='+Date.now());const w=reg.installing;if(w)await new Promise(ok=>w.addEventListener('statechange',()=>{dit('installation :',w.state);if(/activated|redundant/.test(w.state))ok()}));dit('actif avant',avant,'après',reg.active.scriptURL)}catch(e){dit('refusée',String(e))}},
 async horsLigne(){await poser({horsLigne:true})},
 async normal(){await poser({})},
 async serveur(){for(const u of ['/app/nexistepas-123.js','/contenus/nexistepas.js','/nexistepas','/','/sw-protection.js']){const r=await fetch(u+'?t='+Date.now(),{cache:'no-store'});dit(u,r.status,r.headers.get('content-type'),r.headers.get('cache-control'))}},
};
for(const k in A){const x=document.createElement('button');x.textContent=k;x.onclick=()=>{dit('--',k);A[k]().then(()=>dit('fini',k)).catch(e=>dit('ERREUR',k,String(e)))};b.append(x,' ')}
