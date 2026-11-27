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
    id: 'TC_CYBER',
    code: 'TC CYBER',
    name: 'Technical Committee Cyber Security',
    type: 'TC',
    description: 'Standardization of security techniques, operational security, quantum-safe crypto, and NIS2 compliance.',
    leadTechnicalOfficer: 'Alexandre Martin'
  },
  {
    id: 'ISG_F5G',
    code: 'ISG F5G',
    name: 'Fifth Generation Fixed Network',
    type: 'ISG',
    description: 'Evolution of fixed optical networks, full-fiber connections, low latency, and deterministic quality.',
    leadTechnicalOfficer: 'Sarah Chen'
  },
  {
    id: 'SDG_OPENCAPIF',
    code: 'SDG OpenCAPIF',
    name: 'Open Common API Framework',
    type: 'SDG',
    description: 'Open source implementation and development of 3GPP CAPIF standard APIs.',
    leadTechnicalOfficer: 'Laurent Vasseur'
  }
];

export const MEMBERS: Member[] = [
  { id: 'M01', name: 'Orange S.A.', acronym: 'Orange', country: 'FR', committeeId: 'TC_CYBER', joinedDate: '2020-01-15', status: 'active' },
  { id: 'M02', name: 'Deutsche Telekom AG', acronym: 'DTAG', country: 'DE', committeeId: 'TC_CYBER', joinedDate: '2019-06-10', status: 'active' },
  { id: 'M03', name: 'Ericsson LM', acronym: 'Ericsson', country: 'SE', committeeId: 'TC_CYBER', joinedDate: '2018-03-20', status: 'active' },
  { id: 'M04', name: 'Nokia Corporation', acronym: 'Nokia', country: 'FI', committeeId: 'TC_CYBER', joinedDate: '2018-02-12', status: 'active' },
  { id: 'M05', name: 'Huawei Technologies', acronym: 'Huawei', country: 'CN', committeeId: 'TC_CYBER', joinedDate: '2019-11-01', status: 'active' },
  { id: 'M06', name: 'ANSSI', acronym: 'ANSSI', country: 'FR', committeeId: 'TC_CYBER', joinedDate: '2021-04-18', status: 'active' },
  { id: 'M07', name: 'BSI Germany', acronym: 'BSI', country: 'DE', committeeId: 'TC_CYBER', joinedDate: '2021-05-22', status: 'active' },
  { id: 'M08', name: 'Thales DIS', acronym: 'Thales', country: 'FR', committeeId: 'TC_CYBER', joinedDate: '2020-09-14', status: 'active' },
  { id: 'M09', name: 'Telecom Italia S.p.A.', acronym: 'TIM', country: 'IT', committeeId: 'TC_CYBER', joinedDate: '2022-01-10', status: 'active' },
  { id: 'M10', name: 'SecureNext Labs', acronym: 'SNL', country: 'UK', committeeId: 'TC_CYBER', joinedDate: '2024-02-14', leftDate: '2024-11-30', status: 'left' },
  { id: 'M11', name: 'CyberShield Quantum Inc.', acronym: 'CSQ', country: 'US', committeeId: 'TC_CYBER', joinedDate: '2025-01-10', status: 'joined' },
  { id: 'M12', name: 'EU Cyber Resilience Hub', acronym: 'EU-CRH', country: 'BE', committeeId: 'TC_CYBER', joinedDate: '2025-06-01', status: 'joined' },
  { id: 'M13', name: 'Legacy Systems Ltd', acronym: 'LSL', country: 'IE', committeeId: 'TC_CYBER', joinedDate: '2021-03-01', leftDate: '2025-09-15', status: 'left' },

  // ISG F5G Members
  { id: 'M20', name: 'Huawei Technologies', acronym: 'Huawei', country: 'CN', committeeId: 'ISG_F5G', joinedDate: '2020-02-01', status: 'active' },
  { id: 'M21', name: 'Orange S.A.', acronym: 'Orange', country: 'FR', committeeId: 'ISG_F5G', joinedDate: '2020-02-01', status: 'active' },
  { id: 'M22', name: 'Telefonica S.A.', acronym: 'TEF', country: 'ES', committeeId: 'ISG_F5G', joinedDate: '2020-03-15', status: 'active' },
  { id: 'M23', name: 'China Telecom', acronym: 'CT', country: 'CN', committeeId: 'ISG_F5G', joinedDate: '2020-04-10', status: 'active' },
  { id: 'M24', name: 'ZTE Corporation', acronym: 'ZTE', country: 'CN', committeeId: 'ISG_F5G', joinedDate: '2020-05-18', status: 'active' },
  { id: 'M25', name: 'ADTRAN Europe', acronym: 'ADTRAN', country: 'DE', committeeId: 'ISG_F5G', joinedDate: '2021-08-01', status: 'active' },
  { id: 'M26', name: 'FiberLink Optics', acronym: 'FLO', country: 'NL', committeeId: 'ISG_F5G', joinedDate: '2024-05-12', leftDate: '2025-03-01', status: 'left' },
  { id: 'M27', name: 'Infinera Corp', acronym: 'Infinera', country: 'US', committeeId: 'ISG_F5G', joinedDate: '2025-02-15', status: 'joined' },

  // SDG OpenCAPIF Members
  { id: 'M30', name: 'Telefonica S.A.', acronym: 'TEF', country: 'ES', committeeId: 'SDG_OPENCAPIF', joinedDate: '2022-09-01', status: 'active' },
  { id: 'M31', name: 'University of Patras', acronym: 'UPAT', country: 'GR', committeeId: 'SDG_OPENCAPIF', joinedDate: '2022-09-01', status: 'active' },
  { id: 'M32', name: 'Hewlett Packard Enterprise', acronym: 'HPE', country: 'US', committeeId: 'SDG_OPENCAPIF', joinedDate: '2023-01-15', status: 'active' },
  { id: 'M33', name: 'Eurescom GmbH', acronym: 'Eurescom', country: 'DE', committeeId: 'SDG_OPENCAPIF', joinedDate: '2023-04-20', status: 'active' },
  { id: 'M34', name: 'Red Hat Europe', acronym: 'RedHat', country: 'ES', committeeId: 'SDG_OPENCAPIF', joinedDate: '2025-01-20', status: 'joined' },
  { id: 'M35', name: 'Open5G Consortium', acronym: 'O5G', country: 'FR', committeeId: 'SDG_OPENCAPIF', joinedDate: '2024-01-10', leftDate: '2025-02-28', status: 'left' }
];

