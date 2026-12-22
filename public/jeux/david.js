{
const $=i=>document.getElementById(i),R=Math.random,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),PI=Math.PI;
const lire=(k,d)=>{try{return JSON.parse(localStorage.getItem('david:'+k))??d}catch{return d}},ecr=(k,v)=>{try{localStorage.setItem('david:'+k,JSON.stringify(v))}catch{}};
const N=[
 {n:'Jarres',t:'Entraîne ta main',p:"David garde les brebis de son père. Prends sa fronde et casse les 5 jarres.",o:'Casse les jarres',pi:9,g:'Belle visée !',v:["L'Éternel est mon berger : je ne manquerai de rien.",'Psaume 23:1']},
 {n:'Lion',t:'Le lion',v0:["Quand un lion ou un ours venait en enlever une du troupeau, je courais après lui, je le frappais, et j'arrachais la brebis de sa gueule.",'1 Samuel 17:34-35'],p:'Touche le lion 4 fois avant qu\'il arrive aux brebis.',o:'Protège les brebis',pv:4,vit:2.7,g:'Les brebis sont sauvées',per:'Le lion a atteint les brebis',v:["Ton serviteur faisait paître les brebis de son père.",'1 Samuel 17:34']},
 {n:'Ours',t:"L'ours",p:"Il est plus fort et il accélère. Touche-le 6 fois.",o:'Arrête l\'ours',pv:6,vit:3.1,g:"L'ours s'enfuit",per:"L'ours a atteint les brebis",v:["L'Éternel, qui m'a délivré de la griffe du lion et de la patte de l'ours, me délivrera aussi de la main de ce Philistin.",'1 Samuel 17:37']},
 {n:'Goliath',t:'Goliath',v0:["Tu marches contre moi avec l'épée, la lance et le javelot ; et moi, je marche contre toi au nom de l'Éternel des armées.",'1 Samuel 17:45'],p:'Tu as 5 pierres. Son armure arrête tout : vise le front, quand son bouclier est baissé.',o:'Vise le front',pi:5,g:'Goliath est tombé',per:'Goliath est encore debout',v:["Toute cette multitude saura que ce n'est ni par l'épée ni par la lance que l'Éternel sauve. Car la victoire appartient à l'Éternel.",'1 Samuel 17:47']}];
