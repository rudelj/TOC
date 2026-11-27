export type CommitteeType = 'TC' | 'ISG' | 'SDG' | 'SC' | 'TB';

export interface Committee {
  id: string;
  name: string;
  code: string;
  type: CommitteeType;
  description: string;
  leadTechnicalOfficer: string;
  subgroupsCount?: number;
}

export type MeetingPlenaryType = 'PL' | 'ad_hoc';
export type MeetingLocationType = 'F2F' | 'remote' | 'hybrid';
export type MeetingBodyType = 'WG' | 'TC';

export interface Meeting {
  id: string;
  committeeId: string;
  name: string;
  date: string; // YYYY-MM-DD
  plenaryType: MeetingPlenaryType;
  locationType: MeetingLocationType;
  bodyType: MeetingBodyType;
  participantsCount: number;
  delegatesRegistered: number;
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

export type ContributionStatus = 'Approved' | 'Noted' | 'Revised' | 'Withdrawn' | 'Postponed' | 'Rejected';
export type ContributionType = 'nWI' | 'draft_WI' | 'discussion' | 'LS' | 'other';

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
  code: string; // e.g. DTS/CYBER-00120
  reference: string; // e.g. TS 103 120
  title: string;
  committeeId: string;
  deliverableType: DeliverableType;
  status: WorkItemStatus;
  effectivePeriodStatus?: WorkItemStatus;
  creationDate: string;
  targetPublicationDate: string;
  publicationDate?: string;
  stoppedDate?: string;
  rapporteur: {
    name: string;
    organization: string;
    email: string;
  } | null;
  milestones: WorkItemMilestone[];
  averageDelayDays: number;
}

export type OfficialRole = 'Chair' | 'Vice-Chair' | 'WG_Chair' | 'SDG_Lead' | 'Secretary';

export interface Official {
  id: string;
  committeeId: string;
  name: string;
  organization: string;
  role: OfficialRole;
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
