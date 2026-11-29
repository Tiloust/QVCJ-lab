#!/bin/bash
cd "$(dirname "$0")"
OS="$(uname -s)"
echo
echo "=== QVCJ Lab & Field : verification de l'installation ==="
echo "Systeme detecte : $OS ($(uname -m))"

PY=""
TRY=1
if [ "$OS" = "Darwin" ]; then
  if ! xcode-select -p >/dev/null 2>&1 && [ ! -x /usr/local/bin/python3 ] && [ ! -x /opt/homebrew/bin/python3 ]; then
    TRY=0
  fi
fi
if [ "$TRY" = "1" ]; then
  for c in python3 python; do
    if command -v "$c" >/dev/null 2>&1 && "$c" -c "import sys; sys.exit(0 if sys.version_info >= (3,6) else 1)" >/dev/null 2>&1; then
      PY="$c"; break
    fi
  done
fi

if [ -z "$PY" ]; then
  echo "[!] Python 3 introuvable."
  if [ "$OS" = "Darwin" ]; then
    echo "    Une fenetre macOS va proposer d'installer les outils developpeur (Python inclus)."
    echo "    Cliquez sur Installer (mot de passe de session demande), puis relancez ce fichier."
    xcode-select --install >/dev/null 2>&1
  else
    echo "    Linux : installez python3 avec votre gestionnaire (ex : sudo apt install python3)."
  fi
  echo "    En attendant : ouverture en mode autonome (pas de Wi-Fi eleves)."
  (open index.html 2>/dev/null || xdg-open index.html 2>/dev/null)
  read -p "Appuyez sur Entree pour fermer..." _
  exit 0
fi

echo "[OK] Python pret : $($PY --version)"
echo
echo "Serveur local en marche. FERMEZ CETTE FENETRE (ou Ctrl+C) POUR ARRETER."
(sleep 1; (open http://localhost:8080 2>/dev/null || xdg-open http://localhost:8080 2>/dev/null)) &
"$PY" server.py