// Après Goliath, l'entraînement ne finit jamais : chaque vallée reprend les quatre combats, plus rapides et plus nombreux.
const NX={},ND=i=>N[i]||(NX[i]??=(()=>{const k=i>>2,t=i%4,b=N[t],v=RES.v[(i*53)%RES.v.length],n={...b,n:b.n,t:b.t+', vallée '+(k+1),v0:null,v:[v[1],v[0]],k};if(!t){n.nb=Math.min(8,5+(k+1>>1));n.pi=n.nb+(k<6?4:3);n.p=`Casse les ${n.nb} jarres avec ${n.pi} pierres. Elles bougent de plus en plus vite.`;n.t='Entraîne ta main, vallée '+(k+1)}else if(t<3){n.duo=k>1&&(k+t)%2;n.pv=n.duo?k<9?2:3:b.pv+Math.min(3,k);n.vit=b.vit*(n.duo?.82:1)+Math.min(1.1,k*.09);n.p=n.duo?`Ils sont deux. Touche chacun ${n.pv} fois.`:`Touche-le ${n.pv} fois avant qu'il arrive aux brebis.`}else n.p="Refais le combat de la vallée d'Éla. Il avance plus vite et baisse moins longtemps son bouclier.";return n})());
let gl;try{gl=new THREE.WebGLRenderer({antialias:true})}catch{}
if(!gl){$('menu').innerHTML='<h1>David et Goliath</h1><p>Ce téléphone ne peut pas afficher le jeu en 3D.</p>'}else{
let pr=Math.min(1.75,devicePixelRatio||1);gl.setPixelRatio(pr);$('jeu').append(gl.domElement);
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(56,1,.1,220);sc.fog=new THREE.Fog('#ffe0b0',50,150);
const hem=new THREE.HemisphereLight('#fff3dc','#a8743c',1.9),sol=new THREE.DirectionalLight('#ffe3b0',2.4);sol.position.set(-8,10,6);sc.add(hem,sol);
const M={},mat=(c,o)=>M[c+(o?JSON.stringify(o):'')]??=new THREE.MeshLambertMaterial({color:c,flatShading:true,...o}),L0={flatShading:false};
const G={b:new THREE.BoxGeometry(1,1,1),s:new THREE.IcosahedronGeometry(1,1),q:new THREE.SphereGeometry(1,18,14),c:new THREE.CylinderGeometry(1,1,1,12),t:new THREE.CylinderGeometry(.62,1,1,12),k:new THREE.ConeGeometry(1,1,10),d:new THREE.DodecahedronGeometry(1,0),o:new THREE.CapsuleGeometry(.5,1,4,12),r:new THREE.CircleGeometry(1,22),a:new THREE.TorusGeometry(1,.09,8,28)};
const me=(p,g,c,x,y,z,a,b,d,o)=>{const m=new THREE.Mesh(G[g],mat(c,o));m.position.set(x,y,z);m.scale.set(a,b??a,d??a);p.add(m);return m},gr=(p,x=0,y=0,z=0)=>{const g=new THREE.Group();g.position.set(x,y,z);p.add(g);return g};
const om=new THREE.MeshBasicMaterial({color:'#3a1c08',transparent:true,opacity:.3,depthWrite:false}),ombre=(p,r)=>{const m=new THREE.Mesh(G.r,om);m.rotation.x=-PI/2;m.position.y=.04;m.scale.setScalar(r);p.add(m);return m};
// Ciel et vallée d'Éla
{const g=new THREE.PlaneGeometry(2,2),m=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}',fragmentShader:'varying vec2 u;void main(){vec3 c=mix(vec3(1.,.74,.43),vec3(.16,.5,.78),smoothstep(.5,1.,u.y));gl_FragColor=vec4(c*c,1.);\n#include <colorspace_fragment>\n}'}),s=new THREE.Mesh(g,m);s.frustumCulled=false;s.renderOrder=-9;sc.add(s)}
const pre=new THREE.Mesh(new THREE.PlaneGeometry(300,240),mat('#a9ae4c'));pre.rotation.x=-PI/2;pre.position.z=-60;sc.add(pre);
for(const[x,z,a,b,c]of[[-34,-70,34,17,'#8f9a45'],[30,-78,38,21,'#7f8f45'],[-70,-100,46,30,'#8c8a5a'],[70,-105,44,27,'#94905c'],[4,-112,40,15,'#a59a62']])me(sc,'q',c,x,-3,z,a,b,24,L0);
{const s=me(sc,'c','#d8b36a',0,.02,-16,7.5,.02,24,L0);s.receiveShadow=false}
for(let i=0;i<26;i++){const g=i%2?1:-1,x=g*(8+R()*15),z=2-R()*46;if(i%3){const t=gr(sc,x,0,z);me(t,'t','#7c5a3c',0,1,0,.3,2,.3);for(const[a,b,c]of[[0,2.5,0],[.8,2.2,.3],[-.8,2.3,-.2]])me(t,'s',i%4?'#6f8a3e':'#879a48',a,b,c,1.05,.8,1.05);ombre(t,1.6)}else{const t=gr(sc,x,0,z);me(t,'d','#b59c78',0,.5,0,1.1,.8,1).rotation.y=R()*3;ombre(t,1.4)}}
for(let i=0;i<60;i++){const x=(R()-.5)*30,z=4-R()*36;if(Math.abs(x)>5)me(sc,'k','#7e8c35',x,.2,z,.08,.45,.08)}
// Brebis
const breb=[];const brebis=(x,z,r)=>{const p=GENS.mouton();p.position.set(x,0,z);p.scale.setScalar(1.15);sc.add(p);ombre(p,.7);p.rotation.y=r;breb.push(p)};
brebis(-3.1,-3.4,.9);brebis(3.2,-3.8,-.7);brebis(2.6,-1.8,2.4);brebis(-3.6,-1.1,2);
// David
const D=gr(sc,-.75,0,1.3),dz={};{const p=GENS.perso({dos:1,peau:'#8f5a38',robe:'#f3e6c8',court:1,cheveux:'#3a1a10',coiffe:'boucles',bandeau:'#e8c26a',echarpe:'#a8442c'});dz.c=gr(D);dz.c.add(p.g);dz.p0=p;dz.t=p.te;dz.bg=p.bg;dz.bd=p.bd;me(dz.c,'b','#7a4a26',-.42,.9,.1,.2,.32,.3,L0);ombre(D,.7);
 dz.f=gr(D);const cr=mat('#5a3418',L0);for(const x of[-.05,.05]){const m=new THREE.Mesh(G.c,cr);m.scale.set(.02,1,.02);m.position.set(x,.5,0);dz.f.add(m)}dz.p=me(dz.f,'d','#cfc4b4',0,1,0,.15);dz.f.position.set(.44,2.25,0)}
// Fauves : quatre pattes, corps, tête
const fauve=(ours)=>{const p=gr(sc),c=gr(p),A=ours?'#5b3a24':'#d99a3e',B=ours?'#45291a':'#8c4a1c',z={c,p:[]};me(c,'o',A,0,1.25,-.1,1.15,1,1.15,L0).rotation.x=PI/2;me(c,'q',A,0,1.35,.75,.62,.66,.6,L0);const t=z.t=gr(c,0,1.75,1.35);if(!ours)me(t,'s',B,0,0,-.12,.72,.74,.45);me(t,'q',A,0,0,.1,.42,.42,.42,L0);me(t,'q',ours?'#a87b56':'#f0c987',0,-.13,.45,.22,.18,.22,L0);me(t,'q','#24140c',0,-.06,.64,.08,.06,.05,L0);for(const x of[-.17,.17]){me(t,'q','#fff',x,.1,.45,.08,.08,.05,L0);me(t,'q','#1c0f08',x,.1,.49,.045,.05,.03,L0);me(t,'q',B,x*1.9,.38,.02,.13,.14,.08,L0)}
 for(const x of[-.36,.36])for(const y of[-.75,.65]){const g=gr(c,x,.95,y);me(g,'o',A,0,-.42,0,.3,.42,.3,L0);z.p.push(g)}if(!ours){const q=me(c,'c',A,0,1.5,-1.25,.06,1,.06,L0);q.rotation.x=-.9;me(c,'q',B,0,1.86,-1.68,.13,.13,.13,L0)}ombre(p,1.3);if(ours)c.scale.setScalar(1.18);p.z=z;return p};
// Goliath
const goliath=()=>{const p=gr(sc),c=gr(p),Z='#c08a3a',Z2='#8f6224',K=1.3,q=GENS.perso({peau:'#9a6440',robe:'#8a2a1c',court:1,ceinture:'#5a3418',barbe:'#17100b',barbeLongue:1,fache:1,iris:'#5a2a12'}),z={c,jg:q.jg,jd:q.jd,bg:q.bd,bd:q.bg,t:q.te};q.g.scale.setScalar(K);c.add(q.g);
 // cuirasse à écailles, lambrequins, jambières, épaulières, casque à crête
 const T=q.tr.i,G2=GENS.G,ps=(g,b,m,...r)=>GENS.pose(g,b,m,...r);ps(T,G2.robe(.31,.325,.5),Z,0,1.07,0,1,1,.86);for(let l=0;l<4;l++)for(let k=0;k<9;k++){const a=(k-4+(l%2)*.5)*.27;ps(T,G2.boule(),l%2?Z:'#d6a24e',Math.sin(a)*.335,1.14+l*.1,Math.cos(a)*.285,.052,.062,.022,0,a)}for(let k=0;k<11;k++){const a=(k-5)*.34;ps(T,G2.capsule(),k%2?'#6b3a1e':'#7d4826',Math.sin(a)*.37,.83,Math.cos(a)*.32,.1,.17,.03,-.12*Math.cos(a),a)}
 for(const j of[q.jg,q.jd]){ps(j.i,G2.capsule(),Z,0,-.44,.03,.17,.2,.15);ps(j.i,G2.boule(),'#d6a24e',0,-.24,.07,.085,.08,.06)}for(const b of[q.bg,q.bd])for(let k=0;k<3;k++)ps(b.i,G2.boule(),k%2?Z2:Z,0,-.0-k*.07,0,.175-k*.008,.09,.17);
 const t=q.te.i;ps(t,G2.boule(),Z,0,.13,-.04,.392,.34,.4);ps(t,G2.anneau(),Z2,0,.135,-.03,.385,.385,.45,PI/2-.1);for(const x of[-1,1])ps(t,G2.capsule(),Z,x*.33,-.08,.06,.1,.2,.2);const cr=new THREE.TorusGeometry(.4,.07,8,24,PI*1.05);for(const x of[-.03,0,.03]){const m=ps(t,cr,x?'#8f2418':'#c23a24',x,.12,-.04,1,1.06,1);m.rotation.set(0,PI/2,0);m.rotation.order='YXZ';m.rotation.z=-.1}
 const an=z.an=new THREE.Mesh(G.a,new THREE.MeshBasicMaterial({color:'#fff2a0',transparent:true}));an.position.set(0,.13,.39);an.scale.setScalar(.2);z.t.add(an);
 const l=gr(z.bd,0,-.66,.03);l.scale.setScalar(1/K);me(l,'c','#6b4423',0,.3,.05,.05,4.2,.05,L0);me(l,'k','#d9d9d9',0,2.6,.05,.14,.6,.07);const b=z.b=gr(z.bg,0,-.55,.15);b.scale.setScalar(1/K);const w=me(b,'c','#8f2a1c',0,0,.1,.68,.1,.68,L0);w.rotation.x=PI/2;const y=me(b,'c',Z,0,0,.14,.24,.14,.24,L0);y.rotation.x=PI/2;for(let k=0;k<8;k++)me(b,'q',Z,Math.cos(k*.785)*.48,Math.sin(k*.785)*.48,.16,.05,.05,.03,L0);const u=new THREE.Mesh(G.a,mat(Z,L0));u.scale.set(.66,.66,1);u.position.z=.13;b.add(u);ombre(p,.9);p.scale.setScalar(1.7);p.z=z;return p};
// Éclats, trajectoire, pierre
const NP=80,pp=new Float32Array(NP*3).fill(-99),pv=[],pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pp,3));const pts=new THREE.Points(pg,new THREE.PointsMaterial({color:'#ffe9b0',size:.17}));pts.frustumCulled=false;sc.add(pts);let pi=0;
const eclat=(v,n,f=5)=>{for(let i=0;i<n;i++){pi=(pi+1)%NP;pp.set([v.x,v.y,v.z],pi*3);pv[pi]=[(R()-.5)*f,R()*f,(R()-.5)*f,.8]}};
const mir=new THREE.Mesh(new THREE.TorusGeometry(1,.1,8,32),new THREE.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.95,depthTest:false}));mir.renderOrder=5;mir.visible=false;sc.add(mir);
const dots=[...Array(13)].map((_,i)=>{const m=new THREE.Mesh(G.q,new THREE.MeshBasicMaterial({color:'#fff',transparent:true,opacity:1-i*.06}));m.scale.setScalar(.1);m.visible=false;sc.add(m);return m});
let ac,muet=lire('muet',false);const note=(f,d=.12,v=.15,t='triangle',q=0,f2)=>{if(!ac||muet)return;const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+q;o.type=t;o.frequency.setValueAtTime(f,n);if(f2)o.frequency.exponentialRampToValueAtTime(f2,n+d);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g).connect(ac.destination);o.start(n);o.stop(n+d+.02)};
const vib=n=>{try{navigator.vibrate?.(n)}catch{}},calme=matchMedia('(prefers-reduced-motion:reduce)').matches;
let nv=0,max=lire('max',0),S={ph:'menu'},T=0,sec=0,cib=[],tirs=[],vise=null,tm;const n0=()=>ND(nv),ty=()=>nv%4;
const dire=(t,d=1300)=>{const m=$('mot'),k=document.createElement('span');k.textContent=t;m.replaceChildren(k);m.className='on';clearTimeout(tm);tm=setTimeout(()=>m.className='',d)};
const vers=(t,r)=>`<p>«\u00a0${t}\u00a0»<cite>${r}</cite></p>`,fen=(h,sc)=>{const f=$('fen');f.className='v f'+(sc?' sc':'');f.scrollTop=0;f.innerHTML=h;f.hidden=false;$('hud').hidden=true};
const vider=()=>{for(const c of cib)sc.remove(c.g);for(const t of tirs)sc.remove(t.m);cib=[];tirs=[]};
const O=new THREE.Vector3(-.35,2.5,.7),GR=13,vit=(y,p)=>{const v=15+19*p,a=.13+.1*p;return new THREE.Vector3(v*Math.sin(y)*Math.cos(a),v*Math.sin(a),-v*Math.cos(y)*Math.cos(a))};
function poser(){vider();const n=n0();
 // chaque jarre a sa place à l'écran : k = écart vu depuis la caméra, assez large pour qu'aucune n'en cache une autre, ni David
 if(ty()===0)for(const[k,z,h,m]of[[.02,-19,1.3,.7],[.115,-12,1,0],[-.09,-15,1.5,0],[.21,-17,1.2,0],[-.185,-20,1.8,.6],[-.14,-29,3.6,.8],[.165,-28,3.4,.8],[-.035,-30,3.8,.9]].slice(0,n.nb||5)){const x=.35+k*(6.9-z),g=gr(sc,x,0,z);me(g,'b','#c2a67c',0,h/2,0,1,h,.9);me(g,'q','#b5502c',0,h+.42,0,.36,.42,.36,L0);me(g,'c','#8f3a1e',0,h+.86,0,.17,.2,.17,L0);me(g,'a','#f0d9a0',0,h+.5,0,.36,.36,1,L0).rotation.x=PI/2;ombre(g,.9);cib.push({t:'jarre',g,x,h:h+.45,r:.62,m:nv?m:0,f:k*9})}
 else if(ty()<3)for(let d=0;d<(n.duo?2:1);d++){const g=fauve(ty()===2);g.position.set(R()<.5?-5:5,0,-34-d*9);cib.push({t:'fauve',g,pv:n.pv,r:1.05,h:1.5,w:R()*6+d*2})}
 else{const g=goliath();g.position.set(0,0,-27);cib.push({t:'gol',g,w:0,b:0})}}
