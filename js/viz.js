(function(){
const $=s=>document.querySelector(s);
const tabs=[...document.querySelectorAll('#tabs button')];
const setOn=b=>tabs.forEach(x=>x.classList.toggle('on',x===b));
tabs.forEach(b=>b.addEventListener('click',()=>setOn(b)));
if(tabs[0])tabs[0].classList.add('on');
const nav=document.getElementById('tabs');
if(nav)nav.insertAdjacentHTML('afterend',`<span class='badge'>🔒 100 % local · aucune donnée envoyée</span>`);

const KEYS=ITEMS.map(i=>i[0]);
const NAMES={clarte:'Clarté pour agir',charge:'Charge mentale',efficacite:'Auto-efficacité',decision:'Décisions',reutil:'Réutilisation'};
const css=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim();
let charts=[];

function build(){
 charts.forEach(c=>c.destroy());charts=[];
 const old=$('#viz');if(old)old.remove();
 const anchor=$('#nscan');if(!anchor||!state.analysis)return;
 const cl=state.analysis[1];
 const clean=QS.flagLowEngagement(state.rows,KEYS).filter(r=>!r.flags.length);
 const vals=(t,k)=>clean.filter(r=>r.time===t&&typeof r[k]==='number').map(r=>r[k]);
 const mean=(t,k)=>{const v=vals(t,k);return v.length?QS.mean(v):null;};
 const gain=cl.res[0]&&cl.res[0].paired?cl.res[0].paired[0].meanDiff:null;
 let html=`<div id='viz'><div class='drop' id='drop'>📂 Glisse ici un fichier .json, .csv ou .xlsx (ou clique). Exports Google Forms / Tally acceptés.</div>
 <div class='kpis'><div class='kpi'><b>${cl.n}</b><span>réponses utilisables</span></div>
 <div class='kpi'><b>${(cl.retention*100).toFixed(0)} %</b><span>appariement T0 → T1</span></div>
 <div class='kpi'><b>${cl.alpha==null?'–':cl.alpha.toFixed(2)}</b><span>alpha de Cronbach</span></div>
 <div class='kpi'><b>${gain==null?'–':(gain>0?'+':'')+gain.toFixed(2)}</b><span>gain moyen apparie (clarté)</span></div></div>`;
 if(!cl.n){html+=`<div class='nodata'>Aucune donnée pour l'instant. Scanne des élèves, laisse le Wi-Fi local collecter, ou charge la démo ci-dessous.</div></div>`;anchor.insertAdjacentHTML('afterend',html);bindDrop();return;}
 html+=`<div class='charts'><div class='chart'><canvas id='c1'></canvas></div><div class='chart'><canvas id='c2'></canvas></div><div class='chart'><canvas id='c3'></canvas></div></div></div>`;
 anchor.insertAdjacentHTML('afterend',html);
 bindDrop();
 Chart.defaults.color=css('--fg')||'#333';
 Chart.defaults.borderColor=css('--bd')||'#ddd';
 const labels=KEYS.map(k=>NAMES[k]);
 charts.push(new Chart($('#c1'),{type:'bar',data:{labels,datasets:[
  {label:'T0',data:KEYS.map(k=>mean('T0',k)),backgroundColor:'#94a3b8'},
  {label:'T1',data:KEYS.map(k=>mean('T1',k)),backgroundColor:'#2563eb'},
  {label:'T2',data:KEYS.map(k=>mean('T2',k)),backgroundColor:'#10b981'}]},
  options:{responsive:true,plugins:{title:{display:true,text:'Moyennes par item (données nettoyées)'}},scales:{y:{min:0,max:10}}}}));
 const dk=DOMAINS.map((d,i)=>'dom'+i);
 charts.push(new Chart($('#c2'),{type:'radar',data:{labels:DOMAINS,datasets:[
  {label:'T0',data:dk.map(k=>mean('T0',k)),borderColor:'#94a3b8',backgroundColor:'rgba(148,163,184,.2)'},
  {label:'T1',data:dk.map(k=>mean('T1',k)),borderColor:'#2563eb',backgroundColor:'rgba(37,99,235,.2)'}]},
  options:{plugins:{title:{display:true,text:'Les 6 domaines QVCJ'}},scales:{r:{min:0,max:10}}}}));
 const t=vals('T1',KEYS[0]).length?'T1':'T0';
 const dist=KEYS.map(k=>{const v=vals(t,k);if(!v.length)return [0,0,0];const d=QS.describe(v);return [d.low/v.length*100,d.mid/v.length*100,d.high/v.length*100];});
 charts.push(new Chart($('#c3'),{type:'bar',data:{labels,datasets:[
  {label:'Faibles (1-4)',data:dist.map(x=>x[0]),backgroundColor:'#f87171'},
  {label:'Moyennes (5-7)',data:dist.map(x=>x[1]),backgroundColor:'#fbbf24'},
  {label:'Élevées (8-10)',data:dist.map(x=>x[2]),backgroundColor:'#34d399'}]},
  options:{plugins:{title:{display:true,text:'Répartition des notes ('+t+', en %)'}},scales:{x:{stacked:true},y:{stacked:true,max:100}}}}));
}

function bindDrop(){
 const dz=$('#drop');if(!dz)return;
 dz.onclick=()=>{const f=$('#file');if(f)f.click();};
 ['dragover','dragenter'].forEach(e=>dz.addEventListener(e,ev=>{ev.preventDefault();dz.classList.add('over');}));
 ['dragleave','drop'].forEach(e=>dz.addEventListener(e,ev=>{ev.preventDefault();dz.classList.remove('over');}));
 dz.addEventListener('drop',async ev=>{for(const f of ev.dataTransfer.files)await importFile(f);});
}

const _ra=renderAnalytics;
renderAnalytics=function(){_ra();try{build();}catch(e){console.error(e);}};

const at=$('#atelier');
if(at){
 at.insertAdjacentHTML('afterbegin',`<button id='projBtn'>🖥 Mode projection</button>`);
 at.addEventListener('click',e=>{
  if(e.target.id!=='projBtn')return;
  const on=document.body.classList.toggle('proj');
  if(on&&document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{});
  else if(!on&&document.fullscreenElement)document.exitFullscreen();
  e.target.textContent=on?'↩ Quitter la projection':'🖥 Mode projection';
 });
 document.addEventListener('fullscreenchange',()=>{
  if(!document.fullscreenElement&&document.body.classList.contains('proj')){document.body.classList.remove('proj');const b=$('#projBtn');if(b)b.textContent='🖥 Mode projection';}
 });
}
render();
})();
