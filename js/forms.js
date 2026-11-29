(function(){
const $=(s,r)=>(r||document).querySelector(s);
const esc=s=>String(s==null?'':s).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split(String.fromCharCode(39)).join('&#39;');
const LS='qvcjForms';
const NTFY='https://ntfy.sh/';
const PAL=['#2563eb','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#ec4899','#84cc16','#f97316','#64748b'];
const TYPES={scale:'Échelle 1 à 10',choice:'Choix unique',multi:'Cases à cocher',text:'Réponse courte',long:'Réponse longue',yesno:'Oui / Non'};
const NL=String.fromCharCode(10);
const loadF=()=>{try{return JSON.parse(localStorage[LS]||'[]');}catch(e){return [];}};
let forms=loadF(),cur=null,charts=[],es=null,lastStatus='',dtm=null;
let seen=new Set();try{seen=new Set(JSON.parse(localStorage.qvcjSeen||'[]'));}catch(e){}
const saveSeen=()=>{localStorage.qvcjSeen=JSON.stringify([...seen].slice(-3000));};
const saveF=()=>{localStorage[LS]=JSON.stringify(forms);};
const uid=()=>Math.random().toString(36).slice(2,8);
const baseCfg=()=>{try{return JSON.parse(localStorage.qvcjCfg||'{}');}catch(e){return {};}};
const isList=q=>q.type==='choice'||q.type==='multi';
const isText=q=>q.type==='text'||q.type==='long';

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

function tally(q,all){
 const vals=all.map(r=>r[q.key]).filter(v=>v!=null&&v!=='');
 if(q.type==='scale'){
  const c=Array(10).fill(0);vals.forEach(v=>{v=Number(v);if(v>=1&&v<=10)c[v-1]++;});
  return {labels:['1','2','3','4','5','6','7','8','9','10'],data:c,n:vals.length,mean:vals.length?vals.reduce((a,b)=>a+Number(b),0)/vals.length:null};
 }
 const opts=q.type==='yesno'?['Oui','Non']:(q.options||[]);
 const c=opts.map(()=>0);
 vals.forEach(v=>{(Array.isArray(v)?v:[v]).forEach(x=>{const k=opts.indexOf(x);if(k>=0)c[k]++;});});
 return {labels:opts,data:c,n:vals.length};
}
function mkChart(cv,q,t,bg){
 const type=(q.type==='scale'||q.type==='multi')?'bar':'pie';
 const horiz=q.type==='multi';
 const opt={responsive:!bg,plugins:{legend:{display:type==='pie'}}};
 if(bg)opt.animation=false;
 if(type==='bar'){opt.indexAxis=horiz?'y':'x';opt.scales={[horiz?'x':'y']:{beginAtZero:true,ticks:{precision:0}}};}
 return new Chart(cv,{type,data:{labels:t.labels,datasets:[{data:t.data,backgroundColor:type==='pie'?PAL:'#2563eb'}]},options:opt,
  plugins:bg?[{id:'bg',beforeDraw(x){const c=x.ctx;c.save();c.fillStyle='#fff';c.fillRect(0,0,x.width,x.height);c.restore();}}]:[]});
}

function blank(){return {id:uid(),title:'Nouveau formulaire',def:{time:'T0',session:'',groupe:'Intervention',consent:true,code:true,questions:[]}};}
function template(){
 const f=blank();f.title='Questionnaire QVCJ';
 f.def.questions=ITEMS.map(([k,t])=>({id:k,key:k,type:'scale',label:t,options:[],required:true}))
  .concat(DOMAINS.map((d,i)=>({id:'dom'+i,key:'dom'+i,type:'scale',label:'Domaine : '+d,options:[],required:true})))
  .concat([{id:'objectif',key:'objectif',type:'text',label:'Mon premier pas sous 7 jours (action, quand, durée)',options:[],required:false},{id:'verbatim',key:'verbatim',type:'long',label:'Un commentaire ? (facultatif)',options:[],required:false}]);
 return f;
}

function studentForm(){
 let F=null;
 const parts=location.hash.slice(1).split('&');
 try{F=JSON.parse(LZString.decompressFromEncodedURIComponent(parts[0].slice(2)));}catch(e){}
 const rp=parts.filter(p=>p.indexOf('r=')===0)[0];
 const relay=rp?rp.slice(2).split('.'):null;
 const root=document.getElementById('collecte');
 document.body.classList.add('kiosk');
 if(!F||!F.def){root.innerHTML='<p>Lien de formulaire invalide.</p>';return;}
 const d=F.def,t0=Date.now();
 const qS=(q,i)=>{
  const head=`<p><b>${esc(q.label)}${q.required?' *':''}</b></p>`;
  if(q.type==='scale')return `<div class='q'>${head}<div class='sl'><span>1</span><input type='range' min='1' max='10' step='1' value='5' class='untouched' data-q='${i}'><span>10</span><output>–</output></div></div>`;
  if(q.type==='choice'||q.type==='yesno')return `<div class='q'>${head}${(q.type==='yesno'?['Oui','Non']:q.options).map(o=>`<label class='chk'><input type='radio' name='q${i}' value='${esc(o)}'><span>${esc(o)}</span></label>`).join('')}</div>`;
  if(q.type==='multi')return `<div class='q'>${head}${q.options.map(o=>`<label class='chk'><input type='checkbox' name='q${i}' value='${esc(o)}'><span>${esc(o)}</span></label>`).join('')}</div>`;
  if(q.type==='long')return `<div class='q'>${head}<textarea data-q='${i}' rows='3' maxlength='300'></textarea></div>`;
  return `<div class='q'>${head}<input data-q='${i}' maxlength='150'></div>`;
 };
 root.innerHTML=`<div class='wiz'><h2>${esc(F.title)}</h2><p class='muted'>${esc(d.session)} · ${esc(d.time)}</p>
 ${d.consent?`<label class='chk'><input type='checkbox' id='sc'><span>J'ai compris et j'accepte que mes réponses anonymes soient utilisées pour évaluer l'atelier.</span></label>`:''}
 ${d.code?`<div class='panel'><h3>Ton code anonyme 🔐</h3><p class='muted'>Il permet de relier tes réponses avant et après, sans savoir qui tu es. Remplis-le exactement pareil à chaque fois.</p><label>2 premières lettres du prénom de ta mère<input id='c1' maxlength='2' autocomplete='off'></label><label>Ton jour de naissance (1 à 31)<input id='c2' type='number' min='1' max='31'></label><label>2 dernières lettres de ton prénom<input id='c3' maxlength='2' autocomplete='off'></label><p>Ton code : <b class='code' id='cprev'>------</b></p></div>`:''}
 ${d.questions.map(qS).join('')}
 <button class='btn big' id='ssend'>Envoyer</button><p id='serr' class='err'></p><div id='sres'></div></div>`;
 root.querySelectorAll('input[type=range]').forEach(el=>{
  const mark=()=>{el.classList.remove('untouched');el.parentNode.querySelector('output').textContent=el.value;};
  ['input','pointerup'].forEach(ev=>el.addEventListener(ev,mark));
 });
 const upd=()=>{const c1=norm($('#c1').value).slice(0,2),c3=norm($('#c3').value).slice(-2),dd=parseInt($('#c2').value,10);
  $('#cprev').textContent=(c1.padEnd(2,'-')+(dd>=1&&dd<=31?String(dd).padStart(2,'0'):'--')+c3.padEnd(2,'-')).toUpperCase();};
 if(d.code)['c1','c2','c3'].forEach(i=>$('#'+i).addEventListener('input',upd));
 $('#ssend').onclick=async()=>{
  const err=$('#serr');err.textContent='';
  if(d.consent&&!$('#sc').checked){err.textContent='Coche la case de consentement.';return;}
  let code='ANON'+uid().toUpperCase();
  if(d.code){
   const c1=norm($('#c1').value).slice(0,2),c3=norm($('#c3').value).slice(-2),dd=parseInt($('#c2').value,10);
   if(c1.length<2||c3.length<2||!(dd>=1&&dd<=31)){err.textContent='Complète ton code anonyme.';return;}
   code=c1+String(dd).padStart(2,'0')+c3;
  }
  const ans={};let bad=null;
  d.questions.forEach((q,i)=>{
   let v=null;
   if(q.type==='scale'){const el=root.querySelector(`input[type=range][data-q='${i}']`);v=el.classList.contains('untouched')?null:+el.value;}
   else if(q.type==='choice'||q.type==='yesno'){const c=root.querySelector(`input[name='q${i}']:checked`);v=c?c.value:null;}
   else if(q.type==='multi'){v=[...root.querySelectorAll(`input[name='q${i}']:checked`)].map(x=>x.value);if(!v.length)v=null;}
   else{v=root.querySelector(`[data-q='${i}']`).value.trim()||null;}
   if(q.required&&v==null&&!bad)bad='Question '+(i+1)+' : réponse obligatoire.';
   if(v!=null)ans[q.key]=v;
  });
  if(bad){err.textContent=bad;return;}
  const r=Object.assign({time:d.time,groupe:d.groupe,session:d.session,codeRaw:code,consent:true,ts:new Date().toISOString(),durationSec:Math.round((Date.now()-t0)/1000),formId:F.id,formTitle:F.title},ans);
  $('#ssend').disabled=true;$('#ssend').textContent='Envoi...';
  let ok=false;
  if(relay&&relay.length===2&&window.crypto&&crypto.subtle){
   try{
    const body=await enc(r,relay[1]);
    if(body.length<3900){
     const c=new AbortController();const to=setTimeout(()=>c.abort(),8000);
     const x=await fetch(NTFY+relay[0],{method:'POST',body,signal:c.signal});clearTimeout(to);ok=x.ok;
    }
   }catch(e){ok=false;}
  }
  if(!ok&&/^https?:/.test(location.protocol)){
   try{const c=new AbortController();const to=setTimeout(()=>c.abort(),3000);
    const x=await fetch('/api/submit',{method:'POST',body:JSON.stringify(r),signal:c.signal});clearTimeout(to);
    const j=await x.json();ok=x.ok&&j.ok===true;}catch(e){ok=false;}
  }
  const payload=LZString.compressToEncodedURIComponent(JSON.stringify(r));
  $('#ssend').style.display='none';
  $('#sres').innerHTML=(ok?`<div class='ok'>✅</div><h2>Merci !</h2><p>Tes réponses sont enregistrées.</p>`:`<h2>Envoi impossible : montre ton écran à l'intervenant 📱</h2><p><b>Ne ferme pas la page avant le scan.</b></p><div id='qrfin' class='qrbox'></div><p class='muted'>${payload.length} caractères</p>`)+(d.code?`<p>Ton code : <b class='code'>${esc(code)}</b></p>`:'');
  if(!ok){try{new QRCode($('#qrfin'),{text:payload,width:300,height:300,correctLevel:QRCode.CorrectLevel.L});}catch(e){$('#qrfin').textContent='Réponses trop longues pour un QR code : raccourcis les textes.';}}
  window.scrollTo(0,document.body.scrollHeight);
 };
}

if(location.hash.indexOf('#f=')===0){studentForm();return;}

const tabsEl=document.getElementById('tabs'),main=document.querySelector('main');
const sec=document.createElement('section');sec.id='formulaires';sec.className='tab hidden';main.appendChild(sec);
const btn=document.createElement('button');btn.textContent='Formulaires';tabsEl.appendChild(btn);
btn.onclick=()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.add('hidden'));sec.classList.remove('hidden');tabsEl.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===btn));refresh();};
tabsEl.querySelectorAll('button').forEach(b=>{if(b!==btn)b.addEventListener('click',()=>btn.classList.remove('on'));});
sec.innerHTML=`<h2>Formulaires</h2><div class='panel'><div class='row'><label>Mes formulaires<select id='fsel'></select></label></div><div class='row' style='margin-top:.5rem'><button id='fnew'>+ Nouveau</button><button id='ftpl'>+ Modèle QVCJ</button><button id='fdel'>Supprimer</button></div></div><div id='fedit' class='panel'></div><div id='fshare' class='panel'></div><div id='fres' class='panel'></div>`;