function intro(){const n=n0();poser();S={ph:'intro'};$('menu').hidden=true;fen(`<h2>${n.t}</h2>${n.v0?vers(...n.v0):''}<p>${n.p}</p><button class="g" data-a="jouer">J'y vais</button><button class="s" data-a="menu">Menu</button>`,ty()===3)}
// chaque échec sur un tableau rend l'essai suivant un peu plus facile
let rate=0,rn=-1;const fa=()=>rn===nv?Math.min(4,rate):0;
function jouer(){poser();const n=n0();S={ph:'jeu',pi:(n.pi??Infinity)+(ty()===3?0:rn===nv?rate*2:0),rech:0,pres:-40,t:0};$('fen').hidden=true;$('hud').hidden=false;$('ob').textContent=n.o;pierres();dire('Tire vers le bas, vise, puis lâche',2600)}
function pierres(){const n=n0(),c=cib[0],h=n.pi?[...Array(n.pi)].map((_,i)=>`<i class="${i<S.pi?'':'x'}"></i>`):[...Array(n.pv*cib.length)].map((_,i)=>`<i class="c ${i<cib.reduce((a,q)=>a+Math.max(0,q.pv),0)?'':'x'}"></i>`);$('pi').innerHTML=h.join('')}
function tir(y,p){if(S.ph!=='jeu'||S.rech>0||S.pi<=0)return false;S.pi--;S.rech=.55;const m=me(sc,'d','#d9cfc0',O.x,O.y,O.z,.17);tirs.push({m,v:vit(y,p),t:0});note(300,.25,.12,'sawtooth',0,900);S.lance=.3;if(n0().pi)pierres();return true}
const et5=p=>`<svg viewBox="0 0 24 24"><path d="M12 1.8l3 6.6 7.2.8-5.4 4.8 1.6 7.1L12 17.4l-6.4 3.7 1.6-7.1L1.8 9.2 9 8.4z" fill="${p?'#F4B63A':'rgba(255,255,255,.18)'}"/></svg>`;
function gagner(){if(S.ph!=='jeu')return;S.ph='fin';if(nv+1>max){max=nv+1;ecr('max',max)}const e=ty()===0?S.pi>=3?3:S.pi>=1?2:1:ty()<3?S.pres<-15?3:S.pres<-9?2:1:S.pi>=3?3:S.pi>=1?2:1,n=n0();[0,4,7,12,7,12,16].forEach((k,i)=>note(330*2**(k/12),.35,.16,'triangle',.4+i*.11));vib([60,60,60]);
 setTimeout(()=>{if(S.ph!=='fin')return;fen(`<div id="no">${[1,2,3].map(i=>et5(i<=e)).join('')}</div><h2>${n.g}</h2>${vers(...n.v)}<button class="g" data-a="suite">Suivant : ${ND(nv+1).t}</button><button class="s" data-a="jouer">Rejouer</button><button class="s" data-a="menu">Menu</button>`)},3000)}
