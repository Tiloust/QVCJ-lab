(function(){
const esc=s=>String(s==null?'':s).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split(String.fromCharCode(39)).join('&#39;');
const TARGETS=[['codeRaw','Code anonyme'],['time','Moment (T0/T1/T2)'],['session','Seance / vague'],['groupe','Groupe'],['clarte','Clarte pour agir'],['charge','Charge mentale'],['efficacite','Auto-efficacite'],['decision','Decisions'],['reutil','Reutilisation'],['verbatim','Commentaire libre'],['objectif','Premier pas / objectif'],['durationSec','Duree (secondes)']];
const GUESS={codeRaw:/code/i,time:/moment|vague|phase|^t[012]$/i,session:/s[eé]ance|session|classe|lyc[eé]e/i,groupe:/groupe|t[eé]moin/i,clarte:/clair|agir/i,charge:/charge/i,efficacite:/capable|efficac/i,decision:/d[eé]cision/i,reutil:/r[eé]utilis/i,verbatim:/avis|commentaire|remarque/i,objectif:/objectif|premier pas/i,durationSec:/dur[eé]e|temps/i};
const ITEMKEYS=['clarte','charge','efficacite','decision','reutil'];
const timeOf=v=>{v=String(v||'');if(/t2|j[+]?21|suivi/i.test(v))return 'T2';if(/t1|apr[eè]s|post/i.test(v))return 'T1';if(/t0|avant|pr[eé]/i.test(v))return 'T0';return v.toUpperCase();};
async function readRows(file){
 if(/[.]json$/i.test(file.name))return JSON.parse(await file.text());
 if(/[.]csv$/i.test(file.name))return Papa.parse(await file.text(),{header:true,dynamicTyping:true,skipEmptyLines:true}).data;
 const wb=XLSX.read(await file.arrayBuffer());
 return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
}
function dialog(rows){
 const cols=Object.keys(rows[0]);
 const ov=document.createElement('div');ov.className='ovl';
 ov.innerHTML=`<div class='dlg'><h3>Associer les colonnes de ton fichier</h3><p class='muted'>${rows.length} lignes. Verifie chaque correspondance (propositions automatiques).</p>
 <div class='map'>${TARGETS.map(([k,l])=>`<label>${l}<select data-t='${k}'><option value=''>(aucune)</option>${cols.map(c=>`<option value='${esc(c)}' ${GUESS[k]&&GUESS[k].test(c)?'selected':''}>${esc(c)}</option>`).join('')}</select></label>`).join('')}</div>
 <div class='row'><label>Moment si pas de colonne<select id='dt'><option>T0</option><option>T1</option><option>T2</option></select></label>
 <label>Echelle des questions<select id='dsc'><option value='10'>1 a 10 (deja bon)</option><option value='5'>1 a 5 (convertir en 1-10)</option><option value='7'>1 a 7 (convertir en 1-10)</option></select></label>
 <label>Groupe si pas de colonne<select id='dg'><option>Intervention</option><option>Témoin</option></select></label></div>
 <div class='nav'><button class='btn ghost' id='mc'>Annuler</button><button class='btn' id='mo'>Importer</button></div></div>`;
 document.body.appendChild(ov);
 ov.querySelector('#mc').onclick=()=>ov.remove();
 ov.querySelector('#mo').onclick=async()=>{
  const map={};ov.querySelectorAll('select[data-t]').forEach(s=>{if(s.value)map[s.dataset.t]=s.value;});
  if(!ITEMKEYS.some(k=>map[k])){alert('Associe au moins une question.');return;}
  if(!map.codeRaw&&!confirm('Sans colonne de code anonyme, aucun appariement ne sera possible. Continuer ?'))return;
  const sc=+ov.querySelector('#dsc').value,dt=ov.querySelector('#dt').value,dg=ov.querySelector('#dg').value;
  let n=0;
  for(const r of rows){
   const o={consent:true};
   if(map.codeRaw&&r[map.codeRaw]!=null)o.codeRaw=String(r[map.codeRaw]).trim().toUpperCase();
   o.time=map.time?timeOf(r[map.time]):dt;
   o.session=map.session?String(r[map.session]):'Import';
   o.groupe=map.groupe?(/t[eé]moin/i.test(String(r[map.groupe]))?'Témoin':'Intervention'):dg;
   ITEMKEYS.forEach(k=>{if(!map[k])return;let v=Number(r[map[k]]);if(!isFinite(v))return;if(sc!==10)v=Math.round(1+(v-1)*9/(sc-1));o[k]=Math.min(10,Math.max(1,v));});
   if(map.verbatim)o.verbatim=String(r[map.verbatim]||'');
   if(map.objectif)o.objectif=String(r[map.objectif]||'');
   if(map.durationSec&&isFinite(Number(r[map.durationSec])))o.durationSec=Number(r[map.durationSec]);
   await dbAdd(o);n++;
  }
  ov.remove();render();alert(n+' lignes importees.');
 };
}
importFile=async function(file){
 const rows=await readRows(file);
 if(!rows||!rows.length){alert('Fichier vide.');return;}
 if('clarte' in rows[0]){for(const r of rows)await dbAdd(r);render();return;}
 dialog(rows);
};

const _ra=renderAnalytics;
renderAnalytics=function(){_ra();try{t2();}catch(e){console.error(e);}};
function t2(){
 const box=document.getElementById('analytics');if(!box||!state.rows)return;
 const K=['clarte','efficacite','reutil'];
 const fl=QS.flagLowEngagement(state.rows,ITEMKEYS);
 const clean=fl.filter(r=>!r.flags.length||(r.time==='T2'&&r.flags.every(x=>x==='straight-lining')));
 const f=x=>x==null||isNaN(x)?'-':x.toFixed(2);
 const fp=p=>p==null||isNaN(p)?'n/a':(p<.001?'<0,001':p.toFixed(3))+(p<.05?' *':'');
 let rowsH='',notes='';
 for(const [a,b] of [['T0','T2'],['T1','T2']]){
  const pr=QS.pair(clean,a,b);
  notes+=`<li>${a} vers ${b} : ${pr.pairs.length} paires (${(pr.retention*100).toFixed(0)} % des ${a}).</li>`;
  K.forEach(k=>{
   const ps=pr.pairs.filter(p=>typeof p[0][k]==='number'&&typeof p[1][k]==='number');
   if(ps.length<3)return;
   const x=ps.map(p=>p[0][k]),y=ps.map(p=>p[1][k]),s=QS.pairedT(x,y),w=QS.wilcoxon(x,y);
   rowsH+=`<tr><td>${a} vers ${b}</td><td>${k}</td><td>${ps.length}</td><td>${f(QS.mean(x))}</td><td>${f(QS.mean(y))}</td><td>${f(s.meanDiff)}</td><td>${fp(s.p)}</td><td>${fp(w.p)}</td><td>${f(s.d)}</td></tr>`;
  });
 }
 const old=document.getElementById('t2box');if(old)old.remove();
 box.insertAdjacentHTML('beforeend',`<div id='t2box'><h3>Suivi a J+21 (T2)</h3><ul>${notes}</ul>`+(rowsH?`<table><tr><th>Comparaison</th><th>Item</th><th>n</th><th>Moy. depart</th><th>Moy. T2</th><th>Delta</th><th>p Student</th><th>p Wilcoxon</th><th>d</th></tr>${rowsH}</table>`:`<p class='muted'>Pas encore assez de reponses T2 appariees (3 minimum).</p>`)+`</div>`);
}
render();
})();
