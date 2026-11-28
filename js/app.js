const $ = s => document.querySelector(s);
const ITEMS = [
 ["clarte","Je sais clairement quoi faire pour avancer sur mes objectifs."],
 ["charge","Je comprends ce qui pèse sur ma charge mentale."],
 ["efficacite","Je me sens capable d'agir sur mes difficultés."],
 ["decision","Je comprends ce qui influence mes décisions."],
 ["reutil","Je compte réutiliser ce que j'ai appris."]];
const DOMAINS = ["Accomplissement de soi","Self-management","Estime et identité","Project management","Intelligence relationnelle","Contribution au monde"];
const state = { rows: [] };

const db = new Promise(res => { const q = indexedDB.open("qvcj", 1);
  q.onupgradeneeded = () => q.result.createObjectStore("r", { autoIncrement: true });
  q.onsuccess = () => res(q.result); });
const dbAll = async () => { const d = await db; return new Promise(r => { const q = d.transaction("r").objectStore("r").getAll(); q.onsuccess = () => r(q.result); }); };
const dbAdd = async o => { const d = await db; d.transaction("r", "readwrite").objectStore("r").add(o); };
const dbClear = async () => { const d = await db; d.transaction("r", "readwrite").objectStore("r").clear(); };

const norm = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/gi, "").toUpperCase();
async function sha256(s) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); }

const TABS = { collecte: "Collecte", atelier: "Atelier Live", analytics: "Analytics", rapports: "Rapports", rgpd: "RGPD" };
Object.entries(TABS).forEach(([id, l]) => { const b = document.createElement("button"); b.textContent = l;
  b.onclick = () => { document.querySelectorAll(".tab").forEach(t => t.classList.add("hidden")); $("#" + id).classList.remove("hidden"); };
  $("#tabs").append(b); });
$("#theme").onclick = () => { const d = document.documentElement.classList.toggle("dark"); localStorage.theme = d ? "dark" : "light"; };

function renderForm() {
  $("#collecte").innerHTML = `
  <h2>Questionnaire</h2>
  <div id="qr"></div>
  <form id="f">
   <label><input type="checkbox" id="consent" required> J'accepte que mes réponses anonymes soient utilisées pour l'évaluation de l'atelier.</label>
   <select id="vague"><option>T0</option><option>T1</option><option>T2</option></select>
   <select id="groupe"><option>Intervention</option><option>Témoin</option></select>
   <input id="session" placeholder="Session (ex. Conflans_Vague1_Matin)" required>
   <input id="age" type="number" placeholder="Âge"><input id="genre" placeholder="Genre"><input id="niveau" placeholder="Niveau">
   <fieldset><legend>Code anonyme</legend>
    <input id="c1" maxlength="2" placeholder="2 1res lettres prénom de ta mère" required>
    <input id="c2" type="number" min="1" max="31" placeholder="Jour de naissance 01-31" required>
    <input id="c3" maxlength="2" placeholder="2 dernières lettres de ton prénom" required>
    <b id="cprev"></b></fieldset>
   ${ITEMS.map(([k, t]) => `<label>${t} <input type="range" min="1" max="10" value="5" id="i_${k}"></label>`).join("")}
   <details><summary>Auto-évaluation des 6 domaines</summary>${DOMAINS.map((d, i) => `<label>${d} <input type="range" min="1" max="10" value="5" id="d_${i}"></label>`).join("")}</details>
   <textarea id="verbatim" maxlength="200" placeholder="Ton avis (facultatif)"></textarea>
   <input id="objectif" placeholder="Premier pas sous 7 jours (ex. Fiche de révision 20 min jeudi)">
   <button>Valider</button>
  </form><div id="out"></div>`;
  const prev = () => $("#cprev").textContent = norm($("#c1").value).slice(0,2) + String($("#c2").value).padStart(2,"0") + norm($("#c3").value).slice(-2);
  ["c1","c2","c3"].forEach(i => $("#"+i).oninput = prev);
  $("#f").onsubmit = submitForm;
  fetch("/api/info").then(r => r.json()).then(i => { new QRCode($("#qr"), { text: i.url, width: 160, height: 160 }); $("#qr").append(" Scannez pour répondre : " + i.url); }).catch(() => {});
}
function readForm() { const t = Date.now(), r = { time: $("#vague").value, groupe: $("#groupe").value, session: $("#session").value,
  age: +$("#age").value, genre: $("#genre").value, niveau: $("#niveau").value, codeRaw: $("#cprev").textContent,
  verbatim: $("#verbatim").value, objectif: $("#objectif").value, ts: new Date().toISOString(), durationSec: Math.round((t - (window.t0 || t)) / 1000) };
  ITEMS.forEach(([k]) => r[k] = +$("#i_" + k).value); DOMAINS.forEach((_, i) => r["dom" + i] = +$("#d_" + i).value); return r; }

