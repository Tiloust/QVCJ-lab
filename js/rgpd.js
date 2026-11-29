(function(){
const box=document.getElementById('rgpd');if(!box)return;
const L=String.fromCharCode(10);
const NOTICE=[
'# Notice d information - QVCJ Lab & Field',
'',
'(Modele a faire valider par votre DPO avant tout usage.)',
'',
'Responsable du traitement : meristHemE - initiative QVCJ (contact : A COMPLETER).',
'Finalite : evaluer l effet d un atelier sur la clarte pour agir, la comprehension de la charge mentale et le sentiment d auto-efficacite des jeunes.',
'Base legale : consentement. Pour les mineurs de moins de 15 ans (age du consentement numerique en France) : accord d un titulaire de l autorite parentale.',
'Donnees : age, genre, niveau (facultatifs), reponses aux questionnaires, commentaire libre, premier pas, et un code anonyme transforme en empreinte (SHA-256 avec cle secrete de projet). Aucun nom, prenom, e-mail ni identifiant d appareil.',
'Destinataires : equipe projet et comite scientifique (jeux de donnees pseudonymises) ; rapports agreges pour l etablissement et les partenaires.',
'Hebergement : les donnees restent sur l ordinateur de l intervenant. Aucun service externe, aucun transfert hors UE.',
'Duree de conservation : A CONFIRMER (12 mois recommandes), puis suppression ou anonymisation.',
'Droits : acces, rectification, effacement, limitation, opposition et retrait du consentement a tout moment, grace au code anonyme. Reclamation possible aupres de la CNIL (cnil.fr).',
'Attention : le traitement reste pseudonymise (une personne qui connait le code peut retrouver ses reponses). Ne pas ecrire de donnees sensibles dans les commentaires libres.',
'',
'## Autorisation parentale (modele)',
'',
'Je soussigne(e) ........................, parent / representant legal de ........................, autorise mon enfant a repondre au questionnaire QVCJ dans le cadre de l atelier du ..../..../........ . J ai pris connaissance de la notice ci-dessus.',
'Date et signature :'
].join(L);
box.insertAdjacentHTML('beforeend',`<div class='panel'><h3>Cle du projet (sel de hachage)</h3><p class='muted'>Cette cle rend les codes anonymes tres difficiles a retrouver par force brute. Garde-la pour toute l etude (T0, T1, T2) et sauvegarde-la : si tu la perds ou la changes, les anciens codes ne se relieront plus.</p><input id='saltv' readonly value=''><div class='row' style='margin-top:.5rem'><button id='saltcopy'>Copier</button><button id='saltset'>Definir une cle</button></div></div>
<div class='panel'><h3>Conservation et suppression</h3><label>Supprimer les reponses de plus de (jours)<input id='purgeDays' type='number' value='365' min='1'></label><div class='row' style='margin-top:.5rem'><button id='purgeOld'>Supprimer les anciennes reponses</button><button id='purgeAll'>Tout effacer sur cet ordinateur</button></div></div>
<div class='panel'><h3>Notice d information et accord parental</h3><details><summary>Voir le modele</summary><pre id='notice'></pre></details><button id='noticeDl'>Telecharger (.md)</button></div>`);
const $=s=>box.querySelector(s);
$('#saltv').value=getSalt();
$('#notice').textContent=NOTICE;
$('#saltcopy').onclick=()=>{navigator.clipboard.writeText(getSalt()).then(()=>alert('Cle copiee.'),()=>alert('Copie impossible : selectionne et copie a la main.'));};
$('#saltset').onclick=()=>{
 const s=prompt('Nouvelle cle (6 caracteres minimum). Attention : les anciens codes ne se relieront plus.',getSalt());
 if(!s||s.trim().length<6)return;
 localStorage.qvcjSalt=s.trim();$('#saltv').value=s.trim();
 if(/^https?:/.test(location.protocol))fetch('/api/salt',{method:'POST',body:JSON.stringify({salt:s.trim()})}).catch(()=>{});
 alert('Cle enregistree.');
};
$('#purgeOld').onclick=async()=>{
 const d=+$('#purgeDays').value;if(!d||d<1)return;
 if(!confirm('Supprimer les reponses de plus de '+d+' jours ?'))return;
 const cut=Date.now()-d*864e5,all=await dbAll();await dbClear();let n=0;
 for(const r of all){if(r.ts&&Date.parse(r.ts)<cut){n++;continue;}await dbAdd(r);}
 render();alert(n+' reponse(s) supprimee(s) de cet ordinateur.');
};
$('#purgeAll').onclick=async()=>{
 if(!confirm('Effacer TOUTES les reponses de cet ordinateur ? Action definitive.'))return;
 await dbClear();localStorage.qvcjSynced=0;
 try{await fetch('/api/purge',{method:'DELETE'});}catch(e){}
 render();alert('Toutes les donnees ont ete effacees.');
};
$('#noticeDl').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([NOTICE],{type:'text/markdown'}));a.download='notice_information_QVCJ.md';a.click();};
})();
