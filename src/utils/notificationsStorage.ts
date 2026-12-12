import { Committee } from '../types';

export type NotificationChannel = 'meetings' | 'governance' | 'wpm' | 'activity';

export type ChannelPreferences = Record<NotificationChannel, boolean>;

export interface FollowedGroupEntry {
  id: string;
  code: string;
  name: string;
  leadTechnicalOfficer: string;
  followedAt: string;
  channels: ChannelPreferences;
}

export interface LocalSubscriptionEvent {
  id: string;
  committeeId: string;
  committeeCode: string;
  committeeName: string;
  leadTechnicalOfficer: string;
  actionCode: 'SUBSCRIBED';
  description: string;
  timestamp: string;
}

export interface ClearedTimestamps {
  all: string | null;
  meetings: string | null;
  governance: string | null;
}

export interface TocNotificationPreferences {
  version: string;
  technicalOfficer: string;
  followedGroups: Record<string, FollowedGroupEntry>;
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

// Primary cookie names (mirroring DS dsbi_follows / dsbi_cleared / dsbi_user)
export const COOKIE_FOLLOWS = 'toc_follows';
export const COOKIE_GROUP_PREFS = 'toc_group_prefs';
export const COOKIE_TO_PROFILE = 'toc_to_profile';
export const COOKIE_CLEARED = 'toc_cleared';
export const COOKIE_LAST_VIEW = 'toc_last_view';
export const COOKIE_DISMISSED = 'toc_dismissed';

// LocalStorage mirrors for metadata & long history
const LS_FOLLOWED_META = 'toc_followed_meta';
const LS_DISMISSED_IDS = 'toc_dismissed_ids';
const LS_LOCAL_EVENTS = 'toc_local_notifs';
const LS_LAST_VIEW = 'toc_last_notif_view';

export function setCookie(name: string, value: string, days: number = 365): void {
  if (typeof document === 'undefined') return;
  const date = new Date();
  date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${date.toUTCString()}; path=/; SameSite=Lax`;
}

export function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const prefix = `${name}=`;
  const parts = document.cookie.split(';');
  for (let i = 0; i < parts.length; i++) {
    const raw = parts[i].trim();
    if (raw.startsWith(prefix)) {
      try {
        return decodeURIComponent(raw.substring(prefix.length));
      } catch {
        return raw.substring(prefix.length);
      }
    }
  }
  return null;
}

export function deleteCookie(name: string): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Lax`;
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
    // Ignore storage quota errors
  }
}

export function loadNotificationPreferences(): TocNotificationPreferences {
  const followedIds = safeJsonParse<string[]>(getCookie(COOKIE_FOLLOWS), []);
  const groupMasks = safeJsonParse<Record<string, string>>(getCookie(COOKIE_GROUP_PREFS), {});
  const technicalOfficer = getCookie(COOKIE_TO_PROFILE) || '';
  const clearedRaw = safeJsonParse<Partial<ClearedTimestamps>>(getCookie(COOKIE_CLEARED), {});
  const lastViewCookie = getCookie(COOKIE_LAST_VIEW);
  const dismissedCookie = safeJsonParse<string[]>(getCookie(COOKIE_DISMISSED), []);

  const metaCache = loadLocalStorageJson<Record<string, Partial<FollowedGroupEntry>>>(LS_FOLLOWED_META, {});
  const dismissedLs = loadLocalStorageJson<string[]>(LS_DISMISSED_IDS, []);
  const localEvents = loadLocalStorageJson<LocalSubscriptionEvent[]>(LS_LOCAL_EVENTS, []);
  const lastViewLs =
    typeof window !== 'undefined' ? window.localStorage.getItem(LS_LAST_VIEW) : null;

  const followedGroups: Record<string, FollowedGroupEntry> = {};
  const fallbackIds = followedIds.length > 0 ? followedIds : [];

  fallbackIds.forEach((id) => {
    const meta = metaCache[id] || {};
    followedGroups[id] = {
      id,
      code: meta.code || id.replace('_', ' '),
      name: meta.name || id.replace('_', ' '),
      leadTechnicalOfficer: meta.leadTechnicalOfficer || 'ETSI Secretariat',
      followedAt: meta.followedAt || new Date().toISOString(),
      channels: groupMasks[id] ? decodeChannelsBitmask(groupMasks[id]) : { ...DEFAULT_CHANNELS }
    };
  });

  // Merge dismissed IDs (cookie + localStorage), capped to last 300 entries
  const dismissedSet = new Set<string>([...dismissedLs, ...dismissedCookie]);
  const dismissedIds = Array.from(dismissedSet).slice(-300);

  return {
    version: '1.0',
    technicalOfficer,
    followedGroups,
    cleared: {
      all: clearedRaw.all || null,
      meetings: clearedRaw.meetings || null,
      governance: clearedRaw.governance || null
    },
    dismissedIds,
    lastViewTs: lastViewCookie || lastViewLs || null,
    localEvents: Array.isArray(localEvents) ? localEvents.slice(0, 50) : []
  };
}

