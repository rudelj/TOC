# ETSI Technical Officer Cockpit - TC / ISG / SDG Monitoring Application

Application développée spécifiquement pour les **Technical Officers (TO)** de l'ETSI afin de piloter et superviser l'activité des comités techniques (**TC**), groupes de spécification industrielle (**ISG**) et groupes de développement logiciel (**SDG**).

---

## 🎯 Fonctionnalités et Indicateurs Implémentés

L'application propose une vision complète filtrable par **Comité** (TC CYBER, ISG F5G, SDG OpenCAPIF ou vue consolidée), par **Année** (2024, 2025, 2026) et par **Mois** (ou vue annuelle consolidée) :

### 1. 📅 Meetings (Réunions)
* **Types de réunions** : Répartition Plénière (PL) vs Sessions Ad-hoc.
* **Format de participation** : Face-à-face (F2F), Virtuel / Distanciel (Remote), ou Hybride.
* **Niveau d'instance** : Comité complet (TC) vs Groupes de travail (WG).
* **Participation & Mobilisation** : Nombre total de participants effectifs, nombre de délégués inscrits et **Ratio de participation / Turnout** (`Participants / Délégués`).
* **Contributions nettes soumises** : Volume de contributions réelles soumises avec **filtrage automatique des contributions révisées et retirées**.
* **Contributions traitées** : Suivi des contributions résolues en séance et ratio d'avancement.

### 2. 👥 Members (Organisations Membres & Churn)
* **Dynamique des membres** : Nouveaux membres entrants et membres démissionnaires / sortants (alertes de churn).
* **Participation aux réunions** : Présence et implication par organisation.
* **Top 5 des contributeurs** : Classement des 5 membres les plus actifs avec part relative (`%`) et volume de contributions.
* **Roster complet** : Registre filtrable et triable de tous les membres participants.

### 3. 📄 Contributions (Documents & Décisions)
* **Répartition par statut** : Adopté (*Approved*), Noté (*Noted*), Révisé (*Revised*), Retiré (*Withdrawn*), Reporté (*Postponed*), Rejeté (*Rejected*).
* **Taux d'approbation** : Pourcentage de consensus atteint.
* **Répartition par type** : Propositions de nouveaux Work Items (*nWI*), Projets de normes (*draft WI*), Documents de discussion / études, *Liaison Statements* (*LS*), Autres.
* **Volume par membre** : Suivi du nombre de documents déposés par organisation.

### 4. 📌 Work Items (Livrables & Risques Rapporteurs)
* **Suivi du pipeline** : Nombre de Work Items actifs, nouveaux (*nWI* créés sur la période), arrêtés (*stopped/halted*).
* **Publications officielles** : Nombre de normes publiées par type de livrable ETSI (**EN, TS, TR, GS, GR, EG**).
* **Retard moyen sur jalons (*Milestone average delay*)** : Calcul automatique de l'écart moyen en jours entre la date cible (*Target Date*) et la date réelle (*Achieved Date*) sur l'ensemble du cycle de vie.
* **Alerte critique - WI sans rapporteur** : Identification immédiate des travaux orphelins sans éditeur désigné (risque de blocage).
* **Matrice de surcharge rapporteur** : Détection des rapporteurs pilotant 2 ou plusieurs livrables simultanément (risque d'engorgement éditorial).

### 5. 🏛️ Officials (Gouvernance & Mandats)
* **Suivi des mandats** : Président (*Chair*), Vice-Présidents (*Vice-Chairs*), Présidents de groupes de travail (*WG Chairs*), Responsables de SDG (*SDG Leads*), Secrétaire.
* **Anticipation des appels à candidatures** :
  * Alerte rouge : Mandat expiré ou échéance à moins de 90 jours (Bouton d'action directe pour lancer l'appel à candidatures).
  * Alerte orange : Échéance entre 3 et 6 mois (préparation du renouvellement).

### 6. 🌐 External Relations (Liaison Statements)
* **Flux bidirectionnel** : Nombre de Liaisons entrantes (*LS IN*) et sortantes (*LS OUT*).
* **Organismes partenaires** : Répartition par partenaire de normalisation (3GPP, ITU-T, IEEE, CEN/CENELEC, ISO/IEC, etc.).
* **Statut de traitement** : Suivi des réponses et clôtures de liaisons.

### 7. 💾 Data Management & Export
* **Import personnalisé** : Possibilité d'importer des fichiers JSON ou des extractions brutes issues du Portail ETSI / DSDB.
* **Export Dossier** : Export en un clic d'un rapport exécutif complet au format JSON/Data prêt pour les revues de direction ou les bilans annuels.
* **Réinitialisation** : Retour instantané aux jeux de données de démonstration réalistes (TC CYBER, ISG F5G, SDG OpenCAPIF).

---

## 🚀 Démarrage Rapide

Le projet est entièrement prêt et compilé dans `C:\Users\rudel\.gemini\antigravity\scratch\etsi-to-monitor`.

Pour le lancer en mode développement avec rechargement à chaud :

```bash
cd C:\Users\rudel\.gemini\antigravity\scratch\etsi-to-monitor
npm run dev
```

L'application sera accessible sur [http://localhost:3000](http://localhost:3000).

Pour reconstruire la version de production :
```bash
npm run build
```