function perdre(t){if(S.ph!=='jeu')return;S.ph='perdu';rate=rn===nv?rate+1:1;rn=nv;note(200,.6,.25,'sawtooth',0,70);vib(150);setTimeout(()=>{if(S.ph==='perdu')fen(`<h2>${t}</h2><p>Ne te décourage pas. David ne comptait pas sur sa force, mais sur l'Éternel.</p><button class="g" data-a="jouer">Recommencer</button><button class="s" data-a="menu">Menu</button>`,1)},900)}
function menu(){S={ph:'menu'};vider();const g=goliath();g.position.set(2.1,0,-9);g.rotation.y=-.25;cib.push({t:'gol',g,w:0,b:0,fixe:1});$('fen').hidden=$('hud').hidden=true;$('menu').hidden=false;$('nv').innerHTML=[0,1,2,3].map(i=>(nv>>2)*4+i).map(i=>`<button data-l="${i}" aria-pressed="${i===nv}" ${i>3&&i>max?'disabled':''}>${ND(i).n}</button>`).join('');$('va').hidden=max<4;$('va').innerHTML=`<button data-va="-1" aria-label="Vallée précédente" ${nv<4?'disabled':''}>‹</button><span>Vallée ${(nv>>2)+1}</span><button data-va="1" aria-label="Vallée suivante" ${((nv>>2)+1)*4>max?'disabled':''}>›</button>`;$('son').textContent=muet?'Son : non':'Son : oui'}
const A={jouer,menu,suite(){nv++;intro()},cont(){$('fen').hidden=true;$('hud').hidden=false;S.ph='jeu'}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;try{ac??=new(window.AudioContext||webkitAudioContext)();ac.resume()}catch{}if(b.dataset.a)A[b.dataset.a]();if(b.dataset.l){nv=+b.dataset.l;menu()}if(b.dataset.va){nv=((nv>>2)+ +b.dataset.va)*4;menu()}});
const pause=()=>{if(S.ph==='jeu'){S.ph='pause';vise=null;fen('<h2>Pause</h2><button class="g" data-a="cont">Continuer</button><button class="s" data-a="menu">Menu</button>')}};
$('sortir').onclick=()=>location.replace('/#/jouer');$('go').onclick=intro;$('bp').onclick=pause;$('son').onclick=()=>{muet=!muet;ecr('muet',muet);menu()};document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();ac?.suspend()}});
// Viser : tirer vers l'arrière comme une vraie fronde
const zn=$('jeu'),cal=e=>{const dx=e.clientX-vise.x,dy=e.clientY-vise.y,u=Math.min(innerHeight*.3,240);vise.p=cl(Math.hypot(dx*.5,Math.max(0,dy))/u,0,1);vise.y0=cl(-dx/Math.min(innerWidth,500)*.95,-.55,.55)};
zn.addEventListener('pointerdown',e=>{if(S.ph!=='jeu')return;vise={x:e.clientX,y:e.clientY,p:0,y0:0,y1:0,p1:0};try{zn.setPointerCapture(e.pointerId)}catch{}});zn.addEventListener('pointermove',e=>vise&&cal(e));
zn.addEventListener('pointerup',e=>{if(!vise)return;cal(e);aide();const v=vise;vise=null;if(v.p>.12)tir(v.y1,v.p1)});zn.addEventListener('pointercancel',()=>vise=null);
const tl=()=>{const w=innerWidth,h=innerHeight;gl.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?58:46;cam.updateProjectionMatrix()};addEventListener('resize',tl);tl();
const V=new THREE.Vector3();
// une jarre qui bouge : sa place à l'instant t (la visée s'en sert pour l'attendre au bon endroit)
const XJ=(c,t)=>c.m?c.x+Math.sin(t*(.9+Math.min(.7,(n0().k||0)*.07))+c.f)*c.m:c.x;
// aide à la visée : près d'une jarre, le tir se cale dessus ; l'aide diminue de vallée en vallée
const pasF=(o,dt)=>{const n=n0(),b=ty()===2;o.w+=dt;if((o.rec-=dt)>0)o.z=Math.max(-36,o.z-9*dt);else o.z+=n.vit*(1-fa()*.09)*(b&&Math.sin(o.w*1.1)>.35?2:1)*dt;const x=Math.sin(o.w*(b?1.35:1.05))*cl(-o.z*.2,1.6,4.2),vx=x-o.x;o.x+=vx*Math.min(1,dt*3);return vx};
// où sera la cible dans t secondes : [x, hauteur à viser, z]
const futur=(c,t)=>{const p=c.g.position;if(c.t==='jarre')return[XJ(c,T+t),c.h,p.z];
 if(c.t==='gol'){const q=Math.min(8,n0().k||0);return[Math.sin((c.w+t)*(.62+q*.05))*3.2,4.72,p.z+(.42+q*.05)*(1-fa()*.09)*t+.4]}
 const o={x:p.x,z:p.z,w:c.w,rec:c.rec||0};for(let i=Math.round(t*40);i--;)pasF(o,1/40);return[o.x,ty()===2?2.05:1.8,o.z+1.2]};
