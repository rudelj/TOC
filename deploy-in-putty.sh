#!/bin/bash
# ==============================================================================
# Script de déploiement ETSI Technical Officer Cockpit (TOC) sur tnm.etsi.org
# Déploiement vers https://tnm.etsi.org/TOC/ avec restriction IP (Réseau ETSI + VPN)
# ==============================================================================
set -e

echo "=== [1/5] Préparation du répertoire temporaire ==="
sudo rm -rf /tmp/toc_deploy
mkdir -p /tmp/toc_deploy

echo "=== [2/5] Téléchargement de la dernière version TOC depuis GitHub ==="
git clone --depth 1 https://github.com/rudelj/TOC.git /tmp/toc_deploy

echo "=== [3/5] Déploiement des fichiers statiques vers /var/www/html/TOC ==="
sudo mkdir -p /var/www/html/TOC
sudo rm -rf /var/www/html/TOC/*
sudo cp -r /tmp/toc_deploy/dist/* /var/www/html/TOC/
sudo chmod -R 755 /var/www/html/TOC/
sudo chown -R www-data:www-data /var/www/html/TOC/ 2>/dev/null || true

echo "=== [4/5] Configuration Nginx (/etc/nginx/locations.d/tnm.TOC.location) ==="
# Récupération automatique des règles IP configurées pour DS (/etc/nginx/locations.d/tnm.ds.location)
DS_LOCATION="/etc/nginx/locations.d/tnm.ds.location"
IP_RULES=""

if [ -f "$DS_LOCATION" ]; then
    echo "-> Reprise des règles IP depuis $DS_LOCATION..."
    IP_RULES=$(grep -E '^\s*(allow|deny)\s+' "$DS_LOCATION" | sed 's/^[ \t]*/    /')
fi

# Fallback si tnm.ds.location n'est pas trouvé ou vide
if [ -z "$IP_RULES" ]; then
    echo "-> Utilisation des directives IP standards ETSI (LAN 10.0.0.0/8 + VPN 172.30.6.0/23)..."
    IP_RULES="    allow 10.0.0.0/8;    # ETSI Local LAN
    allow 172.30.6.0/23; # ETSI VPN
    deny all;            # Bloquer tout le reste"
fi

sudo mkdir -p /etc/nginx/locations.d

sudo bash -c "cat << 'EOF' > /etc/nginx/locations.d/tnm.TOC.location
# --- Restriction IP ETSI Technical Officer Cockpit (Calqué sur DS) ---
location ^~ /TOC {
$IP_RULES

    alias /var/www/html/TOC;
    index index.html;
    try_files \$uri \$uri/ /TOC/index.html;
}

# Redirection insensible à la casse si /toc est tapé en minuscules
location ^~ /toc {
    return 301 /TOC/;
}
EOF"

echo "=== [5/5] Validation et rechargement de Nginx ==="
sudo nginx -t
sudo systemctl reload nginx

sudo rm -rf /tmp/toc_deploy

echo "=================================================================="
echo " SUCCESS: TOC est déployé et opérationnel !"
echo " URL: https://tnm.etsi.org/TOC/"
echo " Accès restreint: Réseau ETSI (10.0.0.0/8) et VPN (172.30.6.0/23)"
echo "=================================================================="