export const MEETINGS: Meeting[] = [
  // TC CYBER 2024
  {
    id: 'MTG_CYBER_24_01',
    committeeId: 'TC_CYBER',
    name: 'TC CYBER #37 Plenary',
    date: '2024-01-22',
    plenaryType: 'PL',
    locationType: 'F2F',
    bodyType: 'TC',
    participantsCount: 82,
    delegatesRegistered: 98,
    contributionsSubmitted: 38,
    contributionsRevised: 5,
    contributionsWithdrawn: 2,
    contributionsAddressed: 35
  },
  {
    id: 'MTG_CYBER_24_02',
    committeeId: 'TC_CYBER',
    name: 'TC CYBER WG Quantum Crypto Ad-hoc',
    date: '2024-03-18',
    plenaryType: 'ad_hoc',
    locationType: 'remote',
    bodyType: 'WG',
    participantsCount: 32,
    delegatesRegistered: 38,
    contributionsSubmitted: 14,
    contributionsRevised: 2,
    contributionsWithdrawn: 1,
    contributionsAddressed: 13
  },
  {
    id: 'MTG_CYBER_24_03',
    committeeId: 'TC_CYBER',
    name: 'TC CYBER #38 Plenary',
    date: '2024-05-13',
    plenaryType: 'PL',
    locationType: 'F2F',
    bodyType: 'TC',
    participantsCount: 86,
    delegatesRegistered: 102,
    contributionsSubmitted: 45,
    contributionsRevised: 6,
    contributionsWithdrawn: 2,
    contributionsAddressed: 42
  },
  {
    id: 'MTG_CYBER_24_04',
    committeeId: 'TC_CYBER',
    name: 'TC CYBER IoT Baseline Security Taskforce',
    date: '2024-07-08',
    plenaryType: 'ad_hoc',
    locationType: 'remote',
    bodyType: 'WG',
    participantsCount: 35,
    delegatesRegistered: 40,
    contributionsSubmitted: 18,
    contributionsRevised: 2,
    contributionsWithdrawn: 1,
    contributionsAddressed: 17
  },
  {
    id: 'MTG_CYBER_24_05',
    committeeId: 'TC_CYBER',
    name: 'TC CYBER #39 Plenary',
    date: '2024-09-16',
    plenaryType: 'PL',
    locationType: 'hybrid',
    bodyType: 'TC',
    participantsCount: 84,
    delegatesRegistered: 99,
    contributionsSubmitted: 40,
    contributionsRevised: 5,
    contributionsWithdrawn: 2,
    contributionsAddressed: 38
  },
  {
    id: 'MTG_CYBER_24_06',
    committeeId: 'TC_CYBER',
    name: 'TC CYBER RED Mandate Alignment',
    date: '2024-11-18',
    plenaryType: 'ad_hoc',
    locationType: 'remote',
    bodyType: 'WG',
    participantsCount: 40,
    delegatesRegistered: 46,
    contributionsSubmitted: 20,
    contributionsRevised: 3,
    contributionsWithdrawn: 1,
    contributionsAddressed: 19
  },

  // TC CYBER 2025
  {
    id: 'MTG_CYBER_25_01',
    committeeId: 'TC_CYBER',
    name: 'TC CYBER #41 Plenary',
    date: '2025-01-20',
    plenaryType: 'PL',
    locationType: 'F2F',
    bodyType: 'TC',
    participantsCount: 88,
    delegatesRegistered: 105,
    contributionsSubmitted: 42,
    contributionsRevised: 6,
    contributionsWithdrawn: 3,
    contributionsAddressed: 39
  },
  {
    id: 'MTG_CYBER_25_02',
    committeeId: 'TC_CYBER',
    name: 'TC CYBER WG Quantum Ad-hoc',
    date: '2025-02-14',
    plenaryType: 'ad_hoc',
    locationType: 'remote',
    bodyType: 'WG',
    participantsCount: 34,
    delegatesRegistered: 40,
    contributionsSubmitted: 15,
    contributionsRevised: 2,
    contributionsWithdrawn: 1,
    contributionsAddressed: 14
  },
  {
    id: 'MTG_CYBER_25_03',
    committeeId: 'TC_CYBER',
    name: 'TC CYBER WG Security Assurance',
    date: '2025-03-10',
    plenaryType: 'ad_hoc',
    locationType: 'hybrid',
    bodyType: 'WG',
    participantsCount: 45,
    delegatesRegistered: 52,
    contributionsSubmitted: 22,
    contributionsRevised: 4,
    contributionsWithdrawn: 1,
    contributionsAddressed: 21
  },
  {
    id: 'MTG_CYBER_25_04',
    committeeId: 'TC_CYBER',
    name: 'TC CYBER #42 Plenary',
    date: '2025-04-14',
    plenaryType: 'PL',
    locationType: 'F2F',
    bodyType: 'TC',
    participantsCount: 94,
    delegatesRegistered: 110,
    contributionsSubmitted: 48,
    contributionsRevised: 7,
    contributionsWithdrawn: 2,
    contributionsAddressed: 45
  },
  {
    id: 'MTG_CYBER_25_05',
    committeeId: 'TC_CYBER',
    name: 'TC CYBER CRA Taskforce',
    date: '2025-05-19',
    plenaryType: 'ad_hoc',
    locationType: 'remote',
    bodyType: 'WG',
    participantsCount: 50,
    delegatesRegistered: 55,
    contributionsSubmitted: 28,
    contributionsRevised: 3,
    contributionsWithdrawn: 1,
    contributionsAddressed: 27
  },
  {
    id: 'MTG_CYBER_25_06',
    committeeId: 'TC_CYBER',
    name: 'TC CYBER #43 Plenary',
    date: '2025-07-07',
    plenaryType: 'PL',
    locationType: 'hybrid',
    bodyType: 'TC',
    participantsCount: 82,
    delegatesRegistered: 98,
    contributionsSubmitted: 37,
    contributionsRevised: 5,
    contributionsWithdrawn: 2,
    contributionsAddressed: 35
  },
  {
    id: 'MTG_CYBER_25_07',
    committeeId: 'TC_CYBER',
    name: 'TC CYBER AI Security WG',
    date: '2025-09-15',
    plenaryType: 'ad_hoc',
    locationType: 'remote',
    bodyType: 'WG',
    participantsCount: 62,
    delegatesRegistered: 70,
    contributionsSubmitted: 31,
    contributionsRevised: 4,
    contributionsWithdrawn: 0,
    contributionsAddressed: 30
  },
  {
    id: 'MTG_CYBER_25_08',
    committeeId: 'TC_CYBER',
    name: 'TC CYBER #44 Plenary',
    date: '2025-10-20',
    plenaryType: 'PL',
    locationType: 'F2F',
    bodyType: 'TC',
    participantsCount: 102,
    delegatesRegistered: 115,
    contributionsSubmitted: 54,
    contributionsRevised: 8,
    contributionsWithdrawn: 3,
    contributionsAddressed: 51
  },
  {
    id: 'MTG_CYBER_25_09',
    committeeId: 'TC_CYBER',
    name: 'TC CYBER Quantum Encryption Special',
    date: '2025-11-24',
    plenaryType: 'ad_hoc',
    locationType: 'remote',
    bodyType: 'WG',
    participantsCount: 38,
    delegatesRegistered: 44,
    contributionsSubmitted: 19,
    contributionsRevised: 3,
    contributionsWithdrawn: 1,
    contributionsAddressed: 18
  },

  // TC CYBER 2026
  {
    id: 'MTG_CYBER_26_01',
    committeeId: 'TC_CYBER',
    name: 'TC CYBER #45 Plenary',
    date: '2026-01-19',
    plenaryType: 'PL',
    locationType: 'F2F',
    bodyType: 'TC',
    participantsCount: 96,
    delegatesRegistered: 112,
    contributionsSubmitted: 51,
    contributionsRevised: 7,
    contributionsWithdrawn: 2,
    contributionsAddressed: 48
  },
  {
    id: 'MTG_CYBER_26_02',
    committeeId: 'TC_CYBER',
    name: 'TC CYBER CRA Harmonized Standards Ad-hoc',
    date: '2026-02-16',
    plenaryType: 'ad_hoc',
    locationType: 'remote',
    bodyType: 'WG',
    participantsCount: 58,
    delegatesRegistered: 65,
    contributionsSubmitted: 33,
    contributionsRevised: 4,
    contributionsWithdrawn: 1,
    contributionsAddressed: 32
  },
  {
    id: 'MTG_CYBER_26_03',
    committeeId: 'TC_CYBER',
    name: 'TC CYBER #46 Plenary',
    date: '2026-04-20',
    plenaryType: 'PL',
    locationType: 'hybrid',
    bodyType: 'TC',
    participantsCount: 92,
    delegatesRegistered: 108,
    contributionsSubmitted: 46,
    contributionsRevised: 5,
    contributionsWithdrawn: 2,
    contributionsAddressed: 43
  },

  // ISG F5G 2024
  {
    id: 'MTG_F5G_24_01',
    committeeId: 'ISG_F5G',
    name: 'ISG F5G #17 Plenary',
    date: '2024-02-12',
    plenaryType: 'PL',
    locationType: 'F2F',
    bodyType: 'TC',
    participantsCount: 48,
    delegatesRegistered: 56,
    contributionsSubmitted: 26,
    contributionsRevised: 3,
    contributionsWithdrawn: 1,
    contributionsAddressed: 25
  },
  {
    id: 'MTG_F5G_24_02',
    committeeId: 'ISG_F5G',
    name: 'ISG F5G #18 Plenary',
    date: '2024-06-17',
    plenaryType: 'PL',
    locationType: 'remote',
    bodyType: 'TC',
    participantsCount: 50,
    delegatesRegistered: 58,
    contributionsSubmitted: 28,
    contributionsRevised: 4,
    contributionsWithdrawn: 1,
    contributionsAddressed: 27
  },
  {
    id: 'MTG_F5G_24_03',
    committeeId: 'ISG_F5G',
    name: 'ISG F5G #19 Plenary',
    date: '2024-10-14',
    plenaryType: 'PL',
    locationType: 'hybrid',
    bodyType: 'TC',
    participantsCount: 54,
    delegatesRegistered: 62,
    contributionsSubmitted: 31,
    contributionsRevised: 4,
    contributionsWithdrawn: 1,
    contributionsAddressed: 30
  },

  // ISG F5G 2025
  {
    id: 'MTG_F5G_25_01',
    committeeId: 'ISG_F5G',
    name: 'ISG F5G #21 Plenary',
    date: '2025-02-10',
    plenaryType: 'PL',
    locationType: 'hybrid',
    bodyType: 'TC',
    participantsCount: 52,
    delegatesRegistered: 60,
    contributionsSubmitted: 29,
    contributionsRevised: 3,
    contributionsWithdrawn: 1,
    contributionsAddressed: 28
  },
  {
    id: 'MTG_F5G_25_02',
    committeeId: 'ISG_F5G',
    name: 'ISG F5G Architecture WG',
    date: '2025-05-12',
    plenaryType: 'ad_hoc',
    locationType: 'remote',
    bodyType: 'WG',
    participantsCount: 36,
    delegatesRegistered: 42,
    contributionsSubmitted: 18,
    contributionsRevised: 2,
    contributionsWithdrawn: 0,
    contributionsAddressed: 18
  },
  {
    id: 'MTG_F5G_25_03',
    committeeId: 'ISG_F5G',
    name: 'ISG F5G #22 Plenary',
    date: '2025-09-08',
    plenaryType: 'PL',
    locationType: 'F2F',
    bodyType: 'TC',
    participantsCount: 58,
    delegatesRegistered: 65,
    contributionsSubmitted: 34,
    contributionsRevised: 5,
    contributionsWithdrawn: 2,
    contributionsAddressed: 32
  },

  // SDG OpenCAPIF 2024
  {
    id: 'MTG_CAPIF_24_01',
    committeeId: 'SDG_OPENCAPIF',
    name: 'OpenCAPIF Release 2 Review',
    date: '2024-04-15',
    plenaryType: 'PL',
    locationType: 'remote',
    bodyType: 'TC',
    participantsCount: 25,
    delegatesRegistered: 30,
    contributionsSubmitted: 14,
    contributionsRevised: 1,
    contributionsWithdrawn: 0,
    contributionsAddressed: 14
  },
  {
    id: 'MTG_CAPIF_24_02',
    committeeId: 'SDG_OPENCAPIF',
    name: 'OpenCAPIF Release 3 Sprint',
    date: '2024-09-23',
    plenaryType: 'PL',
    locationType: 'F2F',
    bodyType: 'TC',
    participantsCount: 30,
    delegatesRegistered: 34,
    contributionsSubmitted: 18,
    contributionsRevised: 2,
    contributionsWithdrawn: 1,
    contributionsAddressed: 17
  },

  // SDG OpenCAPIF 2025
  {
    id: 'MTG_CAPIF_25_01',
    committeeId: 'SDG_OPENCAPIF',
    name: 'OpenCAPIF Release 4 Sprint Review',
    date: '2025-03-24',
    plenaryType: 'PL',
    locationType: 'remote',
    bodyType: 'TC',
    participantsCount: 28,
    delegatesRegistered: 32,
    contributionsSubmitted: 16,
    contributionsRevised: 1,
    contributionsWithdrawn: 0,
    contributionsAddressed: 16
  },
  {
    id: 'MTG_CAPIF_25_02',
    committeeId: 'SDG_OPENCAPIF',
    name: 'OpenCAPIF Hackathon & Plenary',
    date: '2025-10-13',
    plenaryType: 'PL',
    locationType: 'F2F',
    bodyType: 'TC',
    participantsCount: 35,
    delegatesRegistered: 38,
    contributionsSubmitted: 24,
    contributionsRevised: 2,
    contributionsWithdrawn: 1,
    contributionsAddressed: 23
  }
];

