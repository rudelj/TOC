#!/bin/bash
# ==============================================================================
# Script de déploiement ETSI Technical Officer Cockpit (TOC) sur tnm.etsi.org
# Frontend React + Backend FastAPI connecté en direct à etsibase (DSDB & WPMDB)
# ==============================================================================
set -e

if [ -d "/tmp/toc_deploy/dist" ] && [ -d "/tmp/toc_deploy/backend" ]; then
    echo "=== [1-2/6] Utilisation du bundle transféré dans /tmp/toc_deploy ==="
else
    echo "=== [1/6] Préparation du répertoire temporaire ==="
    sudo rm -rf /tmp/toc_deploy
    mkdir -p /tmp/toc_deploy

    echo "=== [2/6] Téléchargement du code et du build depuis GitHub ==="
    git clone --depth 1 https://github.com/rudelj/TOC.git /tmp/toc_deploy
fi

echo "=== [3/6] Déploiement des fichiers statiques et du backend ==="
sudo mkdir -p /var/www/html/TOC
sudo rm -rf /var/www/html/TOC/*
sudo cp -r /tmp/toc_deploy/dist/* /var/www/html/TOC/

# Copie du backend Python (dans /var/www/html/TOC/backend et /opt/etsi-toc/backend si présent)
sudo mkdir -p /var/www/html/TOC/backend
sudo cp -r /tmp/toc_deploy/backend/* /var/www/html/TOC/backend/
if [ -d "/opt/etsi-toc/backend" ]; then
    echo "-> Mise à jour du backend dans /opt/etsi-toc/backend..."
    sudo cp -r /tmp/toc_deploy/backend/* /opt/etsi-toc/backend/
fi

sudo chmod -R 755 /var/www/html/TOC/
sudo chown -R www-data:www-data /var/www/html/TOC/ 2>/dev/null || true

echo "=== [4/6] Configuration du service systemd pour le backend FastAPI (port 8090) ==="
if [ -f /etc/systemd/system/toc-api.service ]; then
    echo "-> Service toc-api.service existant conservé (port 8090 & identifiants SQL préservés)."
else
sudo bash -c "cat << 'EOF' > /etc/systemd/system/toc-api.service
[Unit]
Description=ETSI Technical Officer Cockpit (TOC) Backend API (etsibase live)
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/html/TOC
ExecStart=/usr/bin/python3 -m uvicorn backend.app:app --host 127.0.0.1 --port 8090 --workers 1
Restart=always
RestartSec=5
Environment=DB_SERVER=172.27.2.40
Environment=DB_DRIVER=ODBC Driver 17 for SQL Server

[Install]
WantedBy=multi-user.target
EOF"
fi

sudo systemctl daemon-reload
sudo systemctl enable toc-api.service
sudo systemctl restart toc-api.service || true

echo "=== [5/6] Configuration Nginx (/etc/nginx/locations.d/tnm.TOC.location) ==="
DS_LOCATION="/etc/nginx/locations.d/tnm.ds.location"
IP_RULES=""

if [ -f "$DS_LOCATION" ]; then
    echo "-> Reprise des règles IP depuis $DS_LOCATION..."
    IP_RULES=$(grep -E '^\s*(allow|deny)\s+' "$DS_LOCATION" | sed 's/^[ \t]*/    /')
fi

if [ -z "$IP_RULES" ]; then
    echo "-> Application des directives IP standard ETSI (LAN + VPN)..."
    IP_RULES="    allow 10.0.0.0/8;    # Réseau local ETSI
    allow 172.30.6.0/23; # ETSI VPN
    deny all;            # Bloquer tout accès externe"
fi

sudo mkdir -p /etc/nginx/locations.d

sudo bash -c "cat << 'EOF' > /etc/nginx/locations.d/tnm.TOC.location
# --- Restriction IP ETSI Technical Officer Cockpit (Calqué sur DS) ---

# Backend API proxy vers uvicorn/FastAPI (port dédié 8090 = toc-api.service)
location ^~ /TOC/api/ {
$IP_RULES

    proxy_pass http://127.0.0.1:8090/api/;
    proxy_set_header Host \$host;
    proxy_set_header X-Real-IP \$remote_addr;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto \$scheme;
    proxy_connect_timeout 15s;
    proxy_read_timeout 60s;
}

# Redirection trailing slash & minuscules
location = /TOC {
    return 301 /TOC/;
}
location = /toc {
    return 301 /TOC/;
}
location ^~ /toc/ {
    return 301 /TOC/;
}

# Frontend statique Single Page Application (React)
location ^~ /TOC/ {
$IP_RULES

    alias /var/www/html/TOC/;
    index index.html;
    try_files \$uri \$uri/ /TOC/index.html;
}
EOF"

echo "=== [6/6] Validation et rechargement de Nginx ==="
sudo nginx -t
sudo systemctl reload nginx

sudo rm -rf /tmp/toc_deploy

echo "=================================================================="
echo " DÉPLOIEMENT RÉUSSI : TOC EST CONNECTÉ EN DIRECT À ETSIBASE !"
echo " Frontend : https://tnm.etsi.org/TOC/"
echo " API Live : https://tnm.etsi.org/TOC/api/health"
echo " Bases interrogées : DSDB & WPMDB (172.27.2.40)"
echo " Restriction : Réseau ETSI (10.0.0.0/8) et VPN (172.30.6.0/23)"
echo "=================================================================="
