import { Committee, Meeting, WorkingGroup } from '../types';

export type NotificationChannel = 'meetings' | 'governance' | 'wpm' | 'activity';
export type ChannelPreferences = Record<NotificationChannel, boolean>;

export type FollowEntityCollection = 'bodies' | 'wgs' | 'meetings';
export type FollowSingularType = 'body' | 'wg' | 'meeting';

export interface FollowedBodyEntry {
  id: string;
  code: string;
  name: string;
  bodyType: string; // TC, ISG, SDG, SC, TB
  leadTechnicalOfficer: string;
  followedAt: string;
  channels: ChannelPreferences;
}

export interface FollowedWgEntry {
  id: string; // e.g. wg_856
  tbId: number;
  code: string; // e.g. CYBER QSC
  name: string;
  type: string; // WG, TG, AH, SUB, CC
  committeeId: string;
  parentCode: string;
  leadTechnicalOfficer: string;
  followedAt: string;
  channels: ChannelPreferences;
}

export interface FollowedMeetingEntry {
  id: string; // e.g. mtg_12345
  name: string;
  date: string;
  committeeId: string;
  subgroupName?: string;
  tbId?: number;
  plenaryType: 'PL' | 'ad_hoc';
  locationType: string;
  followedAt: string;
}

export interface FollowedEntitiesMap {
  bodies: Record<string, FollowedBodyEntry>;
  wgs: Record<string, FollowedWgEntry>;
  meetings: Record<string, FollowedMeetingEntry>;
}

export interface LocalSubscriptionEvent {
  id: string;
  targetType: FollowSingularType;
  targetId: string;
  targetCode: string;
  targetName: string;
  committeeId: string;
  leadTechnicalOfficer: string;
  actionCode: 'SUBSCRIBED';
  description: string;
  timestamp: string;
}

export interface ClearedTimestamps {
  all: string | null;
  meetings: string | null;
  datachanges: string | null;
}

export interface TocNotificationPreferences {
  version: string;
  technicalOfficer: string;
  followed: FollowedEntitiesMap;
  cleared: ClearedTimestamps;
  dismissedIds: string[];
  lastViewTs: string | null;
  localEvents: LocalSubscriptionEvent[];
}

export const DEFAULT_CHANNELS: ChannelPreferences = {
  meetings: true,
  governance: true,
  wpm: true,
  activity: true
};

// Primary cookie names (direct DSBI counterparts: dsbi_follows, dsbi_cleared, dsbi_user)
export const COOKIE_FOLLOWS = 'toc_follows';
export const COOKIE_GROUP_PREFS = 'toc_group_prefs';
export const COOKIE_TO_PROFILE = 'toc_user';
export const COOKIE_CLEARED = 'toc_cleared';
export const COOKIE_LAST_VIEW = 'toc_last_view';
export const COOKIE_DISMISSED = 'toc_dismissed';
export const COOKIE_LOCAL_NOTIFS = 'toc_local_notifs';

// LocalStorage mirrors for extended metadata/history
const LS_FOLLOWED_ENTITIES = 'toc_followed_entities';
const LS_DISMISSED_IDS = 'toc_dismissed_ids';
const LS_LOCAL_EVENTS = 'toc_local_notifs';
const LS_LAST_VIEW = 'toc_last_notif_view';
const LS_CLEARED_TS = 'toc_cleared_ts';

export function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  try {
    const match = document.cookie.match(new RegExp('(^|;\\s*)' + name + '=([^;]+)'));
    return match ? decodeURIComponent(match[2]) : null;
  } catch {
    return null;
  }
}

export function setCookie(name: string, value: string, days: number = 365): void {
  if (typeof document === 'undefined') return;
  try {
    const expires = new Date(Date.now() + days * 864e5).toUTCString();
    document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
  } catch {
    // Ignore cookie errors
  }
}

