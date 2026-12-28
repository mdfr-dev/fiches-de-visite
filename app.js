'use strict';
/* Fiche de visite hors ligne. Tout reste dans le navigateur de l'appareil : aucun envoi, aucun compte. */
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const lireLS=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const ecrireLS=(k,v)=>{localStorage.setItem(k,JSON.stringify(v))};
const courant=c=>{try{ecrireLS('fv:courant',c)}catch{}};
const liste0=()=>lireLS('fv:dossiers',[]);
const noter=x=>{try{ecrireLS('fv:dossiers',liste0().map(d=>d.cle===lireLS('fv:courant','')?{...d,...x}:d))}catch{}};
/* ZIP sans compression, assemblé en morceaux */
const TB=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^n>>>1:n>>>1;return n>>>0});
const crc=o=>{let c=~0;for(let i=0;i<o.length;i++)c=TB[(c^o[i])&255]^c>>>8;return ~c>>>0};
const zip=d=>{const P=[],K=[],t=d.getHours()<<11|d.getMinutes()<<5|d.getSeconds()>>1,j=(d.getFullYear()-1980)<<9|(d.getMonth()+1)<<5|d.getDate();let pos=0,n=0,ct=0;
 const bloc=l=>{const v=new DataView(new ArrayBuffer(l.reduce((a,x)=>a+x[1],0)));let p=0;for(const[x,s]of l){s===2?v.setUint16(p,x,true):v.setUint32(p,x,true);p+=s}return new Uint8Array(v.buffer)};
 return{ajout(nom,o){const N=new TextEncoder().encode(nom),h=[[20,2],[0x800,2],[0,2],[t,2],[j,2],[crc(o),4],[o.length,4],[o.length,4],[N.length,2],[0,2]];
   P.push(bloc([[0x04034b50,4],...h]),N,new Blob([o]));const c=bloc([[0x02014b50,4],[20,2],...h,[0,2],[0,2],[0,2],[0,4],[pos,4]]);K.push(c,N);pos+=30+N.length+o.length;ct+=c.length+N.length;n++},
  fin:()=>new Blob([...P,...K,bloc([[0x06054b50,4],[0,2],[0,2],[n,2],[n,2],[ct,4],[pos,4],[0,2]])],{type:'application/zip'})}};
/* Contrôle d'un fichier de dossier ou de modèle */
const TY=['t','s','n','c','m','k','pieces','annexes','recap','somme','lire'],ID=/^[a-z][a-z0-9_]{0,30}$/i;
const valide=c=>{const vus=new Set,neuf=i=>ID.test(i)&&!vus.has(i)&&vus.add(i);
 return c?.type==='fiche-visite'&&c.v===1&&Array.isArray(c.sections)&&c.sections.length>0&&c.sections.every(s=>ID.test(s.id)&&typeof s.n==='string'&&Array.isArray(s.f)&&s.f.every(f=>neuf(f.id)&&TY.includes(f.t)&&(!'cmk'.includes(f.t)||Array.isArray(f.o)&&f.o.every(o=>typeof o==='string'))&&(f.t!=='somme'||f.o.every(o=>neuf(o[0])))))&&Object.entries(c.definitions||{}).every(([k,d])=>ID.test(k)&&Array.isArray(d))};
function accueilDossiers(msg=''){
 const L=liste0(),M=lireLS('fv:modeles',[]);$('home').hidden=true;$('etat').textContent='';
 $('app').innerHTML=`<header><div class="w"><h1>Fiches de visite</h1><p>Hors ligne, sur cet appareil uniquement</p></div></header><div class="w">${msg?`<p class="msg" role="alert">${esc(msg)}</p>`:''}
 <div class="tip" id="inst"><p><b>Sur iPhone :</b> dans Safari, touchez Partager, puis « Sur l'écran d'accueil ». Ouvrez ensuite la fiche depuis son icône, une première fois avec du réseau.</p></div><p class="ok" id="pretHL" hidden>Prête à fonctionner hors ligne.</p>
 <h2>Mes dossiers</h2>${L.length?`<ul class="idx">${L.map(d=>`<li class="do"><button type="button" data-o="${esc(d.cle)}"><b>${esc(d.titre)}</b><span>${esc(d.dossier)}</span><small>${d.exporte?'Exporté le '+new Date(d.exporte).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'}):'Jamais exporté'}</small></button><button type="button" class="b" data-s="${esc(d.cle)}" aria-label="Supprimer ${esc(d.titre)}">Supprimer</button></li>`).join('')}</ul>`:'<p class="intro">Aucun dossier pour le moment.</p>'}
 <button type="button" class="b p" id="charger" style="width:100%;min-height:52px">Charger un fichier de dossier</button><p class="intro" style="margin:8px 0 0">Fichier .json préparé pour la visite, ou modèle.</p>
 <h2>Nouveau dossier vierge</h2><div class="f"><label for="nnum">Numéro de dossier</label><input type="text" id="nnum" autocomplete="off"></div><div class="f"><label for="nnom">Nom</label><input type="text" id="nnom" autocomplete="off"></div>
 ${M.length?`<div class="f"><div class="l">Modèle</div><div class="ch" id="nmod">${['Standard',...M.map(m=>m.modele)].map((m,i,a)=>`<button type="button" data-n="${i}" aria-pressed="${i===a.length-1}">${esc(m)}</button>`).join('')}</div></div>`:''}
 <button type="button" class="b" id="creer" style="width:100%;min-height:52px;margin:16px 0 40px">Créer le dossier</button></div>`;
 if(navigator.standalone||matchMedia('(display-mode: standalone)').matches)$('inst').hidden=true;
}
const ajouterDossier=c=>{const L=liste0(),cle=Date.now().toString(36)+Math.random().toString(36).slice(2,6);ecrireLS('fv:c:'+cle,{...c,cle});ecrireLS('fv:dossiers',[{cle,dossier:c.dossier,titre:c.titre},...L]);courant(cle);location.reload()};
$('dos').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
 try{const c=JSON.parse(await f.text());if(!valide(c))throw 0;
  if(c.modele){ecrireLS('fv:modeles',[...lireLS('fv:modeles',[]).filter(m=>m.modele!==c.modele),c]);return accueilDossiers(`Modèle « ${c.modele} » ajouté.`)}
  if(liste0().some(d=>d.dossier===c.dossier))return accueilDossiers(`Le dossier ${c.dossier} est déjà sur cet appareil. Ouvrez-le ci-dessous.`);
  ajouterDossier(c)
 }catch{accueilDossiers('Ce fichier n\'est pas une fiche de visite valide.')}});