export const CONTRIBUTIONS: Contribution[] = [
  // TC CYBER 2024 contributions
  { id: 'C24_01', code: 'CYBER(24)037_01', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_24_01', date: '2024-01-20', memberId: 'M01', memberName: 'Orange S.A.', title: 'Draft TS on Quantum-Safe Cryptography State of the Art', status: 'Approved', type: 'draft_WI' },
  { id: 'C24_02', code: 'CYBER(24)037_02', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_24_01', date: '2024-01-21', memberId: 'M07', memberName: 'BSI Germany', title: 'nWI: Baseline security requirements for consumer IoT (Part 2)', status: 'Approved', type: 'nWI' },
  { id: 'C24_03', code: 'CYBER(24)037_03', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_24_01', date: '2024-01-21', memberId: 'M03', memberName: 'Ericsson LM', title: 'NIS2 incident notification schema mapping', status: 'Approved', type: 'draft_WI' },
  { id: 'C24_04', code: 'CYBER(24)038_01', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_24_03', date: '2024-05-11', memberId: 'M06', memberName: 'ANSSI', title: 'Common criteria security assurance baseline in 5G core', status: 'Approved', type: 'draft_WI' },
  { id: 'C24_05', code: 'CYBER(24)038_02', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_24_03', date: '2024-05-12', memberId: 'M05', memberName: 'Huawei Technologies', title: 'nWI proposal on supply chain SBOM transparency', status: 'Approved', type: 'nWI' },
  { id: 'C24_06', code: 'CYBER(24)039_01', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_24_05', date: '2024-09-14', memberId: 'M02', memberName: 'Deutsche Telekom AG', title: 'Draft EN 304 150 on Radio Equipment Directive compliance', status: 'Approved', type: 'draft_WI' },
  { id: 'C24_07', code: 'CYBER(24)039_02', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_24_05', date: '2024-09-15', memberId: 'M08', memberName: 'Thales DIS', title: 'Hardware Security Elements for PQC algorithms', status: 'Noted', type: 'discussion' },

  // TC CYBER 2025 contributions
  { id: 'C01', code: 'CYBER(25)041_01', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_25_01', date: '2025-01-18', memberId: 'M01', memberName: 'Orange S.A.', title: 'Draft TS on Cyber Resilience for IoT Edge', status: 'Approved', type: 'draft_WI' },
  { id: 'C02', code: 'CYBER(25)041_02', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_25_01', date: '2025-01-18', memberId: 'M02', memberName: 'Deutsche Telekom AG', title: 'New Work Item Proposal on Quantum-Safe TLS Migration', status: 'Approved', type: 'nWI' },
  { id: 'C03', code: 'CYBER(25)041_03', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_25_01', date: '2025-01-19', memberId: 'M03', memberName: 'Ericsson LM', title: 'NIS2 Security Baseline Mapping', status: 'Noted', type: 'discussion' },
  { id: 'C04', code: 'CYBER(25)041_04', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_25_01', date: '2025-01-19', memberId: 'M04', memberName: 'Nokia Corporation', title: 'Security Architecture for 6G Early Studies', status: 'Postponed', type: 'discussion' },
  { id: 'C05', code: 'CYBER(25)041_05', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_25_01', date: '2025-01-19', memberId: 'M05', memberName: 'Huawei Technologies', title: 'Proposal for EN 303 645 revision on privacy controls', status: 'Approved', type: 'draft_WI' },
  { id: 'C06', code: 'CYBER(25)041_06r1', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_25_01', date: '2025-01-20', memberId: 'M06', memberName: 'ANSSI', title: 'Common Criteria Evaluation Scheme Integration', status: 'Revised', type: 'draft_WI' },
  { id: 'C07', code: 'CYBER(25)041_07', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_25_01', date: '2025-01-20', memberId: 'M08', memberName: 'Thales DIS', title: 'Draft TS on Hardware Security Modules for eSIM', status: 'Approved', type: 'draft_WI' },
  { id: 'C08', code: 'CYBER(25)041_08', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_25_01', date: '2025-01-20', memberId: 'M01', memberName: 'Orange S.A.', title: 'Liaison Statement to 3GPP SA3 on Zero Trust', status: 'Approved', type: 'LS' },
  { id: 'C09', code: 'CYBER(25)041_09', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_25_01', date: '2025-01-20', memberId: 'M05', memberName: 'Huawei Technologies', title: 'Obsolete crypto cipher suite phase-out guideline', status: 'Withdrawn', type: 'other' },

  // Q2 2025
  { id: 'C10', code: 'CYBER(25)042_01', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_25_04', date: '2025-04-12', memberId: 'M01', memberName: 'Orange S.A.', title: 'AI Vulnerability Disclosure Template', status: 'Approved', type: 'draft_WI' },
  { id: 'C11', code: 'CYBER(25)042_02', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_25_04', date: '2025-04-12', memberId: 'M02', memberName: 'Deutsche Telekom AG', title: 'nWI: CRA Compliance Assessment Guidelines for Network Elements', status: 'Approved', type: 'nWI' },
  { id: 'C12', code: 'CYBER(25)042_03', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_25_04', date: '2025-04-13', memberId: 'M04', memberName: 'Nokia Corporation', title: '5G Core Network Slicing Security Profile', status: 'Approved', type: 'draft_WI' },
  { id: 'C13', code: 'CYBER(25)042_04', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_25_04', date: '2025-04-13', memberId: 'M07', memberName: 'BSI Germany', title: 'Cryptographic Mechanisms in European ID Wallets', status: 'Noted', type: 'discussion' },
  { id: 'C14', code: 'CYBER(25)042_05', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_25_04', date: '2025-04-14', memberId: 'M03', memberName: 'Ericsson LM', title: 'Quantum resistant algorithms in satellite communications', status: 'Approved', type: 'draft_WI' },
  { id: 'C15', code: 'CYBER(25)042_06', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_25_04', date: '2025-04-14', memberId: 'M05', memberName: 'Huawei Technologies', title: 'Software Bill of Materials (SBOM) Format Harmonization', status: 'Approved', type: 'draft_WI' },
  { id: 'C16', code: 'CYBER(25)042_07', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_25_04', date: '2025-04-14', memberId: 'M11', memberName: 'CyberShield Quantum Inc.', title: 'Post-Quantum Key Exchange Implementation Findings', status: 'Noted', type: 'discussion' },

  // Q3-Q4 2025
  { id: 'C17', code: 'CYBER(25)044_01', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_25_08', date: '2025-10-18', memberId: 'M01', memberName: 'Orange S.A.', title: 'Final Draft TS 103 701 on Consumer IoT Assessment', status: 'Approved', type: 'draft_WI' },
  { id: 'C18', code: 'CYBER(25)044_02', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_25_08', date: '2025-10-18', memberId: 'M02', memberName: 'Deutsche Telekom AG', title: 'TR on Threat Modeling for GenAI in Telecom Operations', status: 'Approved', type: 'draft_WI' },
  { id: 'C19', code: 'CYBER(25)044_03', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_25_08', date: '2025-10-19', memberId: 'M03', memberName: 'Ericsson LM', title: 'nWI Proposal: Critical Infrastructure Cyber Incident Taxonomy', status: 'Approved', type: 'nWI' },
  { id: 'C20', code: 'CYBER(25)044_04', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_25_08', date: '2025-10-19', memberId: 'M05', memberName: 'Huawei Technologies', title: 'Supply Chain Assurance Verification Protocol', status: 'Approved', type: 'draft_WI' },
  { id: 'C21', code: 'CYBER(25)044_05', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_25_08', date: '2025-10-20', memberId: 'M04', memberName: 'Nokia Corporation', title: 'Response LS to ITU-T SG17 on Zero Trust Architecture', status: 'Approved', type: 'LS' },

  // 2026
  { id: 'C22', code: 'CYBER(26)045_01', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_26_01', date: '2026-01-16', memberId: 'M01', memberName: 'Orange S.A.', title: 'Harmonised European Standard on CRA Conformity', status: 'Approved', type: 'draft_WI' },
  { id: 'C23', code: 'CYBER(26)045_02', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_26_01', date: '2026-01-17', memberId: 'M06', memberName: 'ANSSI', title: 'National Certification Authority Guidelines', status: 'Approved', type: 'draft_WI' },
  { id: 'C24', code: 'CYBER(26)045_03', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_26_01', date: '2026-01-17', memberId: 'M02', memberName: 'Deutsche Telekom AG', title: 'nWI: Post-Quantum Migration Playbook for Telco Operators', status: 'Approved', type: 'nWI' },
  { id: 'C25', code: 'CYBER(26)045_04', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_26_01', date: '2026-01-18', memberId: 'M11', memberName: 'CyberShield Quantum Inc.', title: 'Benchmark of Kyber and Dilithium performance', status: 'Noted', type: 'discussion' },
  { id: 'C26', code: 'CYBER(26)045_05', committeeId: 'TC_CYBER', meetingId: 'MTG_CYBER_26_01', date: '2026-01-18', memberId: 'M09', memberName: 'Telecom Italia S.p.A.', title: 'Energy-efficient TLS session management', status: 'Postponed', type: 'discussion' },

  // ISG F5G Contributions
  { id: 'C30_24', code: 'F5G(24)017_01', committeeId: 'ISG_F5G', meetingId: 'MTG_F5G_24_01', date: '2024-02-10', memberId: 'M20', memberName: 'Huawei Technologies', title: 'F5G Generation 3 Optical Baseline Requirements', status: 'Approved', type: 'draft_WI' },
  { id: 'C31_24', code: 'F5G(24)018_01', committeeId: 'ISG_F5G', meetingId: 'MTG_F5G_24_02', date: '2024-06-15', memberId: 'M21', memberName: 'Orange S.A.', title: 'nWI: Green Optical Metrics and Energy Saving', status: 'Approved', type: 'nWI' },
  { id: 'C30', code: 'F5G(25)021_01', committeeId: 'ISG_F5G', meetingId: 'MTG_F5G_25_01', date: '2025-02-08', memberId: 'M20', memberName: 'Huawei Technologies', title: 'GS F5G 014: F5G-Advanced Architecture Release 3', status: 'Approved', type: 'draft_WI' },
  { id: 'C31', code: 'F5G(25)021_02', committeeId: 'ISG_F5G', meetingId: 'MTG_F5G_25_01', date: '2025-02-08', memberId: 'M21', memberName: 'Orange S.A.', title: 'GR on Green Optical Transmission Metrics', status: 'Approved', type: 'draft_WI' },
  { id: 'C32', code: 'F5G(25)021_03', committeeId: 'ISG_F5G', meetingId: 'MTG_F5G_25_01', date: '2025-02-09', memberId: 'M22', memberName: 'Telefonica S.A.', title: 'nWI: High-speed Fiber to the Room (FTTR) Phase 2', status: 'Approved', type: 'nWI' },
  { id: 'C33', code: 'F5G(25)022_01', committeeId: 'ISG_F5G', meetingId: 'MTG_F5G_25_03', date: '2025-09-06', memberId: 'M23', memberName: 'China Telecom', title: 'Industrial PON Application in Manufacturing', status: 'Approved', type: 'draft_WI' },
  { id: 'C34', code: 'F5G(25)022_02', committeeId: 'ISG_F5G', meetingId: 'MTG_F5G_25_03', date: '2025-09-07', memberId: 'M24', memberName: 'ZTE Corporation', title: 'LS Out to Broadband Forum on FTTR YANG models', status: 'Approved', type: 'LS' },

  // SDG OpenCAPIF Contributions
  { id: 'C40_24', code: 'CAPIF(24)002_01', committeeId: 'SDG_OPENCAPIF', meetingId: 'MTG_CAPIF_24_01', date: '2024-04-12', memberId: 'M30', memberName: 'Telefonica S.A.', title: 'OpenCAPIF Release 2 Deployment & Containerization', status: 'Approved', type: 'draft_WI' },
  { id: 'C41_24', code: 'CAPIF(24)003_01', committeeId: 'SDG_OPENCAPIF', meetingId: 'MTG_CAPIF_24_02', date: '2024-09-20', memberId: 'M31', memberName: 'University of Patras', title: 'nWI: Automated Testing Framework for CAPIF Core Functions', status: 'Approved', type: 'nWI' },
  { id: 'C40', code: 'CAPIF(25)004_01', committeeId: 'SDG_OPENCAPIF', meetingId: 'MTG_CAPIF_25_01', date: '2025-03-22', memberId: 'M30', memberName: 'Telefonica S.A.', title: 'OpenCAPIF Release 4 Code Architecture & CI Pipeline', status: 'Approved', type: 'draft_WI' },
  { id: 'C41', code: 'CAPIF(25)004_02', committeeId: 'SDG_OPENCAPIF', meetingId: 'MTG_CAPIF_25_01', date: '2025-03-23', memberId: 'M31', memberName: 'University of Patras', title: 'API Invoker Onboarding Automated Testing Suite', status: 'Approved', type: 'draft_WI' },
  { id: 'C42', code: 'CAPIF(25)004_03', committeeId: 'SDG_OPENCAPIF', meetingId: 'MTG_CAPIF_25_01', date: '2025-03-23', memberId: 'M32', memberName: 'Hewlett Packard Enterprise', title: 'nWI: CAMARA API Gateway Integration Adapter', status: 'Approved', type: 'nWI' },
  { id: 'C43', code: 'CAPIF(25)005_01', committeeId: 'SDG_OPENCAPIF', meetingId: 'MTG_CAPIF_25_02', date: '2025-10-11', memberId: 'M34', memberName: 'Red Hat Europe', title: 'Kubernetes Helm Chart Deployment Guide', status: 'Approved', type: 'draft_WI' }
];

export const WORK_ITEMS: WorkItem[] = [
  // TC CYBER Work items
  {
    id: 'WI_CYB_01',
    code: 'DTS/CYBER-00085',
    reference: 'TS 103 850',
    title: 'Quantum-Safe Cryptography: State of the Art and Migration Guidelines',
    committeeId: 'TC_CYBER',
    deliverableType: 'TS',
    status: 'active',
    creationDate: '2024-02-15',
    targetPublicationDate: '2025-06-30',
    publicationDate: '2025-07-22',
    rapporteur: { name: 'Dr. Jean-Pierre Blanc', organization: 'Orange S.A.', email: 'jp.blanc@orange.com' },
    milestones: [
      { name: 'Early Draft', targetDate: '2024-05-30', achievedDate: '2024-06-15', delayDays: 16 },
      { name: 'Stable Draft', targetDate: '2024-11-30', achievedDate: '2024-12-20', delayDays: 20 },
      { name: 'TB Approval', targetDate: '2025-04-30', achievedDate: '2025-05-25', delayDays: 25 },
      { name: 'Publication', targetDate: '2025-06-30', achievedDate: '2025-07-22', delayDays: 22 }
    ],
    averageDelayDays: 20.8
  },
  {
    id: 'WI_CYB_02',
    code: 'DEN/CYBER-00120',
    reference: 'EN 303 645-2',
    title: 'Cyber Security for Consumer Internet of Things: Baseline Requirements part 2',
    committeeId: 'TC_CYBER',
    deliverableType: 'EN',
    status: 'published',
    creationDate: '2024-01-10',
    targetPublicationDate: '2025-03-31',
    publicationDate: '2025-04-15',
    rapporteur: { name: 'Dr. Marcus Weber', organization: 'BSI Germany', email: 'marcus.weber@bsi.bund.de' },
    milestones: [
      { name: 'Early Draft', targetDate: '2024-04-30', achievedDate: '2024-04-25', delayDays: -5 },
      { name: 'Stable Draft', targetDate: '2024-09-30', achievedDate: '2024-10-10', delayDays: 10 },
      { name: 'TB Approval', targetDate: '2025-01-31', achievedDate: '2025-02-15', delayDays: 15 },
      { name: 'Publication', targetDate: '2025-03-31', achievedDate: '2025-04-15', delayDays: 15 }
    ],
    averageDelayDays: 8.75
  },
  {
    id: 'WI_CYB_03',
    code: 'DTR/CYBER-00135',
    reference: 'TR 103 135',
    title: 'Study on Cyber Resilience Act (CRA) conformity assessment workflows for telecom equipment',
    committeeId: 'TC_CYBER',
    deliverableType: 'TR',
    status: 'new',
    creationDate: '2025-04-14',
    targetPublicationDate: '2026-03-31',
    rapporteur: { name: 'Sylvie Dupont', organization: 'ANSSI', email: 'sylvie.dupont@anssi.gouv.fr' },
    milestones: [
      { name: 'Early Draft', targetDate: '2025-08-31', achievedDate: '2025-09-20', delayDays: 20 },
      { name: 'Stable Draft', targetDate: '2025-12-15', delayDays: 0 }
    ],
    averageDelayDays: 20.0
  },
  {
    id: 'WI_CYB_04',
    code: 'DTS/CYBER-00140',
    reference: 'TS 103 140',
    title: 'Security Requirements for Generative AI deployment in Telco Operations',
    committeeId: 'TC_CYBER',
    deliverableType: 'TS',
    status: 'active',
    creationDate: '2025-01-20',
    targetPublicationDate: '2025-11-30',
    rapporteur: null, // NO RAPPORTEUR -> Warning flag!
    milestones: [
      { name: 'Early Draft', targetDate: '2025-05-30', achievedDate: '2025-07-15', delayDays: 46 },
      { name: 'Stable Draft', targetDate: '2025-09-30', delayDays: 0 }
    ],
    averageDelayDays: 46.0
  },
  {
    id: 'WI_CYB_05',
    code: 'DTS/CYBER-00099',
    reference: 'TS 103 099',
    title: 'Legacy WEP and 3DES Deprecation and Transition Guide',
    committeeId: 'TC_CYBER',
    deliverableType: 'TS',
    status: 'stopped',
    creationDate: '2023-09-01',
    targetPublicationDate: '2024-12-31',
    stoppedDate: '2025-01-20',
    rapporteur: { name: 'Klaus Lindner', organization: 'Legacy Systems Ltd', email: 'klaus@lsl.ie' },
    milestones: [
      { name: 'Early Draft', targetDate: '2024-01-30', achievedDate: '2024-04-15', delayDays: 75 }
    ],
    averageDelayDays: 75.0
  },
  {
    id: 'WI_CYB_06',
    code: 'DEN/CYBER-00150',
    reference: 'EN 304 150',
    title: 'Harmonised Standard for Radio Equipment Directive (RED) Article 3.3(d)(e)(f)',
    committeeId: 'TC_CYBER',
    deliverableType: 'EN',
    status: 'active',
    creationDate: '2024-11-15',
    targetPublicationDate: '2026-05-31',
    rapporteur: { name: 'Dr. Marcus Weber', organization: 'BSI Germany', email: 'marcus.weber@bsi.bund.de' },
    milestones: [
      { name: 'Early Draft', targetDate: '2025-03-31', achievedDate: '2025-04-10', delayDays: 10 },
      { name: 'Stable Draft', targetDate: '2025-09-30', achievedDate: '2025-10-25', delayDays: 25 },
      { name: 'TB Approval', targetDate: '2026-01-31', delayDays: 0 }
    ],
    averageDelayDays: 17.5
  },
  {
    id: 'WI_CYB_07',
    code: 'DTS/CYBER-00155',
    reference: 'TS 103 155',
    title: 'Zero Trust Network Architecture Verification Profile',
    committeeId: 'TC_CYBER',
    deliverableType: 'TS',
    status: 'active',
    creationDate: '2025-04-15',
    targetPublicationDate: '2026-06-30',
    rapporteur: { name: 'Dr. Marcus Weber', organization: 'BSI Germany', email: 'marcus.weber@bsi.bund.de' },
    milestones: [
      { name: 'Early Draft', targetDate: '2025-09-30', achievedDate: '2025-10-15', delayDays: 15 }
    ],
    averageDelayDays: 15.0
  },
  {
    id: 'WI_CYB_08',
    code: 'DTR/CYBER-00160',
    reference: 'TR 103 160',
    title: 'NIS2 Implementation and Incident Reporting Guidance for Telecom Entities',
    committeeId: 'TC_CYBER',
    deliverableType: 'TR',
    status: 'published',
    creationDate: '2024-05-01',
    targetPublicationDate: '2025-09-30',
    publicationDate: '2025-10-18',
    rapporteur: { name: 'Dr. Marcus Weber', organization: 'BSI Germany', email: 'marcus.weber@bsi.bund.de' },
    milestones: [
      { name: 'Early Draft', targetDate: '2024-09-30', achievedDate: '2024-10-05', delayDays: 5 },
      { name: 'Stable Draft', targetDate: '2025-02-28', achievedDate: '2025-03-10', delayDays: 10 },
      { name: 'Publication', targetDate: '2025-09-30', achievedDate: '2025-10-18', delayDays: 18 }
    ],
    averageDelayDays: 11.0
  },
  {
    id: 'WI_CYB_09',
    code: 'DTS/CYBER-00165',
    reference: 'TS 103 165',
    title: 'Post-Quantum Key Encapsulation Mechanisms in Telecom Core Protocols',
    committeeId: 'TC_CYBER',
    deliverableType: 'TS',
    status: 'new',
    creationDate: '2026-01-20',
    targetPublicationDate: '2026-12-15',
    rapporteur: { name: 'Dr. Marcus Weber', organization: 'BSI Germany', email: 'marcus.weber@bsi.bund.de' },
    milestones: [
      { name: 'Early Draft', targetDate: '2026-05-30', delayDays: 0 }
    ],
    averageDelayDays: 0
  },

  // ISG F5G Work items
  {
    id: 'WI_F5G_01',
    code: 'DGS/F5G-0014',
    reference: 'GS F5G 014',
    title: 'F5G-Advanced Architecture Release 3: Optical Autonomous Networks',
    committeeId: 'ISG_F5G',
    deliverableType: 'GS',
    status: 'active',
    creationDate: '2024-03-01',
    targetPublicationDate: '2025-08-31',
    publicationDate: '2025-09-15',
    rapporteur: { name: 'Li Wei', organization: 'Huawei Technologies', email: 'li.wei@huawei.com' },
    milestones: [
      { name: 'Early Draft', targetDate: '2024-07-30', achievedDate: '2024-08-15', delayDays: 16 },
      { name: 'Publication', targetDate: '2025-08-31', achievedDate: '2025-09-15', delayDays: 15 }
    ],
    averageDelayDays: 15.5
  },
  {
    id: 'WI_F5G_02',
    code: 'DGR/F5G-0018',
    reference: 'GR F5G 018',
    title: 'Green Optical Transmission Metrics and Carbon Footprint Analysis',
    committeeId: 'ISG_F5G',
    deliverableType: 'GR',
    status: 'published',
    creationDate: '2024-06-15',
    targetPublicationDate: '2025-05-31',
    publicationDate: '2025-05-20',
    rapporteur: { name: 'Christophe Renaud', organization: 'Orange S.A.', email: 'c.renaud@orange.com' },
    milestones: [
      { name: 'Early Draft', targetDate: '2024-10-31', achievedDate: '2024-10-25', delayDays: -6 },
      { name: 'Publication', targetDate: '2025-05-31', achievedDate: '2025-05-20', delayDays: -11 }
    ],
    averageDelayDays: -8.5
  },
  {
    id: 'WI_F5G_03',
    code: 'DGS/F5G-0022',
    reference: 'GS F5G 022',
    title: 'FTTR Phase 2: Industrial and Multi-Dwelling Fiber Distribution',
    committeeId: 'ISG_F5G',
    deliverableType: 'GS',
    status: 'new',
    creationDate: '2025-02-10',
    targetPublicationDate: '2026-04-30',
    rapporteur: null, // NO RAPPORTEUR WARNING!
    milestones: [
      { name: 'Early Draft', targetDate: '2025-07-31', delayDays: 0 }
    ],
    averageDelayDays: 0
  },

  // SDG OpenCAPIF Work items
  {
    id: 'WI_CAPIF_01',
    code: 'DGR/SDG-CAPIF-004',
    reference: 'GR SDG CAPIF 004',
    title: 'Common API Framework Release 4 Architecture and Integration Guide',
    committeeId: 'SDG_OPENCAPIF',
    deliverableType: 'GR',
    status: 'published',
    creationDate: '2024-08-01',
    targetPublicationDate: '2025-04-30',
    publicationDate: '2025-05-02',
    rapporteur: { name: 'Diego Lopez', organization: 'Telefonica S.A.', email: 'diego.lopez@telefonica.com' },
    milestones: [
      { name: 'Early Draft', targetDate: '2024-11-15', achievedDate: '2024-11-20', delayDays: 5 },
      { name: 'Publication', targetDate: '2025-04-30', achievedDate: '2025-05-02', delayDays: 2 }
    ],
    averageDelayDays: 3.5
  },
  {
    id: 'WI_CAPIF_02',
    code: 'DGS/SDG-CAPIF-005',
    reference: 'GS SDG CAPIF 005',
    title: 'CAMARA Interoperability Profile and Security Token Exchange',
    committeeId: 'SDG_OPENCAPIF',
    deliverableType: 'GS',
    status: 'active',
    creationDate: '2025-03-24',
    targetPublicationDate: '2026-01-31',
    rapporteur: { name: 'Diego Lopez', organization: 'Telefonica S.A.', email: 'diego.lopez@telefonica.com' },
    milestones: [
      { name: 'Early Draft', targetDate: '2025-07-31', achievedDate: '2025-08-10', delayDays: 10 }
    ],
    averageDelayDays: 10.0
  }
];

export const OFFICIALS: Official[] = [
  // TC CYBER Officials
  {
    id: 'OFF_01',
    committeeId: 'TC_CYBER',
    name: 'Charles Brookson',
    organization: 'Zeata Monitoring Ltd',
    role: 'Chair',
    termStartDate: '2023-04-01',
    termEndDate: '2025-03-31',
    email: 'charles.brookson@zeata.co.uk'
  },
  {
    id: 'OFF_02',
    committeeId: 'TC_CYBER',
    name: 'Dr. Scott Cadzow',
    organization: 'C3L',
    role: 'Vice-Chair',
    termStartDate: '2023-11-01',
    termEndDate: '2025-10-31',
    email: 'scott@cadzow.com'
  },
  {
    id: 'OFF_03',
    committeeId: 'TC_CYBER',
    name: 'Gareth Niblett',
    organization: 'BlackBerry UK',
    role: 'Vice-Chair',
    termStartDate: '2024-05-01',
    termEndDate: '2026-04-30',
    email: 'gniblett@blackberry.com'
  },
  {
    id: 'OFF_04',
    committeeId: 'TC_CYBER',
    name: 'Alexandre Martin',
    organization: 'ETSI Secretariat',
    role: 'Secretary',
    termStartDate: '2022-01-01',
    termEndDate: '2027-12-31',
    email: 'alexandre.martin@etsi.org'
  },

  // ISG F5G Officials
  {
    id: 'OFF_10',
    committeeId: 'ISG_F5G',
    name: 'Olivier Ferveur',
    organization: 'Post Luxembourg',
    role: 'Chair',
    termStartDate: '2024-02-01',
    termEndDate: '2026-01-31',
    email: 'olivier.ferveur@post.lu'
  },
  {
    id: 'OFF_11',
    committeeId: 'ISG_F5G',
    name: 'Marcus Brunner',
    organization: 'Huawei Technologies',
    role: 'Vice-Chair',
    termStartDate: '2024-02-01',
    termEndDate: '2026-01-31',
    email: 'marcus.brunner@huawei.com'
  },

  // SDG OpenCAPIF Officials
  {
    id: 'OFF_20',
    committeeId: 'SDG_OPENCAPIF',
    name: 'Diego Lopez',
    organization: 'Telefonica S.A.',
    role: 'SDG_Lead',
    termStartDate: '2023-09-01',
    termEndDate: '2025-08-31',
    email: 'diego.lopez@telefonica.com'
  }
];

export const LIAISONS: LiaisonStatement[] = [
  // TC CYBER 2024 LS
  {
    id: 'LS_24_01',
    committeeId: 'TC_CYBER',
    direction: 'IN',
    partnerOrganization: '3GPP SA3',
    subject: 'Request for feedback on PQC cipher suites for 5G-Advanced',
    date: '2024-03-12',
    status: 'Answered'
  },
  {
    id: 'LS_24_02',
    committeeId: 'TC_CYBER',
    direction: 'OUT',
    partnerOrganization: 'CEN/CENELEC JTC 13',
    subject: 'Preliminary exchange on Cyber Resilience Act standardisation roadmap',
    date: '2024-06-25',
    status: 'Closed'
  },
  {
    id: 'LS_24_03',
    committeeId: 'TC_CYBER',
    direction: 'IN',
    partnerOrganization: 'ITU-T SG17',
    subject: 'Liaison on Zero Trust guidelines and network security baselines',
    date: '2024-10-18',
    status: 'Answered'
  },

  // TC CYBER 2025 LS
  {
    id: 'LS_01',
    committeeId: 'TC_CYBER',
    direction: 'IN',
    partnerOrganization: '3GPP SA3',
    subject: 'Feedback on Zero Trust Architecture and Authentication Vectors',
    date: '2025-01-14',
    status: 'Answered'
  },
  {
    id: 'LS_02',
    committeeId: 'TC_CYBER',
    direction: 'OUT',
    partnerOrganization: 'CEN/CENELEC JTC 13',
    subject: 'Coordination on European Cyber Resilience Act (CRA) Standardisation Mandate',
    date: '2025-02-05',
    status: 'Closed'
  },
  {
    id: 'LS_03',
    committeeId: 'TC_CYBER',
    direction: 'IN',
    partnerOrganization: 'ITU-T SG17',
    subject: 'Invitation to collaborate on Post-Quantum Cryptography Migration Roadmaps',
    date: '2025-04-18',
    status: 'Answered'
  },
  {
    id: 'LS_04',
    committeeId: 'TC_CYBER',
    direction: 'OUT',
    partnerOrganization: 'ENISA',
    subject: 'ETSI TC CYBER deliverables mapping against EU Cybersecurity Certification Schemes',
    date: '2025-07-10',
    status: 'Closed'
  },
  {
    id: 'LS_05',
    committeeId: 'TC_CYBER',
    direction: 'OUT',
    partnerOrganization: '3GPP SA3',
    subject: 'Transmittal of Draft TS 103 850 on Quantum-Safe Cryptography',
    date: '2025-10-25',
    status: 'Closed'
  },
  {
    id: 'LS_06',
    committeeId: 'TC_CYBER',
    direction: 'IN',
    partnerOrganization: 'ISO/IEC JTC 1/SC 27',
    subject: 'Liaison regarding ISO/IEC 27402 IoT device baseline alignment',
    date: '2025-11-12',
    status: 'Received'
  },

  // TC CYBER 2026 LS
  {
    id: 'LS_07',
    committeeId: 'TC_CYBER',
    direction: 'IN',
    partnerOrganization: 'CEN/CENELEC JTC 13',
    subject: 'Updated Joint Working Plan on CRA Harmonized Standards',
    date: '2026-01-22',
    status: 'Received'
  },
  {
    id: 'LS_08',
    committeeId: 'TC_CYBER',
    direction: 'OUT',
    partnerOrganization: 'ITU-T SG17',
    subject: 'Response on Post-Quantum Cryptography Algorithms and Key Sizes',
    date: '2026-02-18',
    status: 'Closed'
  },

  // ISG F5G LS
  {
    id: 'LS_10',
    committeeId: 'ISG_F5G',
    direction: 'OUT',
    partnerOrganization: 'Broadband Forum',
    subject: 'Liaison Statement on FTTR Architecture YANG Data Models',
    date: '2025-09-10',
    status: 'Closed'
  },
  {
    id: 'LS_11',
    committeeId: 'ISG_F5G',
    direction: 'IN',
    partnerOrganization: 'ITU-T SG15',
    subject: 'Information on 50G-PON Standardization Progress and Schedule',
    date: '2025-05-18',
    status: 'Answered'
  },

  // SDG OpenCAPIF LS
  {
    id: 'LS_20',
    committeeId: 'SDG_OPENCAPIF',
    direction: 'OUT',
    partnerOrganization: 'CAMARA Alliance',
    subject: 'Integration Blueprint between OpenCAPIF and CAMARA Gateway',
    date: '2025-04-02',
    status: 'Closed'
  },
  {
    id: 'LS_21',
    committeeId: 'SDG_OPENCAPIF',
    direction: 'IN',
    partnerOrganization: '3GPP SA6',
    subject: 'CAPIF API Compliance and Feedback on Release 18',
    date: '2025-10-20',
    status: 'Received'
  }
];
