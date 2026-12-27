import {
  Committee,
  Meeting,
  Member,
  Contribution,
  WorkItem,
  Official,
  LiaisonStatement,
  FilterState,
  ContributionStatus,
  ContributionType,
  DeliverableType,
  WorkItemStatus
} from '../types';

export interface MeetingsKPIResult {
  totalMeetings: number;
  plenaryCount: number;
  adHocCount: number;
  f2fCount: number;
  remoteCount: number;
  hybridCount: number;
  wgCount: number;
  tcCount: number;
  totalParticipants: number;
  totalDelegates: number;
  participationRatio: number; // percentage
  contributionsSubmitted: number; // excluding revised & withdrawn
  contributionsRevised: number;
  contributionsWithdrawn: number;
  contributionsAddressed: number;
  addressedRatio: number; // percentage
  meetingsList: Meeting[];
}

export interface MemberContributionStat {
  memberId: string;
  name: string;
  acronym: string;
  country: string;
  contributionsCount: number;
  percentageOfTotal: number;
}

export interface MembersKPIResult {
  totalActiveMembers: number;
  newMembersCount: number;
  newMembers: Member[];
  leftMembersCount: number;
  leftMembers: Member[];
  netMemberGrowth: number;
  topContributors: MemberContributionStat[];
  top5ContributionShare: number; // percentage
  allContributors: MemberContributionStat[];
}

export interface ContributionsKPIResult {
  totalContributions: number;
  byStatus: Record<ContributionStatus, number>;
  byType: Record<ContributionType, number>;
  approvalRate: number; // percentage
  contributionsList: Contribution[];
}

export interface RapporteurWorkload {
  name: string;
  organization: string;
  email: string;
  activeWIsCount: number;
  workItems: WorkItem[];
  isOverloaded: boolean; // >= 2 active WIs
}

export interface WorkItemsKPIResult {
  totalActiveWIs: number;
  newWIsCount: number;
  stoppedWIsCount: number;
  publicationsCount: number;
  publicationsByType: Record<DeliverableType, number>;
  activeWIsByType: Record<DeliverableType, number>;
  milestoneAverageDelayDays: number;
  wiWithoutRapporteurCount: number;
  wiWithoutRapporteurList: WorkItem[];
  overloadedRapporteurs: RapporteurWorkload[];
  allRapporteursWorkload: RapporteurWorkload[];
  workItemsList: WorkItem[];
}

export interface OfficialAlert {
  official: Official;
  committeeName: string;
  daysRemaining: number;
  alertLevel: 'expired' | 'critical' | 'warning' | 'normal';
  recommendation: string;
}

export interface OfficialsKPIResult {
  totalOfficials: number;
  officialsList: Official[];
  alerts: OfficialAlert[];
  urgentCandidatureNeededCount: number;
}

export interface ExternalRelationsKPIResult {
  totalLS: number;
  lsInCount: number;
  lsOutCount: number;
  byPartner: Record<string, { in: number; out: number; total: number }>;
  byStatus: Record<string, number>;
  liaisonsList: LiaisonStatement[];
}

export interface MonthlyTrendPoint {
  monthIndex: number; // 1-12
  monthLabel: string;
  meetingsCount: number;
  participants: number;
  contributions: number;
  newWIs: number;
  publications: number;
  lsIn: number;
  lsOut: number;
}

export interface CompleteDashboardKPIs {
  meetings: MeetingsKPIResult;
  members: MembersKPIResult;
  contributions: ContributionsKPIResult;
  workItems: WorkItemsKPIResult;
  officials: OfficialsKPIResult;
  externalRelations: ExternalRelationsKPIResult;
  monthlyTrends: MonthlyTrendPoint[];
}

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

export function normalizeContributionStatus(status: string): string {
  const s = (status || '').trim().toLowerCase();
  if (s === 'accepted' || s === 'approved') return 'Approved';
  if (s === 'noted') return 'Noted';
  if (s === 'revised') return 'Revised';
  if (s === 'withdrawn') return 'Withdrawn';
  if (s === 'postponed') return 'Postponed';
  if (s === 'rejected') return 'Rejected';
  if (s === 'available') return 'Available';
  if (s === 'reserved') return 'Reserved';
  return status || 'Available';
}

