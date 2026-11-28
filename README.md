# QVCJ® Lab & Field

Outil gratuit, open-source et 100 % hors-ligne pour l'initiative QVCJ® (Qualité de Vie et Conditions des Jeunes) – méristHemE.

## Utiliser (sans rien installer)
1. Cliquez sur **Code > Download ZIP**, puis décompressez.
2. **Windows** : double-clic sur `LANCER_QVCJ_WINDOWS.bat`.
3. **Mac/Linux** : double-clic sur `LANCER_QVCJ_MAC_LINUX.command` (au besoin : `chmod +x LANCER_QVCJ_MAC_LINUX.command`, ou clic droit > Ouvrir).
4. Sans Python, le fichier `index.html` s'ouvre seul (mode autonome, sans Wi-Fi élèves).

## Bibliothèques (une seule fois, par le mainteneur, avec internet)
```
cd assets/vendor
B=https://cdn.jsdelivr.net/npm
curl -LO $B/chart.js/dist/chart.umd.min.js
curl -LO $B/xlsx/dist/xlsx.full.min.js
curl -LO $B/papaparse/papaparse.min.js
curl -LO $B/jstat/dist/jstat.min.js
curl -LO $B/qrcodejs/qrcode.min.js
curl -LO $B/html5-qrcode/html5-qrcode.min.js
curl -LO $B/jspdf/dist/jspdf.umd.min.js
curl -LO $B/lz-string/libs/lz-string.min.js
```
Tailwind : générer un `tailwind.css` statique (optionnel, l'interface reste lisible sans).

## Démo
`python gen_demo.py` crée `data/demo_conflans_2026.json` (données synthétiques, aucune valeur scientifique).

## RGPD
Les codes anonymes sont hachés (SHA-256). C'est de la pseudonymisation : ajoutez un sel par session et faites valider par un DPO. Consentement parental requis pour les mineurs de moins de 15 ans.

## État
Socle : collecte A/B, .ics, import, stats (Student apparié, Wilcoxon, Welch, Mann-Whitney, Cohen d, Cronbach), RGPD. À compléter : Atelier Live, rapports PDF complets, analyse textuelle.

Licence MIT.
