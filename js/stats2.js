(function(){
const KEYS=ITEMS.map(i=>i[0]);
const FULL=Object.fromEntries(ITEMS);
const NAMES={clarte:'Clarté pour agir',charge:'Charge mentale',efficacite:'Auto-efficacité',decision:'Décisions',reutil:'Réutilisation'};
const SHORT=['Accomplissement','Self-management','Estime & identité','Gestion de projet','Relationnel','Contribution'];
const esc=s=>String(s==null?'':s).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split(String.fromCharCode(39)).join('&#39;');
const fr=(x,d)=>x==null||isNaN(x)?'–':x.toFixed(d==null?1:d).split('.').join(',');
const sg=x=>(x>0?'+':'')+fr(x,1);
const fp=p=>p==null||isNaN(p)?'n/a':(p<.001?'<0,001':fr(p,3));
const eff=d=>{d=Math.abs(d);return d<.2?'très faible':d<.5?'faible':d<.8?'moyen':'fort';};
let charts=[];

function verdict(r){
 if(!r.paired)return {txt:`Pas assez d'élèves comparés pour conclure`,cls:'na'};
 const s=r.paired[0];
 if(s.p<.05)return s.meanDiff>0?{txt:'Hausse nette',cls:'up'}:{txt:'Baisse nette',cls:'down'};
 return {txt:'Pas de différence nette',cls:'flat'};
}

function build(){
 charts.forEach(c=>c.destroy());charts=[];
 const box=document.getElementById('analytics');if(!box||!state.analysis)return;
 const old=box.querySelector('#viz');if(old)old.remove();
 const anchor=box.querySelector('#nscan');if(!anchor)return;
 const cl=state.analysis[1],raw=state.analysis[0],E=state.extra||{};
 const after=[];let n=anchor.nextSibling;while(n){after.push(n);n=n.nextSibling;}
 const wrap=document.createElement('div');wrap.id='stats2';
 anchor.insertAdjacentElement('afterend',wrap);
 const det=document.createElement('details');det.className='tech';
 det.innerHTML=`<summary>Détails techniques (tableaux de statistiques)</summary>`;
 after.forEach(x=>det.appendChild(x));
 wrap.insertAdjacentElement('afterend',det);

 const clean=QS.flagLowEngagement(state.rows,KEYS).filter(r=>!r.flags.length);
 const vals=(t,k,g)=>clean.filter(r=>r.time===t&&(!g||r.groupe===g)&&typeof r[k]==='number').map(r=>r[k]);
 const mean=(t,k)=>{const v=vals(t,k);return v.length?QS.mean(v):null;};
 let h=`<div class='drop' id='drop'>📂 Glisse ici un fichier .json, .csv ou .xlsx (ou clique). Exports Google Forms / Tally acceptés.</div>`;
 if(!cl.n){wrap.innerHTML=h+`<div class='nodata'>Aucune donnée pour l'instant. Lance une collecte depuis l'accueil, ou charge la démo avec le bouton ci-dessus.</div>`;bindDrop();return;}
 const rel=cl.alpha==null?'–':(cl.alpha>=.8?'Très bonne':cl.alpha>=.7?'Bonne':cl.alpha>=.6?'Acceptable':'Faible');
 const g0=cl.res[0]&&cl.res[0].paired?cl.res[0].paired[0].meanDiff:null;
 h+=`<div class='kpis'><div class='kpi'><b>${cl.n}</b><span>réponses utilisables (sur ${raw.n})</span></div>
 <div class='kpi'><b>${(cl.retention*100).toFixed(0)} %</b><span>des élèves retrouvés avant et après (${cl.appariés})</span></div>
 <div class='kpi'><b>${rel}</b><span>fiabilité du questionnaire${cl.alpha==null?'':' (alpha '+fr(cl.alpha,2)+')'}</span></div>
 <div class='kpi'><b>${g0==null?'–':sg(g0)}</b><span>évolution moyenne de la clarté pour agir</span></div></div>`;
 h+=`<h2>Ce qui a changé</h2><p class='sub'>Pour chaque question : la note moyenne sur 10, avant puis après l'atelier.</p><div class='legend2'><span style='color:#94a3b8'>Avant (T0)</span><span style='color:#2563eb'>Après (T1)</span></div><div class='icards'>`;
 cl.res.forEach(r=>{
  const m0=r.desc0?r.desc0.mean:null,m1=r.desc1?r.desc1.mean:null,v=verdict(r);
  h+=`<div class='icard'><div class='ihead' title='${esc(FULL[r.k])}'>${NAMES[r.k]}</div>
  <div class='ivals'><span class='v0'>${fr(m0)}</span><span class='arr'>→</span><span class='v1'>${fr(m1)}</span></div>
  <div class='bar'><i class='b0' style='width:${m0==null?0:m0*10}%'></i></div><div class='bar'><i class='b1' style='width:${m1==null?0:m1*10}%'></i></div>
  <span class='chip ${v.cls}'>${v.txt}${r.paired?' ('+sg(r.paired[0].meanDiff)+')':''}</span>
  <div><small class='muted'>${r.paired?r.paired[0].n+' élèves comparés · effet '+eff(r.paired[0].d)+' · p = '+fp(r.paired[0].p):''}</small></div></div>`;
 });
 h+=`</div><h2>Graphiques</h2><div class='chart2'><canvas id='k1'></canvas></div><div class='chart2'><canvas id='k2'></canvas></div><div class='chart2'><canvas id='k3'></canvas></div>`;
 const ga=vals('T1',KEYS[0],'Intervention').length>2,gb=vals('T1',KEYS[0],'Témoin').length>2;
 if(ga&&gb){
  h+=`<h2>Groupe intervention et groupe témoin (après l'atelier)</h2><table><tr><th>Question</th><th>Intervention</th><th>Témoin</th><th>Verdict</th></tr>`;
  KEYS.forEach(k=>{const a=vals('T1',k,'Intervention'),b=vals('T1',k,'Témoin');if(a.length>2&&b.length>2){const w=QS.welch(a,b);h+=`<tr><td>${NAMES[k]}</td><td>${fr(QS.mean(a))}</td><td>${fr(QS.mean(b))}</td><td>${w.p<.05?(QS.mean(a)>QS.mean(b)?'Intervention plus haute':'Témoin plus haut'):'Pas d\'écart net'}</td></tr>`;}});
  h+=`</table>`;
 }
 if(E.nTx||E.nOb){
  h+=`<h2>Ce que disent les élèves</h2>`;
  if(E.nTx){
   h+=`<div class='pills'>${Object.entries(E.tc||{}).map(([k,v])=>`<span class='pill'><b>${v}</b> ${esc(k)}</span>`).join('')}${Object.entries(E.th||{}).map(([k,v])=>`<span class='pill'>#${esc(k)} <b>${v}</b></span>`).join('')}</div>`;
   clean.filter(r=>r.verbatim&&String(r.verbatim).trim().length<160).slice(0,4).forEach(r=>{h+=`<div class='quote'>« ${esc(String(r.verbatim).trim())} »</div>`;});
  }
  if(E.nOb)h+=`<p><b>Premiers pas notés :</b> ${E.nOb} — ${Object.entries(E.oc||{}).map(([k,v])=>esc(k)+' : '+v).join(' · ')}</p>`;
 }
 const p2=QS.pair(clean,'T0','T2'),t2=[];
 ['clarte','efficacite','reutil'].forEach(k=>{const ps=p2.pairs.filter(p=>typeof p[0][k]==='number'&&typeof p[1][k]==='number');if(ps.length>=3){const x=ps.map(p=>p[0][k]),y=ps.map(p=>p[1][k]),s=QS.pairedT(x,y);t2.push(`<li>${NAMES[k]} : ${fr(QS.mean(x))} → ${fr(QS.mean(y))} après 21 jours (${ps.length} élèves, ${s.p<.05?'évolution nette':'pas de différence nette'})</li>`);}});
 if(t2.length)h+=`<h2>Trois semaines plus tard (J+21)</h2><ul>${t2.join('')}</ul>`;
 h+=`<p class='muted' style='margin-top:1.5rem'>Résultats exploratoires : échantillon non randomisé, auto-évaluation, tests non corrigés. Un gain n'est pas une preuve d'effet.</p>`;
 wrap.innerHTML=h;
 bindDrop();

 Chart.defaults.color=getComputedStyle(document.documentElement).getPropertyValue('--fg').trim()||'#333';
 Chart.defaults.font.size=14;
 const mk=(id,cfg)=>{const cv=document.getElementById(id);if(cv)charts.push(new Chart(cv,cfg));};
 const ds=[['T0','#94a3b8'],['T1','#2563eb'],['T2','#10b981']].map(([t,c])=>({label:t,data:KEYS.map(k=>mean(t,k)),backgroundColor:c})).filter(d=>d.data.some(x=>x!=null));
 mk('k1',{type:'bar',data:{labels:KEYS.map(k=>NAMES[k]),datasets:ds},options:{indexAxis:'y',responsive:true,maintainAspectRatio:false,scales:{x:{min:0,max:10,ticks:{stepSize:1}}},plugins:{legend:{position:'bottom'},title:{display:true,text:'Note moyenne par question (sur 10)',font:{size:16}}}}});
 const dk=DOMAINS.map((d,i)=>'dom'+i);
 if(dk.some(k=>mean('T0',k)!=null||mean('T1',k)!=null))mk('k2',{type:'radar',data:{labels:SHORT,datasets:[{label:'T0',data:dk.map(k=>mean('T0',k)),borderColor:'#94a3b8',backgroundColor:'rgba(148,163,184,.25)'},{label:'T1',data:dk.map(k=>mean('T1',k)),borderColor:'#2563eb',backgroundColor:'rgba(37,99,235,.25)'}]},options:{responsive:true,maintainAspectRatio:false,scales:{r:{min:0,max:10,ticks:{stepSize:2,backdropColor:'transparent'},pointLabels:{font:{size:13}}}},plugins:{legend:{position:'bottom'},title:{display:true,text:'Les 6 domaines QVCJ (sur 10)',font:{size:16}}}}});
 else document.getElementById('k2').parentNode.remove();
 const tt=vals('T1',KEYS[0]).length?'T1':'T0';
 const dist=KEYS.map(k=>{const v=vals(tt,k);if(!v.length)return [0,0,0];const d=QS.describe(v);return [d.low/v.length*100,d.mid/v.length*100,d.high/v.length*100];});
 mk('k3',{type:'bar',data:{labels:KEYS.map(k=>NAMES[k]),datasets:[{label:'Faibles (1-4)',data:dist.map(x=>x[0]),backgroundColor:'#f87171'},{label:'Moyennes (5-7)',data:dist.map(x=>x[1]),backgroundColor:'#fbbf24'},{label:'Élevées (8-10)',data:dist.map(x=>x[2]),backgroundColor:'#34d399'}]},options:{indexAxis:'y',responsive:true,maintainAspectRatio:false,scales:{x:{stacked:true,min:0,max:100,ticks:{callback:v=>v+' %'}},y:{stacked:true}},plugins:{legend:{position:'bottom'},title:{display:true,text:'Comment se répartissent les notes ('+tt+')',font:{size:16}}}}});
}

function bindDrop(){
 const dz=document.getElementById('drop');if(!dz)return;
 dz.onclick=()=>{const f=document.getElementById('file');if(f)f.click();};
 ['dragover','dragenter'].forEach(e=>dz.addEventListener(e,ev=>{ev.preventDefault();dz.classList.add('over');}));
 ['dragleave','drop'].forEach(e=>dz.addEventListener(e,ev=>{ev.preventDefault();dz.classList.remove('over');}));
 dz.addEventListener('drop',async ev=>{for(const f of ev.dataTransfer.files)await importFile(f);});
}

const _ra=renderAnalytics;
renderAnalytics=function(){_ra();try{build();}catch(e){console.error(e);}};
render();
})();
