# QVCJ® Lab & Field

Outil gratuit, open-source et 100 % hors-ligne pour l'initiative QVCJ® (Qualité de Vie et Conditions des Jeunes) - méristHemE. Les données restent sur l'ordinateur de l'intervenant.

## Trois façons de l'utiliser
1. **Extension Chrome/Edge/Brave** (la plus simple) : voir `EXTENSION.md`.
2. **Lanceur** : téléchargez le ZIP, extrayez-le, puis double-cliquez sur `LANCER_QVCJ_WINDOWS.bat` ou `LANCER_QVCJ_MAC_LINUX.command`. Ils détectent le système, vérifient Python et installent une version portable sous Windows si besoin.
3. **`index.html`** : double-clic, sans serveur (pas de Wi-Fi élèves, mais QR codes et analyses fonctionnent).

Guide pas à pas : `GUIDE_INTERVENANT.md`.

## Contenu
- **Accueil** : parcours élève (questionnaire en étapes, code anonyme, premier pas, rappel .ics) et espace intervenant (QR, scan caméra, suivi).
- **Atelier Live** : carte des 6 domaines, simulateur de charge mentale, quiz, mode projection.
- **Analyses** : import glisser-déposer avec association de colonnes, nettoyage, appariement T0/T1/T2, Student, Wilcoxon, Welch, Mann-Whitney, d de Cohen, Cronbach, graphiques, verbatims.
- **Rapports** : rapport technique et synthèse (PDF/Markdown).
- **RGPD** : contrôle réseau, clé de projet, effacement par code, purge, export chiffré AES-GCM, notice d'information.

## Sécurité du serveur local
- Les réponses ne s'envoient qu'avec le PIN affiché dans la fenêtre du serveur (inclus dans le QR code).
- La lecture, l'effacement et la clé ne sont accessibles que depuis l'ordinateur de l'intervenant.
- Les codes sont hachés en SHA-256 avec une clé secrète de projet (sel).

## RGPD et limites
Le traitement est pseudonymisé, pas anonymisé. Faites valider la notice (onglet RGPD) par un DPO. Les p-values de Wilcoxon et Mann-Whitney utilisent l'approximation normale (fiable pour n d'environ 15 ou plus), sans correction pour tests multiples. Code non audité : testez avant usage réel.

Licence MIT.
