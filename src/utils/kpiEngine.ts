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
  DeliverableType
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
  // 1. Filter dataset by committee
  const committeeFilter = (itemCommitteeId: string) =>
    filter.committeeId === 'ALL' || itemCommitteeId === filter.committeeId;

  const filteredMeetings = allMeetings.filter(
    (m) => committeeFilter(m.committeeId) && isDateInFilter(m.date, filter)
  );

  const filteredContributions = allContributions.filter(
    (c) => committeeFilter(c.committeeId) && isDateInFilter(c.date, filter)
  );

  const filteredLiaisons = allLiaisons.filter(
    (ls) => committeeFilter(ls.committeeId) && isDateInFilter(ls.date, filter)
  );

  // 2. MEETINGS KPIs
  let plenaryCount = 0;
  let adHocCount = 0;
  let f2fCount = 0;
  let remoteCount = 0;
  let hybridCount = 0;
  let wgCount = 0;
  let tcCount = 0;
  let totalParticipants = 0;
  let totalDelegates = 0;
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
    totalDelegates += m.delegatesRegistered;
    contributionsSubmitted += m.contributionsSubmitted;
    contributionsRevised += m.contributionsRevised;
    contributionsWithdrawn += m.contributionsWithdrawn;
    contributionsAddressed += m.contributionsAddressed;
  });

  const participationRatio = totalDelegates > 0
    ? Math.round((totalParticipants / totalDelegates) * 100)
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

  // 3. MEMBERS KPIs
  const scopeMembers = allMembers.filter((m) => committeeFilter(m.committeeId));
  const newMembers = scopeMembers.filter((m) => isDateInFilter(m.joinedDate, filter));
  const leftMembers = scopeMembers.filter((m) => m.leftDate && isDateInFilter(m.leftDate, filter));
  const totalActiveMembers = scopeMembers.filter((m) => m.status === 'active' || m.status === 'joined').length;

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

  const top5Contributors = allContributorsList.slice(0, 5);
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

  // 4. CONTRIBUTIONS KPIs
  const byStatus: Record<ContributionStatus, number> = {
    Approved: 0,
    Noted: 0,
    Revised: 0,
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
    if (byStatus[c.status] !== undefined) byStatus[c.status]++;
    if (byType[c.type] !== undefined) byType[c.type]++;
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

  // 5. WORK ITEMS KPIs
  const scopeWorkItems = allWorkItems.filter((wi) => committeeFilter(wi.committeeId));
  
  // Active WIs in scope
  const activeWIs = scopeWorkItems.filter((wi) => wi.status === 'active' || wi.status === 'new');
  const newWIsInPeriod = scopeWorkItems.filter((wi) => isDateInFilter(wi.creationDate, filter));
  const stoppedWIsInPeriod = scopeWorkItems.filter(
    (wi) => wi.status === 'stopped' && wi.stoppedDate && isDateInFilter(wi.stoppedDate, filter)
  );
  const publicationsInPeriod = scopeWorkItems.filter(
    (wi) => wi.status === 'published' && wi.publicationDate && isDateInFilter(wi.publicationDate, filter)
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
  activeWIs.forEach((wi) => {
    if (activeWIsByType[wi.deliverableType] !== undefined) {
      activeWIsByType[wi.deliverableType]++;
    }
  });

  // Calculate milestone average delay
  const allDelays: number[] = [];
  scopeWorkItems.forEach((wi) => {
    wi.milestones.forEach((m) => {
      if (m.achievedDate) {
        allDelays.push(m.delayDays);
      }
    });
  });
  const milestoneAverageDelayDays = allDelays.length > 0
    ? Math.round(allDelays.reduce((a, b) => a + b, 0) / allDelays.length)
    : 0;

  // WIs without rapporteur
  const wiWithoutRapporteurList = activeWIs.filter((wi) => !wi.rapporteur || !wi.rapporteur.name);

  // Rapporteur workload mapping
  const rapporteurMap: Record<string, RapporteurWorkload> = {};
  activeWIs.forEach((wi) => {
    if (wi.rapporteur && wi.rapporteur.name) {
      const key = `${wi.rapporteur.name} (${wi.rapporteur.organization})`;
      if (!rapporteurMap[key]) {
        rapporteurMap[key] = {
          name: wi.rapporteur.name,
          organization: wi.rapporteur.organization,
          email: wi.rapporteur.email,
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

  const workItemsKPI: WorkItemsKPIResult = {
    totalActiveWIs: activeWIs.length,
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
    workItemsList: scopeWorkItems
  };

  // 6. OFFICIALS KPIs
  const scopeOfficials = allOfficials.filter((o) => committeeFilter(o.committeeId));
  // Reference date for alerts: current simulated date in view or filter year/month
  const refDate = new Date(filter.year, filter.month > 0 ? filter.month - 1 : 11, 28);

  const alerts: OfficialAlert[] = [];
  scopeOfficials.forEach((off) => {
    const committee = allCommittees.find((c) => c.id === off.committeeId);
    const committeeName = committee ? committee.code : off.committeeId;
    const endDate = new Date(off.termEndDate);
    const diffTime = endDate.getTime() - refDate.getTime();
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
    totalOfficials: scopeOfficials.length,
    officialsList: scopeOfficials,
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

  // 8. MONTHLY TRENDS (for the entire filter.year)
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
      (wi) => wi.status === 'published' && wi.publicationDate && committeeFilter(wi.committeeId) && isDateInFilter(wi.publicationDate, mFilter)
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
