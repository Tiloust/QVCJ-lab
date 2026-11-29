(function(){
const FILTRES=['Émotions','Système','Pratique'];
const DIMTXT=[`Ce qui se passe en toi.`,`Comment tu agis avec le monde.`];
const EX={
0:[`Tu doutes d'être à ta place dans ta filière.`,`Les notes et classements donnent l'impression d'une seule voie possible.`,`Tu notes 3 choses qui te donnent envie de te lever le matin.`],
1:[`Tu sens la panique monter avant un contrôle.`,`Ton organisation (agenda, notifications) te submerge.`,`Tu testes 25 minutes de travail, 5 minutes de pause, ce soir.`],
2:[`Tu te compares aux autres sur les réseaux et tu te sens nul.`,`Le regard des profs ou de la famille pèse sur ta confiance.`,`Tu notes chaque soir une chose réussie.`],
3:[`Le stress de Parcoursup te paralyse.`,`Les échéances (vœux, dossiers, examens) s'empilent.`,`Tu découpes ton dossier en 3 mini-étapes avec des dates.`],
4:[`Une dispute avec un ami te bloque la tête.`,`Les règles du groupe ou de la classe t'obligent à jouer un rôle.`,`Tu envoies un message pour t'expliquer calmement.`],
5:[`Tu ressens de la colère face à une injustice et tu veux agir.`,`Tu cherches une asso ou un projet citoyen près de chez toi.`,`Tu aides un camarade 15 minutes cette semaine.`]};
const SCEN=[
{t:`Saturation Parcoursup`,items:[[`Dossier à rendre avant la date limite`,3],[`Peur de décevoir mes parents`,2],[`Je ne sais pas quoi mettre en vœux`,0],[`Je me compare aux autres de ma classe`,2],[`Je dors mal`,1],[`Mon pote me demande de l'aide pour ses vœux`,5]]},
{t:`Examens + sport/job`,items:[[`Partiels dans 10 jours`,3],[`Entraînement 3 fois par semaine`,1],[`Planning du job étudiant`,3],[`Fatigue chronique`,1],[`Je culpabilise quand je me repose`,2],[`Mon coach compte sur moi`,4]]},
{t:`Hyperconnexion et comparaison`,items:[[`4 h d'écran par jour`,1],[`Je compare ma vie à celle des influenceurs`,2],[`Je réponds à tous les groupes immédiatement`,4],[`Peur de rater quelque chose`,0],[`Je ne finis pas mes devoirs`,3],[`Je partage des contenus utiles`,5]]},
{t:`Conflit relationnel`,items:[[`Dispute avec mon meilleur ami`,4],[`Rumeurs dans le groupe`,4],[`Je n'ose pas en parler`,2],[`Je ne me concentre plus en cours`,1],[`Je veux réparer sans perdre la face`,4],[`Une médiation existe au lycée`,5]]}];
const QUIZ=[
{q:`Combien de dimensions compte le modèle QVCJ ?`,o:['2','3','6'],a:0},
{q:`Quelles sont les 2 dimensions ?`,o:['Interne et Externe','Émotions et Pratique','Passé et Futur'],a:0},
{q:`Combien de filtres ?`,o:['2','3','6'],a:1},
{q:`Quels sont les 3 filtres ?`,o:['Émotions, Système, Pratique','Interne, Externe, Pratique','Santé, École, Famille'],a:0},
{q:`Combien de domaines au total ?`,o:['3','6','9'],a:1},
{q:`L'intelligence relationnelle fait partie de la dimension...`,o:['Interne','Externe'],a:1}];
let sel={dom:0,f:0,sc:0};
const box=document.getElementById('atelier');
const DOM=DOMAINS;
function mind(){
 document.getElementById('mm').innerHTML=['Interne','Externe'].map((d,di)=>`<div style='margin:.3rem 0'><b>${d}</b> <small>${DIMTXT[di]}</small><br>${DOM.slice(di*3,di*3+3).map((n,i)=>`<button data-dom='${di*3+i}' style='${sel.dom===di*3+i?'background:#fde68a;color:#000;font-weight:bold':''}'>${n}</button>`).join(' ')}</div>`).join('')+`<div>Filtre : ${FILTRES.map((f,i)=>`<button data-f='${i}' style='${sel.f===i?'background:#bfdbfe;color:#000;font-weight:bold':''}'>${f}</button>`).join(' ')}</div><p style='font-size:1.4rem;margin:1rem 0'><b>${DOM[sel.dom]}</b> x ${FILTRES[sel.f]} : ${EX[sel.dom][sel.f]}</p>`;
}
function sim(){
 const sc=SCEN[sel.sc];
 document.getElementById('sim').innerHTML=`<select id='scsel'>${SCEN.map((s,i)=>`<option value='${i}' ${i===sel.sc?'selected':''}>${s.t}</option>`).join('')}</select><p>Trie chaque élément dans le domaine où il se situe, puis clique sur Corriger.</p>${sc.items.map((it,i)=>`<div style='margin:.3rem 0'>${it[0]} <select data-it='${i}'>${DOM.map((n,j)=>`<option value='${j}'>${n}</option>`).join('')}</select></div>`).join('')}<button id='simok'>Corriger</button><div id='simres'></div>`;
}
function simCheck(){
 const sc=SCEN[sel.sc], cnt=DOM.map(()=>0); let ok=0; const lines=[];
 sc.items.forEach((it,i)=>{const v=+document.querySelector(`[data-it='${i}']`).value;cnt[v]++;const good=v===it[1];if(good)ok++;lines.push(`${good?'OK':'A rediscuter'} : ${it[0]} (proposition : ${DOM[it[1]]})`);});
 const max=Math.max(...cnt), top=DOM.filter((n,i)=>cnt[i]===max);
 document.getElementById('simres').innerHTML=`<p><b>${ok}/${sc.items.length}</b> proches de la proposition. Levier principal à travailler : <b>${top.join(' / ')}</b> (${max} élément(s)).</p><ul>${lines.map(l=>`<li>${l}</li>`).join('')}</ul>`;
}
function quiz(){
 document.getElementById('quiz').innerHTML=QUIZ.map((q,i)=>`<div style='margin:.5rem 0'><b>${i+1}. ${q.q}</b><br>${q.o.map((o,j)=>`<label><span><input type='radio' name='q${i}' value='${j}'> ${o}</span></label>`).join('')}</div>`).join('')+`<button id='quizok'>Corriger le quiz</button><div id='quizres'></div>`;
}
function quizCheck(){
 let s=0; const l=QUIZ.map((q,i)=>{const c=document.querySelector(`input[name='q${i}']:checked`);const good=c&&+c.value===q.a;if(good)s++;return `${i+1}. ${good?'Correct':'Non'} - réponse : ${q.o[q.a]}`;});
 document.getElementById('quizres').innerHTML=`<p><b>Score : ${s}/${QUIZ.length}</b></p><ul>${l.map(x=>`<li>${x}</li>`).join('')}</ul>`;
}
box.innerHTML=`<h2>Atelier Live</h2><h3>Carte des 6 domaines</h3><div id='mm'></div><h3>Simulateur de charge mentale</h3><div id='sim'></div><h3>Quiz</h3><div id='quiz'></div>`;
mind();sim();quiz();
box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.dom!==undefined){sel.dom=+b.dataset.dom;mind();}
 else if(b.dataset.f!==undefined){sel.f=+b.dataset.f;mind();}
 else if(b.id==='simok')simCheck();
 else if(b.id==='quizok')quizCheck();});
box.addEventListener('change',e=>{if(e.target.id==='scsel'){sel.sc=+e.target.value;sim();}});
})();
