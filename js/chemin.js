(function(){
const $=(s,r)=>(r||document).querySelector(s);
const esc=s=>String(s==null?'':s).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split(String.fromCharCode(39)).join('&#39;');
const NTFY='https://ntfy.sh/';
const DEFBASE='https://tiloust.github.io/QVCJ-lab/';
const PASSWORD='ADM1N';
const STUDENT=/^#(eleve|t2|f=)/.test(location.hash);

const b64u=u8=>btoa(String.fromCharCode.apply(null,Array.from(u8))).split('+').join('-').split('/').join('_').split('=').join('');
const unb64u=s=>{s=s.split('-').join('+').split('_').join('/');while(s.length%4)s+='=';return Uint8Array.from(atob(s),c=>c.charCodeAt(0));};
const rnd=n=>b64u(crypto.getRandomValues(new Uint8Array(n)));
const aesKey=(k,u)=>crypto.subtle.importKey('raw',unb64u(k),'AES-GCM',false,[u]);
async function enc(obj,k){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await aesKey(k,'encrypt'),new TextEncoder().encode(JSON.stringify(obj))));
 const all=new Uint8Array(12+ct.length);all.set(iv);all.set(ct,12);return b64u(all);
}
async function dec(s,k){
 const all=unb64u(s);
 const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:all.slice(0,12)},await aesKey(k,'decrypt'),all.slice(12));
 return JSON.parse(new TextDecoder().decode(pt));
}
function relayFromHash(){
 const p=location.hash.slice(1).split('&').filter(x=>x.indexOf('r=')===0)[0];
 return p?p.slice(2).split('.'):null;
}

const _f2=window.fetch.bind(window);
window.fetch=async function(u,o){
 if(u==='/api/submit'&&o&&o.method==='POST'){
  const rel=relayFromHash();
  if(rel&&rel.length===2&&window.crypto&&crypto.subtle){
   try{
    const body=await enc(JSON.parse(o.body),rel[1]);
    if(body.length<3900){
     const x=await _f2(NTFY+rel[0],{method:'POST',body});
     if(x.ok)return new Response(JSON.stringify({ok:true}),{status:200,headers:{'Content-Type':'application/json'}});
    }
   }catch(e){}
  }
 }
 return _f2(u,o);
};
const rel0=relayFromHash();
if(rel0){
 const _B=window.Blob;
 window.Blob=function(parts,opt){
  if(opt&&opt.type==='text/calendar'&&parts&&typeof parts[0]==='string'){parts=[parts[0].split('#t2&').join('#t2&r='+rel0.join('.')+'&')];}
  return new _B(parts,opt);
 };
 window.Blob.prototype=_B.prototype;
}

if(STUDENT)return;

const root=document.getElementById('collecte');
const tabs=[...document.querySelectorAll('#tabs button')];
let P={};try{P=JSON.parse(localStorage.qvcjPath||'{}');}catch(e){}
const saveP=()=>{localStorage.qvcjPath=JSON.stringify(P);};
const cfgBase=()=>{try{return JSON.parse(localStorage.qvcjCfg||'{}').base||'';}catch(e){return '';}};
const base=()=>cfgBase()||DEFBASE;
const relayFor=s=>{P.relays=P.relays||{};if(!P.relays[s])P.relays[s]={topic:'qvcj'+rnd(15),key:rnd(32)};saveP();return P.relays[s];};
let timer=null,rt=null;
const ESs=new Map();
let seen=new Set();try{seen=new Set(JSON.parse(localStorage.qvcjSeen2||'[]'));}catch(e){}

async function ingest(m,rel){
 if(!m||m.event!=='message'||seen.has(m.id))return;
 try{
  const r=await dec(m.message,rel.key);
  if(!r||!r.time)return;
  if(r.codeRaw){r.codeHash=await sha256(r.codeRaw);delete r.codeRaw;}
  await dbAdd(r);
  seen.add(m.id);localStorage.qvcjSeen2=JSON.stringify([...seen].slice(-3000));
  clearTimeout(rt);rt=setTimeout(()=>{try{render();}catch(e){}},800);
 }catch(e){}
}
function listen(rel){
 if(ESs.has(rel.topic))return;
 try{
  const es=new EventSource(NTFY+rel.topic+'/sse?since=all');
  es.onmessage=ev=>{try{ingest(JSON.parse(ev.data),rel);}catch(e){}};
  ESs.set(rel.topic,es);
 }catch(e){}
}
function unlisten(topic){const e=ESs.get(topic);if(e){e.close();ESs.delete(topic);}}
function clearTimers(){if(timer){clearInterval(timer);timer=null;}}

