# Installer QVCJ comme extension (Chrome, Edge, Brave)

Pas de fichier à lancer, pas de Python, pas de blocage Windows.

1. Téléchargez le ZIP du dépôt et **extrayez-le** (le dossier contient `manifest.json`).
2. Ouvrez `chrome://extensions` (Edge : `edge://extensions`).
3. Activez **Mode développeur** (en haut à droite).
4. Cliquez **Charger l'extension non empaquetée** et choisissez le dossier extrait.
5. Épinglez l'extension (icône puzzle), puis cliquez sur son icône : QVCJ s'ouvre dans un onglet.

## Ce qui change par rapport aux lanceurs
- Hors-ligne complet, données dans le navigateur (IndexedDB), caméra et chiffrement disponibles.
- Pas de serveur Wi-Fi local : les élèves utilisent le **Mode B** (leur téléphone affiche un QR code que l'intervenant scanne). Pour leur donner le formulaire, activez GitHub Pages (Settings > Pages > branche main, dossier root) et partagez l'adresse.

## Limites
- Le mode développeur peut être interdit sur un PC géré par un établissement. Alternative : publier l'extension sur le Chrome Web Store ou Edge Add-ons (compte développeur requis).
- Les données sont liées au navigateur et au profil : exportez-les (onglet RGPD) avant de supprimer l'extension.
- Non testé sur machine réelle : signalez toute erreur (F12 > Console).
