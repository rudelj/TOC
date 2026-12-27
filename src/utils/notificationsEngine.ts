import {
  Committee,
  LiaisonStatement,
  Meeting,
  Member,
  Official,
  WorkingGroup,
  WorkItem
} from '../types';
import { TabKey } from '../components/NavigationTabs';
import {
  DEFAULT_CHANNELS,
  FollowedBodyEntry,
  FollowedMeetingEntry,
  FollowedWgEntry,
  FollowSingularType,
  hydrateFollowedEntities,
  TocNotificationPreferences
} from './notificationsStorage';

export type NotifTabKey = 'meetings' | 'datachanges' | 'subscriptions';
export type EntityFilterType = 'all' | 'body' | 'wg' | 'meeting';

export type BadgeVariant =
  | 'meeting'
  | 'wg_meeting'
  | 'followed_meeting'
  | 'liaison_in'
  | 'liaison_out'
  | 'expired'
  | 'critical'
  | 'warning'
  | 'wpm_norap'
  | 'wpm_late'
  | 'member_left'
  | 'member_join'
  | 'meeting_activity'
  | 'subscribed';

export interface TocNotificationItem {
  id: string;
  tab: 'meetings' | 'datachanges';
  entityType: FollowSingularType; // 'body' (TC/ISG/SDG/SC/TB) | 'wg' | 'meeting'
  targetId: string;
  committeeId: string;
  title: string;
  badgeLabel: string;
  badgeVariant: BadgeVariant;
  description: string;
  meta: string;
  timestamp: string;
  sortDate: number;
  navigateTab: TabKey;
}