function home2(){
 clearTimers();
 root.innerHTML=`<div class='hero'><h1>Espace intervenant</h1><p class='muted'>Que veux-tu faire ?</p></div>
 <div class='cards'>
  <button class='card' data-ch='c1'><span class='ico'>🎯</span><b>Intervention</b><small class='muted'>Avant (T0) ou après (T1) l'atelier : lancer le QR code pour les élèves</small></button>
  <button class='card' data-ch='c2'><span class='ico'>📅</span><b>Suivi à J+21 (T2)</b><small class='muted'>Générer le lien à donner aux élèves</small></button>
  <button class='card' data-ch='stats'><span class='ico'>📊</span><b>Statistiques</b><small class='muted'>Graphiques, tests, comparaisons</small></button>
  <button class='card' data-ch='diapo'><span class='ico'>🎞</span><b>Diaporama</b><small class='muted'>Présenter les résultats en classe</small></button>
  <button class='card' data-ch='atelier'><span class='ico'>🧠</span><b>Atelier Live</b><small class='muted'>Carte, simulateur, quiz</small></button>
 </div><p style='margin-top:1.5rem'><button class='btn ghost' data-ch='logout'>Se déconnecter</button></p>`;
}

function showLink(link,kind){
 const box=$('#pshow');
 box.innerHTML=`<section class='panel'><h3>${kind==='c1'?'Projette ce QR code':'Lien de suivi à donner aux élèves'}</h3>
 <p class='muted'>${kind==='c1'?`Les élèves le scannent avec leur téléphone : consentement, code anonyme, puis questions. Les réponses arrivent ici toutes seules.`:`Envoie ce lien (ou ce QR code) aux élèves. Garde l'extension OUVERTE et connectée à internet pendant qu'ils répondent : le relais ne garde les messages que quelques heures.`}</p>
 <div id='pqr' class='qrbox'></div><p><small>${esc(link)}</small></p><p id='pcount' class='muted'></p>
 <div class='row'><button id='pcopy'>Copier le lien</button>${navigator.share?`<button id='pshare'>Partager</button>`:''}<button id='pstop'>⏹ Arrêter la collecte</button></div>
 <div class='row' style='margin-top:.6rem'><button class='btn' data-ch='stats'>📊 Statistiques</button><button class='btn' data-ch='diapo'>🎞 Diaporama</button></div></section>`;
 try{new QRCode($('#pqr'),{text:link,width:300,height:300,correctLevel:QRCode.CorrectLevel.L});}catch(e){$('#pqr').textContent='Lien trop long pour un QR code.';}
 $('#pcopy').onclick=()=>navigator.clipboard.writeText(link).then(()=>alert('Lien copié.'),()=>prompt('Copie le lien :',link));
 if($('#pshare'))$('#pshare').onclick=()=>navigator.share({title:'QVCJ',url:link}).catch(()=>{});
 $('#pstop').onclick=()=>{const r=(P.relays||{})[P.s];if(r)unlisten(r.topic);P.active=(P.active||[]).filter(x=>x!==P.s);saveP();$('#pstop').textContent='Collecte arrêtée';};
 clearTimers();
 const tick=async()=>{
  const el=$('#pcount');if(!el){clearTimers();return;}
  const all=await dbAll();
  const n=all.filter(r=>r.session===P.s&&(kind==='c1'?r.time===P.t:r.time==='T2')).length;
  el.innerHTML='<b>'+n+'</b> réponse'+(n>1?'s':'')+' reçue'+(n>1?'s':'')+' pour '+esc(P.s)+' ('+(kind==='c1'?P.t:'T2')+')';
 };
 tick();timer=setInterval(tick,2000);
}

function opts(arr,v){return arr.map(o=>`<option ${o===v?'selected':''}>${esc(o)}</option>`).join('');}