function aide(){const v=vise;if(!v)return;v.c=null;v.y1=v.y0;v.p1=v.p;if(v.p<=.12)return;const la=ty()?Math.max(.5,1.25-.09*(n0().k||0)):Math.max(.35,1-.09*(n0().k||0));let m=1;
 for(const c of cib){if(c.ko||c.fuit||c.fixe)continue;let b=[9,0,0,0],vu;for(let n=0;n<4;n++){const[X,Y,ZZ]=futur(c,b[3]),Z=ZZ-O.z,y=Math.atan2(X-O.x,-Z);b=[9];for(let p=.13;p<=1;p+=.0125){const w=vit(y,p),t=Z/w.z,e=Math.abs(O.y+w.y*t-GR*t*t/2-Y);if(e<b[0])b=[e,y,p,t]}vu??=b}
  if(b[0]>.4)continue;const ec=q=>Math.hypot((v.y0-q[1])/(.075*la),(v.p-q[2])/(.17*la)),d=Math.min(ec(b),ec(vu));if(d<m){m=d;v.c=c;v.y1=b[1];v.p1=b[2];v.t=b[3]}}}
function touche(t){const p=t.m.position;for(const c of cib){const g=c.g.position;
 if(c.t==='jarre'&&!c.ko&&p.distanceTo(V.set(g.x,c.h,g.z))<c.r){c.ko=1;c.g.children.slice(1,4).forEach(m=>m.visible=false);eclat(p,22,6);note(900,.2,.2,'square',0,200);vib(30);const r=cib.filter(q=>!q.ko).length;dire(r?`Touché ! Encore ${r}`:'Toutes les jarres !',900);if(!r)gagner();return 1}
 if(c.t==='fauve'&&!c.fuit&&Math.hypot(p.x-g.x,(p.y-c.h)*.9,(p.z-g.z)*.6)<c.r){c.pv--;c.rec=.55;eclat(p,14);note(180,.25,.3,'square',0,90);vib(40);pierres();if(c.pv<=0){c.fuit=1;dire('Il s\'enfuit !');if(cib.every(q=>q.fuit))gagner()}return 1}
 if(c.t==='gol'&&!c.ko&&!c.fixe){const h=c.g.position,dx=p.x-h.x,dz=p.z-h.z;if(Math.abs(dz)>.75)continue;
  if(c.b>.6&&Math.hypot(dx,p.y-4.5)<1.25){dire('Son bouclier l\'a protégé');note(1200,.3,.2,'square',0,700);eclat(p,8);return 1}
  if(Math.hypot(dx,p.y-4.72)<.62){c.ko=1;c.tk=0;eclat(p,30,7);note(140,.6,.4,'sawtooth',0,40);sec=calme?0:.35;vib([80,40,200]);dire('Au front !',1600);gagner();return 1}
  if(Math.abs(dx)<1.25&&p.y<4.3){dire('Son armure a arrêté la pierre. Vise plus haut');note(1500,.25,.18,'square',0,900);eclat(p,8);return 1}}}
 return 0}
