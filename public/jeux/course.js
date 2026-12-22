{
const $=i=>document.getElementById(i),R=Math.random,pick=a=>a[R()*a.length|0],cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const lire=(k,d)=>{try{return JSON.parse(localStorage.getItem('course3d:'+k))??d}catch{return d}},ecr=(k,v)=>{try{localStorage.setItem('course3d:'+k,JSON.stringify(v))}catch{}};
// Contenu repris de Yeshaya : étapes, péchés et versets
const E=[
 {n:"L'enfance",c:['#48aee8','#dff3ff'],h:'#7dbb4e',r:'#c96f3b',d:['baobab','case','fleur'],m:['Mensonge','Désobéissance','Colère','Caprice'],v:["Instruis l'enfant selon la voie qu'il doit suivre.",'Proverbes 22:6']},
 {n:"L'école",c:['#5b9fe6','#fdf0d8'],h:'#a9b85a',r:'#c98a52',d:['ecole','acacia','fleur'],m:['Tricherie','Moquerie','Mensonge','Paresse'],v:['Que personne ne méprise ta jeunesse.','1 Timothée 4:12']},
 {n:'La jeunesse',c:['#f0764a','#ffdc9c'],h:'#a5803f',r:'#b9552f',d:['palmier','case','acacia'],m:['Impudicité','Ivrognerie','Mauvaises compagnies'],v:['Fuis les passions de la jeunesse.','2 Timothée 2:22']},
 {n:'Le travail',c:['#7397c4','#eef2f5'],h:'#8b9a86',r:'#8d8a87',d:['immeuble','acacia'],m:['Vol','Corruption','Avarice','Orgueil'],v:['Tout ce que vous faites, faites-le de bon cœur, comme pour le Seigneur.','Colossiens 3:23']},
 {n:'La famille',c:['#35b3a2','#fff0c4'],h:'#68b35c',r:'#cd7a45',d:['case','baobab','palmier'],m:['Adultère','Colère','Dureté','Égoïsme'],v:["Moi et ma maison, nous servirons l'Éternel.",'Josué 24:15']},
 {n:'Le désert',c:['#f09a3c','#fff0bd'],h:'#e3b465',r:'#cf9249',d:['cactus','dune','roc'],m:['Murmure','Découragement','Amertume','Incrédulité'],v:["L'homme ne vivra pas de pain seulement.",'Deutéronome 8:3']},
 {n:'Le combat de la nuit',c:['#0b1130','#4a4a8c'],h:'#2c3a5e',r:'#5a4a6e',d:['lanterne','baobab','case'],m:['Peur','Sorcellerie','Haine','Idolâtrie'],v:['Revêtez-vous de toutes les armes de Dieu.','Éphésiens 6:11'],nuit:1}];
const MSG=[["Le péché fait mal", "Le péché, c'est quand on désobéit à Dieu. Mentir, voler, se moquer, frapper. Ce n'est pas un petit jeu. Le péché fait mal aux autres, il nous fait mal à nous, et il fait de la peine à Dieu.", "Le salaire du péché, c'est la mort.", "Romains 6:23"], ["Personne n'est parfait", "Toi, moi, papa, maman, le pasteur : tout le monde a déjà péché. Personne ne peut aller vers Dieu en disant : je suis parfait. C'est pour cela que nous avons tous besoin d'un Sauveur.", "Tous ont péché et sont privés de la gloire de Dieu.", "Romains 3:23"], ["Le péché sépare de Dieu", "Le péché, c'est comme un grand mur entre nous et Dieu. Dieu est tout pur, tout saint. Le péché ne peut pas rester près de lui. Mais Dieu nous aime tellement qu'il a voulu casser ce mur.", "Ce sont vos crimes qui mettent une séparation entre vous et votre Dieu.", "Ésaïe 59:2"], ["Jésus est venu pour toi", "Dieu a envoyé son Fils Jésus sur la terre. Jésus n'a jamais péché, jamais une seule fois. Il est venu pour chercher ceux qui étaient perdus. Il est venu pour toi.", "Dieu a tant aimé le monde qu'il a donné son Fils unique.", "Jean 3:16"], ["La croix", "Sur la croix, Jésus a pris la punition de nos péchés. C'était notre place, et il l'a prise. Il a souffert et il est mort pour que nous soyons pardonnés. C'est la plus grande preuve d'amour.", "Il a été blessé pour nos péchés.", "Ésaïe 53:5"], ["Jésus est vivant", "Trois jours après, Jésus est sorti du tombeau. Il est vivant ! La mort n'a pas pu le garder. Celui qui croit en lui reçoit une vie nouvelle, une vie qui ne finit jamais.", "Je suis la résurrection et la vie.", "Jean 11:25"], ["Dire pardon à Dieu", "Quand tu as péché, ne te cache pas. Va vers Dieu et dis-lui la vérité : Seigneur, j'ai mal fait, pardonne-moi. Il t'écoute toujours, et il te lave le cœur.", "Si nous confessons nos péchés, il est fidèle et juste pour nous les pardonner.", "1 Jean 1:9"], ["Changer de chemin", "Se repentir, ce n'est pas seulement dire pardon puis recommencer. C'est tourner le dos au péché et prendre le chemin de Jésus. Si tu tombes, relève-toi avec lui, et fuis ce qui t'a fait tomber.", "Fuis les passions de la jeunesse.", "2 Timothée 2:22"], ["Le pardon n'est pas un jeu", "Certains disent : je peux pécher, de toute façon Dieu pardonne. C'est faux. Le pardon de Jésus a coûté sa vie. Ce n'est pas une permission de faire le mal. C'est une force pour faire le bien.", "Demeurerions-nous dans le péché, afin que la grâce abonde ? Loin de là !", "Romains 6:1-2"], ["Dieu voit tout", "Même quand personne ne te voit, Dieu te voit. Il voit quand tu fais le bien en secret, et il voit aussi le mal caché. Vis comme un enfant de Dieu, à la maison, à l'école et dans la rue.", "Les yeux de l'Éternel sont en tout lieu.", "Proverbes 15:3"], ["La prière te rend fort", "Tu ne peux pas résister au péché tout seul. Parle à Dieu chaque jour. Demande-lui de t'aider avant l'école, avant de dormir, quand tu as peur. Il donne la force à ceux qui la lui demandent.", "Veillez et priez, afin que vous ne tombiez pas dans la tentation.", "Matthieu 26:41"], ["La Parole te garde", "La Bible, c'est la lumière de Dieu. Quand tu apprends un verset par cœur, il reste dans ton cœur et il t'aide à dire non au mal. Jésus lui-même a répondu au diable avec la Parole.", "Je serre ta parole dans mon cœur, afin de ne pas pécher contre toi.", "Psaume 119:11"], ["Choisis bien tes amis", "Les amis qui aiment le mal peuvent t'entraîner à faire le mal. Sois gentil avec tout le monde, mais choisis comme amis proches ceux qui aiment Dieu et qui t'aident à faire le bien.", "Les mauvaises compagnies corrompent les bonnes mœurs.", "1 Corinthiens 15:33"], ["Le Saint-Esprit t'aide", "Quand tu donnes ta vie à Jésus, Dieu met son Esprit dans ton cœur. Il te fait sentir quand quelque chose est mal, et il te donne la force de dire non. Écoute-le.", "Marchez selon l'Esprit, et vous n'accomplirez pas les désirs de la chair.", "Galates 5:16"], ["Jésus revient", "Un jour, Jésus reviendra chercher ceux qui l'aiment. La course de la vie a une arrivée. Ceux qui ont couru avec Jésus recevront une couronne. Alors ne lâche pas, continue de courir avec lui !", "J'ai achevé la course, j'ai gardé la foi.", "2 Timothée 4:7"]];
const PV={priere:['Prière','#7fd0ff','Tu es protégé'],parole:['Parole','#fff3b0','Les lumières viennent à toi'],louange:['Louange','#ff9ecb','Lumières doublées']};
const VO=2.35,KM=n=>25+n*2,ECH=.005,BUT=n=>KM(n)/ECH,REL=5/ECH,RELEVES=5,calme=matchMedia('(prefers-reduced-motion:reduce)').matches;
let gl;try{gl=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'})}catch{}
if(!gl){$('menu').innerHTML='<h1>La course de la vie</h1><p>Ce téléphone ne peut pas afficher le jeu en 3D.</p>'}else{
// L'horizon s'arrondit : tout le décor plonge au loin
THREE.ShaderChunk.project_vertex=THREE.ShaderChunk.project_vertex.replace('gl_Position =','mvPosition.y-=mvPosition.z*mvPosition.z*.0021;gl_Position =');
let pr=Math.min(1.75,devicePixelRatio||1);gl.setPixelRatio(pr);$('jeu').append(gl.domElement);
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,1,.1,170);sc.fog=new THREE.Fog('#fff',45,125);
const hem=new THREE.HemisphereLight('#fff','#a07850',1.9),sol=new THREE.DirectionalLight('#fff2d0',2.3);sol.position.set(-6,11,7);sc.add(hem,sol);
const M={},mat=(c,o)=>M[c+(o?JSON.stringify(o):'')]??=new THREE.MeshLambertMaterial({color:c,flatShading:true,...o});
const G={o:new THREE.CapsuleGeometry(.5,1,4,12),b:new THREE.BoxGeometry(1,1,1),s:new THREE.IcosahedronGeometry(1,1),s3:new THREE.SphereGeometry(1,18,14),c:new THREE.CylinderGeometry(1,1,1,9),t:new THREE.CylinderGeometry(.62,1,1,8),k:new THREE.ConeGeometry(1,1,9),d:new THREE.DodecahedronGeometry(1,0),r:new THREE.CircleGeometry(1,20)};
const me=(p,g,c,x,y,z,a,b,d,o)=>{const m=new THREE.Mesh(G[g],mat(c,o));m.position.set(x,y,z);m.scale.set(a,b??a,d??a);p.add(m);return m};
const ombre=(p,r)=>{const m=new THREE.Mesh(G.r,ombre.m??=new THREE.MeshBasicMaterial({color:'#2a1208',transparent:true,opacity:.3,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=.04;m.scale.setScalar(r);p.add(m);return m};
const toile=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
// Sol et piste de terre
const solM=new THREE.MeshLambertMaterial(),pisM=new THREE.MeshLambertMaterial();
const pl=(w,m,y)=>{const g=new THREE.PlaneGeometry(w,170,1,70);g.rotateX(-Math.PI/2);const o=new THREE.Mesh(g,m);o.position.set(0,y,-70);sc.add(o);return o};
pl(260,solM,-.05);pl(VO*3+1.6,pisM,0);
const pisT=toile(256,512,x=>{x.fillStyle='#dcdcdc';x.fillRect(0,0,256,512);for(let i=0;i<420;i++){x.fillStyle=`rgba(70,25,5,${R()*.13})`;x.beginPath();x.ellipse(R()*256,R()*512,2+R()*7,1+R()*4,0,0,7);x.fill()}x.fillStyle='rgba(70,25,5,.2)';x.fillRect(0,0,13,512);x.fillRect(243,0,13,512);x.fillStyle='#fff';for(const a of[93,163])for(let y=20;y<512;y+=128)x.fillRect(a-3,y,6,60)});
pisT.wrapS=pisT.wrapT=THREE.RepeatWrapping;pisT.repeat.set(1,17);pisM.map=pisT;
// Ciel et soleil
const cielM=new THREE.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:{a:{value:new THREE.Color},b:{value:new THREE.Color},n:{value:0},r:{value:1},s:{value:new THREE.Color}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}',fragmentShader:'varying vec2 u;uniform vec3 a,b,s;uniform float n,r;void main(){vec3 c=mix(b,a,smoothstep(.55,1.,u.y));float d=distance(u*vec2(1.,r),vec2(.76,.85*r));c=mix(c,s,smoothstep(.1,.094,d));c+=s*.22*smoothstep(.42,.05,d);if(n>.5){vec2 g=fract(u*vec2(16.,30.))-.5;vec2 k=floor(u*vec2(16.,30.));float h=fract(sin(dot(k,vec2(12.9,78.2)))*43758.);c+=step(.82,h)*smoothstep(.09,.0,length(g+(h-.9)*3.))*smoothstep(.55,.8,u.y);}gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'});
const ciel=new THREE.Mesh(new THREE.PlaneGeometry(2,2),cielM);ciel.frustumCulled=false;ciel.renderOrder=-9;sc.add(ciel);
// Décor
const DEC={
 baobab(p){const h=4+R()*1.6;me(p,'t','#8a6248',0,h/2,0,.95,h,.95);for(let i=0;i<5;i++){const a=i*1.26;me(p,'s','#4f8f3c',Math.cos(a)*1.7,h+.4+R()*.5,Math.sin(a)*1.7,1.25,.75,1.25)}me(p,'s','#66a848',0,h+1.1,0,1.6,.9,1.6);ombre(p,2.6)},
 acacia(p){me(p,'t','#7a563c',0,1.7,0,.24,3.4,.24);me(p,'s','#6d9a3a',0,3.7,0,2.3,.5,2.3);me(p,'s','#84b04a',.5,4.1,0,1.4,.4,1.4);ombre(p,2.1)},
 palmier(p){const t=me(p,'t','#a0784e',0,2.6,0,.24,5.2,.24);t.rotation.z=.08;for(let i=0;i<7;i++){const f=me(p,'k','#3f9a55',0,5.2,0,.32,2.7,.1),a=i*.9;f.rotation.set(0,a,-1.95,'YXZ');f.position.x-=Math.cos(a)*-1.15;f.position.z-=Math.sin(a)*1.15;f.position.y=5}ombre(p,1.7)},
 case(p){const q=pick(['#e2b07a','#d98f5c','#f0d6a4']);me(p,'c',q,0,1.1,0,1.7,2.2,1.7);me(p,'c','#a8442c',0,.35,0,1.73,.5,1.73);me(p,'k','#b98b45',0,3.05,0,2.4,1.9,2.4);me(p,'b','#4a2c1c',0,.8,1.62,.8,1.6,.2);ombre(p,2.6)},
 ecole(p){me(p,'b','#f3dfb4',0,1.4,0,3,2.8,5.4);me(p,'b','#2f6f8f',0,.4,0,3.06,.8,5.46);me(p,'b','#a9432e',0,3,0,3.7,.35,6.1);for(const z of[-1.6,0,1.6])for(const x of[-1.5,1.5])me(p,'b','#355a72',x,1.7,z,.1,.9,.9);ombre(p,3.4)},
 immeuble(p){const h=6+R()*7,q=pick(['#d9a066','#c6cbd0','#9fb4c4','#e4d2b0']);me(p,'b',q,0,h/2,0,3.6,h,3.6);for(let y=1.4;y<h-.6;y+=1.5)me(p,'b','#3b5470',0,y,0,3.7,.65,2.8);ombre(p,3)},
 fleur(p){for(let i=0;i<5;i++){const x=R()*2-1,z=R()*2-1;me(p,'c','#4b8a3a',x,.25,z,.05,.5,.05);me(p,'s',pick(['#ffd34d','#f2688a','#ffffff']),x,.55,z,.18)}},
 cactus(p){me(p,'c','#4f8a55',0,1.5,0,.36,3,.36);me(p,'c','#4f8a55',.65,1.7,0,.6,.26,.26);me(p,'c','#4f8a55',1,2.2,0,.22,1.2,.22);me(p,'c','#4f8a55',-.8,1.7,0,.22,1.2,.22);me(p,'c','#4f8a55',-.5,1.25,0,.5,.24,.24);ombre(p,1.1)},
 dune(p){me(p,'s3','#efc678',0,-.6,0,5,2.6,6,{flatShading:false})},
 roc(p){me(p,'d','#b4763f',0,.7,0,1.5,1.3,1.4).rotation.y=R()*3;me(p,'d','#c98a4e',1.3,.3,.4,.7);ombre(p,2)},
 lanterne(p){me(p,'c','#2a2238',0,1.7,0,.09,3.4,.09);me(p,'s','#ffd77a',0,3.5,0,.4,.5,.4,{emissive:'#ffb52e',emissiveIntensity:1});}
};
const decs=[];function decorer(e){for(const d of decs)sc.remove(d);decs.length=0;for(let i=0;i<30;i++){const p=new THREE.Group(),t=e.d[i%e.d.length];DEC[t](p);p.scale.setScalar(.9+R()*.35);const g=i%2?1:-1,l={dune:13,ecole:9.5,immeuble:9,case:8.6,fleur:5.8}[t]??7.4;p.position.set(g*(l+R()*4),0,8-i*4.4);if(t==='case')p.rotation.y=-g*1.1;sc.add(p);decs.push(p)}}
// Personnage
const J=new THREE.Group(),corps=new THREE.Group();J.add(corps);sc.add(J);const omb=ombre(J,.62);sc.add(omb);let mem={},genre=lire('genre','garcon'),niv=lire('niv',1);
// Doux, Normal, Expert : vitesse, accélération, temps entre deux obstacles (début, fin), part d'obstacles mobiles, force perdue
const NV=[[12.5,4,1.5,1.15,0,2.4],[16,7,1.15,.86,.3,3.4],[20,8,.98,.78,.5,4.2]];
function habiller(){corps.clear();const o={flatShading:false},P='#7a4a2e',f=genre==='fille',T=f?'#e8552f':'#fffdf4';
 const tr=new THREE.Group();corps.add(tr);me(tr,f?'k':'t',T,0,1.12,0,f?.52:.4,f?1.25:.82,f?.44:.32,o);me(tr,'c','#f2b93b',0,.98,0,f?.32:.37,.13,.31,o);
 const te=new THREE.Group();te.position.y=1.86;tr.add(te);for(const x of[-.13,.13]){me(te,'s3','#ffffff',x,.02,-.33,.075,.085,.05,o);me(te,'s3','#1d1210',x,.02,-.37,.038,.045,.03,o)}me(te,'s3','#ffffff',0,-.15,-.33,.11,.035,.04,o);me(te,'s3',P,0,0,0,.37,.4,.37,o);me(te,'s3','#1d1210',0,.13,.07,.4,.34,.37,o);
 if(f)for(const x of[-.36,.36]){me(te,'s3','#1d1210',x,.12,.08,.17,.17,.17,o);me(te,'s3','#f2b93b',x*.8,.1,.08,.08,.08,.08,o)}
 const mb=(x,y,c,l,r,m)=>{const g=new THREE.Group();g.position.set(x,y,0);me(g,'o',c,0,-l/2,0,r*2,l*.6,r*2,o);if(m){me(g,'s3',T,0,-.05,0,.16,.17,.16,o);me(g,'s3',P,0,-l,0,.105,.115,.105,o)}corps.add(g);return g};
 mem={tr,te,bg:mb(-.4,1.42,P,.58,.085,1),bd:mb(.4,1.42,P,.58,.085,1),jg:mb(-.17,.74,f?P:'#274a7a',.66,.13),jd:mb(.17,.74,f?P:'#274a7a',.66,.13)};
 for(const j of[mem.jg,mem.jd])me(j,'b','#f7f1e2',0,-.67,-.06,.25,.15,.42,o)}
// Jésus : robe blanche, écharpe, cheveux longs, barbe. Il descend, tend la main et relève l'enfant.
const JS=new THREE.Group();sc.add(JS);JS.visible=false;const jz={};{const o={flatShading:false},P='#b98058',C='#4a2c18',B='#fffaf0';
 const cp=new THREE.Group();JS.add(cp);jz.cp=cp;me(cp,'t',B,0,.95,0,.62,1.9,.52,o);me(cp,'s3',B,0,1.92,0,.46,.36,.34,o);
 const ec=me(cp,'b','#b3423a',0,1.42,.33,.2,1.75,.1,o);ec.rotation.z=.42;ec.rotation.x=-.1;me(cp,'c','#d9a63c',0,1.28,0,.5,.1,.43,o);
 const te=new THREE.Group();te.position.y=2.52;cp.add(te);jz.te=te;me(te,'s3',C,0,.06,-.08,.4,.42,.37,o);me(te,'s3',C,0,-.3,-.14,.37,.42,.24,o);for(const x of[-.3,.3])me(te,'o',C,x,-.22,.02,.17,.36,.2,o);
 me(te,'s3',P,0,-.02,.08,.31,.37,.31,o);me(te,'s3',C,0,-.25,.17,.25,.2,.22,o);me(te,'s3',P,0,-.17,.36,.11,.05,.05,o);me(te,'s3','#8a3f34',0,-.185,.4,.075,.02,.02,o);me(te,'s3',P,0,-.04,.4,.045,.07,.05,o);
 for(const x of[-.12,.12]){me(te,'s3','#fff',x,.05,.355,.055,.045,.04,o);me(te,'s3','#2b1a10',x,.05,.388,.03,.034,.02,o);me(te,'b',C,x,.135,.375,.11,.025,.03,o)}
 const br=x=>{const g=new THREE.Group();g.position.set(x,1.98,0);me(g,'t',B,0,-.38,0,.2,.8,.2,o).rotation.x=0;me(g,'o',P,0,-.86,0,.15,.12,.15,o);me(g,'s3',P,0,-1,0,.1,.13,.08,o);cp.add(g);return g};jz.bg=br(-.46);jz.bd=br(.46);
 for(const x of[-.18,.18])me(cp,'b','#8a5a34',x,.05,.2,.2,.1,.46,o);
 const h=new THREE.Mesh(new THREE.PlaneGeometry(7,7),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.85,map:toile(128,128,x=>{const g=x.createRadialGradient(64,64,4,64,64,64);g.addColorStop(0,'rgba(255,240,180,.95)');g.addColorStop(.35,'rgba(255,225,140,.45)');g.addColorStop(1,'rgba(255,225,140,0)');x.fillStyle=g;x.fillRect(0,0,128,128)})}));h.position.set(0,1.7,-.6);JS.add(h);jz.h=h}
const bulle=new THREE.Mesh(new THREE.SphereGeometry(1.35,20,14),new THREE.MeshBasicMaterial({color:'#7fd0ff',transparent:true,opacity:.28,depthWrite:false}));bulle.position.y=1.1;J.add(bulle);
const rayon=new THREE.Mesh(new THREE.CylinderGeometry(1.1,2,22,24,1,true),new THREE.MeshBasicMaterial({color:'#fff0ae',transparent:true,opacity:0,side:2,depthWrite:false,blending:THREE.AdditiveBlending}));rayon.position.y=11;sc.add(rayon);
// Étiquettes
const etqs={};const etq=(t,c='#8c1414')=>etqs[t+c]??=new THREE.MeshBasicMaterial({transparent:true,map:toile(512,128,x=>{let s=62;x.font=`800 ${s}px Poppins,sans-serif`;while(x.measureText(t).width>440)x.font=`800 ${--s}px Poppins,sans-serif`;const w=x.measureText(t).width+56;x.fillStyle=c;x.beginPath();x.roundRect(256-w/2,14,w,100,30);x.fill();x.lineWidth=6;x.strokeStyle='#fff';x.stroke();x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.fillText(t,256,67)})});
const pq=new THREE.PlaneGeometry(1,.25),plaque=(p,t,y,w,z=0,c)=>{const m=new THREE.Mesh(pq,etq(t,c));m.position.set(0,y,z);m.scale.set(w,w,1);m.renderOrder=3;p.add(m)};
// Objets de la piste
let objs=[];const lumM=new THREE.MeshLambertMaterial({color:'#ffc83d',emissive:'#ff9d00',emissiveIntensity:.55}),lumG=new THREE.OctahedronGeometry(.34,0);
function obj(t,v,z,o={}){const g=new THREE.Group();g.position.set(v==null?0:(v-1)*VO,o.y||0,z);
 if(t==='pierre'){g.r=me(g,'d',e0().nuit?'#4d3b63':'#6b5f5c',0,.88,0,.98);ombre(g,1.15);plaque(g,o.mot,2.35,2.5)}
 if(t==='tronc'){const m=me(g,'c','#7b4a2a',0,.42,0,.42,VO*3+.6,.42);m.rotation.z=Math.PI/2;for(const x of[-1,1])me(g,'c','#d9a66b',x*(VO*1.5+.32),.42,0,.34,.05,.34).rotation.z=Math.PI/2;plaque(g,o.mot,1.35,2.7,.3);const s=ombre(g,1);s.scale.set(VO*1.6,.8,1)}
 if(t==='haut'){for(const x of[-1,1])me(g,'c','#5d3a22',x*(VO*1.5+.4),1.7,0,.15,3.4,.15);me(g,'b','#9a2d22',0,2.05,0,VO*3+.8,1.35,.18);plaque(g,o.mot,2.05,4.2,.15,'#5e1610')}
 if(t==='relais'){for(const x of[-1,1])me(g,'c','#f2b93b',x*(VO*1.5+.6),2.6,0,.18,5.2,.18);me(g,'b','#1f6b4a',0,4.7,0,VO*3+1.2,1.25,.2);plaque(g,o.mot,4.7,3.6,.15,'#1f6b4a')}
 if(t==='lum'){const m=new THREE.Mesh(lumG,lumM);m.position.y=.95;g.add(m);g.r=m}
 if(t==='pv'){const[n,c]=PV[o.pv];g.r=me(g,'s',c,0,1.15,0,.62,.62,.62,{emissive:c,emissiveIntensity:.35});plaque(g,n,2.25,2.1,0,'#1f6b4a');ombre(g,.7)}
 sc.add(g);const q={t,v,g,...o};objs.push(q);return q}
const vider=()=>{for(const o of objs)sc.remove(o.g);objs=[]};
// Éclats
const NP=90,pp=new Float32Array(NP*3).fill(-99),pvs=[],pgG=new THREE.BufferGeometry();pgG.setAttribute('position',new THREE.BufferAttribute(pp,3));const pgM=new THREE.PointsMaterial({color:'#ffe08a',size:.15}),pts=new THREE.Points(pgG,pgM);pts.frustumCulled=false;sc.add(pts);let pi=0;
const eclat=(x,y,z,n,f=5)=>{for(let i=0;i<n;i++){pi=(pi+1)%NP;pp.set([x,y,z],pi*3);pvs[pi]=[(R()-.5)*f,R()*f,(R()-.5)*f,.7]}};
// Son fabriqué par le téléphone, sans fichier audio
let ac,muet=lire('muet',false),bat=0,pas=0;const note=(f,d=.12,v=.15,t='triangle',q=0,f2)=>{if(!ac||muet)return;const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+q;o.type=t;o.frequency.setValueAtTime(f,n);if(f2)o.frequency.exponentialRampToValueAtTime(f2,n+d);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g).connect(ac.destination);o.start(n);o.stop(n+d+.02)};
const allumer=()=>{try{ac??=new(window.AudioContext||webkitAudioContext)();ac.resume()}catch{}};
const GAM=[0,2,4,7,9,12,14,16],hz=n=>330*2**(n/12);
function rythme(dt){bat-=dt;if(bat>0)return;bat=.17;const k=pas++%16;if([0,6,8,14].includes(k))note(120,.2,.3,'sine',0,52);if([3,4,10,11,12].includes(k))note(330,.07,.1,'sine',0,210);const m=[0,,4,,7,,4,2,0,,9,,7,4,2,,][k];if(m!==undefined)note(hz(m-12+(pas>>6)%2*5),.2,.055)}
const vib=n=>{try{navigator.vibrate?.(n)}catch{}};
// Partie
let max=Math.max(lire('max',0),Math.min(6,(()=>{try{return +localStorage.getItem('yeshaya:course-etape')||0}catch{return 0}})())),et=Math.min(max,6),S={ph:'menu'},T=0,sec=0;const e0=()=>E[et];
function monde(){const e=e0();cielM.uniforms.a.value.set(e.c[0]);cielM.uniforms.b.value.set(e.c[1]);cielM.uniforms.s.value.set(e.nuit?'#dfe6ff':'#fff3c4');cielM.uniforms.n.value=e.nuit?1:0;sc.fog.color.set(e.c[1]);solM.color.set(e.h);pisM.color.set(e.r);hem.intensity=e.nuit?1.35:1.9;sol.intensity=e.nuit?1:2.3;sol.color.set(e.nuit?'#b9c6ff':'#fff2d0');decorer(e)}
let tm;const dire=(t,s='',d=1100)=>{const m=$('mot');m.className='';m.textContent=t;if(s){const k=document.createElement('small');k.textContent=s;m.append(k)}m.classList.add('on');clearTimeout(tm);tm=setTimeout(()=>m.classList.remove('on'),d)};
const garde=()=>{const g=lire('relais',null);return g&&g.et===et&&g.niv===niv&&g.d<BUT(et)?g:null};
function commencer(n,g){et=n;vider();monde();S={ph:'compte',c:3.2,n:0,x:0,v:1,y:0,vy:0,gl:0,d:0,force:100,lum:0,tot:0,rel:0,proch:26,inv:0,p:{},combo:0,ct:0,vu:{},der:''};if(g){S.d=g.d;S.lum=g.lum;S.tot=g.tot;S.rel=g.rel;S.proch=g.d+26;S.vu={tronc:2,haut:2}}S.pr=(Math.floor(S.d/REL)+1)*REL;S.pa=S.pr;teinte();$('menu').hidden=$('fen').hidden=true;$('hud').hidden=false;$('hn').textContent=e0().n}
const c1=new THREE.Color,c2=new THREE.Color;function teinte(){const e=e0(),k=cl(S.d/BUT(et),0,1)*.75;cielM.uniforms.a.value.set(e.c[0]).lerp(c1.set(e.nuit?'#2c5a9c':'#c4553a'),k);cielM.uniforms.b.value.set(e.c[1]).lerp(c2.set(e.nuit?'#f0a870':'#ffc27a'),k);sc.fog.color.copy(cielM.uniforms.b.value)}
function relais(){const s=S,k=s.pr*ECH;s.pr+=REL;s.force=100;teinte();dire('Relais : '+k+' km','Force refaite, ta course est gardée',1700);[0,4,7,12].forEach((n,i)=>note(hz(n),.3,.14,'triangle',i*.08));eclat(s.x,2,-1,40,8);ecr('relais',{et,niv,d:s.pr-REL,lum:s.lum,tot:s.tot,rel:s.rel})}
function rang(z){const s=S,d=s.d,m=pick(e0().m),r=R();let t='p1';if(d>60)t=r<.42?'p2':r<.5?'p1':r<.76?'tronc':d>150?'haut':'tronc';if(d>60&&!s.vu.tronc)t='tronc';else if(d>150&&!s.vu.haut)t='haut';if(t===s.der&&t!=='p2')t='p2';s.der=t;
 const L=[0,1,2].sort(()=>R()-.5);let lib=L[2];
 if(t==='tronc'||t==='haut'){obj(t,null,z,{mot:m});if(!s.vu[t])s.vu[t]=1}
 else if(d>180&&R()<NV[niv][4]){lib=R()<.5?0:2;obj('pierre',1,z,{mot:m,mob:lib?-1:1,ph:R()*6})}
 else{obj('pierre',L[0],z,{mot:m});if(t==='p2')obj('pierre',L[1],z,{mot:pick(e0().m)})}
 if(R()<.17&&d>40)obj('pv',lib,z-7,{pv:pick(Object.keys(PV))});
 else if(t==='tronc')for(let i=-2;i<3;i++){obj('lum',lib,z+i*1.7,{y:1.5-i*i*.3});s.tot++}
 else for(let i=0;i<5;i++){obj('lum',lib,z+3-i*1.7,{y:t==='haut'?-.35:0});s.tot++}}
const actif=()=>S.ph==='course';
function cote(k){if(!actif())return;const n=cl(S.v+k,0,2);if(n!==S.v){S.v=n;note(260,.09,.07,'sine',0,420)}}
function sauter(){if(!actif())return;if(S.y>.02){S.att=.16;return}S.vy=10.2;S.gl=0;note(240,.2,.12,'sine',0,620)}
function glisser(){if(!actif())return;S.gl=.75;if(S.y>0)S.vy=-16;note(420,.2,.08,'sine',0,160)}
function pouvoir(k){S.p[k]=k==='priere'?20:9;S.force=Math.min(100,S.force+35);dire(PV[k][0],PV[k][2]);[0,4,7,12].forEach((n,i)=>note(hz(n),.25,.13,'triangle',i*.07));eclat(J.position.x,1.2,0,20)}
function tomber(mot){S.ph='chute';S.t=0;S.mot=mot;sec=calme?0:.5;vib(180);note(150,.5,.35,'sawtooth',0,45);eclat(J.position.x,1,0,16,7)}
const fen=(h,m)=>{const f=$('fen');f.className='v f'+(m?' m':'');f.innerHTML=h;f.hidden=false;f.querySelector('button')?.focus({preventScroll:true})};
const vers=(t,r)=>`<p>«\u00a0${t}\u00a0»<cite>${r}</cite></p>`;
function mort(){S.ph='mort';const r=RELEVES-S.rel;$('hud').hidden=true;
 if(r<=0){fen(`<h2>Il est temps de te repentir</h2><p>Jésus t'a relevé ${RELEVES} fois dans cette étape. Se repentir, c'est changer de direction et fuir le péché, pas recommencer la même chose.</p>${vers("Ne vous y trompez pas : on ne se moque pas de Dieu. Ce qu'un homme aura semé, il le moissonnera aussi.",'Galates 6:7')}<button class="g" data-a="re">Je me repens, je reprends l'étape</button><button class="s" data-a="menu">Choisir une autre étape</button>`,1);return}
 fen((S.mot?`<h2>« ${S.mot} » t'a frappé</h2>${vers("Le salaire du péché, c'est la mort ; mais le don gratuit de Dieu, c'est la vie éternelle en Jésus-Christ notre Seigneur.",'Romains 6:23')}`:`<h2>Tu n'avais plus de force</h2>${vers('Sans moi vous ne pouvez rien faire.','Jean 15:5')}<p>Ramasse les lumières et la prière.</p>`)+`<p><b>Pour continuer, il te faut Jésus.</b></p><button class="g" data-a="jesus">Jésus, viens dans ma vie</button><p style="margin:14px 0 0;font-size:15px">Il peut encore te relever ${r} fois dans cette étape</p>`,1)}
const parler=t=>{try{if(muet)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='fr-FR';u.rate=.95;speechSynthesis.speak(u)}catch{}};
function relever(){S.rel++;S.ph='releve';S.t=0;S.tx=0;$('fen').hidden=true;$('hud').hidden=true;parler("Jésus vient. Il te tend la main. Il te relève et te donne une vie nouvelle.");for(const o of objs)if(o.g.position.z>-48){sc.remove(o.g);o.f=1}objs=objs.filter(o=>!o.f);[0,4,7,12,16,19].forEach((n,i)=>note(hz(n-12),1.4,.1,'sine',i*.2))}
const et5=p=>`<svg viewBox="0 0 24 24"><path d="M12 1.8l3 6.6 7.2.8-5.4 4.8 1.6 7.1L12 17.4l-6.4 3.7 1.6-7.1L1.8 9.2 9 8.4z" fill="${p?'#F2B93B':'rgba(255,255,255,.18)'}"/></svg>`;
function gagner(){S.ph='fin';$('hud').hidden=true;const a=[true,S.rel===0,S.lum>=S.tot*.6];ecr('relais',null);if(et+1>max){max=Math.min(6,et+1);ecr('max',max)}[0,4,7,12,7,12,16].forEach((n,i)=>note(hz(n),.35,.16,'triangle',i*.11));vib([60,60,60]);eclat(0,2,-2,60,9);
 const e=e0(),n=E[et+1];setTimeout(()=>fen(`<div id="no">${a.map(et5).join('')}</div><h2>${e.n} : étape réussie</h2><p>${S.lum} lumières ramassées${a[1]?', sans tomber':''}</p>${vers(...e.v)}${n?`<button class="g" data-a="suite">Étape suivante : ${n.n}</button>`:'<p><b>Tu as fini la course de la vie.</b></p>'}<button class="s" data-a="re">Recommencer cette étape</button><button class="s" data-a="menu">Menu</button>`),900)}
function menu(){try{speechSynthesis.cancel()}catch{}S={ph:'menu'};vider();$('hud').hidden=$('fen').hidden=true;$('menu').hidden=false;$('et').innerHTML=E.map((e,i)=>`<button data-e="${i}" aria-label="Étape ${i+1} : ${e.n}" aria-pressed="${i===et}" ${i>max?'disabled':''}>${i+1}</button>`).join('');$('nom').textContent=`Étape ${et+1} : ${e0().n}, ${KM(et)} km`;{const g=garde();$('go').textContent=g?`Reprendre à ${g.d*ECH} km`:'Courir';$('deb').hidden=!g}document.querySelectorAll('[data-g]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.g===genre));document.querySelectorAll('[data-n]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.n===niv));$('son').textContent=muet?'Son : non':'Son : oui';monde()}
const pause=()=>{if(S.ph!=='course'&&S.ph!=='compte')return;S.ph='pause';fen('<h2>Pause</h2><button class="g" data-a="cont">Continuer</button><button class="s" data-a="menu">Quitter la course</button>')};
const reprise=()=>{$('fen').hidden=true;$('hud').hidden=false;S.ph='compte';S.c=3.2;S.n=0};
const A={jesus:relever,re:()=>commencer(et),suite:()=>commencer(et+1),menu,cont(){try{speechSynthesis.cancel()}catch{}reprise()}};
document.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;allumer();const d=b.dataset;if(d.a)A[d.a]();if(d.g){genre=d.g;ecr('genre',genre);habiller();menu()}if(d.n){niv=+d.n;ecr('niv',niv);menu()}if(d.e){et=+d.e;menu()}});
$('sortir').onclick=()=>location.replace('/#/jouer');
$('go').onclick=()=>commencer(et,garde());$('deb').onclick=()=>commencer(et);$('bp').onclick=pause;$('son').onclick=()=>{muet=!muet;ecr('muet',muet);menu()};
// Doigt : glisser dans une direction, ou toucher un côté
let t0;const zone=$('jeu');zone.addEventListener('pointerdown',e=>{t0={x:e.clientX,y:e.clientY}});
zone.addEventListener('pointermove',e=>{if(!t0)return;const x=e.clientX-t0.x,y=e.clientY-t0.y;if(Math.max(Math.abs(x),Math.abs(y))<26)return;t0=null;Math.abs(x)>Math.abs(y)?cote(Math.sign(x)):y<0?sauter():glisser()});
addEventListener('pointerup',e=>{if(t0&&e.target.closest('#jeu'))cote(e.clientX<innerWidth/2?-1:1);t0=null});addEventListener('pointercancel',()=>t0=null);
addEventListener('keydown',e=>{const f={ArrowLeft:()=>cote(-1),ArrowRight:()=>cote(1),ArrowUp:sauter,ArrowDown:glisser,Escape:pause,p:pause}[e.key];if(f){e.preventDefault();f()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();ac?.suspend()}});
const tl=()=>{const w=innerWidth,h=innerHeight;gl.setSize(w,h,false);cam.aspect=w/h;cielM.uniforms.r.value=h/w;cam.updateProjectionMatrix()};addEventListener('resize',tl);tl();
function avancer(dt){const s=S;let v=0;
 
 if(s.ph==='compte'){s.c-=dt;const n=Math.ceil(s.c-.2);if(n!==s.n){s.n=n;if(n>0){dire(String(n),s.d<1?'Glisse à gauche ou à droite':'',900);note(440,.12,.14)}else{dire('Cours !','',700);note(880,.3,.16)}}if(s.c<=.2)s.ph='course'}
 if(s.ph==='releve'){s.t+=dt;const TX=[[.2,'Jésus vient vers toi'],[2.2,'Il te tend la main'],[3.5,'Il te relève'],[5,'Il vit en toi']];if(TX[s.tx]&&s.t>TX[s.tx][0]){dire('','',1350);{const k=document.createElement('span');k.textContent=TX[s.tx][1];$('mot').append(k);$('mot').className='on bas'}s.tx++}
  if(s.t>=5&&!s.ec){s.ec=1;eclat(s.x,1.3,0,40,8);[0,4,7,12].forEach(n=>note(hz(n),1.2,.1,'sine'));vib(60)}
  if(s.t>6.2){s.ec=0;s.force=100;s.inv=2.5;s.proch=Math.max(s.proch,s.d+16);if(s.rel%2===0){const i=lire('msg',0),q=MSG[i%MSG.length];ecr('msg',i+1);s.ph='lecon';fen(`<h2>${q[0]}</h2><p>${q[1]}</p>${vers(q[2],q[3])}<button class="g" data-a="cont">J'ai compris, je continue</button>`);parler(q[0]+'. '+q[1]+' '+q[2])}else reprise()}}
 if(s.ph==='chute'){s.t+=dt;if(s.t>1)mort()}
 if(s.ph==='fin')v=5;
 if(s.ph==='course'){const b=BUT(et);v=s.vit=NV[niv][0]+et*.7+Math.min(1,s.d/b)*NV[niv][1];s.d+=v*dt;rythme(dt);
  s.force-=dt*(NV[niv][5]+et*.25);s.inv-=dt;if((s.ct-=dt)<0)s.combo=0;for(const k in s.p)if((s.p[k]-=dt)<=0)delete s.p[k];
  s.gl-=dt;s.att-=dt;if(s.y>0||s.vy>0){s.vy-=28*dt;s.y+=s.vy*dt;if(s.y<=0){s.y=0;s.vy=0;if(s.att>0)sauter()}}
  if(s.d>=s.pa-95&&s.pa<b){obj('relais',null,s.d-s.pa,{mot:s.pa*ECH+' km'});s.pa+=REL}if(s.d>=s.pr&&s.pr<b)relais();
  if(s.d>=s.proch&&s.d<b-95){rang(-95);{const q=NV[niv],f=Math.min(1,s.d/b*1.4);s.proch=s.d+v*(q[2]+(q[3]-q[2])*f)+R()*3}}
  if(s.force<=0)return tomber(null);if(s.d>=b)return gagner()}
 s.x??=0;if(s.v!=null)s.x+=((s.v-1)*VO-s.x)*Math.min(1,dt*15);
 const dz=v*dt;pisT.offset.y+=dz/10;for(const d of decs){d.position.z+=dz;if(d.position.z>11)d.position.z-=132}
 for(const o of objs){const p=o.g.position;p.z+=dz;if(o.t==='pierre'){o.g.r.rotation.x+=dz*.9;if(o.mob&&s.ph==='course')p.x=o.mob*VO*(.5+.5*Math.sin(T*2.6+o.ph))}else if(o.g.r)o.g.r.rotation.y+=dt*3;if(p.z>9)o.f=1;if(s.ph!=='course'||o.f||o.ok||o.t==='relais')continue;
  if(!o.dit&&p.z>-24){if(o.t==='tronc'&&s.vu.tronc===1){dire('Saute !','Glisse vers le haut');s.vu.tronc=2}if(o.t==='haut'&&s.vu.haut===1){dire('Baisse-toi !','Glisse vers le bas');s.vu.haut=2}o.dit=1}
  if(o.t==='lum'||o.t==='pv'){if(s.p.parole&&o.t==='lum'&&p.z>-13){p.x+=(s.x-p.x)*dt*9;p.y+=(s.y-p.y)*dt*9}
   if(Math.abs(p.z)<1&&Math.abs(p.x-s.x)<1.05&&Math.abs(p.y-s.y)<1.5){o.f=1;if(o.t==='pv')pouvoir(o.pv);else{s.lum+=s.p.louange?2:1;s.force=Math.min(100,s.force+1.2);note(hz(GAM[Math.min(7,s.combo)]+12),.13,.1);s.combo++;s.ct=.6;eclat(p.x,p.y+1,0,4,4)}}continue}
  if(Math.abs(p.z)>.75)continue;
  const t=o.t==='pierre'?Math.abs(p.x-s.x)<1.15&&s.y<1.15:o.t==='tronc'?s.y<.55:s.gl<=0;
  if(t&&s.inv<=0){if(s.p.priere){delete s.p.priere;s.inv=1.2;o.f=1;eclat(s.x,1.2,-1,26,8);dire('Protégé','La prière t\'a gardé');note(700,.4,.2,'triangle',0,1400);vib(40)}else{o.ok=1;tomber(o.mot);return}}}
 if(objs.some(o=>o.f)){for(const o of objs)if(o.f)sc.remove(o.g);objs=objs.filter(o=>!o.f)}}
