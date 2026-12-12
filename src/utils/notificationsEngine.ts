import {
  Committee,
  LiaisonStatement,
  Meeting,
  Member,
  Official,
  WorkItem
} from '../types';
import { TabKey } from '../components/NavigationTabs';
import {
  DEFAULT_CHANNELS,
  FollowedGroupEntry,
  hydrateFollowedGroups,
  TocNotificationPreferences
} from './notificationsStorage';

export type NotifTabKey = 'meetings' | 'governance' | 'following';
export type MeetingsFilterType = 'all' | 'plenary' | 'adhoc' | 'liaison';
export type GovernanceFilterType = 'all' | 'mandate' | 'wpm' | 'member';

export type BadgeVariant =
  | 'plenary'
  | 'adhoc'
  | 'liaison_in'
  | 'liaison_out'
  | 'expired'
  | 'critical'
  | 'warning'
  | 'wpm_norap'
  | 'wpm_late'
  | 'member_left'
  | 'member_join'
  | 'subscribed';

export interface TocNotificationItem {
  id: string;
  tab: 'meetings' | 'governance';
  subType: 'plenary' | 'adhoc' | 'liaison' | 'mandate' | 'wpm' | 'member' | 'subscription';
  committeeId: string;
  committeeCode: string;
  committeeName: string;
  leadTechnicalOfficer: string;
  badgeLabel: string;
  badgeVariant: BadgeVariant;
  title: string;
  description: string;
  meta: string;
  timestamp: string;
  sortDate: number;
  navigateTab: TabKey;
}

export interface ComputedNotificationsResult {
  followedCount: number;
  followedList: FollowedGroupEntry[];
  activeMeetings: TocNotificationItem[];
  clearedMeetings: TocNotificationItem[];
  activeGovernance: TocNotificationItem[];
  clearedGovernance: TocNotificationItem[];
  unreadCount: number;
  alertsCountByGroup: Record<string, number>;
}

const STAFF_ROLES = new Set(['Technical Officer', 'Support Assistant', 'Support Coordinator']);
const STAFF_RAW_ROLES = new Set(['TECHN_OFFICE', 'Supp. Assist', 'Supp. Coord']);

function parseTsMs(ts?: string | null): number {
  if (!ts) return 0;
  const d = new Date(ts);
  return isNaN(d.getTime()) ? 0 : d.getTime();
}