async function submitForm(e) { e.preventDefault(); const r = readForm(), out = $("#out"), code = r.codeRaw;
  let sent = false;
  try { const x = await fetch("/api/submit", { method: "POST", body: JSON.stringify(r) }); sent = x.ok; } catch {}
  if (!sent) {
    if (window.crypto && crypto.subtle) { r.codeHash = await sha256(code); delete r.codeRaw; }
    const z = LZString.compressToEncodedURIComponent(JSON.stringify(r));
    out.innerHTML = `<p>Montre ce QR à l'intervenant :</p><div id="q2"></div><small>${z.length} caractères</small>`;
    new QRCode($("#q2"), { text: z, width: 320, height: 320, correctLevel: QRCode.CorrectLevel.L });
  } else out.innerHTML = "<p>✅ Réponse enregistrée.</p>";
  out.innerHTML += `<button id="ics">📅 Rappel dans 21 jours (.ics)</button>`;
  $("#ics").onclick = () => downloadICS(code, r.objectif);
}

function downloadICS(code, objectif) { const d = new Date(Date.now() + 21 * 864e5), p = n => String(n).padStart(2, "0");
  const dt = `${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}T180000`, uid = crypto.randomUUID ? crypto.randomUUID() : Date.now();
  const url = location.origin.startsWith("http") ? location.origin + "/index.html#t2" : "";
  const ics = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//QVCJ//FR","BEGIN:VEVENT","UID:"+uid+"@qvcj","DTSTAMP:"+dt,"DTSTART:"+dt,
   "SUMMARY:QVCJ - Micro-questionnaire J+21","DESCRIPTION:Ton code : "+code+" \\nPremier pas : "+(objectif||"")+" \\n"+url,
   "BEGIN:VALARM","TRIGGER:PT0S","ACTION:DISPLAY","DESCRIPTION:QVCJ J+21","END:VALARM","END:VEVENT","END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" })); a.download = "qvcj_rappel_J21.ics"; a.click(); }

function startScan() { const s = new Html5QrcodeScanner("reader", { fps: 10, qrbox: 300 }), seen = new Set();
  s.render(async txt => { if (seen.has(txt)) return; seen.add(txt);
    const r = JSON.parse(LZString.decompressFromEncodedURIComponent(txt)); if (r.codeRaw) { r.codeHash = await sha256(r.codeRaw); delete r.codeRaw; }
    await dbAdd(r); $("#nscan").textContent = seen.size + " scannés"; render(); }); }

async function importFile(file) { let rows;
  if (/\.json$/i.test(file.name)) rows = JSON.parse(await file.text());
  else if (/\.csv$/i.test(file.name)) rows = Papa.parse(await file.text(), { header: true, dynamicTyping: true, skipEmptyLines: true }).data;
  else { const wb = XLSX.read(await file.arrayBuffer()); rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]); }
  if (rows.length && !("clarte" in rows[0])) rows = mapColumns(rows);
  for (const r of rows) await dbAdd(r); render(); }
function mapColumns(rows) { const cols = Object.keys(rows[0]), map = {};
  const guess = { clarte: /clair|agir/i, charge: /charge/i, efficacite: /capable|efficac/i, decision: /d[ée]cision/i, reutil: /r[ée]utilis/i, codeRaw: /code/i, time: /vague|moment|T0|T1/i, verbatim: /avis|commentaire/i };
  Object.entries(guess).forEach(([k, re]) => { const c = cols.find(c => re.test(c)); if (c) map[k] = c; });
  return rows.map(r => { const o = {}; Object.entries(map).forEach(([k, c]) => o[k] = r[c]); return o; }); }
async function ensureHash(rows) { for (const r of rows) if (!r.codeHash && r.codeRaw && window.crypto && crypto.subtle) r.codeHash = await sha256(norm(r.codeRaw)); return rows; }

async function render() { const rows = await ensureHash(await dbAll()); state.rows = rows;
  const keys = ITEMS.map(i => i[0]), flagged = QS.flagLowEngagement(rows, keys), clean = flagged.filter(r => !r.flags.length);
  const out = [];
  for (const [label, data] of [["Brutes", flagged], ["Nettoyées", clean]]) {
    const { pairs, retention } = QS.pair(data), res = keys.map(k => {
      const x = pairs.map(p => p[0][k]), y = pairs.map(p => p[1][k]);
      const t0 = data.filter(r => r.time === "T0").map(r => r[k]), t1 = data.filter(r => r.time === "T1").map(r => r[k]);
      return { k, desc0: t0.length > 1 && QS.describe(t0), desc1: t1.length > 1 && QS.describe(t1),
        paired: pairs.length > 2 ? [QS.pairedT(x, y), QS.wilcoxon(x, y)] : null,
        indep: t0.length > 2 && t1.length > 2 ? QS.welch(t1, t0) : null }; });
    const alpha = data.filter(r => r.time === "T0" && keys.every(k => r[k] != null)).map(r => keys.map(k => r[k]));
    out.push({ label, n: data.length, appariés: pairs.length, retention, alpha: alpha.length > 3 ? QS.cronbach(alpha) : null, res }); }
  state.analysis = out; renderAnalytics(); }