function scene(s,ph){const on=ph==='releve'&&s.t<5.25;JS.visible=on;if(!on)return;const t=s.t,x=s.x||0,f=(a,b)=>{const k=cl((t-a)/(b-a),0,1);return k*k*(3-2*k)};
 const d=f(0,2),p=f(2.1,2.9)-f(3.5,4.4),e=f(4.5,5.25);JS.position.set(x,9*(1-d),-2.75+e*2.9);jz.cp.visible=e<.12;jz.h.scale.setScalar(e<.12?1:1.25-e*.8);jz.cp.rotation.x=p*.55;jz.te.rotation.x=p*.1+.12;
 jz.bd.rotation.x=-.25-1.05*f(1.9,2.8)+.1*f(3.5,4.4);jz.bg.rotation.x=-.25-.95*f(1.9,2.8);jz.bg.rotation.z=-.35*(1-f(1.9,2.8));jz.bd.rotation.z=.35*(1-f(1.9,2.8));jz.h.material.opacity=.85+Math.sin(T*3)*.1}
function dessiner(dt){const s=S,ph=s.ph,co=ph==='course'||ph==='fin',y=s.y||0,a=T*(ph==='course'?s.vit*.95:10);
 J.position.set(s.x||0,y,0);omb.position.set(s.x||0,.05,0);omb.scale.setScalar(.62*(1-y*.2));
 const w=co&&y<=0?Math.sin(a):0,g=s.gl>0&&co,{tr,te,bg,bd,jg,jd}=mem,L=(o,k,v)=>o.rotation[k]+=(v-o.rotation[k])*Math.min(1,dt*22);
 L(jg,'x',g?1.35:y>0?.9:w*1.05);L(jd,'x',g?1.2:y>0?-.6:-w*1.05);L(bg,'x',g?-2.6:y>0?-2.2:-w*1.1);L(bd,'x',g?-2.6:y>0?-2.2:w*1.1);
 let bx=g?1.1:co?-.12:0,by=g?-.1:co?Math.abs(Math.cos(a))*.1:0;
 if(ph==='chute'||ph==='mort'||(ph==='pause'&&s.mot&&s.t<1)){bx=-1.5;by=.3}if(ph==='releve'){const k=cl((s.t-3.3)/1.2,0,1),q=k*k*(3-2*k);bx=-1.5*(1-q);by=.3*(1-q);if(s.t>2.6&&s.t<5)bd.rotation.set(-2.9+q*1.2,0,0);if(s.t>=5)bd.rotation.x=bg.rotation.x=-2.8}
 scene(s,ph);
 L(corps,'x',bx);corps.position.y+=(by-corps.position.y)*Math.min(1,dt*16);L(corps,'z',s.v!=null?cl(((s.x||0)-(s.v-1)*VO)*.16,-.35,.35):0);
 L(J,'y',ph==='menu'?Math.PI-.25:0);if(ph==='menu')bd.rotation.set(0,0,2.5+Math.sin(T*7)*.3);else bd.rotation.z=0;if(ph==='compte')te.rotation.y=Math.sin(T*2)*.25;else te.rotation.y=0;
 bulle.visible=!!s.p?.priere||(s.inv>0&&ph==='course');bulle.material.opacity=.2+Math.sin(T*6)*.07;
 const lr=ph==='releve'?Math.min(1,s.t*1.6,(6-s.t)*1.5):0;rayon.visible=lr>0;rayon.material.opacity=lr*.07;rayon.scale.set(.62,1,.62);rayon.position.z=ph==='releve'?-1.7:0;rayon.position.x=s.x||0;if(lr>0&&R()<.5)eclat((s.x||0)+R()*2-1,R()*4,0,1,2);
 for(let i=0;i<NP;i++){const q=pvs[i];if(!q)continue;q[3]-=dt;if(q[3]<0){pp[i*3+1]=-99;pvs[i]=0;continue}q[1]-=9*dt;for(let k=0;k<3;k++)pp[i*3+k]+=q[k]*dt}pgG.attributes.position.needsUpdate=true;
 sec=Math.max(0,sec-dt);const m=ph==='menu',cx=m?Math.sin(T*.35)*1.6:(s.x||0)*.62,cy=m?2.7:4.7,cz=m?5.6:7.3,k=Math.min(1,dt*7),rv=ph==='releve'&&s.t<5.4;
 if(rv){const k2=Math.min(1,dt*3);cam.position.x+=((s.x||0)+2.9-cam.position.x)*k2;cam.position.y+=(2.7-cam.position.y)*k2;cam.position.z+=(3.6-cam.position.z)*k2;cam.lookAt((s.x||0)-.1,1.55,-1.5)}else{cam.position.x+=(cx+(R()-.5)*sec-cam.position.x)*k;cam.position.y+=(cy+(R()-.5)*sec-cam.position.y)*k;cam.position.z+=(cz-cam.position.z)*k;cam.lookAt(cam.position.x*(m?.2:.86),m?1.15:1.5,m?0:-6)}
 const fv=(innerWidth<innerHeight?64:52)+(ph==='course'?(s.vit-14)*.9:0);if(Math.abs(cam.fov-fv)>.1){cam.fov+=(fv-cam.fov)*k;cam.updateProjectionMatrix()}
 if(!$('hud').hidden&&s.d!=null){const b=BUT(et);$('hd').textContent=(Math.max(0,b-s.d)*ECH).toFixed(1).replace('.',',')+' km';$('hp').style.width=s.d/b*100+'%';$('nl').textContent=s.lum;$('hf').style.width=Math.max(0,s.force)+'%';$('hf').style.background=s.force<30?'#ff6a4d':'';const q=Object.keys(s.p).map(k=>PV[k][0]+' '+Math.ceil(s.p[k])+' s').join('|');if($('pv').dataset.q!==q){$('pv').dataset.q=q;$('pv').replaceChildren(...q.split('|').filter(Boolean).map(t=>Object.assign(document.createElement('span'),{textContent:t})))}}
 gl.render(sc,cam)}
let der=0,lent=0;const tour=t=>{const br=(t-der)/1000||0,dt=Math.min(.05,br);der=t;T+=dt;
 lent=lent*.97+br*.03;if(lent>.028&&pr>1&&T>3){pr=Math.max(1,pr-.35);gl.setPixelRatio(pr);tl();lent=0}
 if(S.ph!=='pause')avancer(dt);dessiner(dt);requestAnimationFrame(tour)};
habiller();menu();requestAnimationFrame(tour);
document.fonts?.ready.then(()=>{for(const k in etqs)delete etqs[k]});
if(location.hash==='#essai')window.__jeu={get S(){return S},get objs(){return objs},cote,sauter,glisser,avancer,commencer,A,E};
}}
