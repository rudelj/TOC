import {
  Committee,
  Meeting,
  Member,
  Contribution,
  WorkItem,
  Official,
  LiaisonStatement
} from '../types';

export const COMMITTEES: Committee[] = [
  {
    "id": "TC_CYBER",
    "code": "TC CYBER",
    "name": "Cyber Security",
    "type": "TC",
    "leadTechnicalOfficer": "Alexandre Martin",
    "description": "Standardization of security techniques, operational security, quantum-safe crypto, and NIS2 compliance.",
    "subgroupsCount": 6
  },
  {
    "id": "TC_ERM",
    "code": "TC ERM",
    "name": "Electromagnetic Compatibility & Radio Spectrum",
    "type": "TC",
    "leadTechnicalOfficer": "Michael Sharpe",
    "description": "EMC standards and radio spectrum requirements for wireless equipment under the RED Directive.",
    "subgroupsCount": 14
  },
  {
    "id": "TC_MTS",
    "code": "TC MTS",
    "name": "Methods for Testing and Specification",
    "type": "TC",
    "leadTechnicalOfficer": "Michele Carignani",
    "description": "Advanced testing techniques, TTCN-3 test suites, model-based testing, and security assurance.",
    "subgroupsCount": 4
  },
  {
    "id": "TC_SMARTM2M",
    "code": "TC SMART M2M",
    "name": "Smart Machine-to-Machine Communications",
    "type": "TC",
    "leadTechnicalOfficer": "Enrico Scarrone",
    "description": "IoT architecture, SAREF ontologies, semantic interoperability, and smart city data spaces.",
    "subgroupsCount": 3
  },
  {
    "id": "TC_DECT",
    "code": "TC DECT",
    "name": "Digital Enhanced Cordless Telecommunications",
    "type": "TC",
    "leadTechnicalOfficer": "Ultan Mulligan",
    "description": "DECT wireless communications, DECT-2020 NR (5G mesh IoT standard), and ultra-reliable low latency.",
    "subgroupsCount": 3
  },
  {
    "id": "TC_BRAN",
    "code": "TC BRAN",
    "name": "Broadband Radio Access Networks",
    "type": "TC",
    "leadTechnicalOfficer": "Michael Sharpe",
    "description": "Broadband wireless access, HiperMAN, and fixed/nomadic wireless broadband network profiles.",
    "subgroupsCount": 2
  },
  {
    "id": "TC_ATTM",
    "code": "TC ATTM",
    "name": "Access, Terminals, Transmission and Multiplexing",
    "type": "TC",
    "leadTechnicalOfficer": "Dominique Roche",
    "description": "Broadband infrastructure, optical access networks, sustainable data centres, and energy efficiency.",
    "subgroupsCount": 5
  },
  {
    "id": "TC_CABLE",
    "code": "TC CABLE",
    "name": "Integrated Broadband Cable Telecommunication Networks",
    "type": "TC",
    "leadTechnicalOfficer": "Frederic Lu",
    "description": "Cable TV, DOCSIS broadband standards, RF distribution, and optical cable access infrastructure.",
    "subgroupsCount": 2
  },
  {
    "id": "TC_ESI",
    "code": "TC ESI",
    "name": "Electronic Signatures and Infrastructures",
    "type": "TC",
    "leadTechnicalOfficer": "Sylvie Lacroix",
    "description": "Digital trust services, electronic signatures (PAdES, CAdES, XAdES), eIDAS regulation, and EU Digital Identity Wallet.",
    "subgroupsCount": 3
  },
  {
    "id": "TC_HF",
    "code": "TC HF",
    "name": "Human Factors",
    "type": "TC",
    "leadTechnicalOfficer": "Chantal Bonardi",
    "description": "Accessibility standards (EN 301 549), usability, user experience design, and human-centred AI interfaces.",
    "subgroupsCount": 2
  },
  {
    "id": "TC_INT",
    "code": "TC INT",
    "name": "Core Network and Interoperability Testing",
    "type": "TC",
    "leadTechnicalOfficer": "Ultan Mulligan",
    "description": "IMS/EPC core networks, VoLTE/VoNR interoperability, automated testing framework, and test specifications.",
    "subgroupsCount": 3
  },
  {
    "id": "TC_MSG",
    "code": "TC MSG",
    "name": "Mobile Standards Group",
    "type": "TC",
    "leadTechnicalOfficer": "Michael Sharpe",
    "description": "European mobile radio requirements, GSM, UMTS, LTE, and railway communications (FRMCS).",
    "subgroupsCount": 3
  },
  {
    "id": "TC_RRS",
    "code": "TC RRS",
    "name": "Reconfigurable Radio Systems",
    "type": "TC",
    "leadTechnicalOfficer": "Michael Sharpe",
    "description": "Software defined radio (SDR), cognitive radio, and dynamic spectrum sharing frameworks.",
    "subgroupsCount": 2
  },
  {
    "id": "TC_SES",
    "code": "TC SES",
    "name": "Satellite Earth Stations and Systems",
    "type": "TC",
    "leadTechnicalOfficer": "Frederic Lu",
    "description": "Satellite communications, GNSS, Direct-to-Device (D2D) satellite connectivity, and NTN coordination.",
    "subgroupsCount": 4
  },
  {
    "id": "TC_STQ",
    "code": "TC STQ",
    "name": "Speech and Multimedia Transmission Quality",
    "type": "TC",
    "leadTechnicalOfficer": "Jean-Luc Baudouin",
    "description": "QoS/QoE metrics, speech intelligibility, acoustic requirements, and multimedia performance.",
    "subgroupsCount": 3
  },
  {
    "id": "TC_EHEALTH",
    "code": "TC eHEALTH",
    "name": "Electronic Health",
    "type": "TC",
    "leadTechnicalOfficer": "Sylvie Lacroix",
    "description": "Medical ICT, IoMT security, European Health Data Space (EHDS) compliance, and telemedicine protocols.",
    "subgroupsCount": 2
  },
  {
    "id": "TC_SCP",
    "code": "TC SCP",
    "name": "Smart Secure Platform",
    "type": "TC",
    "leadTechnicalOfficer": "Klaus Vedder",
    "description": "UICC, eSIM, Secure Elements, integrated SIM (iSIM), and trusted execution environments.",
    "subgroupsCount": 3
  },
  {
    "id": "TC_RT",
    "code": "TC RT",
    "name": "Railway Telecommunications",
    "type": "TC",
    "leadTechnicalOfficer": "Michael Sharpe",
    "description": "GSM-R and Future Railway Mobile Communication System (FRMCS) operational requirements.",
    "subgroupsCount": 3
  },
  {
    "id": "TC_SAFETY",
    "code": "TC SAFETY",
    "name": "Electromagnetic Fields & Human Safety",
    "type": "TC",
    "leadTechnicalOfficer": "Michael Sharpe",
    "description": "EMF exposure assessment, RF compliance, and worker/public safety near wireless transmitters.",
    "subgroupsCount": 2
  },
  {
    "id": "ISG_F5G",
    "code": "ISG F5G",
    "name": "Fifth Generation Fixed Network",
    "type": "ISG",
    "leadTechnicalOfficer": "Jean-Luc Baudouin",
    "description": "Fibre to the Everything (FTTR/FTTX), 50G-PON, green all-optical networks, and industrial deterministic fibre.",
    "subgroupsCount": 4
  },
  {
    "id": "ISG_NFV",
    "code": "ISG NFV",
    "name": "Network Functions Virtualisation",
    "type": "ISG",
    "leadTechnicalOfficer": "Ulrich Kleber",
    "description": "Cloud-native telco infrastructure, MANO orchestration, microservices, and containerised VNFs.",
    "subgroupsCount": 5
  },
  {
    "id": "ISG_MEC",
    "code": "ISG MEC",
    "name": "Multi-access Edge Computing",
    "type": "ISG",
    "leadTechnicalOfficer": "Michele Carignani",
    "description": "Edge cloud computing, MEC APIs, edge federation, V2X edge integration, and immersive latency reduction.",
    "subgroupsCount": 3
  },
  {
    "id": "ISG_ENI",
    "code": "ISG ENI",
    "name": "Experiential Networked Intelligence",
    "type": "ISG",
    "leadTechnicalOfficer": "Alexandre Martin",
    "description": "AI-driven closed-loop autonomous network management, cognitive networking, and intent-based operations.",
    "subgroupsCount": 3
  },
  {
    "id": "ISG_THZ",
    "code": "ISG THz",
    "name": "Terahertz Communications",
    "type": "ISG",
    "leadTechnicalOfficer": "Michael Sharpe",
    "description": "Sub-THz and THz radio spectrum (100 GHz - 1 THz), ultra-broadband communications, and RF channel modeling for 6G.",
    "subgroupsCount": 2
  },
  {
    "id": "ISG_RIS",
    "code": "ISG RIS",
    "name": "Reconfigurable Intelligent Surfaces",
    "type": "ISG",
    "leadTechnicalOfficer": "Michael Sharpe",
    "description": "Smart radio environments, metamaterials, reflective radio wave manipulation, and 6G propagation control.",
    "subgroupsCount": 2
  },
  {
    "id": "ISG_IPE",
    "code": "ISG IPE",
    "name": "IPv6 Enhanced Innovation",
    "type": "ISG",
    "leadTechnicalOfficer": "Jean-Luc Baudouin",
    "description": "SRv6, Network as a Service, deterministic IP transport, and IPv6 deployment benchmarks.",
    "subgroupsCount": 2
  },
  {
    "id": "ISG_CIM",
    "code": "ISG CIM",
    "name": "Cross-cutting Context Information Management",
    "type": "ISG",
    "leadTechnicalOfficer": "Enrico Scarrone",
    "description": "NGSI-LD digital twins, open smart city broker architectures, and European data spaces.",
    "subgroupsCount": 2
  },
  {
    "id": "ISG_QKD",
    "code": "ISG QKD",
    "name": "Quantum Key Distribution",
    "type": "ISG",
    "leadTechnicalOfficer": "Alexandre Martin",
    "description": "Quantum cryptography key exchange, optical channel integration, and quantum network security certification.",
    "subgroupsCount": 3
  },
  {
    "id": "ISG_PDL",
    "code": "ISG PDL",
    "name": "Permissioned Distributed Ledger",
    "type": "ISG",
    "leadTechnicalOfficer": "Alexandre Martin",
    "description": "Enterprise blockchain, smart contracts, regulated consortium ledgers, and privacy-preserving consensus.",
    "subgroupsCount": 2
  },
  {
    "id": "ISG_SAI",
    "code": "ISG SAI",
    "name": "Securing Artificial Intelligence",
    "type": "ISG",
    "leadTechnicalOfficer": "Alexandre Martin",
    "description": "Mitigating AI model poisoning, adversarial machine learning attacks, and AI privacy assurance.",
    "subgroupsCount": 3
  },
  {
    "id": "ISG_CDM",
    "code": "ISG CDM",
    "name": "European Common Data Model for Emergency Services",
    "type": "ISG",
    "leadTechnicalOfficer": "Chantal Bonardi",
    "description": "NG112 emergency communications, PSAP data interoperability, and crisis management protocols.",
    "subgroupsCount": 2
  },
  {
    "id": "ISG_NIN",
    "code": "ISG NIN",
    "name": "Non-IP Networking",
    "type": "ISG",
    "leadTechnicalOfficer": "Jean-Luc Baudouin",
    "description": "Post-IP network architectures, latency-bounded industrial networks, and spatial data delivery.",
    "subgroupsCount": 2
  },
  {
    "id": "ISG_ETI",
    "code": "ISG ETI",
    "name": "Encrypted Traffic Integration",
    "type": "ISG",
    "leadTechnicalOfficer": "Alexandre Martin",
    "description": "Network management, malware detection, and compliance troubleshooting over end-to-end encrypted flows.",
    "subgroupsCount": 2
  },
  {
    "id": "ISG_OEU",
    "code": "ISG OEU",
    "name": "Operational energy Efficiency and Environmental Impact",
    "type": "ISG",
    "leadTechnicalOfficer": "Dominique Roche",
    "description": "ICT energy sustainability, carbon footprint reduction, circular economy metrics for telco equipment.",
    "subgroupsCount": 2
  },
  {
    "id": "SDG_OPENCAPIF",
    "code": "SDG OpenCAPIF",
    "name": "Open Common API Framework",
    "type": "SDG",
    "leadTechnicalOfficer": "Michele Carignani",
    "description": "Open-source reference implementation of 3GPP Common API Framework (CAPIF) for network exposure.",
    "subgroupsCount": 3
  },
  {
    "id": "SDG_TFS",
    "code": "SDG TFS",
    "name": "TeraFlowSDN",
    "type": "SDG",
    "leadTechnicalOfficer": "Jean-Luc Baudouin",
    "description": "Cloud-native open-source SDN controller for IP/optical transport networks and edge automation.",
    "subgroupsCount": 3
  },
  {
    "id": "SDG_OPENSLICE",
    "code": "SDG OpenSlice",
    "name": "OpenSlice",
    "type": "SDG",
    "leadTechnicalOfficer": "Ulrich Kleber",
    "description": "Operations Support System (OSS) orchestrator for network slicing, TM Forum open APIs, and service catalogs.",
    "subgroupsCount": 2
  },
  {
    "id": "SDG_OSM",
    "code": "SDG OSM",
    "name": "Open Source MANO",
    "type": "SDG",
    "leadTechnicalOfficer": "Ulrich Kleber",
    "description": "Production-grade NFV management and orchestration software aligned with ETSI NFV standards.",
    "subgroupsCount": 4
  },
  {
    "id": "SC_USER",
    "code": "SC USER",
    "name": "User Group",
    "type": "SC",
    "leadTechnicalOfficer": "Chantal Bonardi",
    "description": "Voice of ICT users and consumer representatives in standardization and accessibility.",
    "subgroupsCount": 2
  },
  {
    "id": "SC_EMTEL",
    "code": "SC EMTEL",
    "name": "Emergency Telecommunications",
    "type": "SC",
    "leadTechnicalOfficer": "Chantal Bonardi",
    "description": "Public warning systems (EU-Alert), next-gen emergency calling (112), and disaster response comms.",
    "subgroupsCount": 2
  },
  {
    "id": "TB_3GPP",
    "code": "3GPP",
    "name": "3rd Generation Partnership Project (ETSI TB)",
    "type": "TB",
    "leadTechnicalOfficer": "Issam Toufik",
    "description": "Global cellular standards (5G-Advanced, 6G specification, RAN, SA, CT specifications).",
    "subgroupsCount": 16
  },
  {
    "id": "TB_ONEM2M",
    "code": "oneM2M",
    "name": "oneM2M Partnership Project (ETSI TB)",
    "type": "TB",
    "leadTechnicalOfficer": "Enrico Scarrone",
    "description": "Global standard for IoT interoperability, common service layer, and device abstraction.",
    "subgroupsCount": 4
  },
  {
    "id": "SC_OCG",
    "code": "ETSI OCG",
    "name": "Operational Co-ordination Group",
    "type": "SC",
    "leadTechnicalOfficer": "Dirk Weiler",
    "description": "Coordination body of all ETSI Technical Committee and Working Group Chairs.",
    "subgroupsCount": 2
  }
];


// Live SQL Database Mode: All dynamic records are fetched strictly from etsibase (NGPPDB, DSDB, WPMDB).
// No synthetic or mock data is retained.
export const MEMBERS: Member[] = [];
export const MEETINGS: Meeting[] = [];
export const CONTRIBUTIONS: Contribution[] = [];
export const WORK_ITEMS: WorkItem[] = [];
export const OFFICIALS: Official[] = [];
export const LIAISONS: LiaisonStatement[] = [];