function avancer(dt){const s=S;if(s.ph==='pause'||s.ph==='intro')return;s.rech-=dt;s.lance-=dt;s.t+=dt;
 for(const c of cib){const p=c.g.position;
  if(c.t==='jarre'&&c.m)p.x=XJ(c,T);
  if(c.t==='fauve'){const n=n0();if(c.fuit){p.z-=13*dt;c.g.rotation.y+=(PI-c.g.rotation.y)*dt*6}
   else if(s.ph==='jeu'){const o={x:p.x,z:p.z,w:c.w,rec:c.rec||0},vx=pasF(o,dt);p.x=o.x;p.z=o.z;c.w=o.w;c.rec=o.rec;c.g.rotation.y=cl(vx*.35,-.7,.7);s.pres=Math.max(s.pres,p.z);if(p.z>-4.2)perdre(n.per)}}
  if(c.t==='gol'&&!c.fixe){if(c.ko)c.tk+=dt;else if(s.ph==='jeu'){c.w+=dt;{const q=Math.min(8,n0().k||0);p.z+=(.42+q*.05)*(1-fa()*.09)*dt;p.x=Math.sin(c.w*(.62+q*.05))*3.2;c.lv=c.w%(3.9-q*.1)>2.5-q*.16?1:0}const h=c.lv;c.b+=(h-c.b)*Math.min(1,dt*9);if(p.z>-6)perdre('Goliath est arrivé sur toi')}}}
 for(const t of tirs){for(let i=0;i<4&&!t.f;i++){const h=dt/4;t.v.y-=GR*h;t.m.position.addScaledVector(t.v,h);if(s.ph==='jeu'&&touche(t))t.f=1;if(t.m.position.y<.1){eclat(t.m.position,5,3);t.f=1}}t.m.rotation.x+=dt*12;if((t.t+=dt)>4)t.f=1;if(t.f)sc.remove(t.m)}tirs=tirs.filter(t=>!t.f);
 if(s.ph==='jeu'&&s.pi<=0&&!tirs.length)perdre(ty()?n0().per:'Il reste des jarres')}