export function formatRelativeDays(isoDate: string): string {
  const ms = parseTsMs(isoDate);
  if (!ms) return 'recently';
  const diffDays = Math.floor((Date.now() - ms) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'today';
  if (diffDays === 1) return '1d ago';
  return `${diffDays}d ago`;
}

export function computeTocNotifications(
  prefs: TocNotificationPreferences,
  committees: Committee[],
  meetings: Meeting[],
  officials: Official[],
  workItems: WorkItem[],
  members: Member[],
  liaisons: LiaisonStatement[],
  referenceYear: number
): ComputedNotificationsResult {
  const hydratedMap = hydrateFollowedGroups(prefs, committees);
  const followedList = Object.values(hydratedMap).sort((a, b) => a.code.localeCompare(b.code));
  const followedCount = followedList.length;

  const alertsCountByGroup: Record<string, number> = {};
  if (followedCount === 0) {
    return {
      followedCount: 0,
      followedList: [],
      activeMeetings: [],
      clearedMeetings: [],
      activeGovernance: [],
      clearedGovernance: [],
      unreadCount: 0,
      alertsCountByGroup
    };
  }

  const dismissedSet = new Set(prefs.dismissedIds);
  const lastViewMs = parseTsMs(prefs.lastViewTs);
  const nowDate = new Date();
  const refEndOfPeriod = new Date(Math.max(referenceYear, nowDate.getFullYear()), 11, 31, 23, 59, 59);

  const meetingItems: TocNotificationItem[] = [];
  const governanceItems: TocNotificationItem[] = [];

  // 1. Local SUBSCRIBED confirmation events (shown in Governance tab, matching DS local_notifs)
  prefs.localEvents.forEach((ev) => {
    const grp = hydratedMap[ev.committeeId];
    if (!grp) return;
    governanceItems.push({
      id: ev.id,
      tab: 'governance',
      subType: 'subscription',
      committeeId: grp.id,
      committeeCode: grp.code,
      committeeName: grp.name,
      leadTechnicalOfficer: grp.leadTechnicalOfficer,
      badgeLabel: 'SUBSCRIBED',
      badgeVariant: 'subscribed',
      title: `${grp.code} — ${grp.name}`,
      description: ev.description,
      meta: `Lead TO: ${grp.leadTechnicalOfficer} • ${ev.timestamp.slice(0, 16).replace('T', ' ')}`,
      timestamp: ev.timestamp,
      sortDate: parseTsMs(ev.timestamp),
      navigateTab: 'overview'
    });
  });

  // 2. Meetings per followed group
  meetings.forEach((m) => {
    const grp = hydratedMap[m.committeeId];
    if (!grp) return;
    const ch = grp.channels || DEFAULT_CHANNELS;
    if (!ch.meetings) return;

    const isPlenary = m.plenaryType === 'PL';
    const isUpcoming = m.date >= nowDate.toISOString().slice(0, 10);
    const prefix = isUpcoming ? 'Upcoming meeting' : 'Session';

    meetingItems.push({
      id: `mtg-${m.id}`,
      tab: 'meetings',
      subType: isPlenary ? 'plenary' : 'adhoc',
      committeeId: grp.id,
      committeeCode: grp.code,
      committeeName: grp.name,
      leadTechnicalOfficer: grp.leadTechnicalOfficer,
      badgeLabel: isPlenary ? 'PLENARY' : 'AD-HOC',
      badgeVariant: isPlenary ? 'plenary' : 'adhoc',
      title: `${grp.code} — ${grp.name}`,
      description: `${prefix}: ${m.name} (${m.date})`,
      meta: `Format: ${m.locationType.toUpperCase()} • ${m.participantsCount} ${m.participantsCount === 1 ? 'participant' : 'participants'} • Lead TO: ${grp.leadTechnicalOfficer}`,
      timestamp: m.date,
      sortDate: parseTsMs(m.date),
      navigateTab: 'meetings'
    });
  });

  // 3. External Liaison Statements (IN / OUT) per followed group
  liaisons.forEach((ls) => {
    const grp = hydratedMap[ls.committeeId];
    if (!grp) return;
    const ch = grp.channels || DEFAULT_CHANNELS;
    if (!ch.activity) return;

    const isIn = ls.direction === 'IN';
    meetingItems.push({
      id: `ls-${ls.id}`,
      tab: 'meetings',
      subType: 'liaison',
      committeeId: grp.id,
      committeeCode: grp.code,
      committeeName: grp.name,
      leadTechnicalOfficer: grp.leadTechnicalOfficer,
      badgeLabel: isIn ? 'LS IN' : 'LS OUT',
      badgeVariant: isIn ? 'liaison_in' : 'liaison_out',
      title: `${grp.code} • ${ls.partnerOrganization}`,
      description: `${ls.code}: ${ls.subject}`,
      meta: `Status: ${ls.status} • Date: ${ls.date}`,
      timestamp: ls.date,
      sortDate: parseTsMs(ls.date),
      navigateTab: 'externalRelations'
    });
  });

  // 4. Elected Official Mandate Expiration Alerts per followed group
  officials.forEach((off) => {
    const grp = hydratedMap[off.committeeId];
    if (!grp) return;
    const ch = grp.channels || DEFAULT_CHANNELS;
    if (!ch.governance) return;

    const rawR = (off.rawRole || '').trim();
    if (STAFF_ROLES.has(off.role) || STAFF_RAW_ROLES.has(rawR)) return;

    const endMs = parseTsMs(off.termEndDate);
    if (!endMs) return;
    const daysRemaining = Math.ceil((endMs - refEndOfPeriod.getTime()) / (1000 * 60 * 60 * 24));
    if (daysRemaining > 180) return;

    let badgeLabel = 'EXPIRING <6M';
    let badgeVariant: BadgeVariant = 'warning';
    let desc = `${off.name} (${off.role}) term ends in ~${Math.max(1, Math.round(daysRemaining / 30))} months (${off.termEndDate})`;

    if (daysRemaining < 0) {
      badgeLabel = 'EXPIRED';
      badgeVariant = 'expired';
      desc = `${off.name} (${off.role}) mandate expired (${off.termEndDate}) — Launch Call for Candidatures`;
    } else if (daysRemaining <= 90) {
      badgeLabel = `${daysRemaining}D LEFT`;
      badgeVariant = 'critical';
      desc = `${off.name} (${off.role}) term ends in ${daysRemaining} days (${off.termEndDate})`;
    }

    governanceItems.push({
      id: `mandate-${off.id}`,
      tab: 'governance',
      subType: 'mandate',
      committeeId: grp.id,
      committeeCode: grp.code,
      committeeName: grp.name,
      leadTechnicalOfficer: grp.leadTechnicalOfficer,
      badgeLabel,
      badgeVariant,
      title: `${grp.code} • ${off.role}`,
      description: desc,
      meta: `${off.organization} • Lead TO: ${grp.leadTechnicalOfficer}`,
      timestamp: off.termEndDate,
      // Sort critical/expired mandates closest to today at top
      sortDate: endMs,
      navigateTab: 'officials'
    });
  });

  // 5. Work Programme (WPM) Alerts (Missing Rapporteur or Late Deliverable) per followed group
  workItems.forEach((wi) => {
    const grp = hydratedMap[wi.committeeId];
    if (!grp) return;
    const ch = grp.channels || DEFAULT_CHANNELS;
    if (!ch.wpm) return;
    if (wi.status === 'published' || wi.status === 'stopped') return;

    const missingRap = !wi.rapporteur || !wi.rapporteur.name;
    const isLate = Boolean(wi.isLate) || (wi.averageDelayDays || 0) > 0;
    if (!missingRap && !isLate) return;

    const badgeLabel = missingRap ? 'NO RAPPORTEUR' : 'LATE WI';
    const badgeVariant: BadgeVariant = missingRap ? 'wpm_norap' : 'wpm_late';
    const ts = wi.nextTargetDate || wi.targetPublicationDate || wi.creationDate;

    governanceItems.push({
      id: `wpm-${missingRap ? 'norap' : 'late'}-${wi.id}`,
      tab: 'governance',
      subType: 'wpm',
      committeeId: grp.id,
      committeeCode: grp.code,
      committeeName: grp.name,
      leadTechnicalOfficer: grp.leadTechnicalOfficer,
      badgeLabel,
      badgeVariant,
      title: `${grp.code} • ${wi.reference}`,
      description: wi.title,
      meta: `${wi.currentStatus || wi.status} • Target pub: ${wi.targetPublicationDate}${
        wi.rapporteur?.name ? ` • Rap: ${wi.rapporteur.name}` : ''
      }`,
      timestamp: ts,
      sortDate: parseTsMs(ts),
      navigateTab: 'workItems'
    });
  });

  // 6. Member Churn Events (Joined / Left in referenceYear) per followed group
  members.forEach((mem) => {
    const grp = hydratedMap[mem.committeeId];
    if (!grp) return;
    const ch = grp.channels || DEFAULT_CHANNELS;
    if (!ch.activity) return;

    const leftInYear = mem.leftDate && mem.leftDate.startsWith(String(referenceYear));
    const joinedInYear = mem.joinedDate && mem.joinedDate.startsWith(String(referenceYear));
    if (!leftInYear && !joinedInYear) return;

    const isLeft = Boolean(leftInYear);
    const ts = isLeft ? mem.leftDate! : mem.joinedDate;

    governanceItems.push({
      id: `mem-${isLeft ? 'left' : 'join'}-${mem.id}-${ts}`,
      tab: 'governance',
      subType: 'member',
      committeeId: grp.id,
      committeeCode: grp.code,
      committeeName: grp.name,
      leadTechnicalOfficer: grp.leadTechnicalOfficer,
      badgeLabel: isLeft ? 'MEMBER LEFT' : 'NEW MEMBER',
      badgeVariant: isLeft ? 'member_left' : 'member_join',
      title: `${grp.code} • ${mem.name}`,
      description: isLeft
        ? `Organization departed from ${grp.code} roster (${ts})`
        : `New member joined ${grp.code} (${ts})`,
      meta: `Country: ${mem.country} • Lead TO: ${grp.leadTechnicalOfficer}`,
      timestamp: ts,
      sortDate: parseTsMs(ts),
      navigateTab: 'members'
    });
  });

  // Sort: newest/most urgent first
  meetingItems.sort((a, b) => b.sortDate - a.sortDate);
  governanceItems.sort((a, b) => {
    // Keep SUBSCRIBED at the very top, then EXPIRED/CRITICAL mandates, then newest items
    if (a.subType === 'subscription' && b.subType !== 'subscription') return -1;
    if (b.subType === 'subscription' && a.subType !== 'subscription') return 1;
    if (a.badgeVariant === 'expired' && b.badgeVariant !== 'expired') return -1;
    if (b.badgeVariant === 'expired' && a.badgeVariant !== 'expired') return 1;
    return b.sortDate - a.sortDate;
  });

  // Cap lists at 150 items per tab to match DS responsiveness
  const cappedMeetings = meetingItems.slice(0, 150);
  const cappedGovernance = governanceItems.slice(0, 150);

  const activeMeetings: TocNotificationItem[] = [];
  const clearedMeetings: TocNotificationItem[] = [];
  const clearedMtgMs = parseTsMs(prefs.cleared.meetings);

  cappedMeetings.forEach((item) => {
    const isDismissed =
      dismissedSet.has(item.id) || (clearedMtgMs > 0 && item.sortDate <= clearedMtgMs && item.sortDate > 0);
    if (isDismissed) {
      clearedMeetings.push(item);
    } else {
      activeMeetings.push(item);
      alertsCountByGroup[item.committeeId] = (alertsCountByGroup[item.committeeId] || 0) + 1;
    }
  });

  const activeGovernance: TocNotificationItem[] = [];
  const clearedGovernance: TocNotificationItem[] = [];
  const clearedGovMs = parseTsMs(prefs.cleared.governance);

  cappedGovernance.forEach((item) => {
    const isDismissed =
      dismissedSet.has(item.id) ||
      (item.subType === 'subscription' && clearedGovMs > 0 && item.sortDate <= clearedGovMs);
    if (isDismissed) {
      clearedGovernance.push(item);
    } else {
      activeGovernance.push(item);
      alertsCountByGroup[item.committeeId] = (alertsCountByGroup[item.committeeId] || 0) + 1;
    }
  });

  // Unread badge count: active notifications newer than lastViewTs (or all active if never viewed)
  let unreadCount = 0;
  if (lastViewMs === 0) {
    unreadCount = activeMeetings.length + activeGovernance.length;
  } else {
    const followedSet = hydratedMap;
    [...activeMeetings, ...activeGovernance].forEach((item) => {
      const grpFollowedMs = parseTsMs(followedSet[item.committeeId]?.followedAt);
      const effectiveMs = Math.max(item.sortDate, grpFollowedMs);
      if (effectiveMs > lastViewMs) {
        unreadCount++;
      }
    });
  }

  return {
    followedCount,
    followedList,
    activeMeetings,
    clearedMeetings,
    activeGovernance,
    clearedGovernance,
    unreadCount,
    alertsCountByGroup
  };
}