export interface ComputedNotificationsResult {
  totalFollowed: number;
  followedBodies: FollowedBodyEntry[];
  followedWgs: FollowedWgEntry[];
  followedMeetings: FollowedMeetingEntry[];
  activeMeetings: TocNotificationItem[];
  clearedMeetings: TocNotificationItem[];
  activeDataChanges: TocNotificationItem[];
  clearedDataChanges: TocNotificationItem[];
  unreadCount: number;
  alertsCountByTarget: Record<string, number>;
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
  workingGroups: WorkingGroup[],
  meetings: Meeting[],
  officials: Official[],
  workItems: WorkItem[],
  members: Member[],
  liaisons: LiaisonStatement[],
  referenceYear: number
): ComputedNotificationsResult {
  const hydrated = hydrateFollowedEntities(prefs, committees, workingGroups, meetings);
  const followedBodies = Object.values(hydrated.bodies).sort((a, b) => a.code.localeCompare(b.code));
  const followedWgs = Object.values(hydrated.wgs).sort((a, b) => a.code.localeCompare(b.code));
  const followedMeetings = Object.values(hydrated.meetings).sort((a, b) =>
    (b.date || '').localeCompare(a.date || '')
  );

  const totalFollowed = followedBodies.length + followedWgs.length + followedMeetings.length;
  const alertsCountByTarget: Record<string, number> = {};

  if (totalFollowed === 0 && prefs.localEvents.length === 0) {
    return {
      totalFollowed: 0,
      followedBodies: [],
      followedWgs: [],
      followedMeetings: [],
      activeMeetings: [],
      clearedMeetings: [],
      activeDataChanges: [],
      clearedDataChanges: [],
      unreadCount: 0,
      alertsCountByTarget
    };
  }

  const dismissedSet = new Set(prefs.dismissedIds);
  const lastViewMs = parseTsMs(prefs.lastViewTs);
  const nowDate = new Date();
  const todayIso = nowDate.toISOString().slice(0, 10);
  const refEndOfPeriod = new Date(Math.max(referenceYear, nowDate.getFullYear()), 11, 31, 23, 59, 59);

  // Quick WG matching helpers by tbId and code
  const wgByTbId = new Map<number, FollowedWgEntry>();
  const wgByCode = new Map<string, FollowedWgEntry>();
  followedWgs.forEach((wg) => {
    if (wg.tbId) wgByTbId.set(wg.tbId, wg);
    wgByCode.set(wg.code.toLowerCase(), wg);
  });

  const meetingItems: TocNotificationItem[] = [];
  const dataChangeItems: TocNotificationItem[] = [];
  const seenMeetingAlertKeys = new Set<string>();

  // 1. Local SUBSCRIBED confirmation events (exact DSBI Tab 2 top items)
  prefs.localEvents.forEach((ev) => {
    dataChangeItems.push({
      id: ev.id,
      tab: 'datachanges',
      entityType: ev.targetType,
      targetId: ev.targetId,
      committeeId: ev.committeeId,
      title: `${ev.targetCode ? `${ev.targetCode} — ` : ''}${ev.targetName}`,
      badgeLabel: 'SUBSCRIBED',
      badgeVariant: 'subscribed',
      description: ev.description,
      meta: `Lead TO: ${ev.leadTechnicalOfficer} • ${ev.timestamp.slice(0, 16).replace('T', ' ')}`,
      timestamp: ev.timestamp,
      sortDate: parseTsMs(ev.timestamp),
      navigateTab: ev.targetType === 'meeting' ? 'meetings' : 'overview'
    });
  });

  // 2. Followed Individual Meetings (show in both Meetings tab AND contribution activity in Tab 2)
  meetings.forEach((m) => {
    const directMeeting = hydrated.meetings[m.id];
    const matchedWg =
      (m.tbId ? wgByTbId.get(m.tbId) : undefined) ||
      (m.subgroupName ? wgByCode.get(m.subgroupName.toLowerCase()) : undefined);
    const matchedBody = hydrated.bodies[m.committeeId];

    // Priority: Direct Meeting -> Working Group -> Parent Technical Body (TC/ISG/SDG)
    if (directMeeting) {
      const key = `mtg-direct-${m.id}`;
      seenMeetingAlertKeys.add(key);
      const isUpcoming = m.date >= todayIso;
      meetingItems.push({
        id: key,
        tab: 'meetings',
        entityType: 'meeting',
        targetId: m.id,
        committeeId: m.committeeId,
        title: m.name,
        badgeLabel: isUpcoming ? 'UPCOMING MEETING' : 'FOLLOWED MEETING',
        badgeVariant: 'followed_meeting',
        description: `${isUpcoming ? 'Scheduled' : 'Held'} on ${m.date} • ${m.plenaryType === 'PL' ? 'Plenary' : 'Ad-hoc'} (${m.locationType.toUpperCase()})`,
        meta: `${m.participantsCount} ${m.participantsCount === 1 ? 'participant' : 'participants'} / ${m.delegatesRegistered && m.delegatesRegistered > 0 ? `${m.delegatesRegistered} registered` : 'registered N/A'} • ${m.contributionsSubmitted} contributions`,
        timestamp: m.date,
        sortDate: parseTsMs(m.date),
        navigateTab: 'meetings'
      });

      // Meeting status / contributions activity in Changes & Governance tab
      if (m.contributionsSubmitted > 0 || m.participantsCount > 0) {
        const turnoutText =
          m.delegatesRegistered && m.delegatesRegistered > 0
            ? ` • ${Math.round((m.participantsCount / m.delegatesRegistered) * 100)}% turnout`
            : '';
        dataChangeItems.push({
          id: `mtg-act-${m.id}`,
          tab: 'datachanges',
          entityType: 'meeting',
          targetId: m.id,
          committeeId: m.committeeId,
          title: m.name,
          badgeLabel: 'MEETING STATS',
          badgeVariant: 'meeting_activity',
          description: `${m.contributionsSubmitted} net contributions (${m.contributionsAddressed} addressed)${turnoutText}`,
          meta: `Date: ${m.date} • Format: ${m.locationType.toUpperCase()}`,
          timestamp: m.date,
          sortDate: parseTsMs(m.date),
          navigateTab: 'meetings'
        });
      }
    }

    if (matchedWg && (matchedWg.channels || DEFAULT_CHANNELS).meetings) {
      const key = `mtg-wg-${matchedWg.id}-${m.id}`;
      if (!seenMeetingAlertKeys.has(key)) {
        seenMeetingAlertKeys.add(key);
        const isUpcoming = m.date >= todayIso;
        meetingItems.push({
          id: key,
          tab: 'meetings',
          entityType: 'wg',
          targetId: matchedWg.id,
          committeeId: m.committeeId,
          title: `${matchedWg.code} — ${matchedWg.name}`,
          badgeLabel: 'WG MEETING',
          badgeVariant: 'wg_meeting',
          description: `${isUpcoming ? 'Upcoming meeting' : 'Session'}: ${m.name} (${m.date})`,
          meta: `Format: ${m.locationType.toUpperCase()} • ${m.participantsCount} ${m.participantsCount === 1 ? 'participant' : 'participants'} • Parent: ${matchedWg.parentCode}`,
          timestamp: m.date,
          sortDate: parseTsMs(m.date),
          navigateTab: 'meetings'
        });
      }
    }

    if (matchedBody && (matchedBody.channels || DEFAULT_CHANNELS).meetings) {
      const key = `mtg-body-${matchedBody.id}-${m.id}`;
      if (!seenMeetingAlertKeys.has(key)) {
        seenMeetingAlertKeys.add(key);
        const isUpcoming = m.date >= todayIso;
        meetingItems.push({
          id: key,
          tab: 'meetings',
          entityType: 'body',
          targetId: matchedBody.id,
          committeeId: m.committeeId,
          title: `${matchedBody.code} — ${matchedBody.name}`,
          badgeLabel: m.plenaryType === 'PL' ? 'PLENARY' : 'MEETING',
          badgeVariant: 'meeting',
          description: `${isUpcoming ? 'Upcoming meeting' : 'Session'}: ${m.name} (${m.date})`,
          meta: `Format: ${m.locationType.toUpperCase()} • ${m.participantsCount} ${m.participantsCount === 1 ? 'participant' : 'participants'} • Lead TO: ${matchedBody.leadTechnicalOfficer}`,
          timestamp: m.date,
          sortDate: parseTsMs(m.date),
          navigateTab: 'meetings'
        });
      }
    }
  });

  // Fallback card if a followed meeting ID comes from cookie only and wasn't in the loaded year's list
  followedMeetings.forEach((fm) => {
    if (!seenMeetingAlertKeys.has(`mtg-direct-${fm.id}`)) {
      meetingItems.push({
        id: `mtg-direct-${fm.id}`,
        tab: 'meetings',
        entityType: 'meeting',
        targetId: fm.id,
        committeeId: fm.committeeId || 'ALL',
        title: fm.name,
        badgeLabel: 'FOLLOWED MEETING',
        badgeVariant: 'followed_meeting',
        description: fm.date ? `Tracked meeting scheduled on ${fm.date}` : 'Tracked meeting in your cookie subscriptions',
        meta: `Followed ${formatRelativeDays(fm.followedAt)}`,
        timestamp: fm.date || fm.followedAt,
        sortDate: parseTsMs(fm.date || fm.followedAt),
        navigateTab: 'meetings'
      });
    }
  });

  // 3. External Liaison Statements for followed Bodies (Tab 1)
  liaisons.forEach((ls) => {
    const matchedBody = hydrated.bodies[ls.committeeId];
    if (!matchedBody || !(matchedBody.channels || DEFAULT_CHANNELS).activity) return;

    const isIn = ls.direction === 'IN';
    meetingItems.push({
      id: `ls-${ls.id}`,
      tab: 'meetings',
      entityType: 'body',
      targetId: matchedBody.id,
      committeeId: ls.committeeId,
      title: `${matchedBody.code} • ${ls.partnerOrganization}`,
      badgeLabel: isIn ? 'LS IN' : 'LS OUT',
      badgeVariant: isIn ? 'liaison_in' : 'liaison_out',
      description: `${ls.code || 'LS'}: ${ls.subject}`,
      meta: `Status: ${ls.status} • Date: ${ls.date}`,
      timestamp: ls.date,
      sortDate: parseTsMs(ls.date),
      navigateTab: 'externalRelations'
    });
  });

  // 4. Official Mandate Expiration Alerts (for followed WGs AND followed Bodies)
  officials.forEach((off) => {
    const rawR = (off.rawRole || '').trim();
    if (STAFF_ROLES.has(off.role) || STAFF_RAW_ROLES.has(rawR)) return;

    const endMs = parseTsMs(off.termEndDate);
    if (!endMs) return;
    const daysRemaining = Math.ceil((endMs - refEndOfPeriod.getTime()) / (1000 * 60 * 60 * 24));
    if (daysRemaining > 180) return;

    const matchedWg = off.tbId ? wgByTbId.get(off.tbId) : undefined;
    const matchedBody = hydrated.bodies[off.committeeId];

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

    if (matchedWg && (matchedWg.channels || DEFAULT_CHANNELS).governance) {
      dataChangeItems.push({
        id: `mandate-wg-${matchedWg.id}-${off.id}`,
        tab: 'datachanges',
        entityType: 'wg',
        targetId: matchedWg.id,
        committeeId: off.committeeId,
        title: `${matchedWg.code} • ${off.role}`,
        badgeLabel,
        badgeVariant,
        description: desc,
        meta: `${off.organization} • Parent: ${matchedWg.parentCode}`,
        timestamp: off.termEndDate,
        sortDate: endMs,
        navigateTab: 'officials'
      });
    }

    if (matchedBody && (matchedBody.channels || DEFAULT_CHANNELS).governance) {
      dataChangeItems.push({
        id: `mandate-body-${matchedBody.id}-${off.id}`,
        tab: 'datachanges',
        entityType: 'body',
        targetId: matchedBody.id,
        committeeId: off.committeeId,
        title: `${matchedBody.code} • ${off.role}`,
        badgeLabel,
        badgeVariant,
        description: desc,
        meta: `${off.organization} • Lead TO: ${matchedBody.leadTechnicalOfficer}`,
        timestamp: off.termEndDate,
        sortDate: endMs,
        navigateTab: 'officials'
      });
    }
  });

  // 5. Work Programme (WPM) Alerts (for followed WGs AND followed Bodies)
  workItems.forEach((wi) => {
    if (wi.status === 'published' || wi.status === 'stopped') return;
    const missingRap = !wi.rapporteur || !wi.rapporteur.name;
    const isLate = Boolean(wi.isLate) || (wi.averageDelayDays || 0) > 0;
    if (!missingRap && !isLate) return;

    const badgeLabel = missingRap ? 'NO RAPPORTEUR' : 'LATE WI';
    const badgeVariant: BadgeVariant = missingRap ? 'wpm_norap' : 'wpm_late';
    const ts = wi.nextTargetDate || wi.targetPublicationDate || wi.creationDate;

    const matchedWg = wi.subgroupName ? wgByCode.get(wi.subgroupName.toLowerCase()) : undefined;
    const matchedBody = hydrated.bodies[wi.committeeId];

    if (matchedWg && (matchedWg.channels || DEFAULT_CHANNELS).wpm) {
      dataChangeItems.push({
        id: `wpm-wg-${matchedWg.id}-${missingRap ? 'norap' : 'late'}-${wi.id}`,
        tab: 'datachanges',
        entityType: 'wg',
        targetId: matchedWg.id,
        committeeId: wi.committeeId,
        title: `${matchedWg.code} • ${wi.reference}`,
        badgeLabel,
        badgeVariant,
        description: wi.title,
        meta: `${wi.currentStatus || wi.status} • Target pub: ${wi.targetPublicationDate}`,
        timestamp: ts,
        sortDate: parseTsMs(ts),
        navigateTab: 'workItems'
      });
    }

    if (matchedBody && (matchedBody.channels || DEFAULT_CHANNELS).wpm) {
      dataChangeItems.push({
        id: `wpm-body-${matchedBody.id}-${missingRap ? 'norap' : 'late'}-${wi.id}`,
        tab: 'datachanges',
        entityType: 'body',
        targetId: matchedBody.id,
        committeeId: wi.committeeId,
        title: `${matchedBody.code} • ${wi.reference}`,
        badgeLabel,
        badgeVariant,
        description: wi.title,
        meta: `${wi.currentStatus || wi.status} • Target pub: ${wi.targetPublicationDate}`,
        timestamp: ts,
        sortDate: parseTsMs(ts),
        navigateTab: 'workItems'
      });
    }
  });

  // 6. Member Churn Events for followed Bodies
  members.forEach((mem) => {
    const matchedBody = hydrated.bodies[mem.committeeId];
    if (!matchedBody || !(matchedBody.channels || DEFAULT_CHANNELS).activity) return;

    const leftInYear = mem.leftDate && mem.leftDate.startsWith(String(referenceYear));
    const joinedInYear = mem.joinedDate && mem.joinedDate.startsWith(String(referenceYear));
    if (!leftInYear && !joinedInYear) return;

    const isLeft = Boolean(leftInYear);
    const ts = isLeft ? mem.leftDate! : mem.joinedDate;

    dataChangeItems.push({
      id: `mem-${isLeft ? 'left' : 'join'}-${mem.id}-${ts}`,
      tab: 'datachanges',
      entityType: 'body',
      targetId: matchedBody.id,
      committeeId: mem.committeeId,
      title: `${matchedBody.code} • ${mem.name}`,
      badgeLabel: isLeft ? 'MEMBER LEFT' : 'NEW MEMBER',
      badgeVariant: isLeft ? 'member_left' : 'member_join',
      description: isLeft
        ? `Organization departed from ${matchedBody.code} roster (${ts})`
        : `New member joined ${matchedBody.code} (${ts})`,
      meta: `Country: ${mem.country} • Lead TO: ${matchedBody.leadTechnicalOfficer}`,
      timestamp: ts,
      sortDate: parseTsMs(ts),
      navigateTab: 'members'
    });
  });

  meetingItems.sort((a, b) => {
    // Followed meetings first if upcoming, otherwise newest first
    return b.sortDate - a.sortDate;
  });
  dataChangeItems.sort((a, b) => {
    if (a.badgeVariant === 'subscribed' && b.badgeVariant !== 'subscribed') return -1;
    if (b.badgeVariant === 'subscribed' && a.badgeVariant !== 'subscribed') return 1;
    if (a.badgeVariant === 'expired' && b.badgeVariant !== 'expired') return -1;
    if (b.badgeVariant === 'expired' && a.badgeVariant !== 'expired') return 1;
    return b.sortDate - a.sortDate;
  });

  const cappedMeetings = meetingItems.slice(0, 150);
  const cappedDataChanges = dataChangeItems.slice(0, 150);

  const activeMeetings: TocNotificationItem[] = [];
  const clearedMeetings: TocNotificationItem[] = [];
  const clearedAllMs = parseTsMs(prefs.cleared.all);
  const clearedMtgMs = parseTsMs(prefs.cleared.meetings);

  cappedMeetings.forEach((item) => {
    const isDismissed =
      dismissedSet.has(item.id) ||
      (clearedAllMs > 0 && item.sortDate <= clearedAllMs && item.sortDate > 0) ||
      (clearedMtgMs > 0 && item.sortDate <= clearedMtgMs && item.sortDate > 0);
    if (isDismissed) {
      clearedMeetings.push(item);
    } else {
      activeMeetings.push(item);
      alertsCountByTarget[item.targetId] = (alertsCountByTarget[item.targetId] || 0) + 1;
    }
  });

  const activeDataChanges: TocNotificationItem[] = [];
  const clearedDataChanges: TocNotificationItem[] = [];
  const clearedDataMs = parseTsMs(prefs.cleared.datachanges);

  cappedDataChanges.forEach((item) => {
    const isDismissed =
      dismissedSet.has(item.id) ||
      (item.badgeVariant === 'subscribed' &&
        ((clearedAllMs > 0 && item.sortDate <= clearedAllMs) ||
          (clearedDataMs > 0 && item.sortDate <= clearedDataMs)));
    if (isDismissed) {
      clearedDataChanges.push(item);
    } else {
      activeDataChanges.push(item);
      alertsCountByTarget[item.targetId] = (alertsCountByTarget[item.targetId] || 0) + 1;
    }
  });

  // Unread header badge count (matching DSBI line 3882-3891)
  let unreadCount = 0;
  if (lastViewMs === 0) {
    unreadCount = activeMeetings.length + activeDataChanges.length;
  } else {
    [...activeMeetings, ...activeDataChanges].forEach((item) => {
      const targetFollowedAt =
        hydrated.bodies[item.targetId]?.followedAt ||
        hydrated.wgs[item.targetId]?.followedAt ||
        hydrated.meetings[item.targetId]?.followedAt;
      const effectiveMs = Math.max(item.sortDate, parseTsMs(targetFollowedAt));
      if (effectiveMs > lastViewMs) {
        unreadCount++;
      }
    });
  }

  return {
    totalFollowed,
    followedBodies,
    followedWgs,
    followedMeetings,
    activeMeetings,
    clearedMeetings,
    activeDataChanges,
    clearedDataChanges,
    unreadCount,
    alertsCountByTarget
  };
}
