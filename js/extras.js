(function(){
const KEYS=ITEMS.map(i=>i[0]);
const LBL=Object.fromEntries(ITEMS);
const f2=x=>x==null||isNaN(x)?'-':x.toFixed(2);
const fpp=p=>p==null||isNaN(p)?'n/a':(p<.001?'<0,001':p.toFixed(3))+(p<.05?' *':'');
const POS=/super|genial|génial|clair|utile|interessant|intéressant|merci|bien|top|aidé|cool|pratique/i;
const NEG=/rapide|trop|long|ennuy|confus|compliqu|manque|dommage|amelior|amélior|plus d|pas assez|difficile/i;
const THEMES={'Orientation':/orient|parcoursup|avenir|metier|métier|filiere|filière|voeu|vœu/i,'Santé mentale':/stress|anxi|mental|emotion|émotion|bien-etre|bien-être|fatigue|moral/i,'Pédagogie':/clair|exemple|expliqu|atelier|compris|cours|intervenant/i,'Rythme':/rapide|lent|long|temps|pause|rythme|vite/i};
const LONG=/(^|[^a-z])bac([^a-z]|$)|dipl[oô]me|r[eé]ussir|devenir|carri[eè]re|ann[eé]e|toute ma vie|plus tard|un jour/i;
const MICRO=/[0-9]+ ?(min|h)|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|ce soir|demain|fiche|appeler|[eé]crire|envoyer|ranger|lire/i;
const STOP=new Set(['dans','pour','avec','mais','plus','tres','très','cette','mon','mes','une','des','les','que','qui','est','pas','sur','aux','ont','son','ses','tout','tous','j’ai','fait','faire','comme']);
function tone(t){const p=POS.test(t),n=NEG.test(t);return p&&n?'Nuancé':n?'Piste d\'amélioration':p?'Positif':'Nuancé';}
function qw(t){const m=MICRO.test(t),l=LONG.test(t);return m&&!l?'Micro-action':l&&!m?'Faux quick win (long terme)':m?'À préciser (mixte)':'Trop flou';}
const vals=(d,g,t,k)=>d.filter(r=>(g==null||r.groupe===g)&&r.time===t&&typeof r[k]==='number').map(r=>r[k]);
const tbl=(h,rows)=>`<table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
function cleanRows(){const fl=QS.flagLowEngagement(state.rows,KEYS);return {fl,clean:fl.filter(r=>!r.flags.length)};}
function extras(){
 const box=document.getElementById('analytics');if(!box||!state.rows||!state.rows.length)return;
 const {fl,clean}=cleanRows();const cnt={};fl.forEach(r=>r.flags.forEach(f=>cnt[f]=(cnt[f]||0)+1));
 let h=`<h3>Qualité des données</h3><p>${fl.length} réponses ; écartées : ${Object.entries(cnt).map(([k,v])=>k+' = '+v).join(', ')||'aucune'}.</p>`;
 const rowsG=[];
 KEYS.forEach(k=>{const a=vals(clean,'Intervention','T1',k),b=vals(clean,'Témoin','T1',k);if(a.length>2&&b.length>2){const w=QS.welch(a,b),u=QS.mannWhitney(a,b);rowsG.push([k,f2(QS.mean(a)),f2(QS.mean(b)),fpp(w.p),fpp(u.p),f2(w.d)]);}});
 h+=`<h3>Intervention vs Témoin (T1, données nettoyées)</h3>`+(rowsG.length?tbl(['Item','Moy. interv.','Moy. témoin','p Welch','p Mann-Whitney','d'],rowsG):'<p>Données insuffisantes.</p>');
 const P=QS.pair(clean).pairs,rowsD=[];
 KEYS.forEach(k=>{const dl=g=>P.filter(p=>p[0].groupe===g).map(p=>p[1][k]-p[0][k]).filter(isFinite);const a=dl('Intervention'),b=dl('Témoin');if(a.length>2&&b.length>2){const w=QS.welch(a,b);rowsD.push([k,f2(QS.mean(a)),f2(QS.mean(b)),fpp(w.p),f2(w.d)]);}});
 h+=`<h3>Gain individuel (T1-T0) par groupe</h3>`+(rowsD.length?tbl(['Item','Gain interv.','Gain témoin','p Welch','d'],rowsD):'<p>Données insuffisantes.</p>');
 const ses=[...new Set(clean.filter(r=>r.time==='T1').map(r=>r.session).filter(Boolean))];
 if(ses.length>1){const rw=KEYS.map(k=>{const cells=ses.map(s=>{const v=clean.filter(r=>r.time==='T1'&&r.session===s&&typeof r[k]==='number').map(r=>r[k]);return v.length?f2(QS.mean(v))+' (n='+v.length+')':'-';});let p='-';if(ses.length===2){const a=clean.filter(r=>r.time==='T1'&&r.session===ses[0]).map(r=>r[k]),b=clean.filter(r=>r.time==='T1'&&r.session===ses[1]).map(r=>r[k]);if(a.length>2&&b.length>2)p=fpp(QS.welch(a,b).p);}return [k,...cells,p];});
  h+=`<h3>Comparaison par vague (fatigue, animation)</h3>`+tbl(['Item',...ses,'p Welch'],rw);}
 const tx=clean.filter(r=>r.verbatim&&String(r.verbatim).trim());
 const tc={},th={},wc={};
 tx.forEach(r=>{const t=String(r.verbatim);const o=tone(t);tc[o]=(tc[o]||0)+1;Object.entries(THEMES).forEach(([n,re])=>{if(re.test(t))th[n]=(th[n]||0)+1;});t.toLowerCase().split(/[^a-zà-ÿ]+/).filter(w=>w.length>3&&!STOP.has(w)).forEach(w=>wc[w]=(wc[w]||0)+1);});
 const top=Object.entries(wc).sort((a,b)=>b[1]-a[1]).slice(0,15);
 h+=`<h3>Verbatims (${tx.length})</h3><p>Tonalité : ${Object.entries(tc).map(([k,v])=>k+' = '+v).join(', ')||'-'}<br>Thèmes : ${Object.entries(th).map(([k,v])=>k+' = '+v).join(', ')||'-'}</p><p>Mots fréquents : ${top.map(([w,c])=>`<span style='font-size:${0.8+Math.min(c,10)*0.12}rem'>${w}</span>`).join(' ')||'-'}</p>`;
 const ob=clean.filter(r=>r.objectif&&String(r.objectif).trim()),oc={};ob.forEach(r=>{const q=qw(String(r.objectif));oc[q]=(oc[q]||0)+1;});
 h+=`<h3>Quick wins (${ob.length})</h3><p>${Object.entries(oc).map(([k,v])=>k+' = '+v).join(', ')||'Aucun objectif saisi.'}</p>`;
 state.extra={cnt,rowsG,rowsD,tc,th,oc,nTx:tx.length,nOb:ob.length};
 box.insertAdjacentHTML('beforeend',`<div id='extras'>${h}</div>`);
}
const _ra=renderAnalytics;
renderAnalytics=function(){_ra();try{extras();}catch(e){console.error(e);}};
function chartImg(){const c=document.createElement('canvas');c.width=900;c.height=420;const res=(state.analysis&&state.analysis[1]&&state.analysis[1].res)||[];
 const ch=new Chart(c.getContext('2d'),{type:'bar',data:{labels:KEYS,datasets:[{label:'T0',data:res.map(r=>r.desc0?r.desc0.mean:null),backgroundColor:'#94a3b8'},{label:'T1',data:res.map(r=>r.desc1?r.desc1.mean:null),backgroundColor:'#2563eb'}]},options:{animation:false,responsive:false,scales:{y:{min:0,max:10}}},plugins:[{id:'bg',beforeDraw(x){const t=x.ctx;t.save();t.fillStyle='#fff';t.fillRect(0,0,x.width,x.height);t.restore();}}]});
 const u=c.toDataURL('image/png');ch.destroy();return u;}
function line(r){if(!r.paired)return `${LBL[r.k]} : analyse appariée non calculable (trop peu de paires).`;const s=r.paired[0],w=r.paired[1];return `${LBL[r.k]} : T0 = ${f2(r.desc0&&r.desc0.mean)}, T1 = ${f2(r.desc1&&r.desc1.mean)}, gain apparié = ${f2(s.meanDiff)} (Student p = ${fpp(s.p)}, Wilcoxon p = ${fpp(w.p)}, d = ${f2(s.d)}).`;}
function sections(kind){
 const A=state.analysis;if(!A||!A.length)return null;const raw=A[0],cl=A[1],E=state.extra||{},R=k=>cl.res.find(r=>r.k===k);
 const ses=[...new Set(state.rows.map(r=>r.session).filter(Boolean))];
 const ctx=`Sessions : ${ses.join(', ')||'non précisé'}. ${raw.n} réponses brutes, ${cl.n} après nettoyage.`;
 const qual=`Taux d'appariement T0-T1 : ${(cl.retention*100).toFixed(0)} % (${cl.appariés} paires, données nettoyées) ; ${(raw.retention*100).toFixed(0)} % sur données brutes. Réponses écartées : ${Object.entries(E.cnt||{}).map(([k,v])=>k+' = '+v).join(', ')||'aucune'}. Alpha de Cronbach (T0, 5 items) : ${cl.alpha==null?'non calculable':f2(cl.alpha)}.`;
 const lim=`Echantillon de convenance, sans randomisation ; groupe témoin éventuellement non équivalent. Auto-déclaratif : biais de désirabilité possible. Attrition entre T0 et T1/T2. Tests de rangs : approximation normale. Plusieurs tests : risque de faux positifs (pas de correction appliquée). Une corrélation ou un gain ne prouve pas un effet causal. Recommandations : conserver un groupe témoin, relancer T2 à J+21, améliorer le taux d'appariement.`;
 if(kind==='exec')return {title:'Synthèse exécutive - QVCJ',secs:[['Contexte',ctx],['Ce que montrent les données',cl.res.map(line).join('\n')],['Participation',qual],['Retours des élèves',`Tonalité : ${Object.entries(E.tc||{}).map(([k,v])=>k+' = '+v).join(', ')||'-'}. Thèmes : ${Object.entries(E.th||{}).map(([k,v])=>k+' = '+v).join(', ')||'-'}.`],['Lecture prudente',lim]]};
 return {title:'Rapport technique d\'évaluation - QVCJ',secs:[['1. Contexte et métadonnées de session',ctx],['2. Qualité des données et appariement',qual],['3. Evolution de la clarté pour agir',line(R('clarte'))],['4. Compréhension de la charge mentale',line(R('charge'))],['5. Maîtrise du modèle QVCJ et autres items',['efficacite','decision','reutil'].map(k=>line(R(k))).join('\n')],['6. Verbatims et quick wins',`${E.nTx||0} verbatims. Tonalité : ${Object.entries(E.tc||{}).map(([k,v])=>k+' = '+v).join(', ')||'-'}. Thèmes : ${Object.entries(E.th||{}).map(([k,v])=>k+' = '+v).join(', ')||'-'}. Quick wins (${E.nOb||0}) : ${Object.entries(E.oc||{}).map(([k,v])=>k+' = '+v).join(', ')||'-'}.`],['7. Limites méthodologiques et recommandations',lim]]};}
function clean_(t){return t.replace(/Δ/g,'Delta').replace(/α/g,'alpha').replace(/œ/g,'oe').replace(/[‘’]/g,"'");}
function pdf(kind){const S=sections(kind);if(!S){alert('Importez ou collectez des données d\'abord.');return;}
 const {jsPDF}=window.jspdf,d=new jsPDF();let y=15;
 const put=(t,sz,b)=>{d.setFontSize(sz);d.setFont('helvetica',b?'bold':'normal');d.splitTextToSize(clean_(t),180).forEach(l=>{if(y>282){d.addPage();y=15;}d.text(l,15,y);y+=sz*0.5+1.5;});};
 put(S.title,16,true);y+=3;
 S.secs.forEach(([h,t],i)=>{put(h,12,true);put(t,10,false);y+=3;if(i===(kind==='exec'?1:2)){if(y>190){d.addPage();y=15;}d.addImage(chartImg(),'PNG',15,y,180,84);y+=90;}});
 d.save(kind==='exec'?'synthese_executive.pdf':'rapport_technique.pdf');}
function md(kind){const S=sections(kind);if(!S){alert('Pas de données.');return;}
 const t='# '+S.title+'\n\n'+S.secs.map(([h,x])=>'## '+h+'\n\n'+x+'\n').join('\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/markdown'}));a.download=kind==='exec'?'synthese_executive.md':'rapport_technique.md';a.click();}
const rp=document.getElementById('rapports');
rp.innerHTML=`<h2>Rapports</h2><p>Les rapports utilisent les données nettoyées et présentent les résultats sans embellissement. Le Markdown s'ouvre dans Word.</p><div style='display:flex;gap:.5rem;flex-wrap:wrap'><button id='r1'>Rapport technique (PDF)</button><button id='r2'>Synthèse exécutive (PDF)</button><button id='r3'>Rapport technique (.md)</button><button id='r4'>Synthèse (.md)</button></div>`;
rp.addEventListener('click',e=>{const id=e.target.id;if(id==='r1')pdf('tech');else if(id==='r2')pdf('exec');else if(id==='r3')md('tech');else if(id==='r4')md('exec');});
render();
})();