function setStatus(t){lastStatus=t;const el=$('#rstat',sec);if(el&&!(cur&&cur.closed))el.textContent=t;}
function stopRelay(){if(es){es.close();es=null;}}
const scheduleDraw=()=>{clearTimeout(dtm);dtm=setTimeout(drawResults,500);};
async function ingest(m){
 if(!m||m.event!=='message'||!cur||!cur.relay||cur.closed||seen.has(m.id))return false;
 try{
  const r=await dec(m.message,cur.relay.key);
  if(r.formId!==cur.id)return false;
  if(r.codeRaw){r.codeHash=await sha256(r.codeRaw);delete r.codeRaw;}
  await dbAdd(r);seen.add(m.id);saveSeen();return true;
 }catch(e){return false;}
}
async function pollRelay(){
 if(!cur||!cur.relay)return false;
 let n=0;
 try{
  const x=await fetch(NTFY+cur.relay.topic+'/json?poll=1&since=all');const t=await x.text();
  for(const line of t.split(NL)){if(!line.trim())continue;try{if(await ingest(JSON.parse(line)))n++;}catch(e){}}
 }catch(e){}
 return n>0;
}
function startRelay(){
 stopRelay();setStatus('');
 if(!cur||!cur.relay||cur.closed)return;
 try{
  es=new EventSource(NTFY+cur.relay.topic+'/sse?since=all');
  es.onopen=()=>setStatus('● Réception automatique active');
  es.onerror=()=>setStatus('○ Reconnexion... (vérifie internet)');
  es.onmessage=async ev=>{try{if(await ingest(JSON.parse(ev.data)))scheduleDraw();}catch(e){}};
 }catch(e){}
}

