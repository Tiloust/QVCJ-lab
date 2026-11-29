(function(){
const $=s=>document.querySelector(s);
const root=document.getElementById('collecte');
const esc=s=>String(s==null?'':s).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split(String.fromCharCode(39)).join('&#39;');
const hs=location.hash.slice(1).split('&');
const MODE=hs[0];
const P=new URLSearchParams(hs.slice(1).join('&'));
const KIOSK=MODE==='eleve'||MODE==='t2';
if(KIOSK)document.body.classList.add('kiosk');
const tabs=[...document.querySelectorAll('#tabs button')];
if(tabs[0])tabs[0].textContent='Accueil';
let cfg={};try{cfg=JSON.parse(localStorage.qvcjCfg||'{}');}catch(e){}
const saveCfg=()=>{localStorage.qvcjCfg=JSON.stringify(cfg);};
const DESC=[
`Savoir ce qui compte pour toi et avancer vers une vie qui te ressemble.`,
`Gérer ton énergie, ton temps et tes émotions au quotidien.`,
`Te sentir légitime, avoir confiance en toi, savoir qui tu es.`,
`Transformer une idée en étapes concrètes avec des dates.`,
`Comprendre les autres, bien communiquer, gérer les conflits.`,
`Apporter quelque chose aux autres et à ta communauté.`];
const T2KEYS=['clarte','efficacite','reutil'];
let S=null,poll=null,scanner=null,scanned=new Set(),nScan=0;
const opts=(arr,v)=>arr.map(o=>`<option ${o===v?'selected':''}>${esc(o)}</option>`).join('');

function cleanup(){
 if(poll){clearInterval(poll);poll=null;}
 if(scanner){const s=scanner;scanner=null;s.stop().catch(()=>{}).then(()=>{try{s.clear();}catch(e){}});}
}

function home(){
 root.innerHTML=`<div class='hero'><h1>QVCJ® Lab & Field</h1><p class='muted'>Qualité de Vie et Conditions des Jeunes</p></div>
 <div class='cards'>
  <button class='card' data-go='eleve'><span class='ico'>🎓</span><b>Je suis élève</b><small class='muted'>Répondre au questionnaire (3 minutes)</small></button>
  <button class='card' data-go='interv'><span class='ico'>🧑‍🏫</span><b>Je suis intervenant</b><small class='muted'>Faire répondre la classe, scanner, suivre les réponses</small></button>
  <button class='card' data-go='atelier'><span class='ico'>🧠</span><b>Atelier Live</b><small class='muted'>Carte des 6 domaines, simulateur, quiz</small></button>
  <button class='card' data-go='analytics'><span class='ico'>📊</span><b>Analyses</b><small class='muted'>Statistiques, comparaisons, rapports</small></button>
 </div>`;
}

function startWizard(){
 S={step:0,t:P.get('t')||(MODE==='t2'?'T2':(cfg.t||'T0')),g:P.get('g')||cfg.g||'Intervention',s:P.get('s')||cfg.s||'',a:{},t0:Date.now(),locked:!!P.get('s'),result:null};
 wiz();
}
function seqFor(){
 if(S.t==='T2')return ['welcome','code','echelles','fin'];
 if(S.t==='T1')return ['welcome','code','echelles','domaines','pas','fin'];
 return ['welcome','profil','code','echelles','domaines','pas','fin'];
}

function body(id){
 const a=S.a;
 if(id==='welcome'){
  return `<h2>Bienvenue 👋</h2><p>Ce questionnaire est <b>anonyme</b> et dure environ 3 minutes. Il n'y a ni bonne ni mauvaise réponse : tes réponses servent à améliorer l'atelier.</p>
  <label class='chk'><input type='checkbox' id='consent' ${a.consent?'checked':''}><span>J'ai compris et j'accepte que mes réponses anonymes soient utilisées pour évaluer l'atelier. Je peux demander leur effacement grâce à mon code.</span></label>
  ${S.locked?`<p class='muted'>Séance : <b>${esc(S.s)}</b> · ${esc(S.t)} · ${esc(S.g)}</p>`:`<label>Séance (donnée par l'intervenant)<input id='sess' value='${esc(S.s)}' placeholder='Conflans_Vague1_Matin'></label>
  <div class='row'><label>Moment<select id='tsel'><option value='T0' ${S.t==='T0'?'selected':''}>T0 - avant l'atelier</option><option value='T1' ${S.t==='T1'?'selected':''}>T1 - après l'atelier</option><option value='T2' ${S.t==='T2'?'selected':''}>T2 - 21 jours après</option></select></label>
  <label>Groupe<select id='gsel'>${opts(['Intervention','Témoin'],S.g)}</select></label></div>`}`;
 }
 if(id==='profil'){
  return `<h2>Un peu sur toi</h2><p class='muted'>Facultatif, uniquement pour les statistiques de groupe.</p>
  <label>Âge<input id='age' type='number' min='10' max='99' value='${esc(a.age)}'></label>
  <label>Genre<select id='genre'>${opts(['','Fille','Garçon','Autre','Je préfère ne pas répondre'],a.genre||'')}</select></label>
  <label>Niveau<select id='niveau'>${opts(['','Seconde','Première','Terminale','Post-bac','Autre'],a.niveau||'')}</select></label>`;
 }
 if(id==='code'){
  return `<h2>Ton code secret anonyme 🔐</h2><p>Il permet de retrouver tes réponses avant et après <b>sans jamais savoir qui tu es</b>. Il est transformé en empreinte illisible. Remplis-le <b>exactement pareil</b> à chaque fois.</p>
  <label>1. Les 2 premières lettres du prénom de ta mère<input id='c1' maxlength='2' autocomplete='off' value='${esc(a.c1)}'></label>
  <label>2. Ton jour de naissance (1 à 31)<input id='c2' type='number' min='1' max='31' value='${esc(a.c2)}'></label>
  <label>3. Les 2 dernières lettres de ton propre prénom<input id='c3' maxlength='2' autocomplete='off' value='${esc(a.c3)}'></label>
  <p>Ton code : <b class='code' id='cprev'>${esc(a.code||'------')}</b></p>`;
 }
 if(id==='echelles'){
  const keys=S.t==='T2'?T2KEYS:ITEMS.map(i=>i[0]);
  return `<h2>Comment tu te sens aujourd'hui ?</h2><p class='muted'>1 = pas du tout d'accord · 10 = tout à fait d'accord. Bouge chaque curseur.</p>`+
  keys.map(k=>{const lab=ITEMS.find(i=>i[0]===k)[1];const v=a.items&&a.items[k];
   return `<div class='q'><p><b>${esc(lab)}</b></p><div class='sl'><span>1</span><input type='range' min='1' max='10' step='1' value='${v||5}' data-k='${k}' class='${v?'':'untouched'}'><span>10</span><output>${v||'–'}</output></div></div>`;}).join('')+
  (S.t!=='T0'?`<label>Un commentaire ? (facultatif, 200 caractères)<textarea id='verb' maxlength='200' rows='3'>${esc(a.verbatim)}</textarea></label>`:'');
 }
 if(id==='domaines'){
  return `<h2>Tes 6 domaines de vie</h2><p class='muted'>Note chacun de 1 (très difficile) à 10 (très bien).</p>
  <details><summary>Et les 3 filtres pour agir ?</summary><p><b>Émotions</b> : ce que tu ressens. <b>Système</b> : le cadre, les règles, ton environnement. <b>Pratique</b> : ce que tu fais concrètement.</p></details>`+
  DOMAINS.map((d,i)=>{const v=a.dom&&a.dom[i];
   return `<div class='q'><p><b>${esc(d)}</b> <small class='muted'>(${i<3?'Interne':'Externe'})</small><br><small class='muted'>${DESC[i]}</small></p><div class='sl'><span>1</span><input type='range' min='1' max='10' step='1' value='${v||5}' data-d='${i}' class='${v?'':'untouched'}'><span>10</span><output>${v||'–'}</output></div></div>`;}).join('');
 }
 if(id==='pas'){
  return `<h2>Ton premier pas sous 7 jours 🚀</h2><p>Transforme un objectif flou en une action minuscule faisable cette semaine.</p>
  <label>Mon objectif (même flou)<input id='obj' placeholder='Ex : avoir mon bac' value='${esc(a.objFlou)}'></label>
  <label>Ma micro-action concrète<input id='act' placeholder='Ex : faire une fiche de révision' value='${esc(a.act)}'></label>
  <div class='row'><label>Quand ?<input id='when' placeholder='Ex : jeudi soir' value='${esc(a.when)}'></label><label>Durée (minutes)<input id='dur' type='number' min='5' max='240' value='${esc(a.dur||20)}'></label></div>
  <p id='pashint' class='muted'>Astuce : une bonne micro-action tient en 30 minutes maximum et a un jour précis.</p>`;
 }
 const r=S.result;
 if(!r)return '<p>Envoi en cours...</p>';
 return (r.ok?`<div class='ok'>✅</div><h2>Merci !</h2><p>Tes réponses ont bien été enregistrées.</p>`
  :`<h2>Dernière étape : montre ton écran 📱</h2><p>Montre ce QR code à l'intervenant. <b>Ne ferme pas la page avant qu'il l'ait scanné.</b></p><div id='qrfin' class='qrbox'></div><p class='muted'>${r.payload.length} caractères</p>`)+
  `<p>Ton code : <b class='code'>${esc(r.code)}</b><br><small class='muted'>Note-le : il te servira pour le suivi et pour demander l'effacement de tes données.</small></p>`+
  (S.t!=='T2'?`<button class='btn' id='ics'>📅 Me rappeler dans 21 jours (.ics)</button>`:'')+
  (KIOSK?'':`<p><button class='btn ghost' data-go='home'>← Retour à l'accueil</button></p>`);
}

function wiz(){
 const seq=seqFor(),id=seq[S.step],n=seq.length;
 root.innerHTML=`<div class='wiz'><div class='bar'><i style='width:${Math.round(S.step/(n-1)*100)}%'></i></div><p class='muted'>Étape ${S.step+1} / ${n} · ${esc(S.t)}</p>
 <div>${body(id)}</div>
 <div class='nav'>${S.step>0&&id!=='fin'?`<button class='btn ghost' id='prev'>← Retour</button>`:''}${id!=='fin'?`<button class='btn' id='next'>${S.step===n-2?'Envoyer':'Suivant →'}</button>`:''}</div><p id='err' class='err'></p></div>`;
 bind(id,seq);
 window.scrollTo(0,0);
}

function collect(id,soft){
 const a=S.a;
 if(id==='welcome'){
  if(!S.locked){S.s=($('#sess')||{value:S.s}).value;if($('#tsel'))S.t=$('#tsel').value;if($('#gsel'))S.g=$('#gsel').value;}
  a.consent=$('#consent').checked;
  if(soft)return null;
  if(!a.consent)return 'Coche la case pour continuer.';
  if(!String(S.s).trim())return `Indique le nom de la séance (donné par l'intervenant).`;
 }
 if(id==='profil'){a.age=$('#age').value;a.genre=$('#genre').value;a.niveau=$('#niveau').value;}
 if(id==='code'){
  a.c1=$('#c1').value;a.c2=$('#c2').value;a.c3=$('#c3').value;
  const c1=norm(a.c1).slice(0,2),c3=norm(a.c3).slice(-2),d=parseInt(a.c2,10);
  if(!soft){
   if(c1.length<2)return 'Il faut 2 lettres pour le prénom de ta mère.';
   if(!(d>=1&&d<=31))return 'Ton jour de naissance doit être entre 1 et 31.';
   if(c3.length<2)return 'Il faut 2 lettres pour la fin de ton prénom.';
   a.code=c1+String(d).padStart(2,'0')+c3;
  }
 }
 if(id==='echelles'){
  a.items=a.items||{};
  document.querySelectorAll('input[data-k]').forEach(el=>{if(!el.classList.contains('untouched'))a.items[el.dataset.k]=+el.value;});
  if($('#verb'))a.verbatim=$('#verb').value;
  if(!soft){const keys=S.t==='T2'?T2KEYS:ITEMS.map(i=>i[0]);if(keys.some(k=>!a.items[k]))return 'Réponds à toutes les questions (bouge chaque curseur).';}
 }
 if(id==='domaines'){
  a.dom=a.dom||{};
  document.querySelectorAll('input[data-d]').forEach(el=>{if(!el.classList.contains('untouched'))a.dom[el.dataset.d]=+el.value;});
  if(!soft&&DOMAINS.some((d,i)=>!a.dom[i]))return 'Note les 6 domaines (bouge chaque curseur).';
 }
 if(id==='pas'){
  a.objFlou=$('#obj').value;a.act=$('#act').value;a.when=$('#when').value;a.dur=$('#dur').value;
  if(!soft){
   if(!a.act.trim())return 'Écris ta micro-action.';
   if(!a.when.trim())return 'Précise quand tu vas le faire.';
   a.objectif=a.act.trim()+' ('+a.when.trim()+', '+(a.dur||20)+' min)';
  }
 }
 return null;
}

function bind(id,seq){
 const nx=$('#next'),pv=$('#prev');
 if(pv)pv.onclick=()=>{collect(id,true);S.step--;wiz();};
 if(nx)nx.onclick=async()=>{
  const e=collect(id,false);if(e){$('#err').textContent=e;return;}
  S.step++;
  if(seqFor()[S.step]==='fin')await submit();
  wiz();
 };
 document.querySelectorAll('input[type=range]').forEach(el=>{
  const mark=()=>{el.classList.remove('untouched');el.parentNode.querySelector('output').textContent=el.value;};
  ['input','pointerup'].forEach(ev=>el.addEventListener(ev,mark));
 });
 if(id==='code'){
  const upd=()=>{const c1=norm($('#c1').value).slice(0,2),c3=norm($('#c3').value).slice(-2),d=parseInt($('#c2').value,10);
   $('#cprev').textContent=(c1.padEnd(2,'-')+(d>=1&&d<=31?String(d).padStart(2,'0'):'--')+c3.padEnd(2,'-')).toUpperCase();};
  ['c1','c2','c3'].forEach(i=>$('#'+i).addEventListener('input',upd));upd();
 }
 if(id==='pas'){
  $('#dur').addEventListener('input',()=>{$('#pashint').textContent=(+$('#dur').value>30)?'⚠️ Plus de 30 minutes : découpe encore pour que ce soit facile !':'Astuce : une bonne micro-action tient en 30 minutes maximum et a un jour précis.';});
 }
 if(id==='fin'&&S.result){
  if(!S.result.ok&&$('#qrfin'))new QRCode($('#qrfin'),{text:S.result.payload,width:300,height:300,correctLevel:QRCode.CorrectLevel.L});
  if($('#ics'))$('#ics').onclick=()=>icsFile(S.result.code,S.result.obj);
 }
}

async function submit(){
 const a=S.a;
 const r={time:S.t,groupe:S.g,session:String(S.s).trim(),age:a.age?+a.age:null,genre:a.genre||'',niveau:a.niveau||'',codeRaw:a.code,verbatim:a.verbatim||'',objectif:a.objectif||'',objectifFlou:a.objFlou||'',consent:true,ts:new Date().toISOString(),durationSec:Math.round((Date.now()-S.t0)/1000)};
 Object.assign(r,a.items||{});
 DOMAINS.forEach((d,i)=>{if(a.dom&&a.dom[i])r['dom'+i]=a.dom[i];});
 let ok=false;
 if(/^https?:/.test(location.protocol)){
  try{const c=new AbortController();const to=setTimeout(()=>c.abort(),3000);
   const x=await fetch('/api/submit',{method:'POST',body:JSON.stringify(r),signal:c.signal});clearTimeout(to);
   const j=await x.json();ok=x.ok&&j.ok===true;}catch(e){ok=false;}
 }
 S.result={ok,payload:LZString.compressToEncodedURIComponent(JSON.stringify(r)),code:a.code,obj:r.objectif};
}

function icsFile(code,obj){
 const d=new Date(Date.now()+21*864e5),p=n=>String(n).padStart(2,'0');
 const dt=''+d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+'T180000';
 const stamp=new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
 const base=(/^https?:/.test(location.protocol)?location.href:(cfg.base||'')).split('#')[0];
 const link=base?base+'#t2&'+new URLSearchParams({s:S.s,t:'T2',g:S.g}).toString():'';
 const clean=x=>String(x||'').split(',').join(' ').split(';').join(' ');
 const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//QVCJ//FR','BEGIN:VEVENT','UID:'+Date.now()+'@qvcj','DTSTAMP:'+stamp,'DTSTART:'+dt,'DURATION:PT15M','SUMMARY:QVCJ - Questionnaire de suivi J+21','DESCRIPTION:Ton code : '+code+' - Ton premier pas : '+clean(obj)+(link?' - Lien : '+link:''),'BEGIN:VALARM','TRIGGER:PT0S','ACTION:DISPLAY','DESCRIPTION:QVCJ J+21','END:VALARM','END:VEVENT','END:VCALENDAR'];
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([L.join(String.fromCharCode(13,10))],{type:'text/calendar'}));a.download='qvcj_rappel_J21.ics';a.click();
}

async function counts(){
 const el=$('#counts');if(!el)return;
 const all=await dbAll(),c={T0:0,T1:0,T2:0};
 all.forEach(r=>{if(c[r.time]!=null)c[r.time]++;});
 el.innerHTML=`<b>${all.length}</b> réponses enregistrées · T0 : ${c.T0} · T1 : ${c.T1} · T2 : ${c.T2}`;
}
async function sync(){
 try{const x=await fetch('/api/responses');const rows=await x.json();if(!Array.isArray(rows))return;
  let n=+localStorage.qvcjSynced||0;if(rows.length<n)n=rows.length;
  for(const r of rows.slice(n))await dbAdd(r);
  localStorage.qvcjSynced=rows.length;
  if(rows.length>n){counts();render();}
 }catch(e){}
}
async function refreshQR(){
 const q=new URLSearchParams({s:cfg.s||'',t:cfg.t||'T0',g:cfg.g||'Intervention'}).toString();
 let info=null;try{const x=await fetch('/api/info');info=await x.json();}catch(e){}
 const A=$('#qrA'),B=$('#qrB');if(!A)return;
 A.innerHTML='';B.innerHTML='';
 if(info&&info.url){
  const u=info.url.split('#')[0]+'#eleve&'+q;new QRCode(A,{text:u,width:220,height:220});
  $('#urlA').textContent=u;$('#aStatus').textContent='Serveur local actif : les élèves connectés au même Wi-Fi scannent ce QR code.';
 }else{
  $('#urlA').textContent='';$('#aStatus').textContent=`Pas de serveur local (extension ou index.html seul). Utilise le mode B.`;
 }
 const base=cfg.base||((/^https?:/.test(location.protocol)&&!(info&&info.url))?location.href:'');
 if(base){const u=base.split('#')[0]+'#eleve&'+q;new QRCode(B,{text:u,width:220,height:220});$('#urlB').textContent=u;}
 else $('#urlB').textContent=`Renseigne l'adresse publique du formulaire ci-dessus pour afficher le QR code.`;
}
async function toggleScan(){
 const btn=$('#scanBtn');
 if(scanner){cleanup();btn.textContent='📷 Scanner les téléphones';return;}
 try{
  const cams=await Html5Qrcode.getCameras();
  if(!cams.length){alert('Aucune caméra détectée.');return;}
  const cam=cams.find(c=>/back|arri|environment/i.test(c.label))||cams[0];
  scanner=new Html5Qrcode('reader');
  await scanner.start(cam.id,{fps:10,qrbox:260},onScan,()=>{});
  btn.textContent='⏹ Arrêter le scan';
 }catch(e){scanner=null;alert('Caméra impossible : '+e);}
}
async function onScan(txt){
 if(scanned.has(txt))return;scanned.add(txt);
 try{
  const r=JSON.parse(LZString.decompressFromEncodedURIComponent(txt));
  if(!r||!r.time)throw new Error('format');
  if(r.codeRaw){r.codeHash=await sha256(r.codeRaw);delete r.codeRaw;}
  await dbAdd(r);nScan++;
  $('#lastScan').textContent='✅ '+nScan+' scannés · dernier : '+r.time+' '+(r.session||'');
  try{if(navigator.vibrate)navigator.vibrate(80);}catch(e){}
  counts();render();
 }catch(e){scanned.delete(txt);$('#lastScan').textContent='QR code non reconnu';}
}

function interv(){
 cleanup();
 root.innerHTML=`<button class='btn ghost' data-go='home'>← Accueil</button><h2>Espace intervenant</h2>
 <section class='panel'><h3>1. Réglages de la séance</h3><div class='row'>
  <label>Nom de la séance<input id='fs' value='${esc(cfg.s)}' placeholder='Conflans_Vague1_Matin'></label>
  <label>Moment<select id='ft'><option value='T0'>T0 - avant</option><option value='T1'>T1 - après</option><option value='T2'>T2 - J+21</option></select></label>
  <label>Groupe<select id='fg'>${opts(['Intervention','Témoin'],cfg.g||'Intervention')}</select></label></div></section>
 <section class='panel'><h3>2. Faire répondre les élèves</h3><div class='cols'>
  <div><h4>Mode A · Wi-Fi local</h4><p class='muted' id='aStatus'></p><div id='qrA' class='qrbox'></div><p><small id='urlA'></small></p></div>
  <div><h4>Mode B · Sans réseau (QR code)</h4><p class='muted'>Les élèves ouvrent le formulaire, répondent, puis te montrent le QR code final à scanner.</p>
   <label>Adresse publique du formulaire (GitHub Pages)<input id='fb' value='${esc(cfg.base)}' placeholder='https://tiloust.github.io/QVCJ-lab/'></label>
   <div id='qrB' class='qrbox'></div><p><small id='urlB'></small></p></div></div>
  <p><button class='btn big' id='scanBtn'>📷 Scanner les téléphones</button></p><div id='reader'></div><p id='lastScan' class='muted'></p></section>
 <section class='panel'><h3>3. Suivi</h3><p id='counts'></p>
  <div class='row'><button class='btn ghost' id='exp'>💾 Sauvegarder (JSON)</button><button class='btn' data-go='analytics'>📊 Voir les analyses</button></div></section>`;
 $('#ft').value=cfg.t||'T0';
 const upd=()=>{cfg.s=$('#fs').value.trim();cfg.t=$('#ft').value;cfg.g=$('#fg').value;cfg.base=$('#fb').value.trim();saveCfg();refreshQR();};
 ['fs','ft','fg','fb'].forEach(i=>$('#'+i).addEventListener('change',upd));
 $('#scanBtn').onclick=toggleScan;
 $('#exp').onclick=async()=>{const all=await dbAll();const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(all)],{type:'application/json'}));a.download='qvcj_sauvegarde.json';a.click();};
 scanned=new Set();nScan=0;
 refreshQR();counts();sync();poll=setInterval(sync,3000);
}

root.addEventListener('click',e=>{
 const b=e.target.closest('[data-go]');if(!b)return;
 const g=b.dataset.go;
 if(g==='home'){cleanup();home();}
 else if(g==='eleve'){cleanup();startWizard();}
 else if(g==='interv')interv();
 else if(g==='atelier'&&tabs[1])tabs[1].click();
 else if(g==='analytics'&&tabs[2])tabs[2].click();
});

if(KIOSK)startWizard();else home();
})();
