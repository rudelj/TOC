export type CommitteeType = 'TC' | 'ISG' | 'SDG' | 'SC' | 'TB';

export interface Committee {
  id: string;
  name: string;
  code: string;
  type: CommitteeType;
  description: string;
  leadTechnicalOfficer: string;
  leadTechnicalOfficerEmail?: string | null;
  mailingList?: string | null;
  subgroupsCount?: number;
  tbId?: number;
}

export interface WorkingGroup {
  id: string;
  tbId: number;
  code: string;
  name: string;
  type: string; // WG, TG, AH, SUB, CC
  committeeId: string;
  parentCode: string;
  leadTechnicalOfficer: string;
}

export type MeetingPlenaryType = 'PL' | 'ad_hoc';
export type MeetingLocationType = 'F2F' | 'remote' | 'hybrid';
export type MeetingBodyType = 'WG' | 'TC';

export interface Meeting {
  id: string;
  tbId?: number;
  subgroupName?: string;
  committeeId: string;
  name: string;
  date: string; // YYYY-MM-DD
  plenaryType: MeetingPlenaryType;
  locationType: MeetingLocationType;
  bodyType: MeetingBodyType;
  participantsCount: number;
  delegatesRegistered: number | null;
  contributionsSubmitted: number; // excluding revised & withdrawn
  contributionsRevised: number;
  contributionsWithdrawn: number;
  contributionsAddressed: number;
}

export interface Member {
  id: string;
  name: string;
  acronym: string;
  country: string;
  committeeId: string;
  joinedDate: string; // YYYY-MM-DD
  leftDate?: string; // YYYY-MM-DD if left
  status: 'active' | 'joined' | 'left';
}

export type ContributionStatus = string;
export type ContributionType = string;

export interface Contribution {
  id: string;
  code: string;
  committeeId: string;
  meetingId?: string;
  date: string; // YYYY-MM-DD
  memberId: string;
  memberName: string;
  title: string;
  status: ContributionStatus;
  type: ContributionType;
  meetingName?: string;
}

export type DeliverableType = 'TR' | 'TS' | 'GR' | 'GS' | 'EN' | 'EG';
export type WorkItemStatus = 'active' | 'new' | 'stopped' | 'published';

export interface WorkItemMilestone {
  name: string; // e.g. Early Draft, Stable Draft, TB Approval, Publication
  targetDate: string;
  achievedDate?: string;
  delayDays: number;
}

export interface WorkItem {
  id: string;
  wkiId?: number;
  code: string; // e.g. DTS/CYBER-00120
  reference: string; // e.g. TS 103 120
  etsiNumber?: string; // e.g. 104 146
  title: string;
  scope?: string;
  committeeId: string;
  subgroupName?: string; // e.g. CYBER QSC
  deliverableType: DeliverableType;
  status: WorkItemStatus;
  currentStatus?: string; // exact raw status from WPM, e.g. "WI proposed to TB", "Early draft", "Stable draft", "TB approval", "Published"
  version?: string; // e.g. 1.1.1
  effectivePeriodStatus?: WorkItemStatus;
  creationDate: string;
  targetPublicationDate: string;
  publicationDate?: string;
  stoppedDate?: string;
  isLate?: boolean;
  supportingCompanies?: string; // Supporting member organizations
  stfNumber?: string;
  wpmUrl?: string; // direct portal link to WPM
  pubUrl?: string; // direct link to PDF deliverable
  tbAdoptionDate?: string;
  wgAppPlan?: string;
  tbAppPlan?: string;
  pubPlan?: string;
  nextStatus?: string;
  nextTargetDate?: string;
  rapporteur: {
    name: string;
    organization: string;
    email: string;
  } | null;
  milestones: WorkItemMilestone[];
  averageDelayDays: number;
}

export type OfficialRole =
  | 'Chair'
  | 'Vice-Chair'
  | 'WG_Chair'
  | 'SDG_Lead'
  | 'Secretary'
  | 'Technical Officer'
  | 'Support Assistant'
  | 'Support Coordinator'
  | 'Technical Manager'
  | string;

export interface Official {
  id: string;
  personId?: number | null;
  tbId?: number;
  committeeId: string;
  name: string;
  cleanName?: string;
  title?: string; // Mr., Mrs., Dr.
  organization: string;
  role: OfficialRole;
  rawRole?: string; // Chairman, ViceChairman, SECRETARY, TECHN_OFFICE, Supp. Assist, Supp. Coord
  bodyType?: string; // TC, ISG, WG
  subgroupTitle?: string;
  sortKey?: number;
  termStartDate: string;
  termEndDate: string;
  email: string;
  photoUrl?: string;
}

export type LiaisonDirection = 'IN' | 'OUT';

export interface LiaisonStatement {
  id: string;
  code?: string; // e.g. CYBER(26)49b001r1
  committeeId: string;
  direction: LiaisonDirection;
  partnerOrganization: string; // e.g. 3GPP, ITU-T SG17, IEEE, CEN/CENELEC
  subject: string;
  date: string;
  status: string;
  meetingName?: string; // e.g. CYBER#49c
}

export type GroupCategoryFilter = 'ALL' | 'TC' | 'ISG' | 'SDG' | 'OTHER';

export interface FilterState {
  groupCategory: GroupCategoryFilter;
  committeeId: string; // 'ALL' or specific committee ID
  year: number;
  month: number; // 0 = all year, 1-12 = Jan-Dec
  viewMode: 'monthly' | 'yearly';
}