function c1(){
 clearTimers();
 root.innerHTML=`<button class='btn ghost' data-ch='home'>← Retour</button><h2>Intervention : avant / après</h2>
 <section class='panel'><div class='row'><label>Nom de la séance<input id='ps' value='${esc(P.s)}' placeholder='Conflans_Vague1_Matin'></label>
 <label>Moment<select id='pt'><option value='T0'>T0 - avant l'atelier</option><option value='T1'>T1 - après l'atelier</option></select></label>
 <label>Groupe<select id='pg'>${opts(['Intervention','Témoin'],P.g||'Intervention')}</select></label></div>
 <p><button class='btn big' id='pgo'>▶ Lancer le QR code pour les élèves</button></p></section><div id='pshow'></div>`;
 $('#pt').value=P.t||'T0';
 $('#pgo').onclick=()=>{
  const s=$('#ps').value.trim();if(!s){alert('Donne un nom à la séance.');return;}
  P.s=s;P.t=$('#pt').value;P.g=$('#pg').value;
  const rel=relayFor(s);P.active=[...new Set((P.active||[]).concat([s]))];saveP();
  listen(rel);
  const link=base()+'#eleve&'+new URLSearchParams({s:s,t:P.t,g:P.g,r:rel.topic+'.'+rel.key}).toString();
  showLink(link,'c1');
 };
}
function c2(){
 clearTimers();
 const known=Object.keys(P.relays||{});
 root.innerHTML=`<button class='btn ghost' data-ch='home'>← Retour</button><h2>Suivi à J+21 (T2)</h2>
 <section class='panel'><p class='muted'>Choisis la même séance que pour T0 et T1 : les réponses de suivi s'ajoutent aux mêmes élèves grâce au code anonyme.</p>
 <div class='row'><label>Nom de la séance<input id='ps' list='pl' value='${esc(P.s)}' placeholder='Conflans_Vague1_Matin'><datalist id='pl'>${known.map(k=>`<option value='${esc(k)}'>`).join('')}</datalist></label>
 <label>Groupe<select id='pg'>${opts(['Intervention','Témoin'],P.g||'Intervention')}</select></label></div>
 <p><button class='btn big' id='pgo'>🔗 Générer le lien de suivi</button></p></section><div id='pshow'></div>`;
 $('#pgo').onclick=()=>{
  const s=$('#ps').value.trim();if(!s){alert('Donne le nom de la séance.');return;}
  P.s=s;P.g=$('#pg').value;
  const rel=relayFor(s);P.active=[...new Set((P.active||[]).concat([s]))];saveP();
  listen(rel);
  const link=base()+'#t2&'+new URLSearchParams({s:s,g:P.g,r:rel.topic+'.'+rel.key}).toString();
  showLink(link,'c2');
 };
}

root.addEventListener('click',e=>{
 const h=e.target.closest('[data-go]');
 if(h&&h.dataset.go==='home'){e.stopImmediatePropagation();home2();}
},true);
root.addEventListener('click',e=>{
 const b=e.target.closest('[data-ch]');if(!b)return;
 const c=b.dataset.ch;
 if(c==='home')home2();
 else if(c==='c1')c1();
 else if(c==='c2')c2();
 else if(c==='stats'&&tabs[2])tabs[2].click();
 else if(c==='atelier'&&tabs[1])tabs[1].click();
 else if(c==='diapo'){if(window.openDiapo)window.openDiapo();}
 else if(c==='logout'){sessionStorage.removeItem('qvcjAuth');location.reload();}
});

function start(){
 home2();
 (P.active||[]).forEach(s=>{const r=(P.relays||{})[s];if(r)listen(r);});
}
function gate(){
 const g=document.createElement('div');g.id='gate';
 g.innerHTML=`<div class='dlg'><h2>QVCJ® Lab & Field</h2><p class='muted'>Espace intervenant</p><input id='gpw' type='password' placeholder='Mot de passe' autocomplete='off'><p id='gerr' class='err'></p><button class='btn big' id='gok'>Entrer</button></div>`;
 document.body.appendChild(g);
 const go=()=>{
  if($('#gpw').value===PASSWORD){sessionStorage.qvcjAuth='1';g.remove();start();}
  else $('#gerr').textContent='Mot de passe incorrect.';
 };
 $('#gok').onclick=go;
 $('#gpw').addEventListener('keydown',ev=>{if(ev.key==='Enter')go();});
 $('#gpw').focus();
}
if(sessionStorage.qvcjAuth==='1')start();else gate();
})();