const clicAccueil=async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.o){courant(d.o);return location.reload()}
 if(b.id==='charger')return $('dos').click();
 if(d.n){b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));return}
 if(d.s){if(!b.dataset.sur){b.dataset.sur=1;b.textContent='Tout effacer ?';setTimeout(()=>{if(b.isConnected){delete b.dataset.sur;b.textContent='Supprimer'}},4000);return}
  localStorage.removeItem('fv:c:'+d.s);localStorage.removeItem('fv-'+d.s);indexedDB.deleteDatabase('fv-'+d.s);ecrireLS('fv:dossiers',liste0().filter(x=>x.cle!==d.s));return accueilDossiers('Dossier effacé de cet appareil.')}
 if(b.id==='creer'){const num=$('nnum').value.trim(),nom=$('nnom').value.trim();if(!num)return accueilDossiers('Indiquez un numéro de dossier.');
  if(liste0().some(x=>x.dossier===num))return accueilDossiers(`Le dossier ${num} existe déjà.`);
  const i=+(document.querySelector('#nmod [aria-pressed=true]')?.dataset.n||0);
  try{const m=i?lireLS('fv:modeles',[])[i-1]:await(await fetch('modele.json')).json();const{modele,...c}=m;ajouterDossier({...c,dossier:num,titre:nom?`Fiche de visite ${nom}`:c.titre})}catch{accueilDossiers('Création impossible, réessayez.')}}
};
function fiche(C){
/* C : dossier ouvert (sections, définitions, éléments déclarés). Types de champs : t texte, s court, n nombre, c un choix, m plusieurs, k cases, pieces, annexes, recap, somme, lire. u : champ prioritaire. */
const S=[...C.sections].sort((a,b)=>(b.id==='defs')-(a.id==='defs')),DEF=C.definitions||{},DE=C.declare||{},RG={mini:7,double:40,...C.regles},BADGE=C.badge||'Priorité';
const TYPES=['Séjour','Chambre','Bureau','Cuisine','Salle à manger','Mezzanine','Salle de bains','WC','Couloir','Lingerie','Cellier','Garage','Atelier','Pièce sous-sol'];
const NC=['Cuisine','Mezzanine','Salle de bains','WC','Couloir','Lingerie','Cellier','Garage'];
const KEY='fv-'+C.cle;
const num=s=>{const v=parseFloat(String(s??'').replace(/[\s\u202f\u00a0]/g,'').replace(',','.'));return isFinite(v)?v:0};
const fr=n=>n.toLocaleString('fr-FR',{maximumFractionDigits:2});
let V={},dirty={},vue='',ipv=false,col=null,lu=false,ls=true,mort=false,tries=0,tm;
const enCours={};
let P={},pcol=null,assets=null,pOcc=false,pTry=0,pMort=false,pTm,idb=null,cible=null,pretZip=null,avis='',pret=false;
const vivantes=()=>Object.values(P).filter(p=>!p.sup),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const keys=f=>f.t==='somme'?f.o.map(o=>o[0]):[f.id].concat(f.p?[f.id+'_p']:[]);
const sec={};S.forEach(s=>s.f.forEach(f=>keys(f).forEach(k=>sec[k]=s)));
const plein=v=>Array.isArray(v)?v.length>0:String(v??'').trim()!=='';
const rempli=f=>keys(f).some(k=>plein(V[k]));
const champs=s=>s.f.filter(f=>!ipv||f.u),saisie=f=>!/^(lire|recap)$/.test(f.t);
const local=()=>{try{localStorage.setItem(KEY,JSON.stringify({V,dirty,ipv}));ls=true}catch{ls=false}};
const etat=()=>{const e=$('etat'),ok=ls&&idb;e.textContent=avis||(ok?'Enregistré sur ce téléphone':pret?'Non enregistré : exportez avant de fermer':'Ouverture de la fiche');e.className=avis||(pret&&!ok)?'ko':'ok'};
const maj=(k,v)=>{pretZip=null;V[k]=v;dirty[k]=1;local();etat();clearTimeout(tm);tm=setTimeout(envoi,900)};
const envoi=()=>etat();
document.addEventListener('visibilitychange',()=>{local();if(Object.keys(dirty).length)envoi()});
/* Photos : fiche + vignette dans « rec », image dans « buf » (IndexedDB) ; envoi une par une quand le réseau est là.
   cle : r:<id pièce> | k:<liste>:<rang> | s:<rubrique> */
const rq=x=>new Promise((o,k)=>{x.onsuccess=()=>o(x.result);x.onerror=()=>k(x.error)});
const memo={};
const st=(n,m)=>idb.transaction(n,m).objectStore(n);
const garder=async p=>{if(idb)try{await rq(st('rec','readwrite').put(structuredClone(p),p.pid))}catch{idb=null;etat()}};
const image=async p=>memo[p.pid]||(idb?await rq(st('buf','readonly').get(p.pid)).catch(()=>null):null);
const libelle=cle=>{const[t,a,b]=cle.split(':');if(t==='r')return[...V.pieces||[],...V.annexes||[]].find(p=>p.id===a)?.n||'Pièce';if(t==='k')return sec[a]?.f.find(f=>f.id===a)?.o[+b]||'';return S.find(s=>s.id===a)?.n||''};
const secDe=cle=>{const[t,a]=cle.split(':');return t==='r'?'pieces':t==='k'?sec[a]?.id:a};
const nph=s=>{const n=vivantes().filter(p=>secDe(p.cle)===s.id).length;return n?`, ${n} photo${n>1?'s':''}`:''};
const mini=g=>vivantes().filter(p=>p.cle===g).sort((a,b)=>a.pid<b.pid?-1:1).map(p=>`<button type="button" class="mi" data-vu="${esc(p.pid)}" aria-label="Voir la photo ${esc(p.leg||'')}"><img alt="" src="${/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.mini)?p.mini:''}"></button>`).join('')+`<button type="button" class="b add" data-ph="${esc(g)}">Ajouter des photos</button>`;
const gal=g=>`<div class="ga" data-g="${esc(g)}">${mini(g)}</div>`;
const galeries=()=>document.querySelectorAll('[data-g]').forEach(e=>e.innerHTML=mini(e.dataset.g));
const dessin=(src,w,h,max,q)=>{const k=Math.min(1,max/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(src,0,0,c.width,c.height);return c};
async function ajouter(files,g){
 let rate=0;
 for(const f of files){const u=URL.createObjectURL(f);
  try{const im=new Image();im.src=u;await im.decode();
   const c=dessin(im,im.naturalWidth,im.naturalHeight,2400),bl=await new Promise(r=>c.toBlob(r,'image/jpeg',.86));if(!bl)throw 0;
   const m=dessin(c,c.width,c.height,200),p={pid:uid(),cle:g,leg:'',prise:new Date(f.lastModified||Date.now()).toISOString(),mini:m.toDataURL('image/jpeg',.6),id:'',ok:0,d:0};
   c.width=m.width=0;const buf=await bl.arrayBuffer();
   if(idb)try{await rq(st('buf','readwrite').put(buf,p.pid))}catch{idb=null}
   if(!idb)memo[p.pid]=buf;
   pretZip=null;P[p.pid]=p;await garder(p);
   const[t,a,b]=g.split(':');if(t==='k'){const o=sec[a].f.find(x=>x.id===a).o[+b],l=V[a]||[];if(!l.includes(o)){maj(a,[...l,o]);$(a+'-'+b)?.setAttribute('aria-pressed','true')}}
   galeries();etat();pEnvoi();
  }catch{rate++}
  URL.revokeObjectURL(u)}
 if(rate){avis=`${rate} photo${rate>1?'s':''} illisible${rate>1?'s':''}, non ajoutée${rate>1?'s':''}`;etat();setTimeout(()=>{avis='';etat()},8000)}
}
async function pEnvoi(){for(const p of Object.values(P))if(p.sup===1){p.sup=2;p.mini='';await garder(p);if(idb)await rq(st('buf','readwrite').delete(p.pid)).catch(()=>{});delete memo[p.pid]}etat()}
let ouv='';
async function voir(pid){const p=P[pid],v=$('vis');if(!p)return;ouv=pid;
 v.innerHTML=`<div class="z"><button type="button" class="b p" id="vf">Fermer</button><button type="button" class="b" id="vs">Supprimer</button></div><p class="h2">${esc(libelle(p.cle))}</p><img alt="" src="${p.mini.startsWith('data:image/jpeg')?esc(p.mini):''}"><label for="vl"><b>Légende</b></label><textarea id="vl" rows="2">${esc(p.leg)}</textarea>`;
 v.hidden=false;document.body.style.overflow='hidden';
 const b=await image(p);if(ouv===pid&&!v.hidden){const i=v.querySelector('img');if(b){const u=URL.createObjectURL(new Blob([b],{type:'image/jpeg'}));i.onload=()=>URL.revokeObjectURL(u);i.src=u}}}
const fermer=()=>{$('vis').hidden=true;$('vis').innerHTML='';document.body.style.overflow='';ouv='';galeries();pEnvoi()};
$('vis').addEventListener('input',e=>{const p=P[ouv];if(p&&e.target.id==='vl'){pretZip=null;p.leg=e.target.value;p.d=1;garder(p);haut(e.target)}});
$('vis').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='vf')return fermer();
 if(b.dataset.sur){const p=P[ouv];pretZip=null;p.sup=1;garder(p);fermer()}else{b.dataset.sur=1;b.textContent='Confirmer la suppression'}});
