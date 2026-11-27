# ETSI Technical Officer Cockpit (TOC) - TC / ISG / SDG Monitoring Application

A dedicated monitoring cockpit designed for **ETSI Technical Officers (TOs)** to supervise and monitor Technical Committees (**TC**), Industry Specification Groups (**ISG**), and Software Development Groups (**SDG**).

---

## 🎯 Implemented Features & Key Indicators

The application provides end-to-end operational visibility filterable by **Committee** (TC CYBER, ISG F5G, SDG OpenCAPIF, or Consolidated View), by **Year** (2024, 2025, 2026), and by **Month** (or Full Year view):

### 1. 📅 Meetings
* **Meeting Classification**: Plenary (PL) vs Ad-hoc sessions.
* **Attendance Format**: In-Person (F2F), Virtual (Remote), or Hybrid.
* **Governance Level**: Technical Committee (TC) vs Working Group (WG).
* **Participation & Turnout**: Total attendee count, registered delegates, and **Turnout Ratio** (`Participants / Registered Delegates`).
* **Net Submitted Contributions**: True contribution volume with **automatic filtering of revised and withdrawn contributions**.
* **Contributions Addressed**: Session resolution count and completion percentage.

### 2. 👥 Members & Churn
* **Membership Dynamics**: New members joined and leavers/resignations (churn alerts).
* **Meeting Participation**: Presence and attendance tracking per member organization.
* **Top 5 Contributing Members**: Member leaderboard with contribution count and relative market share (`%`).
* **Complete Member Roster**: Filterable and searchable registry of all participating organizations.

### 3. 📄 Contributions
* **Status Distribution**: Approved, Noted, Revised, Withdrawn, Postponed, Rejected.
* **Approval Rate**: Percentage of consensus achieved.
* **Type Distribution**: New Work Item proposals (*nWI*), Draft standards (*draft WI*), Discussion papers, Liaison Statements (*LS*), Others.
* **Per-Member Distribution**: Document submission volume by organization.

### 4. 📌 Work Items & Rapporteur Health
* **Pipeline Status**: Active Work Items, new WIs (*nWI* created in period), stopped/abandoned WIs.
* **Official Publications**: Published standards categorized by ETSI deliverable type (**EN, TS, TR, GS, GR, EG**).
* **Milestone Average Delay**: Automated calculation of average delay in days between Target Date and Achieved Date across lifecycle milestones.
* **⚠️ Critical Risk - WIs Without Rapporteur**: Immediate detection of unassigned deliverables at risk of stalling.
* **⚠️ Rapporteur Workload Matrix**: Identification of overloaded rapporteurs leading 2+ active deliverables simultaneously.

### 5. 🏛️ Officials & Mandate Management
* **Officer Roster**: Chair, Vice-Chairs, Working Group Chairs, SDG Leads, and Secretary.
* **Term Expiration Tracking**:
  * Critical Alert: Mandates expired or ending within 90 days.
  * Direct Action: **"Draft Call"** button that automatically opens **local Microsoft Outlook** with a pre-filled, ETSI TWP-compliant Call for Candidatures email.
  * Warning Alert: Mandates ending in 3 to 6 months for proactive succession planning.

### 6. 🌐 External Relations (Liaison Statements)
* **Bidirectional Flow**: Inbound Liaisons (**LS IN**) vs Outbound Liaisons (**LS OUT**).
* **Partner Organizations**: Tracking exchange volume with 3GPP, ITU-T, IEEE, CEN/CENELEC, ISO/IEC, and more.
* **Resolution Status**: Answered, Closed, and Pending statements.

### 7. 💾 Data Management & Export
* **Custom Import**: Ingest custom JSON datasets or raw exports from the ETSI Portal / DSDB queries.
* **Dossier Export**: One-click JSON executive summary export for Director General and Board reporting.
* **Restore Defaults**: Instant reset to realistic demonstration data for TC CYBER, ISG F5G, and SDG OpenCAPIF.

---

## 🚀 Quick Start

The project is ready to run in `C:\Users\rudel\.gemini\antigravity\scratch\etsi-to-monitor`.

### Run Development Server:
```bash
cd C:\Users\rudel\.gemini\antigravity\scratch\etsi-to-monitor
npm run dev
```

Open your browser at **http://localhost:3000**.

### Production Build:
```bash
npm run build
```