function qHtml(q,i){
 return `<div class='qcard' data-i='${i}'><div class='row'><b>${i+1}.</b><input data-f='label' value='${esc(q.label)}' placeholder='Question'><select data-f='type'>${Object.entries(TYPES).map(([k,l])=>`<option value='${k}' ${q.type===k?'selected':''}>${l}</option>`).join('')}</select></div>${isList(q)?`<textarea data-f='options' rows='3' placeholder='Une option par ligne'>${esc((q.options||[]).join(NL))}</textarea>`:''}<div class='row'><label class='chk'><input type='checkbox' data-f='required' ${q.required?'checked':''}><span>Obligatoire</span></label><button data-up='${i}'>↑</button><button data-dn='${i}'>↓</button><button data-rm='${i}'>🗑</button></div></div>`;
}
function drawSel(){
 $('#fsel',sec).innerHTML=forms.length?forms.map(f=>`<option value='${f.id}' ${cur&&cur.id===f.id?'selected':''}>${esc(f.title)}</option>`).join(''):`<option value=''>(aucun)</option>`;
}
function drawEdit(){
 const box=$('#fedit',sec);
 if(!cur){box.innerHTML=`<p class='muted'>Crée un formulaire ou charge le modèle QVCJ.</p>`;return;}
 const d=cur.def;
 box.innerHTML=`<label>Titre<input id='ft' value='${esc(cur.title)}'></label>
 <div class='row'><label>Moment<select id='fmt'>${['T0','T1','T2'].map(x=>`<option ${d.time===x?'selected':''}>${x}</option>`).join('')}</select></label><label>Séance<input id='fse' value='${esc(d.session)}' placeholder='Conflans_Vague1_Matin'></label><label>Groupe<select id='fgr'><option ${d.groupe==='Intervention'?'selected':''}>Intervention</option><option ${d.groupe==='Témoin'?'selected':''}>Témoin</option></select></label></div>
 <label class='chk'><input type='checkbox' id='fco' ${d.consent?'checked':''}><span>Demander le consentement RGPD</span></label>
 <label class='chk'><input type='checkbox' id='fcd' ${d.code?'checked':''}><span>Ajouter le code anonyme guidé (relie T0, T1 et T2)</span></label>
 <div>${d.questions.map(qHtml).join('')}</div>
 <div class='row'>${Object.entries(TYPES).map(([k,l])=>`<button data-add='${k}'>+ ${l}</button>`).join('')}</div>`;
}
async function drawShare(){
 const box=$('#fshare',sec);if(!cur){box.innerHTML='';return;}
 const z=LZString.compressToEncodedURIComponent(JSON.stringify({id:cur.id,title:cur.title,def:cur.def}));
 const suffix=cur.relay?'&r='+cur.relay.topic+'.'+cur.relay.key:'';
 let info=null;try{info=await (await fetch('/api/info')).json();}catch(e){}
 const bc=baseCfg();
 const base=bc.base||((/^https?:/.test(location.protocol)&&!(info&&info.url))?location.href:'');
 const A=info&&info.url?info.url.split('#')[0]+'#f='+z+suffix:'';
 const B=base?base.split('#')[0]+'#f='+z+suffix:'';
 box.innerHTML=`<h3>Partager le formulaire</h3>
 <label class='chk'><input type='checkbox' id='frelay' ${cur.relay?'checked':''}><span><b>Réception automatique</b> : les réponses arrivent toutes seules ici, sans scanner. Elles passent chiffrées (AES-GCM, clé dans le lien) par le service public ntfy.sh, qui ne voit que du texte illisible, l'heure d'envoi et l'adresse IP de l'élève. Internet nécessaire côté élèves et côté intervenant. Mentionne ce relais dans la notice d'information.</span></label>
 <p class='muted'>Lien de ${z.length+suffix.length} caractères${z.length+suffix.length>1800?' (long : réduis le nombre de questions pour que le QR code reste lisible)':''}. Chaque modification de questions change le lien.</p><div class='cols'><div><h4>Wi-Fi local</h4>${A?`<div id='qa' class='qrbox'></div>`:`<p class='muted'>Serveur local non lancé.</p>`}</div><div><h4>En ligne (GitHub Pages)</h4><label>Adresse publique<input id='fbase' value='${esc(bc.base||'')}' placeholder='https://tiloust.github.io/QVCJ-lab/'></label>${B?`<div id='qb' class='qrbox'></div><p><button id='fcopy'>Copier le lien</button></p>`:`<p class='muted'>Renseigne l'adresse publique pour obtenir le QR code.</p>`}</div></div>`;
 const sz=(z.length+suffix.length)>800?320:220;
 try{if(A)new QRCode($('#qa',box),{text:A,width:sz,height:sz,correctLevel:QRCode.CorrectLevel.L});if(B)new QRCode($('#qb',box),{text:B,width:sz,height:sz,correctLevel:QRCode.CorrectLevel.L});}catch(e){box.insertAdjacentHTML('beforeend',`<p class='err'>Formulaire trop long pour un QR code : réduis les questions.</p>`);}
 const fb=$('#fbase',box);
 fb.onchange=()=>{const c=baseCfg();c.base=fb.value.trim();localStorage.qvcjCfg=JSON.stringify(c);drawShare();};
 const cp=$('#fcopy',box);if(cp)cp.onclick=()=>navigator.clipboard.writeText(B).then(()=>alert('Lien copié.'),()=>prompt('Copie le lien :',B));
}
async function drawResults(){
 const box=$('#fres',sec);charts.forEach(c=>c.destroy());charts=[];
 if(!cur){box.innerHTML='';return;}
 const all=(await dbAll()).filter(r=>r.formId===cur.id);
 const closed=!!cur.closed;
 let h=`<h3>Résultats (${all.length} réponse${all.length>1?'s':''})</h3><p id='rstat' class='muted'>${closed?'Formulaire clôturé : réception arrêtée.':esc(lastStatus)}</p><div class='row'><button id='rref'>↻ Actualiser</button>${closed?`<button id='rcsv'>CSV</button><button id='rpdf'>PDF</button><button id='ropen'>Rouvrir</button>`:`<button id='rclose'>✔ Clôturer et exporter</button><button id='rscan'>📷 Scanner (secours)</button>`}</div>`;
 if(!all.length){box.innerHTML=h+`<p class='muted'>Aucune réponse pour l'instant.</p>`;return;}
 cur.def.questions.forEach((q,i)=>{
  h+=`<div class='qcard'><b>${i+1}. ${esc(q.label)}</b>`+(isText(q)?`<ul>${all.map(r=>r[q.key]).filter(Boolean).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:`<div class='chart'><canvas id='rc${i}'></canvas></div>`)+`</div>`;
 });
 box.innerHTML=h;
 Chart.defaults.color=getComputedStyle(document.documentElement).getPropertyValue('--fg').trim()||'#333';
 cur.def.questions.forEach((q,i)=>{if(isText(q))return;const cv=$('#rc'+i,box);if(cv)charts.push(mkChart(cv,q,tally(q,all),false));});
}
async function sync(){
 try{const x=await fetch('/api/responses');const rows=await x.json();if(!Array.isArray(rows))return false;
  let n=+localStorage.qvcjSynced||0;if(rows.length<n)n=rows.length;
  for(const r of rows.slice(n))await dbAdd(r);
  localStorage.qvcjSynced=rows.length;return rows.length>n;
 }catch(e){return false;}
}
function refresh(){drawSel();drawEdit();drawShare();drawResults();startRelay();}

async function exportCsv(){
 const qs=cur.def.questions,all=(await dbAll()).filter(r=>r.formId===cur.id);
 const rows=all.map(r=>{const o={code:(r.codeHash||'').slice(0,8),moment:r.time,seance:r.session,groupe:r.groupe,date:r.ts};qs.forEach(q=>{const v=r[q.key];o[q.label||q.key]=Array.isArray(v)?v.join(' | '):v;});return o;});
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([Papa.unparse(rows)],{type:'text/csv'}));a.download='reponses_formulaire.csv';a.click();
}

sec.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='fnew'){cur=blank();forms.push(cur);saveF();refresh();return;}
 if(b.id==='ftpl'){cur=template();forms.push(cur);saveF();refresh();return;}
 if(b.id==='fdel'){if(cur&&confirm('Supprimer ce formulaire (les réponses déjà reçues restent dans les données) ?')){forms=forms.filter(f=>f.id!==cur.id);cur=forms[0]||null;saveF();refresh();}return;}
 if(!cur)return;
 const qs=cur.def.questions;
 if(b.dataset.add){const id=uid(),t=b.dataset.add;qs.push({id,key:'q_'+id,type:t,label:'',options:t==='choice'||t==='multi'?['Option 1','Option 2']:[],required:false});saveF();drawEdit();drawShare();return;}
 if(b.dataset.up!==undefined){const i=+b.dataset.up;if(i>0){[qs[i-1],qs[i]]=[qs[i],qs[i-1]];saveF();drawEdit();drawShare();}return;}
 if(b.dataset.dn!==undefined){const i=+b.dataset.dn;if(i<qs.length-1){[qs[i+1],qs[i]]=[qs[i],qs[i+1]];saveF();drawEdit();drawShare();}return;}
 if(b.dataset.rm!==undefined){qs.splice(+b.dataset.rm,1);saveF();drawEdit();drawShare();return;}
 if(b.id==='rref'){await pollRelay();await sync();drawResults();return;}
 if(b.id==='rscan'){const t=document.createElement('button');t.dataset.go='interv';document.getElementById('collecte').appendChild(t);document.querySelector('#tabs button').click();t.click();t.remove();return;}
 if(b.id==='rclose'){
  if(!confirm(`Clôturer le formulaire ? La réception s'arrête et le CSV et le PDF sont générés.`))return;
  await pollRelay();await sync();
  cur.closed=true;saveF();stopRelay();
  await drawResults();await exportCsv();await pdf();return;
 }
 if(b.id==='ropen'){cur.closed=false;saveF();startRelay();drawResults();return;}
 if(b.id==='rcsv'){await exportCsv();return;}
 if(b.id==='rpdf')await pdf();
});
sec.addEventListener('input',e=>{
 if(!cur)return;const t=e.target,card=t.closest('.qcard'),qs=cur.def.questions;
 if(card&&t.dataset.f){
  const q=qs[+card.dataset.i];
  if(t.dataset.f==='label')q.label=t.value;
  else if(t.dataset.f==='options')q.options=t.value.split(NL).map(x=>x.trim()).filter(Boolean);
  else if(t.dataset.f==='required')q.required=t.checked;
  saveF();return;
 }
 if(t.id==='ft'){cur.title=t.value;saveF();}
 if(t.id==='fse'){cur.def.session=t.value.trim();saveF();}
});
sec.addEventListener('change',e=>{
 if(e.target.id==='fsel'){cur=forms.find(f=>f.id===e.target.value)||null;refresh();return;}
 if(!cur)return;const t=e.target,card=t.closest('.qcard');
 if(t.id==='frelay'){
  if(t.checked){
   if(!(window.crypto&&crypto.subtle)){alert('Chiffrement indisponible dans ce navigateur.');t.checked=false;return;}
   if(!cur.relay)cur.relay={topic:'qvcj'+rnd(15),key:rnd(32)};
   saveF();startRelay();
  }else{cur.relay=null;saveF();stopRelay();}
  drawShare();drawResults();return;
 }
 if(card&&t.dataset.f==='type'){const q=cur.def.questions[+card.dataset.i];q.type=t.value;if(isList(q)&&!(q.options||[]).length)q.options=['Option 1','Option 2'];saveF();drawEdit();drawShare();return;}
 if(t.id==='fmt')cur.def.time=t.value;
 if(t.id==='fgr')cur.def.groupe=t.value;
 if(t.id==='fco')cur.def.consent=t.checked;
 if(t.id==='fcd')cur.def.code=t.checked;
 if(['fmt','fgr','fco','fcd','ft','fse'].indexOf(t.id)>=0||(card&&t.dataset.f)){saveF();drawSel();drawShare();}
});

async function pdf(){
 const all=(await dbAll()).filter(r=>r.formId===cur.id);
 if(!all.length){alert('Aucune réponse.');return;}
 const {jsPDF}=window.jspdf,d=new jsPDF();let y=15;
 const put=(t,sz,b)=>{d.setFontSize(sz);d.setFont('helvetica',b?'bold':'normal');d.splitTextToSize(String(t),180).forEach(l=>{if(y>282){d.addPage();y=15;}d.text(l,15,y);y+=sz*0.5+1.5;});};
 put(cur.title,16,true);put(all.length+' reponses - seance '+(cur.def.session||'')+' - '+cur.def.time,10);y+=3;
 const prev=Chart.defaults.color;Chart.defaults.color='#111';
 cur.def.questions.forEach((q,i)=>{
  put((i+1)+'. '+q.label,11,true);
  if(isText(q)){all.map(r=>r[q.key]).filter(Boolean).slice(0,40).forEach(x=>put('- '+x,9));y+=2;return;}
  const t=tally(q,all),cv=document.createElement('canvas');cv.width=700;cv.height=320;
  const ch=mkChart(cv,q,t,true);const img=cv.toDataURL('image/png');ch.destroy();
  if(y>205){d.addPage();y=15;}
  d.addImage(img,'PNG',15,y,150,69);y+=73;
  put(t.n+' reponse(s)'+(t.mean!=null?' - moyenne '+t.mean.toFixed(2):''),9);y+=3;
 });
 Chart.defaults.color=prev;
 d.save('resultats_formulaire.pdf');
}

setInterval(async()=>{if(sec.classList.contains('hidden')||!cur||cur.closed)return;if(await sync())drawResults();},4000);
if(forms.length)cur=forms[0];
drawSel();drawEdit();
if(cur)startRelay();
})();
