function getSalt(){return localStorage.qvcjSalt||'';}
(function(){
if(!localStorage.qvcjSalt){
 const a=new Uint8Array(9);crypto.getRandomValues(a);
 localStorage.qvcjSalt=Array.from(a).map(x=>x.toString(36).padStart(2,'0')).join('').slice(0,16);
}
const _f=window.fetch.bind(window);
window.fetch=async function(u,o){
 if(u==='/api/submit'&&o&&o.method==='POST'){
  try{const b=JSON.parse(o.body);b.pin=new URLSearchParams(location.search).get('k')||'';o=Object.assign({},o,{body:JSON.stringify(b)});}catch(e){}
 }
 const r=await _f(u,o);
 if(u==='/api/info'){
  try{
   const j=await r.clone().json();
   if(j&&j.pin&&j.url){j.url=j.url.split('#')[0]+'?k='+j.pin+'#eleve';}
   return new Response(JSON.stringify(j),{status:r.status,headers:{'Content-Type':'application/json'}});
  }catch(e){}
 }
 return r;
};
const _sha=sha256;
sha256=async function(s){return _sha(getSalt()+':'+s);};
if(/^https?:/.test(location.protocol)){
 _f('/api/salt',{method:'POST',body:JSON.stringify({salt:getSalt()})}).catch(()=>{});
}
})();