export function normalizeContributionType(
  type: string
): 'nWI' | 'draft_WI' | 'discussion' | 'LS' | 'other' {
  const t = (type || '').trim().toLowerCase();
  if (t === 'nwi' || t.includes('new work')) return 'nWI';
  if (t.includes('draft') || t === 'cr' || t === 'draft_wi') return 'draft_WI';
  if (t.startsWith('ls') || t.includes('liaison')) return 'LS';
  if (t === 'discussion' || t === 'agenda' || t === 'report' || t === 'boardcontribution') {
    return 'discussion';
  }
  return 'other';
}

export function getFilterPeriodBounds(filter: FilterState): { start: Date; end: Date } {
  if (filter.month === 0) {
    // Entire year: Jan 1 00:00:00 to Dec 31 23:59:59
    return {
      start: new Date(filter.year, 0, 1, 0, 0, 0),
      end: new Date(filter.year, 11, 31, 23, 59, 59)
    };
  } else {
    // Specific month: 1st of month to last day of month
    return {
      start: new Date(filter.year, filter.month - 1, 1, 0, 0, 0),
      end: new Date(filter.year, filter.month, 0, 23, 59, 59)
    };
  }
}

export function isDateInFilter(dateStr: string, filter: FilterState): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return false;

  const year = d.getFullYear();
  const month = d.getMonth() + 1; // 1-12

  if (filter.year !== year) return false;
  if (filter.month > 0 && filter.month !== month) return false;

  return true;
}