const fp = p => isNaN(p) ? "n/a" : (p < .001 ? "<0,001" : p.toFixed(3)) + (p < .05 ? " *" : "");
function renderAnalytics() { const a = state.analysis || [];
  $("#analytics").innerHTML = `<input type="file" id="file" accept=".json,.csv,.xlsx"> <button id="demo">Démo</button> <button id="scan">Scanner QR élèves</button><div id="reader"></div><span id="nscan"></span>` +
   a.map(s => `<h3>${s.label} — n=${s.n}, appariés=${s.appariés} (${(s.retention*100).toFixed(0)} %), α=${s.alpha == null ? "n/a" : s.alpha.toFixed(2)}</h3>
   <table><tr><th>Item<th>T0 moy±sd<th>T1 moy±sd<th>Δ<th>p Student<th>p Wilcoxon<th>d</tr>
   ${s.res.map(r => `<tr><td>${r.k}<td>${r.desc0 ? r.desc0.mean.toFixed(2)+"±"+r.desc0.sd.toFixed(2) : "-"}<td>${r.desc1 ? r.desc1.mean.toFixed(2)+"±"+r.desc1.sd.toFixed(2) : "-"}
   <td>${r.paired ? r.paired[0].meanDiff.toFixed(2) : "-"}<td>${r.paired ? fp(r.paired[0].p) : "-"}<td>${r.paired ? fp(r.paired[1].p) : "-"}<td>${r.paired ? r.paired[0].d.toFixed(2) : "-"}</tr>`).join("")}</table>`).join("");
  $("#file").onchange = e => importFile(e.target.files[0]);
  $("#scan").onclick = startScan;
  $("#demo").onclick = async () => { try { const r = await (await fetch("data/demo_conflans_2026.json")).json(); for (const x of r) await dbAdd(x); render(); } catch { alert("Lancez python gen_demo.py puis démarrez via le lanceur, ou importez le fichier à la main."); } }; }

function renderRgpd() { $("#rgpd").innerHTML = `<h2>Conformité</h2>
 <p id="net"></p>
 <input id="eraseCode" placeholder="Code anonyme (ex. MA14AN)"><button id="erase">Droit à l'effacement</button><br>
 <input id="pw" type="password" placeholder="Mot de passe"><button id="enc">Export chiffré</button>`;
  const ext = performance.getEntriesByType("resource").filter(e => !e.name.startsWith(location.origin) && !e.name.startsWith("file:"));
  $("#net").textContent = ext.length ? "⚠️ " + ext.length + " requête(s) externe(s)" : "✅ Zéro requête externe détectée.";
  $("#erase").onclick = async () => { const h = await sha256(norm($("#eraseCode").value)), all = await dbAll(); await dbClear();
    for (const r of all) if (r.codeHash !== h) await dbAdd(r); fetch("/api/erase?h=" + h, { method: "DELETE" }).catch(() => {}); render(); alert("Données effacées."); };
  $("#enc").onclick = async () => { const pw = $("#pw").value, salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const km = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 250000, hash: "SHA-256" }, km, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(await dbAll()))));
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([salt, iv, ct])); a.download = "qvcj_export.enc"; a.click(); }; }

function renderRapports() { $("#rapports").innerHTML = `<button id="pdf">PDF synthèse</button> <button id="md">Markdown</button>`;
  $("#pdf").onclick = () => { const { jsPDF } = window.jspdf, d = new jsPDF(); d.text("QVCJ - Synthèse", 10, 10);
    ((state.analysis && state.analysis[1] && state.analysis[1].res) || []).forEach((r, i) => d.text(`${r.k}: delta=${r.paired ? r.paired[0].meanDiff.toFixed(2) : "-"}`, 10, 25 + i * 8)); d.save("synthese.pdf"); };
  $("#md").onclick = () => { const md = "# Rapport QVCJ\n" + (state.analysis || []).map(s => `## ${s.label}\nn=${s.n}, appariés=${s.appariés}`).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([md])); a.download = "rapport.md"; a.click(); }; }

function renderAtelier() { $("#atelier").innerHTML = `<h2>Atelier Live</h2><p>Interne : ${DOMAINS.slice(0,3).join(", ")} · Externe : ${DOMAINS.slice(3).join(", ")}</p><p>Filtres : Émotions, Système, Pratique. (Carte mentale et simulateur : à venir.)</p>`; }

window.t0 = Date.now(); renderForm(); renderAtelier(); renderRapports(); renderRgpd(); render();