export function saveNotificationPreferences(prefs: TocNotificationPreferences): void {
  const followedIds = Object.keys(prefs.followedGroups);
  if (followedIds.length > 0) {
    setCookie(COOKIE_FOLLOWS, JSON.stringify(followedIds), 365);
  } else {
    deleteCookie(COOKIE_FOLLOWS);
  }

  // Only store non-default channel masks in cookie to stay compact
  const compactMasks: Record<string, string> = {};
  Object.values(prefs.followedGroups).forEach((entry) => {
    const mask = encodeChannelsBitmask(entry.channels);
    if (mask !== '1111') {
      compactMasks[entry.id] = mask;
    }
  });
  if (Object.keys(compactMasks).length > 0) {
    setCookie(COOKIE_GROUP_PREFS, JSON.stringify(compactMasks), 365);
  } else {
    deleteCookie(COOKIE_GROUP_PREFS);
  }

  if (prefs.technicalOfficer) {
    setCookie(COOKIE_TO_PROFILE, prefs.technicalOfficer, 365);
  } else {
    deleteCookie(COOKIE_TO_PROFILE);
  }

  if (prefs.cleared.all || prefs.cleared.meetings || prefs.cleared.governance) {
    setCookie(COOKIE_CLEARED, JSON.stringify(prefs.cleared), 365);
  } else {
    deleteCookie(COOKIE_CLEARED);
  }

  if (prefs.lastViewTs) {
    setCookie(COOKIE_LAST_VIEW, prefs.lastViewTs, 365);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(LS_LAST_VIEW, prefs.lastViewTs);
      } catch {
        // Ignore storage errors
      }
    }
  }

  // Persist dismissed IDs cleanly within ~2800 encoded chars in cookie + up to 300 in localStorage
  const cappedDismissed = prefs.dismissedIds.slice(-300);
  saveLocalStorageJson(LS_DISMISSED_IDS, cappedDismissed);
  if (cappedDismissed.length > 0) {
    let cookieDismissed = cappedDismissed.slice(-50);
    while (cookieDismissed.length > 0 && encodeURIComponent(JSON.stringify(cookieDismissed)).length > 2800) {
      cookieDismissed = cookieDismissed.slice(1);
    }
    setCookie(COOKIE_DISMISSED, JSON.stringify(cookieDismissed), 365);
  } else {
    deleteCookie(COOKIE_DISMISSED);
  }

  // Save rich metadata & local events in localStorage
  const metaToSave: Record<string, Partial<FollowedGroupEntry>> = {};
  Object.values(prefs.followedGroups).forEach((g) => {
    metaToSave[g.id] = {
      id: g.id,
      code: g.code,
      name: g.name,
      leadTechnicalOfficer: g.leadTechnicalOfficer,
      followedAt: g.followedAt
    };
  });
  saveLocalStorageJson(LS_FOLLOWED_META, metaToSave);
  saveLocalStorageJson(LS_LOCAL_EVENTS, prefs.localEvents.slice(0, 50));
}

export function hydrateFollowedGroups(
  prefs: TocNotificationPreferences,
  committees: Committee[]
): Record<string, FollowedGroupEntry> {
  if (!committees || committees.length === 0) return prefs.followedGroups;
  const byId = new Map(committees.map((c) => [c.id, c]));
  const result: Record<string, FollowedGroupEntry> = {};
  Object.entries(prefs.followedGroups).forEach(([id, entry]) => {
    const live = byId.get(id);
    if (live) {
      result[id] = {
        ...entry,
        code: live.code,
        name: live.name,
        leadTechnicalOfficer: live.leadTechnicalOfficer
      };
    } else {
      result[id] = entry;
    }
  });
  return result;
}