export function computeDashboardKPIs(
  filter: FilterState,
  allCommittees: Committee[],
  allMeetings: Meeting[],
  allMembers: Member[],
  allContributions: Contribution[],
  allWorkItems: WorkItem[],
  allOfficials: Official[],
  allLiaisons: LiaisonStatement[]
): CompleteDashboardKPIs {
  const { start: periodStart, end: periodEnd } = getFilterPeriodBounds(filter);

  // 1. Filter dataset by committee and group category (TC, ISG, SDG, SC/TB)
  const committeeFilter = (itemCommitteeId: string) => {
    if (filter.committeeId !== 'ALL') {
      return itemCommitteeId === filter.committeeId;
    }
    if (filter.groupCategory && filter.groupCategory !== 'ALL') {
      const committeeObj = allCommittees.find((c) => c.id === itemCommitteeId);
      if (!committeeObj) return false;
      if (filter.groupCategory === 'OTHER') {
        return committeeObj.type === 'SC' || committeeObj.type === 'TB';
      }
      return committeeObj.type === filter.groupCategory;
    }
    return true;
  };

  const filteredMeetings = allMeetings.filter(
    (m) => committeeFilter(m.committeeId) && isDateInFilter(m.date, filter)
  );

  const filteredContributions = allContributions.filter(
    (c) => committeeFilter(c.committeeId) && isDateInFilter(c.date, filter)
  );

  const filteredLiaisons = allLiaisons.filter(
    (ls) => committeeFilter(ls.committeeId) && isDateInFilter(ls.date, filter)
  );

  // 2. MEETINGS KPIs (Discrete events in period)
  let plenaryCount = 0;
  let adHocCount = 0;
  let f2fCount = 0;
  let remoteCount = 0;
  let hybridCount = 0;
  let wgCount = 0;
  let tcCount = 0;
  let totalParticipants = 0;
  let totalDelegates = 0;
  let participantsWithInvited = 0;
  let contributionsSubmitted = 0;
  let contributionsRevised = 0;
  let contributionsWithdrawn = 0;
  let contributionsAddressed = 0;

  filteredMeetings.forEach((m) => {
    if (m.plenaryType === 'PL') plenaryCount++;
    else adHocCount++;

    if (m.locationType === 'F2F') f2fCount++;
    else if (m.locationType === 'remote') remoteCount++;
    else hybridCount++;

    if (m.bodyType === 'WG') wgCount++;
    else tcCount++;

    totalParticipants += m.participantsCount;
    if (m.delegatesRegistered !== null && m.delegatesRegistered > 0) {
      totalDelegates += m.delegatesRegistered;
      participantsWithInvited += m.participantsCount;
    }
    contributionsSubmitted += m.contributionsSubmitted;
    contributionsRevised += m.contributionsRevised;
    contributionsWithdrawn += m.contributionsWithdrawn;
    contributionsAddressed += m.contributionsAddressed;
  });

  const participationRatio = totalDelegates > 0
    ? Math.round((participantsWithInvited / totalDelegates) * 100)
    : 0;

  const addressedRatio = contributionsSubmitted > 0
    ? Math.round((contributionsAddressed / contributionsSubmitted) * 100)
    : 0;

  const meetingsKPI: MeetingsKPIResult = {
    totalMeetings: filteredMeetings.length,
    plenaryCount,
    adHocCount,
    f2fCount,
    remoteCount,
    hybridCount,
    wgCount,
    tcCount,
    totalParticipants,
    totalDelegates,
    participationRatio,
    contributionsSubmitted,
    contributionsRevised,
    contributionsWithdrawn,
    contributionsAddressed,
    addressedRatio,
    meetingsList: filteredMeetings.sort((a, b) => b.date.localeCompare(a.date))
  };

  // 3. MEMBERS KPIs (Continuous active roster during period + discrete join/leave events)
  const scopeMembers = allMembers.filter((m) => committeeFilter(m.committeeId));
  const newMembers = scopeMembers.filter((m) => isDateInFilter(m.joinedDate, filter));
  const leftMembers = scopeMembers.filter((m) => m.leftDate && isDateInFilter(m.leftDate, filter));

  // A member was active in this period if joined on/before periodEnd and not departed before periodStart
  const activeMembersInPeriod = scopeMembers.filter((m) => {
    const joined = new Date(m.joinedDate);
    if (joined > periodEnd) return false;
    if (m.leftDate) {
      const left = new Date(m.leftDate);
      if (left < periodStart) return false;
    }
    return true;
  });
  const totalActiveMembers = activeMembersInPeriod.length;

  // Aggregate contributions per member
  const memberContribMap: Record<string, MemberContributionStat> = {};
  filteredContributions.forEach((c) => {
    if (!memberContribMap[c.memberId]) {
      memberContribMap[c.memberId] = {
        memberId: c.memberId,
        name: c.memberName,
        acronym: c.memberName.split(' ')[0],
        country: '',
        contributionsCount: 0,
        percentageOfTotal: 0
      };
    }
    memberContribMap[c.memberId].contributionsCount++;
  });

  const totalContribCount = filteredContributions.length;
  const allContributorsList = Object.values(memberContribMap)
    .map((stat) => ({
      ...stat,
      percentageOfTotal: totalContribCount > 0
        ? Math.round((stat.contributionsCount / totalContribCount) * 100)
        : 0
    }))
    .sort((a, b) => b.contributionsCount - a.contributionsCount);

  // Exclude internal ETSI / Secretariat / Chair pseudo-contributors from Top 5 Member Contributors
  const isInternalOrChairContributor = (name: string): boolean => {
    const n = (name || '').trim().toLowerCase();
    if (!n) return true;
    if (n === 'etsi' || n === 'etsi secretariat' || n === 'secretariat') return true;
    if (n.includes('etsi secretariat')) return true;
    if (n.includes('european telecommunications standards institute')) return true;
    if (n === 'wg/tg chair' || n === 'chair' || n === 'tc chair' || n === 'isg chair' || n === 'rapporteur') return true;
    if (/^(chair|vice[- ]?chair|secretary|rapporteur|wg\/tg|etsi)\b/.test(n) && !n.includes('gmbh') && !n.includes('ltd') && !n.includes('inc')) {
      return true;
    }
    return false;
  };

  const top5Contributors = allContributorsList
    .filter((stat) => !isInternalOrChairContributor(stat.name))
    .slice(0, 5);
  const top5TotalContributions = top5Contributors.reduce((sum, c) => sum + c.contributionsCount, 0);
  const top5Share = totalContribCount > 0
    ? Math.round((top5TotalContributions / totalContribCount) * 100)
    : 0;

  const membersKPI: MembersKPIResult = {
    totalActiveMembers,
    newMembersCount: newMembers.length,
    newMembers,
    leftMembersCount: leftMembers.length,
    leftMembers,
    netMemberGrowth: newMembers.length - leftMembers.length,
    topContributors: top5Contributors,
    top5ContributionShare: top5Share,
    allContributors: allContributorsList
  };

  // 4. CONTRIBUTIONS KPIs (Discrete events in period)
  const byStatus: Record<ContributionStatus, number> = {
    Approved: 0,
    Available: 0,
    Noted: 0,
    Revised: 0,
    Reserved: 0,
    Withdrawn: 0,
    Postponed: 0,
    Rejected: 0
  };

  const byType: Record<ContributionType, number> = {
    nWI: 0,
    draft_WI: 0,
    discussion: 0,
    LS: 0,
    other: 0
  };

  filteredContributions.forEach((c) => {
    const normStatus = normalizeContributionStatus(c.status);
    byStatus[normStatus] = (byStatus[normStatus] || 0) + 1;
    const normType = normalizeContributionType(c.type);
    byType[normType] = (byType[normType] || 0) + 1;
  });

  const approvalRate = filteredContributions.length > 0
    ? Math.round((byStatus.Approved / filteredContributions.length) * 100)
    : 0;

  const contributionsKPI: ContributionsKPIResult = {
    totalContributions: filteredContributions.length,
    byStatus,
    byType,
    approvalRate,
    contributionsList: filteredContributions.sort((a, b) => b.date.localeCompare(a.date))
  };

  // 5. WORK ITEMS KPIs (Continuous pipeline active in period + discrete creation/publication/stopping)
  const scopeWorkItems = allWorkItems.filter((wi) => committeeFilter(wi.committeeId));

  // A work item was active in this period if created before or during the period,
  // and wasn't stopped or published before the period started.
  const activeWIsInPeriod = scopeWorkItems.filter((wi) => {
    const created = new Date(wi.creationDate);
    if (created > periodEnd) return false;

    if (wi.stoppedDate) {
      const stopped = new Date(wi.stoppedDate);
      if (stopped < periodStart) return false;
    }

    if (wi.publicationDate) {
      const published = new Date(wi.publicationDate);
      if (published < periodStart) return false;
    }

    return true;
  });

  const newWIsInPeriod = scopeWorkItems.filter((wi) => isDateInFilter(wi.creationDate, filter));
  const stoppedWIsInPeriod = scopeWorkItems.filter(
    (wi) => wi.stoppedDate && isDateInFilter(wi.stoppedDate, filter)
  );
  const publicationsInPeriod = scopeWorkItems.filter(
    (wi) => wi.publicationDate && isDateInFilter(wi.publicationDate, filter)
  );

  const publicationsByType: Record<DeliverableType, number> = {
    TR: 0,
    TS: 0,
    GR: 0,
    GS: 0,
    EN: 0,
    EG: 0
  };
  publicationsInPeriod.forEach((wi) => {
    if (publicationsByType[wi.deliverableType] !== undefined) {
      publicationsByType[wi.deliverableType]++;
    }
  });

  const activeWIsByType: Record<DeliverableType, number> = {
    TR: 0,
    TS: 0,
    GR: 0,
    GS: 0,
    EN: 0,
    EG: 0
  };
  activeWIsInPeriod.forEach((wi) => {
    if (activeWIsByType[wi.deliverableType] !== undefined) {
      activeWIsByType[wi.deliverableType]++;
    }
  });

  // Calculate milestone average delay safely
  const allDelays: number[] = [];
  activeWIsInPeriod.forEach((wi) => {
    (wi.milestones || []).forEach((m) => {
      if (m && m.achievedDate) {
        allDelays.push(m.delayDays || 0);
      }
    });
  });
  const milestoneAverageDelayDays = allDelays.length > 0
    ? Math.round(allDelays.reduce((a, b) => a + b, 0) / allDelays.length)
    : 0;

  // WIs without rapporteur in this active period
  const wiWithoutRapporteurList = activeWIsInPeriod.filter(
    (wi) => !wi.rapporteur || !wi.rapporteur.name
  );

  // Rapporteur workload mapping based on deliverables active in this period
  const rapporteurMap: Record<string, RapporteurWorkload> = {};
  activeWIsInPeriod.forEach((wi) => {
    if (wi.rapporteur && wi.rapporteur.name) {
      const org = wi.rapporteur.organization || 'ETSI Member';
      const key = `${wi.rapporteur.name} (${org})`;
      if (!rapporteurMap[key]) {
        rapporteurMap[key] = {
          name: wi.rapporteur.name,
          organization: org,
          email: wi.rapporteur.email || '',
          activeWIsCount: 0,
          workItems: [],
          isOverloaded: false
        };
      }
      rapporteurMap[key].activeWIsCount++;
      rapporteurMap[key].workItems.push(wi);
    }
  });

  const allRapporteursWorkload = Object.values(rapporteurMap).map((r) => ({
    ...r,
    isOverloaded: r.activeWIsCount >= 2 // 2 or more indicates risk of delay
  }));

  const overloadedRapporteurs = allRapporteursWorkload
    .filter((r) => r.isOverloaded)
    .sort((a, b) => b.activeWIsCount - a.activeWIsCount);

  // Filter the list of WIs displayed in the registry:
  // Items that were active, created, stopped, or published in this period
  const periodWorkItemsList = scopeWorkItems
    .filter((wi) => {
      const created = new Date(wi.creationDate);
      if (created > periodEnd) return false;

      if (isDateInFilter(wi.creationDate, filter)) return true;
      if (wi.publicationDate && isDateInFilter(wi.publicationDate, filter)) return true;
      if (wi.stoppedDate && isDateInFilter(wi.stoppedDate, filter)) return true;

      const notStoppedYet = !wi.stoppedDate || new Date(wi.stoppedDate) >= periodStart;
      const notPublishedYet = !wi.publicationDate || new Date(wi.publicationDate) >= periodStart;
      return notStoppedYet && notPublishedYet;
    })
    .map((wi) => {
      let effectiveStatus: WorkItemStatus = 'active';
      if (wi.stoppedDate && isDateInFilter(wi.stoppedDate, filter)) {
        effectiveStatus = 'stopped';
      } else if (wi.publicationDate && isDateInFilter(wi.publicationDate, filter)) {
        effectiveStatus = 'published';
      } else if (isDateInFilter(wi.creationDate, filter)) {
        effectiveStatus = 'new';
      } else {
        effectiveStatus = 'active';
      }
      return {
        ...wi,
        effectivePeriodStatus: effectiveStatus
      };
    });

  const workItemsKPI: WorkItemsKPIResult = {
    totalActiveWIs: activeWIsInPeriod.length,
    newWIsCount: newWIsInPeriod.length,
    stoppedWIsCount: stoppedWIsInPeriod.length,
    publicationsCount: publicationsInPeriod.length,
    publicationsByType,
    activeWIsByType,
    milestoneAverageDelayDays,
    wiWithoutRapporteurCount: wiWithoutRapporteurList.length,
    wiWithoutRapporteurList,
    overloadedRapporteurs,
    allRapporteursWorkload,
    workItemsList: periodWorkItemsList
  };

  // 6. OFFICIALS KPIs (Active mandates in period)
  const scopeOfficials = allOfficials.filter((o) => committeeFilter(o.committeeId));

  const activeOfficialsInPeriod = scopeOfficials.filter((off) => {
    const start = new Date(off.termStartDate);
    const end = new Date(off.termEndDate);
    return start <= periodEnd && end >= periodStart;
  });

  const alerts: OfficialAlert[] = [];
  activeOfficialsInPeriod.forEach((off) => {
    // Only elected leadership roles undergo member election / succession alerts
    const rawR = (off.rawRole || '').trim();
    const isStaff =
      rawR === 'TECHN_OFFICE' ||
      rawR === 'Supp. Assist' ||
      rawR === 'Supp. Coord' ||
      off.role === 'Technical Officer' ||
      off.role === 'Support Assistant' ||
      off.role === 'Support Coordinator';

    if (isStaff) {
      return;
    }

    const committee = allCommittees.find((c) => c.id === off.committeeId);
    const committeeName = committee ? committee.code : off.committeeId;
    const endDate = new Date(off.termEndDate);
    const diffTime = endDate.getTime() - periodEnd.getTime();
    const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (daysRemaining < 0) {
      alerts.push({
        official: off,
        committeeName,
        daysRemaining,
        alertLevel: 'expired',
        recommendation: `Mandate expired! Immediate call for candidatures & election required.`
      });
    } else if (daysRemaining <= 90) {
      alerts.push({
        official: off,
        committeeName,
        daysRemaining,
        alertLevel: 'critical',
        recommendation: `Term ends in ${daysRemaining} days. Launch Call for Candidatures at next plenary.`
      });
    } else if (daysRemaining <= 180) {
      alerts.push({
        official: off,
        committeeName,
        daysRemaining,
        alertLevel: 'warning',
        recommendation: `Term ends in ${Math.round(daysRemaining / 30)} months. Prepare succession planning.`
      });
    } else {
      alerts.push({
        official: off,
        committeeName,
        daysRemaining,
        alertLevel: 'normal',
        recommendation: `Mandate active until ${off.termEndDate}.`
      });
    }
  });

  const urgentCandidatureNeededCount = alerts.filter(
    (a) => a.alertLevel === 'expired' || a.alertLevel === 'critical'
  ).length;

  const officialsKPI: OfficialsKPIResult = {
    totalOfficials: activeOfficialsInPeriod.length,
    officialsList: activeOfficialsInPeriod,
    alerts: alerts.sort((a, b) => a.daysRemaining - b.daysRemaining),
    urgentCandidatureNeededCount
  };

  // 7. EXTERNAL RELATIONS (LIAISONS) KPIs
  let lsInCount = 0;
  let lsOutCount = 0;
  const byPartner: Record<string, { in: number; out: number; total: number }> = {};
  const byStatusLS: Record<string, number> = {};

  filteredLiaisons.forEach((ls) => {
    if (ls.direction === 'IN') lsInCount++;
    else lsOutCount++;

    if (!byPartner[ls.partnerOrganization]) {
      byPartner[ls.partnerOrganization] = { in: 0, out: 0, total: 0 };
    }
    if (ls.direction === 'IN') byPartner[ls.partnerOrganization].in++;
    else byPartner[ls.partnerOrganization].out++;
    byPartner[ls.partnerOrganization].total++;

    byStatusLS[ls.status] = (byStatusLS[ls.status] || 0) + 1;
  });

  const externalRelationsKPI: ExternalRelationsKPIResult = {
    totalLS: filteredLiaisons.length,
    lsInCount,
    lsOutCount,
    byPartner,
    byStatus: byStatusLS,
    liaisonsList: filteredLiaisons.sort((a, b) => b.date.localeCompare(a.date))
  };

  // 8. MONTHLY TRENDS (for the selected filter.year across all 12 months)
  const monthlyTrends: MonthlyTrendPoint[] = MONTH_NAMES.map((name, idx) => {
    const monthNum = idx + 1;
    const mFilter: FilterState = { ...filter, month: monthNum };

    const mMeetings = allMeetings.filter(
      (m) => committeeFilter(m.committeeId) && isDateInFilter(m.date, mFilter)
    );
    const mContribs = allContributions.filter(
      (c) => committeeFilter(c.committeeId) && isDateInFilter(c.date, mFilter)
    );
    const mNewWIs = allWorkItems.filter(
      (wi) => committeeFilter(wi.committeeId) && isDateInFilter(wi.creationDate, mFilter)
    );
    const mPubs = allWorkItems.filter(
      (wi) => wi.publicationDate && committeeFilter(wi.committeeId) && isDateInFilter(wi.publicationDate, mFilter)
    );
    const mLiaisons = allLiaisons.filter(
      (l) => committeeFilter(l.committeeId) && isDateInFilter(l.date, mFilter)
    );

    const mParticipants = mMeetings.reduce((s, m) => s + m.participantsCount, 0);
    const mlsIn = mLiaisons.filter((l) => l.direction === 'IN').length;
    const mlsOut = mLiaisons.filter((l) => l.direction === 'OUT').length;

    return {
      monthIndex: monthNum,
      monthLabel: name,
      meetingsCount: mMeetings.length,
      participants: mParticipants,
      contributions: mContribs.length,
      newWIs: mNewWIs.length,
      publications: mPubs.length,
      lsIn: mlsIn,
      lsOut: mlsOut
    };
  });

  return {
    meetings: meetingsKPI,
    members: membersKPI,
    contributions: contributionsKPI,
    workItems: workItemsKPI,
    officials: officialsKPI,
    externalRelations: externalRelationsKPI,
    monthlyTrends
  };
}