function dessiner(dt){const s=S,j=s.ph==='jeu',v=vise&&j;
 const tour=v?14:s.ph==='menu'?6:0;dz.a=(dz.a||0)+tour*dt;dz.f.visible=s.rech<=0||s.ph==='menu'||s.rech===undefined;
 if(tour){dz.f.rotation.set(1.35,0,0);dz.f.rotation.order='YXZ';dz.f.rotation.y=dz.a}else dz.f.rotation.set(PI*.98,0,0);dz.f.position.y=tour?2.3:.98;dz.f.scale.setScalar(tour?.95:.75);
 const L=(o,k,x)=>o.rotation[k]+=(x-o.rotation[k])*Math.min(1,dt*18);if(s.ph==='fin'){s.tf=(s.tf||0)+dt;dz.f.visible=false;GENS.geste(dz.p0,s.tf<1.7?'applaudir':'prier',T,Math.min(1,dt*9))}else{GENS.geste(dz.p0,'repos',0,Math.min(1,dt*18));dz.bg.rotation.z=dz.bd.rotation.z=0;L(dz.t,'x',0);L(dz.bd,'x',s.lance>0?-1.4:tour?-3:0);L(dz.bg,'x',v?-1.35:0)}L(dz.c,'y',s.ph==='fin'?PI-.35:v?-vise.y0:0);L(dz.c,'x',s.lance>0?-.3:v?.1:0);
 {const on=!!v&&vise.p>.12;if(on)aide();const q=on&&vit(vise.y1,vise.p1),tf=on&&(vise.c?vise.t:(q.y+Math.sqrt(q.y*q.y+2*GR*O.y))/GR),or=on&&vise.c;
 dots.forEach((m,i)=>{const t=(i+1)*(ty()===3?.052:.066);m.visible=on&&t<tf;if(!m.visible)return;m.material.color.set(or?'#ffd24a':'#fff');m.scale.setScalar(or?.13:.1);m.position.set(O.x+q.x*t,O.y+q.y*t-GR*t*t/2,O.z+q.z*t)});
 // le cercle : doré autour de la jarre visée, blanc à l'endroit où la pierre va tomber
 mir.visible=on&&!(ty()===3&&!or);if(on){mir.material.color.set(or?'#ffd24a':'#fff');if(or){const c=vise.c,p=c.g.position;if(c.t==='jarre')mir.position.set(p.x,c.h,p.z+.45);else if(c.t==='gol')mir.position.set(p.x,4.78,p.z+.6);else{c.g.z.t.getWorldPosition(mir.position);mir.position.z+=.5}
  if(c.t==='gol'&&c.b>.3)mir.material.color.set('#ff6a4a');mir.rotation.x=0;mir.scale.setScalar((c.t==='jarre'?.78:c.t==='gol'?.62:1)+Math.sin(T*9)*.05)}else{mir.position.set(O.x+q.x*tf,.08,O.z+q.z*tf);mir.rotation.x=PI/2;mir.scale.setScalar(.6)}}}
 for(const c of cib){const z=c.g.z;if(c.t==='fauve'){const a=T*(c.fuit?16:ty()===2?9:11);z.p.forEach((q,i)=>q.rotation.x=Math.sin(a+(i%3?PI:0))*.7);z.c.position.y=Math.abs(Math.sin(a))*.12;z.c.rotation.x=c.rec>0?-.45:0;z.t.rotation.y=Math.sin(T*3)*.15}
  if(c.t==='gol'){const m=c.fixe||c.ko?0:Math.sin(T*4)*.45;z.jg.rotation.x=m;z.jd.rotation.x=-m;z.bd.rotation.x=-.3;const b=c.b;z.bg.rotation.set(-.5-b*1.55,0,-b*.42);z.b.rotation.x=.5+b*1.55;z.an.visible=!c.ko&&b<.3&&s.ph!=='menu';z.an.scale.setScalar(.22+Math.sin(T*7)*.04);z.t.rotation.y=Math.sin(T*1.3)*.12;if(c.ko){const k=cl((c.tk-.35)/1.1,0,1);c.g.rotation.x=k*k*PI*.5;c.g.position.y=k*.45;if(k===1&&!c.bruit){c.bruit=1;sec=calme?0:.6;note(70,.8,.5,'sine',0,30);eclat(V.set(c.g.position.x,.4,c.g.position.z+3),40,9);vib(250)}}}}
 breb.forEach((b,i)=>b.te.position.y=.98+Math.sin(T*1.5+i*2)*.08);
 for(let i=0;i<NP;i++){const q=pv[i];if(!q)continue;if((q[3]-=dt)<0){pp[i*3+1]=-99;pv[i]=0;continue}q[1]-=10*dt;for(let k=0;k<3;k++)pp[i*3+k]+=q[k]*dt}pg.attributes.position.needsUpdate=true;
 sec=Math.max(0,sec-dt);const m=s.ph==='menu',k=Math.min(1,dt*4),x=m?.9:.35+(v?vise.y0*-1.5:0);cam.position.x+=(x+(R()-.5)*sec-cam.position.x)*k;cam.position.y+=((m?2.5:3.5)+(R()-.5)*sec-cam.position.y)*k;cam.position.z+=((m?6:6.9)-cam.position.z)*k;cam.lookAt(m?.7:.1,m?2.1:2.05,-12);gl.render(sc,cam)}
let der=0,lent=0;const tr=t=>{const br=(t-der)/1000||0,dt=Math.min(.05,br);der=t;if(S.ph!=='pause')T+=dt;lent=lent*.97+br*.03;if(lent>.028&&pr>1&&T>3){pr=Math.max(1,pr-.35);gl.setPixelRatio(pr);tl();lent=0}avancer(dt);dessiner(dt);requestAnimationFrame(tr)};
nv=max;menu();requestAnimationFrame(tr);
if(location.hash==='#essai')window.__jeu={ND,gagner,get S(){return S},get cib(){return cib},get tirs(){return tirs},tir,avancer,vit,O,GR,aide,viser(v){vise=v},get vise(){return vise},aller(n){nv=n;$('menu').hidden=true;jouer()},temps(d){T+=d}};
}}