export function toggleCommitteeFollow(
  prefs: TocNotificationPreferences,
  committee: Committee
): { next: TocNotificationPreferences; isNowFollowing: boolean } {
  const existing = prefs.followedGroups[committee.id];
  const nextFollowed = { ...prefs.followedGroups };
  let nextLocalEvents = [...prefs.localEvents];
  let isNowFollowing = false;

  if (existing) {
    delete nextFollowed[committee.id];
    nextLocalEvents = nextLocalEvents.filter((ev) => ev.committeeId !== committee.id);
  } else {
    const nowIso = new Date().toISOString();
    nextFollowed[committee.id] = {
      id: committee.id,
      code: committee.code,
      name: committee.name,
      leadTechnicalOfficer: committee.leadTechnicalOfficer,
      followedAt: nowIso,
      channels: { ...DEFAULT_CHANNELS }
    };
    const subEvent: LocalSubscriptionEvent = {
      id: `sub-${committee.id}-${Date.now()}`,
      committeeId: committee.id,
      committeeCode: committee.code,
      committeeName: committee.name,
      leadTechnicalOfficer: committee.leadTechnicalOfficer,
      actionCode: 'SUBSCRIBED',
      description: 'Subscription activated — Now tracking meetings, mandates, WPM & member updates',
      timestamp: nowIso
    };
    nextLocalEvents = [subEvent, ...nextLocalEvents.filter((ev) => ev.committeeId !== committee.id)].slice(0, 50);
    isNowFollowing = true;
  }

  const next: TocNotificationPreferences = {
    ...prefs,
    followedGroups: nextFollowed,
    localEvents: nextLocalEvents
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
  const nextFollowed = { ...prefs.followedGroups };
  let nextLocalEvents = [...prefs.localEvents];
  const nowIso = new Date().toISOString();
  let addedCount = 0;

  assigned.forEach((c, idx) => {
    if (!nextFollowed[c.id]) {
      nextFollowed[c.id] = {
        id: c.id,
        code: c.code,
        name: c.name,
        leadTechnicalOfficer: c.leadTechnicalOfficer,
        followedAt: nowIso,
        channels: { ...DEFAULT_CHANNELS }
      };
      nextLocalEvents = [
        {
          id: `sub-${c.id}-${Date.now()}-${idx}`,
          committeeId: c.id,
          committeeCode: c.code,
          committeeName: c.name,
          leadTechnicalOfficer: c.leadTechnicalOfficer,
          actionCode: 'SUBSCRIBED' as const,
          description: `Auto-subscribed via Technical Officer profile (${officerName})`,
          timestamp: nowIso
        },
        ...nextLocalEvents.filter((ev) => ev.committeeId !== c.id)
      ].slice(0, 50);
      addedCount++;
    }
  });

  const next: TocNotificationPreferences = {
    ...prefs,
    technicalOfficer: officerName,
    followedGroups: nextFollowed,
    localEvents: nextLocalEvents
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

export function toggleCommitteeChannel(
  prefs: TocNotificationPreferences,
  committeeId: string,
  channel: NotificationChannel
): TocNotificationPreferences {
  const current = prefs.followedGroups[committeeId];
  if (!current) return prefs;

  const updatedEntry: FollowedGroupEntry = {
    ...current,
    channels: {
      ...current.channels,
      [channel]: !current.channels[channel]
    }
  };
  const next: TocNotificationPreferences = {
    ...prefs,
    followedGroups: {
      ...prefs.followedGroups,
      [committeeId]: updatedEntry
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
  tab: 'meetings' | 'governance',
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
    localEvents: tab === 'governance' ? [] : prefs.localEvents
  };
  saveNotificationPreferences(next);
  return next;
}

export function unfollowAllCommittees(prefs: TocNotificationPreferences): TocNotificationPreferences {
  const next: TocNotificationPreferences = {
    ...prefs,
    followedGroups: {},
    localEvents: []
  };
  saveNotificationPreferences(next);
  return next;
}
