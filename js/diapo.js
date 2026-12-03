(function(){
const KEYS=ITEMS.map(i=>i[0]);
const NAMES={clarte:'Clarté pour agir',charge:'Charge mentale',efficacite:'Auto-efficacité',decision:'Décisions',reutil:'Réutilisation'};
const f=x=>x==null||isNaN(x)?'-':x.toFixed(2);
const fp=p=>p==null||isNaN(p)?'n/a':(p<.001?'<0,001':p.toFixed(3))+(p<.05?' *':'');
const sg=x=>(x>0?'+':'')+f(x);
const cl_=t=>t.split('→').join('->').split('Δ').join('Delta').split('α').join('alpha').split('’').join(String.fromCharCode(39)).split('‘').join(String.fromCharCode(39)).split('œ').join('oe').split('●').join('-');
let S=[],idx=0,chart=null;

function build(){
 const A=state.analysis,raw=A[0],cl=A[1],E=state.extra||{};
 const clean=QS.flagLowEngagement(state.rows,KEYS).filter(r=>!r.flags.length);
 const vals=(t,k,g)=>clean.filter(r=>r.time===t&&(!g||r.groupe===g)&&typeof r[k]==='number').map(r=>r[k]);
 const mean=(t,k)=>{const v=vals(t,k);return v.length?QS.mean(v):null;};
 const sess=[...new Set(state.rows.map(r=>r.session).filter(Boolean))];
 const out=[];
 out.push({t:`QVCJ - Bilan de l'atelier`,b:[`Séance(s) : ${sess.join(', ')||'non précisé'}`,`Qualité de Vie et Conditions des Jeunes`,`Résultats exploratoires : à lire avec prudence`]});
 out.push({t:'Participation',b:[`${cl.n} réponses utilisables sur ${raw.n}`,`Appariement T0 → T1 : ${(cl.retention*100).toFixed(0)} % (${cl.appariés} paires)`,`Cohérence interne (alpha de Cronbach) : ${cl.alpha==null?'non calculable':f(cl.alpha)}`]});
 const ds=[['T0','#94a3b8'],['T1','#2563eb'],['T2','#10b981']].map(([t,c])=>({label:t,data:KEYS.map(k=>mean(t,k)),backgroundColor:c})).filter(d=>d.data.some(x=>x!=null));
 out.push({t:'Moyennes par question (sur 10)',b:KEYS.map(k=>`${NAMES[k]} : ${['T0','T1','T2'].map(t=>mean(t,k)==null?null:t+' '+f(mean(t,k))).filter(Boolean).join('  →  ')}`),c:{type:'bar',data:{labels:KEYS.map(k=>NAMES[k]),datasets:ds},options:{scales:{y:{min:0,max:10}}}}});
 const gains=cl.res.map(r=>r.paired?`${NAMES[r.k]} : gain individuel ${sg(r.paired[0].meanDiff)} (p ${fp(r.paired[0].p)}, d ${f(r.paired[0].d)})`:null).filter(Boolean);
 if(gains.length)out.push({t:'Gain individuel T0 → T1',b:gains.concat([`p < 0,05 marqué d'une étoile. Un gain n'est pas une preuve d'effet.`])});
 const dist=t=>{const v=vals(t,'clarte');if(!v.length)return null;const d=QS.describe(v);return [d.low/v.length*100,d.mid/v.length*100,d.high/v.length*100];};
 const d0=dist('T0'),d1=dist('T1');
 if(d0||d1)out.push({t:'Clarté pour agir : répartition des notes',b:[d0?`T0 : ${d0.map(x=>x.toFixed(0)).join(' % / ')} % (faibles / moyennes / élevées)`:'T0 : pas de données',d1?`T1 : ${d1.map(x=>x.toFixed(0)).join(' % / ')} %`:'T1 : pas de données'],c:{type:'bar',data:{labels:['Faibles (1-4)','Moyennes (5-7)','Élevées (8-10)'],datasets:[{label:'T0',data:d0||[0,0,0],backgroundColor:'#94a3b8'},{label:'T1',data:d1||[0,0,0],backgroundColor:'#2563eb'}]},options:{scales:{y:{min:0,max:100}}}}});
 const dk=DOMAINS.map((d,i)=>'dom'+i);
 if(dk.some(k=>mean('T0',k)!=null||mean('T1',k)!=null))out.push({t:'Les 6 domaines QVCJ',b:DOMAINS.map((d,i)=>`${d} : ${mean('T0',dk[i])==null?'-':f(mean('T0',dk[i]))} → ${mean('T1',dk[i])==null?'-':f(mean('T1',dk[i]))}`),c:{type:'radar',data:{labels:DOMAINS,datasets:[{label:'T0',data:dk.map(k=>mean('T0',k)),borderColor:'#94a3b8',backgroundColor:'rgba(148,163,184,.2)'},{label:'T1',data:dk.map(k=>mean('T1',k)),borderColor:'#2563eb',backgroundColor:'rgba(37,99,235,.2)'}]},options:{scales:{r:{min:0,max:10}}}}});
 const gb=[];
 KEYS.forEach(k=>{const a=vals('T1',k,'Intervention'),b=vals('T1',k,'Témoin');if(a.length>2&&b.length>2){const w=QS.welch(a,b);gb.push(`${NAMES[k]} : intervention ${f(QS.mean(a))} vs témoin ${f(QS.mean(b))} (p ${fp(w.p)}, d ${f(w.d)})`);}});
 if(gb.length)out.push({t:'Intervention contre groupe témoin (T1)',b:gb});
 if(E.nTx)out.push({t:'Ce que disent les élèves',b:[`${E.nTx} commentaires`,`Tonalité : ${Object.entries(E.tc||{}).map(([k,v])=>k+' '+v).join(', ')||'-'}`,`Thèmes : ${Object.entries(E.th||{}).map(([k,v])=>k+' '+v).join(', ')||'-'}`].concat(clean.filter(r=>r.verbatim&&String(r.verbatim).trim().length<140).slice(0,3).map(r=>'« '+String(r.verbatim).trim()+' »'))});
 if(E.nOb)out.push({t:'Premiers pas sous 7 jours',b:[`${E.nOb} actions notées`,Object.entries(E.oc||{}).map(([k,v])=>k+' : '+v).join('  |  ')].concat(clean.filter(r=>r.objectif&&String(r.objectif).trim()).slice(0,3).map(r=>'Ex : '+String(r.objectif).trim()))});
 const p2=QS.pair(clean,'T0','T2'),t2b=[];
 ['clarte','efficacite','reutil'].forEach(k=>{const ps=p2.pairs.filter(p=>typeof p[0][k]==='number'&&typeof p[1][k]==='number');if(ps.length>=3){const x=ps.map(p=>p[0][k]),y=ps.map(p=>p[1][k]),s=QS.pairedT(x,y);t2b.push(`${NAMES[k]} : T0 ${f(QS.mean(x))} → J+21 ${f(QS.mean(y))} (n=${ps.length}, p ${fp(s.p)})`);}});
 if(t2b.length)out.push({t:'Suivi à J+21',b:t2b});
 out.push({t:'Limites et suite',b:[`Échantillon de convenance, sans randomisation`,`Auto-évaluation : biais de désirabilité possible`,`Plusieurs tests sans correction : risque de faux positifs`,`Un gain n'est pas un effet causal prouvé`,`Suite : garder un groupe témoin, relancer à J+21, améliorer l'appariement`]});
 return out;
}

function show(i){
 idx=Math.max(0,Math.min(S.length-1,i));
 const s=S[idx],el=document.getElementById('dia');
 el.querySelector('#dtitle').textContent=s.t;
 el.querySelector('#dbul').innerHTML=s.b.map(x=>`<li>${String(x).split('&').join('&amp;').split('<').join('&lt;')}</li>`).join('');
 el.querySelector('#dn').textContent=(idx+1)+' / '+S.length;
 if(chart){chart.destroy();chart=null;}
 const cv=el.querySelector('#dcv'),box=el.querySelector('.dia-chart');
 box.style.display=s.c?'block':'none';
 if(s.c){
  Chart.defaults.color=getComputedStyle(document.documentElement).getPropertyValue('--fg').trim()||'#333';
  const cfg=JSON.parse(JSON.stringify(s.c));
  cfg.options=Object.assign({maintainAspectRatio:false},cfg.options);
  chart=new Chart(cv,cfg);
 }
}
function onKey(e){
 if(e.key==='ArrowRight'||e.key===' ')show(idx+1);
 else if(e.key==='ArrowLeft')show(idx-1);
 else if(e.key==='Escape')close();
}
function close(){
 const el=document.getElementById('dia');if(el)el.remove();
 if(chart){chart.destroy();chart=null;}
 document.removeEventListener('keydown',onKey);
 if(document.fullscreenElement)document.exitFullscreen();
}
function pdf(){
 const {jsPDF}=window.jspdf,d=new jsPDF({orientation:'landscape'});
 const prev=Chart.defaults.color;Chart.defaults.color='#111';
 S.forEach((s,i)=>{
  if(i>0)d.addPage();
  d.setFont('helvetica','bold');d.setFontSize(20);d.text(cl_(s.t),15,22);
  d.setFont('helvetica','normal');d.setFontSize(12);
  let y=36;
  s.b.forEach(x=>{d.splitTextToSize('- '+cl_(String(x)),s.c?125:260).forEach(l=>{if(y<200){d.text(l,15,y);y+=6.5;}});y+=1.5;});
  if(s.c){
   const cv=document.createElement('canvas');cv.width=800;cv.height=420;
   const cfg=JSON.parse(JSON.stringify(s.c));
   cfg.options=Object.assign({},cfg.options,{animation:false,responsive:false});
   cfg.plugins=[{id:'bg',beforeDraw(x){const c=x.ctx;c.save();c.fillStyle='#fff';c.fillRect(0,0,x.width,x.height);c.restore();}}];
   const ch=new Chart(cv,cfg);const img=cv.toDataURL('image/png');ch.destroy();
   d.addImage(img,'PNG',150,35,135,71);
  }
 });
 Chart.defaults.color=prev;
 d.save('diaporama_QVCJ.pdf');
}
window.openDiapo=function(){
 if(!state.analysis||!state.rows||!state.rows.length){alert(`Aucune donnée : lance une collecte, ou charge la démo dans l'onglet Analyses.`);return;}
 S=build();idx=0;
 const el=document.createElement('div');el.id='dia';
 el.innerHTML=`<div class='dia-top'><b id='dtitle'></b><span><button id='dpdf'>PDF</button> <button id='dfs'>Plein écran</button> <button id='dx'>✕</button></span></div><div class='dia-body'><ul id='dbul'></ul><div class='dia-chart'><canvas id='dcv'></canvas></div></div><div class='dia-nav'><button id='dprev'>←</button><span id='dn'></span><button id='dnext'>→</button></div>`;
 document.body.appendChild(el);
 el.querySelector('#dprev').onclick=()=>show(idx-1);
 el.querySelector('#dnext').onclick=()=>show(idx+1);
 el.querySelector('#dx').onclick=close;
 el.querySelector('#dpdf').onclick=pdf;
 el.querySelector('#dfs').onclick=()=>{if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{});};
 document.addEventListener('keydown',onKey);
 show(0);
};
})();