export function deleteCookie(name: string): void {
  if (typeof document === 'undefined') return;
  try {
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax`;
  } catch {
    // Ignore cookie errors
  }
}

function safeJsonParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function encodeChannelsBitmask(ch: ChannelPreferences): string {
  return `${ch.meetings ? '1' : '0'}${ch.governance ? '1' : '0'}${ch.wpm ? '1' : '0'}${ch.activity ? '1' : '0'}`;
}

function decodeChannelsBitmask(mask?: string): ChannelPreferences {
  if (!mask || mask.length !== 4) return { ...DEFAULT_CHANNELS };
  return {
    meetings: mask[0] !== '0',
    governance: mask[1] !== '0',
    wpm: mask[2] !== '0',
    activity: mask[3] !== '0'
  };
}

function loadLocalStorageJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    return safeJsonParse<T>(window.localStorage.getItem(key), fallback);
  } catch {
    return fallback;
  }
}

function saveLocalStorageJson(key: string, val: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Ignore quota errors
  }
}

function writeCookieBoundedArray<T>(cookieName: string, items: T[], maxEncodedBytes = 2800): void {
  if (items.length === 0) {
    deleteCookie(cookieName);
    return;
  }
  let sliced = [...items];
  while (sliced.length > 0 && encodeURIComponent(JSON.stringify(sliced)).length > maxEncodedBytes) {
    sliced = sliced.slice(1);
  }
  if (sliced.length > 0) {
    setCookie(cookieName, JSON.stringify(sliced), 365);
  } else {
    deleteCookie(cookieName);
  }
}

export function loadNotificationPreferences(): TocNotificationPreferences {
  const followed: FollowedEntitiesMap = { bodies: {}, wgs: {}, meetings: {} };
  const channelMasks = safeJsonParse<Record<string, string>>(getCookie(COOKIE_GROUP_PREFS), {});
  const lsMeta = loadLocalStorageJson<Partial<FollowedEntitiesMap>>(LS_FOLLOWED_ENTITIES, {});

  // 1. Primary storage: Cookie `toc_follows` matching DSBI `dsbi_follows`
  const rawFollows = safeJsonParse<unknown>(getCookie(COOKIE_FOLLOWS), null);
  let bodyIds: string[] = [];
  let wgIds: string[] = [];
  let meetingIds: string[] = [];

  if (Array.isArray(rawFollows)) {
    // Legacy array migration
    bodyIds = rawFollows.map(String);
  } else if (rawFollows && typeof rawFollows === 'object') {
    const obj = rawFollows as Record<string, unknown>;
    if (Array.isArray(obj.bodies)) bodyIds = obj.bodies.map(String);
    if (Array.isArray(obj.wgs)) wgIds = obj.wgs.map(String);
    if (Array.isArray(obj.meetings)) meetingIds = obj.meetings.map(String);
  }

  bodyIds.forEach((id) => {
    const cached = lsMeta.bodies?.[id];
    followed.bodies[id] = {
      id,
      code: cached?.code || id.replace('_', ' '),
      name: cached?.name || id.replace('_', ' '),
      bodyType: cached?.bodyType || id.split('_')[0] || 'TC',
      leadTechnicalOfficer: cached?.leadTechnicalOfficer || 'ETSI Secretariat',
      followedAt: cached?.followedAt || new Date().toISOString(),
      channels: channelMasks[id] ? decodeChannelsBitmask(channelMasks[id]) : { ...DEFAULT_CHANNELS }
    };
  });

  wgIds.forEach((id) => {
    const cached = lsMeta.wgs?.[id];
    const parsedNum = parseInt(id.replace('wg_', ''), 10);
    followed.wgs[id] = {
      id,
      tbId: cached?.tbId || (isNaN(parsedNum) ? 0 : parsedNum),
      code: cached?.code || id,
      name: cached?.name || id,
      type: cached?.type || 'WG',
      committeeId: cached?.committeeId || 'ALL',
      parentCode: cached?.parentCode || '',
      leadTechnicalOfficer: cached?.leadTechnicalOfficer || 'ETSI Secretariat',
      followedAt: cached?.followedAt || new Date().toISOString(),
      channels: channelMasks[id] ? decodeChannelsBitmask(channelMasks[id]) : { ...DEFAULT_CHANNELS }
    };
  });

  meetingIds.forEach((id) => {
    const cached = lsMeta.meetings?.[id];
    followed.meetings[id] = {
      id,
      name: cached?.name || `Meeting ${id.replace('mtg_', '#')}`,
      date: cached?.date || '',
      committeeId: cached?.committeeId || 'ALL',
      subgroupName: cached?.subgroupName,
      tbId: cached?.tbId,
      plenaryType: cached?.plenaryType || 'ad_hoc',
      locationType: cached?.locationType || 'remote',
      followedAt: cached?.followedAt || new Date().toISOString()
    };
  });

  // 2. Cleared timestamps (Cookie `toc_cleared` primary + LS fallback)
  const lsCleared = loadLocalStorageJson<Partial<ClearedTimestamps>>(LS_CLEARED_TS, {});
  const cookieCleared = safeJsonParse<Partial<ClearedTimestamps>>(getCookie(COOKIE_CLEARED), {});
  const cleared: ClearedTimestamps = {
    all: cookieCleared.all || lsCleared.all || null,
    meetings: cookieCleared.meetings || lsCleared.meetings || null,
    datachanges: cookieCleared.datachanges || lsCleared.datachanges || null
  };

  // 3. Dismissed IDs (Cookie + LS merged)
  const dismissedCookie = safeJsonParse<string[]>(getCookie(COOKIE_DISMISSED), []);
  const dismissedLs = loadLocalStorageJson<string[]>(LS_DISMISSED_IDS, []);
  const dismissedIds = Array.from(new Set([...dismissedLs, ...dismissedCookie])).slice(-300);

  // 4. Local SUBSCRIBED events (Cookie + LS merged, normalized from v1 schema if present)
  const localCookie = safeJsonParse<Record<string, any>[]>(getCookie(COOKIE_LOCAL_NOTIFS), []);
  const localLs = loadLocalStorageJson<Record<string, any>[]>(LS_LOCAL_EVENTS, []);
  const localSeen = new Set<string>();
  const localEvents: LocalSubscriptionEvent[] = [...localLs, ...localCookie]
    .filter((ev) => {
      if (!ev || !ev.id || localSeen.has(ev.id)) return false;
      localSeen.add(ev.id);
      return true;
    })
    .map((ev) => ({
      id: String(ev.id),
      targetType: (ev.targetType || 'body') as FollowSingularType,
      targetId: String(ev.targetId || ev.committeeId || ''),
      targetCode: String(ev.targetCode || ev.committeeCode || ''),
      targetName: String(ev.targetName || ev.committeeName || ev.committeeId || 'Technical Body'),
      committeeId: String(ev.committeeId || ev.targetId || ''),
      leadTechnicalOfficer: String(ev.leadTechnicalOfficer || 'ETSI Secretariat'),
      actionCode: 'SUBSCRIBED' as const,
      description: String(ev.description || 'Subscription activated'),
      timestamp: String(ev.timestamp || new Date().toISOString())
    }))
    .slice(0, 50);

  // 5. Last viewed timestamp & TO profile
  const lastViewTs =
    getCookie(COOKIE_LAST_VIEW) ||
    (typeof window !== 'undefined' ? window.localStorage.getItem(LS_LAST_VIEW) : null) ||
    null;

  const technicalOfficer = getCookie(COOKIE_TO_PROFILE) || getCookie('toc_to_profile') || '';

  return {
    version: '2.0',
    technicalOfficer,
    followed,
    cleared,
    dismissedIds,
    lastViewTs,
    localEvents
  };
}

export function saveNotificationPreferences(prefs: TocNotificationPreferences): void {
  // 1. Compact `toc_follows` cookie (mirrors DSBI `dsbi_follows`)
  const bodyIds = Object.keys(prefs.followed.bodies);
  const wgIds = Object.keys(prefs.followed.wgs);
  const meetingIds = Object.keys(prefs.followed.meetings);

  if (bodyIds.length + wgIds.length + meetingIds.length > 0) {
    setCookie(
      COOKIE_FOLLOWS,
      JSON.stringify({ bodies: bodyIds, wgs: wgIds, meetings: meetingIds }),
      365
    );
  } else {
    deleteCookie(COOKIE_FOLLOWS);
  }

  // 2. Compact channel overrides cookie
  const masks: Record<string, string> = {};
  [...Object.values(prefs.followed.bodies), ...Object.values(prefs.followed.wgs)].forEach((item) => {
    const m = encodeChannelsBitmask(item.channels || DEFAULT_CHANNELS);
    if (m !== '1111') masks[item.id] = m;
  });
  if (Object.keys(masks).length > 0) {
    setCookie(COOKIE_GROUP_PREFS, JSON.stringify(masks), 365);
  } else {
    deleteCookie(COOKIE_GROUP_PREFS);
  }

  // 3. Technical Officer profile cookie
  if (prefs.technicalOfficer) {
    setCookie(COOKIE_TO_PROFILE, prefs.technicalOfficer, 365);
  } else {
    deleteCookie(COOKIE_TO_PROFILE);
  }

  // 4. Cleared timestamps cookie (`toc_cleared`, mirrors DSBI `dsbi_cleared`)
  if (prefs.cleared.all || prefs.cleared.meetings || prefs.cleared.datachanges) {
    setCookie(COOKIE_CLEARED, JSON.stringify(prefs.cleared), 365);
    saveLocalStorageJson(LS_CLEARED_TS, prefs.cleared);
  } else {
    deleteCookie(COOKIE_CLEARED);
    saveLocalStorageJson(LS_CLEARED_TS, {});
  }

  // 5. Last viewed timestamp cookie (`toc_last_view`)
  if (prefs.lastViewTs) {
    setCookie(COOKIE_LAST_VIEW, prefs.lastViewTs, 365);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(LS_LAST_VIEW, prefs.lastViewTs);
      } catch {
        // Ignore
      }
    }
  }

  // 6. Dismissed notification IDs in cookie + LS
  const cappedDismissed = prefs.dismissedIds.slice(-300);
  saveLocalStorageJson(LS_DISMISSED_IDS, cappedDismissed);
  writeCookieBoundedArray(COOKIE_DISMISSED, cappedDismissed.slice(-60), 2800);

  // 7. Local events in cookie + LS
  const cappedEvents = prefs.localEvents.slice(0, 50);
  saveLocalStorageJson(LS_LOCAL_EVENTS, cappedEvents);
  writeCookieBoundedArray(COOKIE_LOCAL_NOTIFS, cappedEvents.slice(0, 12), 2600);

  // 8. Metadata cache in localStorage
  saveLocalStorageJson(LS_FOLLOWED_ENTITIES, prefs.followed);
}

export function hydrateFollowedEntities(
  prefs: TocNotificationPreferences,
  committees: Committee[],
  workingGroups: WorkingGroup[],
  meetings: Meeting[]
): FollowedEntitiesMap {
  const commById = new Map(committees.map((c) => [c.id, c]));
  const wgById = new Map(workingGroups.map((w) => [w.id, w]));
  const mtgById = new Map(meetings.map((m) => [m.id, m]));

  const bodies: Record<string, FollowedBodyEntry> = {};
  Object.entries(prefs.followed.bodies).forEach(([id, entry]) => {
    const live = commById.get(id);
    bodies[id] = live
      ? {
          ...entry,
          code: live.code,
          name: live.name,
          bodyType: live.type,
          leadTechnicalOfficer: live.leadTechnicalOfficer
        }
      : entry;
  });

  const wgs: Record<string, FollowedWgEntry> = {};
  Object.entries(prefs.followed.wgs).forEach(([id, entry]) => {
    const live = wgById.get(id);
    wgs[id] = live
      ? {
          ...entry,
          tbId: live.tbId,
          code: live.code,
          name: live.name,
          type: live.type,
          committeeId: live.committeeId,
          parentCode: live.parentCode,
          leadTechnicalOfficer: live.leadTechnicalOfficer
        }
      : entry;
  });

  const mtgs: Record<string, FollowedMeetingEntry> = {};
  Object.entries(prefs.followed.meetings).forEach(([id, entry]) => {
    const live = mtgById.get(id);
    mtgs[id] = live
      ? {
          ...entry,
          name: live.name,
          date: live.date,
          committeeId: live.committeeId,
          subgroupName: live.subgroupName,
          tbId: live.tbId,
          plenaryType: live.plenaryType,
          locationType: live.locationType
        }
      : entry;
  });

  return { bodies, wgs, meetings: mtgs };
}

export function getTotalFollowedCount(prefs: TocNotificationPreferences): number {
  return (
    Object.keys(prefs.followed.bodies).length +
    Object.keys(prefs.followed.wgs).length +
    Object.keys(prefs.followed.meetings).length
  );
}

export function toggleFollowBody(
  prefs: TocNotificationPreferences,
  committee: Committee
): { next: TocNotificationPreferences; isNowFollowing: boolean } {
  const nextBodies = { ...prefs.followed.bodies };
  let nextEvents = [...prefs.localEvents];
  let isNowFollowing = false;

  if (nextBodies[committee.id]) {
    delete nextBodies[committee.id];
    nextEvents = nextEvents.filter((ev) => !(ev.targetType === 'body' && ev.targetId === committee.id));
  } else {
    const nowIso = new Date().toISOString();
    nextBodies[committee.id] = {
      id: committee.id,
      code: committee.code,
      name: committee.name,
      bodyType: committee.type,
      leadTechnicalOfficer: committee.leadTechnicalOfficer,
      followedAt: nowIso,
      channels: { ...DEFAULT_CHANNELS }
    };
    nextEvents = [
      {
        id: `sub-body-${committee.id}-${Date.now()}`,
        targetType: 'body' as const,
        targetId: committee.id,
        targetCode: committee.code,
        targetName: committee.name,
        committeeId: committee.id,
        leadTechnicalOfficer: committee.leadTechnicalOfficer,
        actionCode: 'SUBSCRIBED' as const,
        description: `Subscription activated — Tracking meetings, mandates, WPM & member updates for ${committee.code}`,
        timestamp: nowIso
      },
      ...nextEvents.filter((ev) => !(ev.targetType === 'body' && ev.targetId === committee.id))
    ].slice(0, 50);
    isNowFollowing = true;
  }

  const next: TocNotificationPreferences = {
    ...prefs,
    followed: { ...prefs.followed, bodies: nextBodies },
    localEvents: nextEvents
  };
  saveNotificationPreferences(next);
  return { next, isNowFollowing };
}

export function toggleFollowWorkingGroup(
  prefs: TocNotificationPreferences,
  wg: WorkingGroup
): { next: TocNotificationPreferences; isNowFollowing: boolean } {
  const nextWgs = { ...prefs.followed.wgs };
  let nextEvents = [...prefs.localEvents];
  let isNowFollowing = false;

  if (nextWgs[wg.id]) {
    delete nextWgs[wg.id];
    nextEvents = nextEvents.filter((ev) => !(ev.targetType === 'wg' && ev.targetId === wg.id));
  } else {
    const nowIso = new Date().toISOString();
    nextWgs[wg.id] = {
      id: wg.id,
      tbId: wg.tbId,
      code: wg.code,
      name: wg.name,
      type: wg.type,
      committeeId: wg.committeeId,
      parentCode: wg.parentCode,
      leadTechnicalOfficer: wg.leadTechnicalOfficer,
      followedAt: nowIso,
      channels: { ...DEFAULT_CHANNELS }
    };
    nextEvents = [
      {
        id: `sub-wg-${wg.id}-${Date.now()}`,
        targetType: 'wg' as const,
        targetId: wg.id,
        targetCode: wg.code,
        targetName: wg.name,
        committeeId: wg.committeeId,
        leadTechnicalOfficer: wg.leadTechnicalOfficer,
        actionCode: 'SUBSCRIBED' as const,
        description: `Subscription activated — Tracking ${wg.code} (${wg.parentCode}) meetings, WPM deliverables & officials`,
        timestamp: nowIso
      },
      ...nextEvents.filter((ev) => !(ev.targetType === 'wg' && ev.targetId === wg.id))
    ].slice(0, 50);
    isNowFollowing = true;
  }

  const next: TocNotificationPreferences = {
    ...prefs,
    followed: { ...prefs.followed, wgs: nextWgs },
    localEvents: nextEvents
  };
  saveNotificationPreferences(next);
  return { next, isNowFollowing };
}

export function toggleFollowMeeting(
  prefs: TocNotificationPreferences,
  meeting: Meeting,
  leadTechnicalOfficer: string = 'ETSI Secretariat'
): { next: TocNotificationPreferences; isNowFollowing: boolean } {
  const nextMeetings = { ...prefs.followed.meetings };
  let nextEvents = [...prefs.localEvents];
  let isNowFollowing = false;

  if (nextMeetings[meeting.id]) {
    delete nextMeetings[meeting.id];
    nextEvents = nextEvents.filter((ev) => !(ev.targetType === 'meeting' && ev.targetId === meeting.id));
  } else {
    const nowIso = new Date().toISOString();
    nextMeetings[meeting.id] = {
      id: meeting.id,
      name: meeting.name,
      date: meeting.date,
      committeeId: meeting.committeeId,
      subgroupName: meeting.subgroupName,
      tbId: meeting.tbId,
      plenaryType: meeting.plenaryType,
      locationType: meeting.locationType,
      followedAt: nowIso
    };
    nextEvents = [
      {
        id: `sub-mtg-${meeting.id}-${Date.now()}`,
        targetType: 'meeting' as const,
        targetId: meeting.id,
        targetCode: meeting.date,
        targetName: meeting.name,
        committeeId: meeting.committeeId,
        leadTechnicalOfficer,
        actionCode: 'SUBSCRIBED' as const,
        description: `Meeting followed — Tracking schedule, attendance (${meeting.participantsCount}) & contributions (${meeting.contributionsSubmitted})`,
        timestamp: nowIso
      },
      ...nextEvents.filter((ev) => !(ev.targetType === 'meeting' && ev.targetId === meeting.id))
    ].slice(0, 50);
    isNowFollowing = true;
  }

  const next: TocNotificationPreferences = {
    ...prefs,
    followed: { ...prefs.followed, meetings: nextMeetings },
    localEvents: nextEvents
  };
  saveNotificationPreferences(next);
  return { next, isNowFollowing };
}

export function followTechnicalOfficerGroups(
  prefs: TocNotificationPreferences,
  officerName: string,
  committees: Committee[]
): { next: TocNotificationPreferences; addedCount: number } {
  const assigned = committees.filter((c) => c.leadTechnicalOfficer === officerName);
  const nextBodies = { ...prefs.followed.bodies };
  let nextEvents = [...prefs.localEvents];
  const nowIso = new Date().toISOString();
  let addedCount = 0;

  assigned.forEach((c, idx) => {
    if (!nextBodies[c.id]) {
      nextBodies[c.id] = {
        id: c.id,
        code: c.code,
        name: c.name,
        bodyType: c.type,
        leadTechnicalOfficer: c.leadTechnicalOfficer,
        followedAt: nowIso,
        channels: { ...DEFAULT_CHANNELS }
      };
      nextEvents = [
        {
          id: `sub-body-${c.id}-${Date.now()}-${idx}`,
          targetType: 'body' as const,
          targetId: c.id,
          targetCode: c.code,
          targetName: c.name,
          committeeId: c.id,
          leadTechnicalOfficer: c.leadTechnicalOfficer,
          actionCode: 'SUBSCRIBED' as const,
          description: `Auto-subscribed via Technical Officer profile (${officerName})`,
          timestamp: nowIso
        },
        ...nextEvents.filter((ev) => !(ev.targetType === 'body' && ev.targetId === c.id))
      ].slice(0, 50);
      addedCount++;
    }
  });

  const next: TocNotificationPreferences = {
    ...prefs,
    technicalOfficer: officerName,
    followed: { ...prefs.followed, bodies: nextBodies },
    localEvents: nextEvents
  };
  saveNotificationPreferences(next);
  return { next, addedCount };
}

export function setTechnicalOfficerProfile(
  prefs: TocNotificationPreferences,
  officerName: string
): TocNotificationPreferences {
  const next: TocNotificationPreferences = {
    ...prefs,
    technicalOfficer: officerName
  };
  saveNotificationPreferences(next);
  return next;
}

export function toggleEntityChannel(
  prefs: TocNotificationPreferences,
  collection: 'bodies' | 'wgs',
  entityId: string,
  channel: NotificationChannel
): TocNotificationPreferences {
  if (collection === 'bodies') {
    const current = prefs.followed.bodies[entityId];
    if (!current) return prefs;
    const next: TocNotificationPreferences = {
      ...prefs,
      followed: {
        ...prefs.followed,
        bodies: {
          ...prefs.followed.bodies,
          [entityId]: {
            ...current,
            channels: { ...current.channels, [channel]: !current.channels[channel] }
          }
        }
      }
    };
    saveNotificationPreferences(next);
    return next;
  }

  const currentWg = prefs.followed.wgs[entityId];
  if (!currentWg) return prefs;
  const next: TocNotificationPreferences = {
    ...prefs,
    followed: {
      ...prefs.followed,
      wgs: {
        ...prefs.followed.wgs,
        [entityId]: {
          ...currentWg,
          channels: { ...currentWg.channels, [channel]: !currentWg.channels[channel] }
        }
      }
    }
  };
  saveNotificationPreferences(next);
  return next;
}

export function markNotificationsViewed(prefs: TocNotificationPreferences): TocNotificationPreferences {
  const nowIso = new Date().toISOString();
  const next: TocNotificationPreferences = {
    ...prefs,
    lastViewTs: nowIso
  };
  saveNotificationPreferences(next);
  return next;
}

export function dismissSingleNotification(
  prefs: TocNotificationPreferences,
  notifId: string
): TocNotificationPreferences {
  if (prefs.dismissedIds.includes(notifId)) return prefs;
  const next: TocNotificationPreferences = {
    ...prefs,
    dismissedIds: [...prefs.dismissedIds, notifId].slice(-300)
  };
  saveNotificationPreferences(next);
  return next;
}

export function clearNotificationTab(
  prefs: TocNotificationPreferences,
  tab: 'meetings' | 'datachanges',
  visibleItemIds: string[]
): TocNotificationPreferences {
  const nowIso = new Date().toISOString();
  const mergedDismissed = Array.from(new Set([...prefs.dismissedIds, ...visibleItemIds])).slice(-300);

  const next: TocNotificationPreferences = {
    ...prefs,
    cleared: {
      ...prefs.cleared,
      [tab]: nowIso
    },
    dismissedIds: mergedDismissed,
    localEvents: tab === 'datachanges' ? [] : prefs.localEvents
  };
  saveNotificationPreferences(next);
  return next;
}

export function unfollowAllEntities(prefs: TocNotificationPreferences): TocNotificationPreferences {
  const next: TocNotificationPreferences = {
    ...prefs,
    followed: { bodies: {}, wgs: {}, meetings: {} },
    localEvents: []
  };
  saveNotificationPreferences(next);
  return next;
}