$('fic').addEventListener('change',e=>{const l=[...e.target.files];e.target.value='';if(l.length&&cible)ajouter(l,cible)});
const ouvrir=async()=>{try{const o=indexedDB.open(KEY,1);o.onupgradeneeded=()=>{o.result.createObjectStore('rec');o.result.createObjectStore('buf')};idb=await rq(o);
  for(const p of await rq(st('rec','readonly').getAll())){if(p.err)delete p.err;if(!P[p.pid])P[p.pid]=p}}catch{idb=null}
 pret=true;if(!vue)rendre();galeries();etat();pEnvoi()};
const propre=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9 _-]+/g,' ').replace(/ +/g,' ').trim().slice(0,60);
async function exporter(b){
 if(b.disabled)return;
 if(pretZip){const f=new File([pretZip.blob],pretZip.nom,{type:'application/zip'});
  try{if(navigator.canShare?.({files:[f]}))await navigator.share({files:[f],title:pretZip.nom});else{const a=document.createElement('a');a.href=URL.createObjectURL(pretZip.blob);a.download=pretZip.nom;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
   noter({exporte:new Date().toISOString()})}catch(e){if(e?.name!=='AbortError')b.textContent='Partage impossible, réessayez'}
  return}
 b.disabled=true;const d=new Date(),z=n=>String(n).padStart(2,'0');let sans=0;
 const nom=`Fiche-visite-${propre(C.dossier).replace(/ /g,'-')||'dossier'}-${d.getFullYear()}${z(d.getMonth()+1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}.zip`;
 try{const e=new TextEncoder,Z=zip(d),l=vivantes().sort((a,c)=>a.cle+a.pid<c.cle+c.pid?-1:1),ph=[];
  for(const[i,p]of l.entries()){b.textContent=`Photo ${i+1} sur ${l.length}`;const buf=await image(p);if(!buf){sans++;continue}
   const f='photos/'+[String(i+1).padStart(3,'0'),propre(libelle(p.cle)),propre(p.leg)].filter(Boolean).join(' - ')+'.jpg';
   Z.ajout(f,new Uint8Array(buf));ph.push({fichier:f,cle:p.cle,rubrique:libelle(p.cle),legende:p.leg,prise:p.prise})}
  Z.ajout('fiche.txt',e.encode(texte()));Z.ajout('fiche.json',e.encode(JSON.stringify({dossier:C.dossier,titre:C.titre,exporte:d.toISOString(),reponses:V,photos:ph},null,1)));
  pretZip={nom,blob:Z.fin()};b.textContent='Partager ou enregistrer le ZIP'+(sans?` (${sans} photo${sans>1?'s':''} manquante${sans>1?'s':''})`:'')
 }catch{b.textContent='Export impossible, réessayez'}
 b.disabled=false}
/* rendu */
const pts=p=>{if(!p.vie)return 0;const a=num(p.m2);return a<RG.mini?0:a>RG.double?2:1};
const dcl=k=>{const v=V['dec_'+k];return plein(v)?v:DE[k]??''},nd=k=>plein(dcl(k))?num(dcl(k)):null;
const ta=(k,big,det)=>`<textarea id="${k}" data-k="${k}" class="${big?'big':''}${det?' det':''}" rows="${det?1:3}" ${det?`placeholder="Préciser" aria-label="Précision"`:''}>${esc(V[k])}</textarea>`;
const chips=(f)=>`<div class="ch" role="group" aria-label="${esc(f.l)}">`+f.o.map((o,i)=>`<button type="button" id="${f.id}-${i}" data-c="${f.id}" data-i="${i}" aria-pressed="${[].concat(V[f.id]??[]).includes(o)}">${esc(o)}</button>`).join('')+'</div>';
const somme=f=>{const t=f.o.reduce((a,o)=>a+num(V[o[0]]),0);return `Total : ${fr(t)} €${C.noteTotal?`<small>${esc(C.noteTotal)}</small>`:''}`};
const compte=()=>{const l=V.pieces||[],t=l.reduce((a,p)=>a+pts(p),0),m=l.filter(p=>p.vie&&!num(p.m2)).length;
 return `${t} pièce${t>1?'s':''} comptée${t>1?'s':''}${nd('pieces')===null?'':`, ${nd('pieces')} déclarée${nd('pieces')>1?'s':''}`}<small>${m?`${m} pièce${m>1?'s':''} de vie sans surface, non comptée${m>1?'s':''} pour l'instant. `:''}Pièce de vie : 1 de ${RG.mini} à ${RG.double} m², 2 au-delà, 0 en dessous de ${RG.mini} m². Cuisine ouverte : retirez sa surface du séjour.</small>`};
const ptxt=p=>{const n=pts(p);return p.vie?(num(p.m2)?`Compte pour ${n}`:'Surface à saisir'):'Non comptée'};
const piece=(p,i)=>`<div class="pc" data-i="${i}"><div class="r"><label>Pièce<input type="text" id="p${i}n" data-p="n" value="${esc(p.n)}"></label><label>Niveau<input type="text" id="p${i}e" data-p="e" value="${esc(p.e)}"></label></div>
<div class="r"><label>Surface m²<input type="text" inputmode="decimal" id="p${i}m2" data-p="m2" value="${esc(p.m2)}"></label><label>Chauffage<input type="text" id="p${i}c" data-p="c" value="${esc(p.c)}"></label></div>
<label>Usage<input type="text" id="p${i}u" data-p="u" value="${esc(p.u)}"></label><label style="margin-top:10px">Embellissements et dommages<textarea id="p${i}o" data-p="o" rows="1" class="det">${esc(p.o)}</textarea></label>
<div class="ch" style="margin-top:10px"><button type="button" id="p${i}v" data-b="vie" aria-pressed="${!!p.vie}">Pièce de vie</button><button type="button" id="p${i}l" data-b="lum" aria-pressed="${!!p.lum}">Éclairage naturel</button><button type="button" id="p${i}h" data-b="hsp" aria-pressed="${!!p.hsp}">Hauteur > 1,80 m</button></div>
${gal('r:'+p.id)}
<div class="z"><b>${ptxt(p)}</b><button type="button" class="b" id="p${i}x" data-x="1">Retirer</button></div></div>`;
const TA=['Garage','Abri de jardin','Atelier','Grange','Carport','Préau','Pergola','Terrasse couverte','Cuisine d\'été','Local piscine'];
const compteA=p=>p.toit==='Toiture distincte'&&p.murs==='Plus d\'un mur'&&p.am!=='Aménagée';
const atxt=p=>p.toit==='Même toiture que la maison'?'Fait partie du bâtiment principal':p.am==='Aménagée'?'Aménagée : à compter dans les pièces':p.murs==='Un mur ou aucun'?'Aménagement extérieur':p.toit&&p.murs?(num(p.m2)?`Annexe : ${fr(num(p.m2))} m²`:'Annexe : surface à saisir'):'Toiture et murs à préciser';
const totA=()=>(V.annexes||[]).filter(compteA).reduce((a,p)=>a+num(p.m2),0);
const compteAn=()=>`${fr(totA())} m² d'annexes${nd('annexes')===null?'':`, jusqu'à ${fr(nd('annexes'))} m² déclarés`}<small>${nd('annexes')!==null&&totA()>nd('annexes')?'La surface déclarée est dépassée. ':''}Étages, greniers et caves ne comptent pas.</small>`;
const choix=(p,i,c,l,o)=>`<div class="ch" role="group" aria-label="${l}" style="margin-bottom:8px">${o.map((x,k)=>`<button type="button" id="a${i}${c}${k}" data-u="${c}" data-v="${esc(x)}" aria-pressed="${p[c]===x}">${esc(x)}</button>`).join('')}</div>`;
const annexe=(p,i)=>`<div class="pc" data-i="${i}"><div class="r"><label>Désignation<input type="text" id="a${i}n" data-p="n" value="${esc(p.n)}"></label><label>Surface au sol m²<input type="text" inputmode="decimal" id="a${i}m2" data-p="m2" value="${esc(p.m2)}"></label></div>
<div class="r"><label>Niveau<input type="text" id="a${i}e" data-p="e" value="${esc(p.e)}"></label><label>Usage<input type="text" id="a${i}c" data-p="c" value="${esc(p.c)}"></label></div>
${choix(p,i,'toit','Toiture',['Toiture distincte','Même toiture que la maison'])}${choix(p,i,'murs','Murs',['Plus d\'un mur','Un mur ou aucun'])}${choix(p,i,'am','Aménagement',['Non aménagée','Aménagée'])}
<label>Matériaux et dommages<textarea id="a${i}o" data-p="o" rows="1" class="det">${esc(p.o)}</textarea></label>${gal('r:'+p.id)}
<div class="z"><b>${atxt(p)}</b><button type="button" class="b" id="a${i}x" data-x="1">Retirer</button></div></div>`;
const annexes=()=>`<p class="h">Touchez un nom pour l'ajouter.</p><div class="ch">${TA.map((t,i)=>`<button type="button" id="ada${i}" data-adda="${esc(t)}">${esc(t)}</button>`).join('')}</div><div id="la">${(V.annexes||[]).map(annexe).join('')}</div><div class="tot" id="ca">${compteAn()}</div>`;
const LI={pieces:{c:piece,t:ptxt,l:'lp',s:'cp',n:compte},annexes:{c:annexe,t:atxt,l:'la',s:'ca',n:compteAn}};
const dfn=k=>`<div class="df"><h3>${esc(DEF[k][0])}</h3><p>${esc(DEF[k][1])}</p><small>${esc(DEF[k][2])}</small></div>`;
const lignesR=()=>{const v=V,A=v.annexes||[],t=(v.pieces||[]).reduce((a,p)=>a+pts(p),0),pi=v.piscine||[],np=nd('pieces'),na=nd('annexes');
 const q=(k,x,ok)=>[plein(dcl(k))?String(dcl(k)):'Non renseigné',x||'Non renseigné',!x?'À relever':!plein(dcl(k))?'À comparer':ok];
 const eg=(k,x)=>q(k,x,x===dcl(k)?'Conforme':'Écart'),on=(k,x,a)=>q(k,x,a===null?'À vérifier':a===(dcl(k)==='Oui')?'Conforme':'Écart');
 const inc=A.some(p=>!p.toit&&!p.am||p.toit==='Toiture distincte'&&!p.murs||compteA(p)&&!num(p.m2));
 const an=q('annexes',A.length?fr(totA())+' m²':'',inc?'À compléter':totA()<=na?'Conforme':'Écart');if(na!==null)an[0]=`Jusqu'à ${fr(na)} m²`;
 const us=q('usage',v.usage,/principale/i.test(dcl('usage'))===(v.usage==='Résidence principale')?'Conforme':'Écart');
 return [['Logement',...eg('typelog',v.typelog)],['Occupation',...eg('occup',v.occup)],['Pièces principales',...q('pieces',t?String(t):'',t===np?'Conforme':t<np?'En dessous':'Écart')],['Annexes',...an],['Usage',...us],
 ['Photovoltaïque',...on('pv',v.pv,v.pv==='Kit à brancher'?null:v.pv!=='Aucune')],['Piscine ou spa',...on('piscine',pi.join(', '),pi.length===1&&pi[0]==='Piscine hors sol'?null:!pi.includes('Aucun'))]]};
const recap=()=>`<table><thead><tr><th>Élément</th><th>Déclaré</th><th>Constaté</th><th>Résultat</th></tr></thead><tbody>${lignesR().map(l=>`<tr>${l.map((x,i)=>`<td${i===3&&x==='Écart'?' class="ec"':''}>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="h">Un écart est un constat, pas une position sur la garantie.</p>
<h3>À recopier sur le formulaire</h3><p class="h">${esc(C.formulaire||'')} Construction : ${esc(V.annee||'à relever')}. Dernière rénovation : ${esc(V.renov||'à relever')}.</p>
<table><thead><tr><th>Niveau</th><th>Bâtiment principal</th><th>Usage</th><th>m²</th></tr></thead><tbody>${[...(V.pieces||[]),...(V.annexes||[]).filter(p=>p.toit==='Même toiture que la maison').map(p=>({...p,u:p.c}))].map(p=>`<tr><td>${esc(p.e)}</td><td>${esc(p.n)}</td><td>${esc(p.u)}</td><td>${esc(p.m2)}</td></tr>`).join('')||'<tr><td colspan="4">Aucune pièce saisie</td></tr>'}</tbody></table>
<table><thead><tr><th>Niveau</th><th>Annexe</th><th>Usage</th><th>m²</th></tr></thead><tbody>${(V.annexes||[]).filter(p=>p.toit!=='Même toiture que la maison').map(p=>`<tr><td>${esc(p.e)}</td><td>${esc(p.n)}</td><td>${esc(p.c)}</td><td>${esc(p.m2)}</td></tr>`).join('')||'<tr><td colspan="4">Aucune annexe saisie</td></tr>'}</tbody></table>`;
const pieces=()=>{(V.pieces||[]).forEach((p,i)=>{if(!p.id){V.pieces=structuredClone(V.pieces);V.pieces[i].id='r'+i}});return`<p class="h">Touchez un nom pour insérer la pièce, puis « Ajouter des photos » dans sa fiche.</p><div class="ch">${TYPES.map((t,i)=>`<button type="button" id="add${i}" data-add="${t}">${t}</button>`).join('')}</div><div id="lp">${(V.pieces||[]).map(piece).join('')}</div><div class="tot" id="cp">${compte()}</div>`};
const champ=f=>{const dd=f.def?`<details class="def"><summary>Définition</summary>${f.def.filter(k=>DEF[k]).map(dfn).join('')}</details>`:'',u=f.u?`<span class="u">${esc(BADGE)}</span>`:'',h=f.h?`<p class="h">${esc(f.h)}</p>`:'';
 const lab=/^[tsn]$/.test(f.t)?`<label for="${f.id}">${esc(f.l)}${u}</label>`:`<div class="l">${esc(f.l)}${u}</div>`;
 const b={t:()=>ta(f.id,f.big),
  s:()=>`<input type="text" id="${f.id}" data-k="${f.id}" value="${esc(V[f.id])}">`,
  n:()=>`<div class="un"><input type="text" inputmode="decimal" id="${f.id}" data-k="${f.id}" value="${esc(V[f.id])}"><span>${esc(f.un||'')}</span></div>`,
  c:()=>chips(f),m:()=>chips(f),
  k:()=>`<div class="ck">${f.o.map((o,i)=>`<div class="li"><div><button type="button" id="${f.id}-${i}" data-c="${f.id}" data-i="${i}" aria-pressed="${(V[f.id]||[]).includes(o)}">${esc(o)}</button><button type="button" class="b" id="ap-${f.id}-${i}" data-ph="k:${f.id}:${i}" aria-label="Ajouter des photos : ${esc(o)}">Photo</button></div>${gal(`k:${f.id}:${i}`)}</div>`).join('')}</div>`,
  pieces,annexes,recap:()=>`<div id="rec">${recap()}</div>`,lire:()=>Object.keys(DEF).map(dfn).join(''),
  somme:()=>f.o.map(([k,l])=>`<label for="${k}" style="display:block;margin:10px 0 4px">${esc(l)}</label><div class="un"><input type="text" inputmode="decimal" id="${k}" data-k="${k}" value="${esc(V[k])}"><span>€</span></div>`).join('')+`<div class="tot" id="tt">${somme(f)}</div>`}[f.t]();
 return `<div class="f">${f.l?lab:''}${h}${dd}${b}${f.p?ta(f.id+'_p',0,1):''}</div>`};
const accueil=()=>`<header><div class="w"><h1>${esc(C.titre)}</h1><p class="rdv">${esc(C.rdv||'Dossier '+C.dossier)}</p>${C.adresse?`<p>${esc(C.adresse)}</p>`:''}</div></header>
<div class="w"><div class="tip"><p><b>Pour dicter :</b> touchez un champ de texte, puis le micro du clavier.</p><p>Pas le temps de chercher la bonne rubrique ? Dictez tout dans « Dictée libre ».</p><p><b>Photos :</b> touchez « Ajouter des photos » pour en prendre une ou en choisir plusieurs dans la galerie. Sur iPhone, celles prises depuis la fiche ne vont pas dans la photothèque.</p></div>
<div class="mode" role="group" aria-label="Champs affichés"><button type="button" id="m0" data-m="0" aria-pressed="${!ipv}">Tous les champs</button><button type="button" id="m1" data-m="1" aria-pressed="${ipv}">${esc(BADGE)} seulement</button></div>
<ul class="idx">${liste().map(s=>{const c=(ipv&&s.id==='libre'?s.f:champs(s)).filter(saisie);let n=c.filter(rempli).length,t=c.length;const k=c.find(f=>f.t==='k');if(k){n=(V[k.id]||[]).length;t=k.o.length}
 return `<li><button type="button" id="go-${s.id}" data-go="${s.id}"><b>${esc(s.n)}</b><span>${s.id==='libre'?(n?'Notes prises':'Vide'):t?`${n} sur ${t}`:'À lire'}${nph(s)}</span><i><u style="width:${t?100*n/t:0}%"></u></i></button></li>`}).join('')}</ul>
<button type="button" class="b p" id="exporter" style="width:100%;min-height:52px">Préparer l'export, photos comprises</button><p class="intro" style="margin:8px 0 14px">Prépare un fichier ZIP à partager ou à enregistrer dans Fichiers. Rien ne part sans vous.</p><button type="button" class="b" id="copier" style="width:100%;min-height:52px">Copier le texte seul</button>
<button type="button" class="b" id="dossiers" style="width:100%;min-height:52px;margin-top:14px">Tous les dossiers</button><textarea id="sortie" hidden readonly aria-label="Texte de la fiche"></textarea><div style="height:40px"></div></div>`;
const liste=()=>S.filter(s=>!ipv||s.id==='libre'||s.id==='defs'||champs(s).length);
const section=s=>{const L=liste(),i=L.indexOf(s),c=ipv&&/^(libre|defs)$/.test(s.id)?s.f:champs(s);
 return `<div class="w"><h2>${esc(s.n)}</h2><p class="intro">${esc(s.d)}</p>${c.map(champ).join('')}<div class="f"><div class="l">${/^(photos|docs|pieces)$/.test(s.id)?'Autres photos':'Photos de cette rubrique'}</div>${gal('s:'+s.id)}</div><div class="nav">${i>0?`<button type="button" class="b" id="prev" data-go="${L[i-1].id}">${esc(L[i-1].n)}</button>`:'<span></span>'}${L[i+1]?`<button type="button" class="b p" id="next" data-go="${L[i+1].id}">${esc(L[i+1].n)}</button>`:'<button type="button" class="b p" id="next" data-go="">Sommaire</button>'}</div></div>`};
const haut=e=>{e.style.height='auto';e.style.height=e.scrollHeight+3+'px'};
const rendre=()=>{const s=S.find(x=>x.id===vue);$('home').hidden=!s;$('app').innerHTML=s?section(s):accueil();document.querySelectorAll('textarea[data-k],textarea[data-p]').forEach(haut)};
const aller=id=>{vue=id;rendre();scrollTo(0,0)};
const texte=()=>`${C.titre.toUpperCase()} – ${C.dossier}\n`+S.map(s=>{const l=s.f.flatMap(f=>{
  if(f.t==='pieces')return (V.pieces||[]).length?['Pièces : '+compte().replace(/<small>.*/,'')].concat(V.pieces.map(p=>`- ${p.n||'Pièce'}, ${p.e||'niveau ?'}, ${p.m2||'?'} m², ${ptxt(p)}, ${p.lum?'éclairage naturel':'sans éclairage naturel noté'}${p.u?', usage '+p.u:''}${p.hsp?', hauteur supérieure à 1,80 m':''}${p.c?', chauffage '+p.c:''}${p.o?', '+p.o:''}${(k=>k?', '+k+' photo'+(k>1?'s':''):'')(vivantes().filter(x=>x.cle==='r:'+p.id).length)}`)):[];
  if(f.t==='annexes')return (V.annexes||[]).length?['Annexes : '+compteAn().replace(/<small>.*/,'')].concat(V.annexes.map(p=>`- ${p.n||'Annexe'}, ${p.e||'niveau ?'}, ${p.m2||'?'} m², ${[p.toit,p.murs,p.am,p.c,p.o].filter(Boolean).join(', ')} (${atxt(p)})`)):[];
  if(f.t==='recap')return lignesR().map(l=>`${l[0]} : déclaré ${l[1]}, constaté ${l[2]}, ${l[3].toLowerCase()}`);if(f.t==='lire')return[];
  if(f.t==='somme')return f.o.filter(o=>plein(V[o[0]])).map(o=>`${o[1]} : ${V[o[0]]} €`);
  if(!rempli(f))return[];
  return [`${f.l} : ${[[].concat(V[f.id]??[]).join(', '),V[f.id+'_p']].filter(Boolean).join(' – ')}${f.un?' '+f.un:''}`]});
 return l.length?`\n${s.n.toUpperCase()}\n${l.join('\n')}\n`:''}).join('');
const app=$('app');
app.addEventListener('input',e=>{const t=e.target;if(t.tagName==='TEXTAREA')haut(t);
 if(t.dataset.k){maj(t.dataset.k,t.value);if($('tt'))$('tt').innerHTML=somme(S.flatMap(s=>s.f).find(f=>f.t==='somme'))}
 else if(t.dataset.p){const c=t.closest('.pc'),i=+c.dataset.i,k=c.parentNode.id==='la'?'annexes':'pieces',m=LI[k],l=structuredClone(V[k]);l[i][t.dataset.p]=t.value;maj(k,l);c.querySelector('.z b').textContent=m.t(l[i]);$(m.s).innerHTML=m.n()}});
app.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if('go'in d)return aller(d.go);
 if(d.ph){cible=d.ph;return $('fic').click()}
 if(d.vu)return voir(d.vu);
 if('m'in d){ipv=d.m==='1';local();return rendre()}
 if(d.c){const f=sec[d.c].f.find(f=>f.id===d.c),o=f.o[+d.i];
  if(f.t==='c')maj(f.id,V[f.id]===o?'':o);else{const l=V[f.id]||[];maj(f.id,l.includes(o)?l.filter(x=>x!==o):[...l,o])}
  app.querySelectorAll(`[data-c="${d.c}"]`).forEach(x=>x.setAttribute('aria-pressed',[].concat(V[f.id]??[]).includes(f.o[+x.dataset.i])));if($('rec'))$('rec').innerHTML=recap();return}
 if(d.add){const l=structuredClone(V.pieces||[]);l.push({id:uid(),u:'',n:d.add,e:l.length?l[l.length-1].e:'',m2:'',c:'',o:'',vie:!NC.includes(d.add),lum:false});maj('pieces',l);
  $('lp').insertAdjacentHTML('beforeend',piece(l[l.length-1],l.length-1));$('cp').innerHTML=compte();$('p'+(l.length-1)+'m2').focus();return}
 if(d.adda){const l=structuredClone(V.annexes||[]);l.push({id:uid(),n:d.adda,e:'',m2:'',c:'',o:'',toit:'',murs:'',am:''});maj('annexes',l);$('la').insertAdjacentHTML('beforeend',annexe(l[l.length-1],l.length-1));$('ca').innerHTML=compteAn();$('a'+(l.length-1)+'m2').focus();return}
 const c=b.closest('.pc');if(c){const i=+c.dataset.i,k=c.parentNode.id==='la'?'annexes':'pieces',m=LI[k],l=structuredClone(V[k]);
  if(d.u){l[i][d.u]=l[i][d.u]===d.v?'':d.v;maj(k,l);b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',l[i][d.u]===x.dataset.v));c.querySelector('.z b').textContent=m.t(l[i]);$(m.s).innerHTML=m.n();return}
  if(d.b){l[i][d.b]=!l[i][d.b];maj('pieces',l);b.setAttribute('aria-pressed',l[i][d.b]);c.querySelector('.z b').textContent=ptxt(l[i]);$('cp').innerHTML=compte()}
  else if(d.x){if(b.dataset.sur){const g='r:'+l[i].id;l.splice(i,1);maj(k,l);vivantes().filter(p=>p.cle===g).forEach(p=>{p.leg=[b.dataset.nom,p.leg].filter(Boolean).join(', ');p.cle='s:pieces';p.d=1;garder(p)});galeries();pEnvoi();$(m.l).innerHTML=l.map(m.c).join('');$(m.s).innerHTML=m.n()}else{b.dataset.sur=1;b.dataset.nom=l[i].n;b.textContent='Confirmer le retrait';setTimeout(()=>{if(b.isConnected){delete b.dataset.sur;b.textContent='Retirer'}},4000)}}
  return}
 if(b.id==='dossiers'){local();courant('');return location.reload()}
 if(b.id==='exporter')return exporter(b);
 if(b.id==='copier'){const t=texte(),o=$('sortie');navigator.clipboard.writeText(t).then(()=>{b.textContent='Copié';setTimeout(()=>b.textContent='Copier le texte seul',2500)},()=>{o.hidden=false;o.value=t;o.focus();o.select();b.textContent='Sélectionnez le texte ci-dessous'})}
});
$('home').addEventListener('click',()=>aller(''));
const start=d=>{let l=null;try{l=JSON.parse(localStorage.getItem(KEY))}catch{}
 const s=l?.V?l:d;if(s?.V){V=s.V;dirty=s.dirty||{};ipv=!!s.ipv}if(d?.vue)vue=d.vue;
 local();rendre();etat();ouvrir();};
start({});
}
const ouvert=lireLS('fv:courant',''),conf=ouvert&&lireLS('fv:c:'+ouvert,null);
if(conf&&valide(conf))fiche(conf);else{accueilDossiers();$('app').addEventListener('click',clicAccueil)}
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{const i=$('pretHL');if(i)i.hidden=false}).catch(()=>{});
