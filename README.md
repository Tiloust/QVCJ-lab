# QVCJ® Lab & Field

Outil gratuit, open-source et 100 % hors-ligne pour l'initiative QVCJ® (Qualité de Vie et Conditions des Jeunes) - méristHemE.

## Utiliser (sans rien installer)
1. Sur la page GitHub : **Code > Download ZIP**, puis décompressez.
2. **Windows** : double-clic sur `LANCER_QVCJ_WINDOWS.bat`.
3. **Mac/Linux** : double-clic sur `LANCER_QVCJ_MAC_LINUX.command` (sinon : clic droit > Ouvrir, ou `chmod +x LANCER_QVCJ_MAC_LINUX.command`).
4. Sans Python, `index.html` s'ouvre seul (mode autonome : pas de Wi-Fi élèves, mais le mode QR code caméra marche).

Les librairies (`assets/vendor/`) et la démo (`data/demo_conflans_2026.json`) sont ajoutées automatiquement par une GitHub Action (onglet **Actions** > "Telecharger les librairies" > **Run workflow**). Une fois le ZIP téléchargé, tout fonctionne hors-ligne.

## Les onglets
- **Collecte** : questionnaire T0/T1/T2, code anonyme haché, QR code, rappel .ics J+21.
- **Atelier Live** : carte des 6 domaines, simulateur de charge mentale (4 scénarios), quiz corrigé.
- **Analytics** : import JSON/CSV/Excel, nettoyage, appariement, tests (Student apparié, Wilcoxon, Welch, Mann-Whitney, d de Cohen), Cronbach, groupes, vagues, verbatims, quick wins.
- **Rapports** : rapport technique et synthèse (PDF ou Markdown).
- **RGPD** : contrôle réseau, droit à l'effacement, export chiffré AES-GCM.

## RGPD (important)
Les codes sont hachés (SHA-256) : c'est de la pseudonymisation, pas une anonymisation. Faites valider par un DPO, informez les familles, et obtenez l'accord des responsables légaux pour les moins de 15 ans. Le fichier `data/responses.jsonl` est ignoré par git : ne le publiez jamais.

## Limites connues
Les p-values de Wilcoxon et Mann-Whitney utilisent l'approximation normale (fiable pour n d'environ 15 ou plus). Le mappage de colonnes pour les exports Google Forms/Tally est automatique mais simple : vérifiez le résultat. Code non audité : testez avant usage réel.

Licence MIT.
