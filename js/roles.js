(function(){
const tabs=[...document.querySelectorAll('#tabs button')];
const root=document.getElementById('collecte');
function studentRole(){
 document.body.classList.add('kiosk');
 const g=document.getElementById('gate');if(g)g.remove();
 root.innerHTML=`<div class='hero'><h1>Bienvenue 👋</h1><p class='muted'>Scanne le QR code projeté par l'intervenant pour répondre au questionnaire.</p></div><div class='cards'><button class='card' id='goAtelier'><span class='ico'>🧠</span><b>Atelier Live</b><small class='muted'>Carte des 6 domaines, simulateur, quiz</small></button></div><p style='margin-top:1.5rem'><button class='btn ghost' id='goAdmin'>Espace intervenant</button></p>`;
 document.getElementById('goAtelier').onclick=()=>{if(tabs[1])tabs[1].click();};
 document.getElementById('goAdmin').onclick=()=>{sessionStorage.removeItem('qvcjAuth');location.reload();};
}
const gate=document.getElementById('gate');
if(gate){
 if(sessionStorage.qvcjAuth==='eleve'){studentRole();}
 else{
  const dlg=gate.querySelector('.dlg');
  dlg.insertAdjacentHTML('beforeend',`<p style='margin-top:1rem'><button class='btn ghost' id='gstu'>Accès élève (sans mot de passe)</button></p>`);
  document.getElementById('gstu').onclick=()=>{sessionStorage.qvcjAuth='eleve';studentRole();};
 }
}
})();
