import { Committee, WorkingGroup, Meeting, WorkItem, Official, LiaisonStatement, Contribution, Member } from '../types';

export interface LiveBundleResponse {
  source: string;
  connected: boolean;
  server: string;
  timestamp: string;
  committees?: Committee[];
  workingGroups?: WorkingGroup[];
  officials?: Official[];
  workItems?: WorkItem[];
  meetings?: Meeting[];
  liaisons?: LiaisonStatement[];
  contributions?: Contribution[];
  members?: Member[];
}

// Support direct (/api/toc), DS subpath (/ds/api/toc), and standalone /TOC/api
const API_BASE_URL = window.location.pathname.startsWith('/ds')
  ? '/ds/api/toc'
  : window.location.pathname.startsWith('/TOC')
    ? '/TOC/api'
    : '/api/toc';

export interface ListservTbActivity {
  tb_key1: string;
  lists_count: number;
  dormant_lists_count: number;
  total_subscribers: number;
  total_emails_ytd: number;
  total_emails_prev_year: number;
  yoy_pct: number | null;
  emails_per_subscriber: number;
  last_email_at: string | null;
  days_since_last_email: number | null;
  health: 'Active' | 'Declining' | 'Dormant';
}

export interface ListservListActivity {
  tb_id: number;
  tb_type: string;
  tb_key1: string;
  listname: string;
  subscribers: number;
  emails_ytd: number;
  emails_prev_year: number;
  yoy_pct: number | null;
  last_email_at: string | null;
  days_since_last_email: number | null;
  health: 'Active' | 'Declining' | 'Dormant';
}

export interface ListservActivityResponse {
  year: number;
  prev_year: number;
  mode?: string;
  snapshot_date?: string;
  summary: {
    total_tbs: number;
    total_lists: number;
    total_emails_ytd: number;
    total_emails_prev_year: number;
    yoy_pct: number | null;
    active_tbs: number;
    declining_tbs: number;
    dormant_tbs: number;
  };
  tbs?: ListservTbActivity[];
  by_key: Record<string, ListservTbActivity>;
  lists?: ListservListActivity[];
}

let _listservMemCache: { ts: number; data: ListservActivityResponse } | null = null;

async function fetchWithRetry(url: string, init?: RequestInit): Promise<Response> {
  const delays = [600, 1400, 2500];
  let lastErr: unknown = null;
  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      const res = await fetch(url, init);
      if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt < delays.length) {
        await new Promise((r) => setTimeout(r, delays[attempt]));
        continue;
      }
      return res;
    } catch (err) {
      lastErr = err;
      if (attempt < delays.length) {
        await new Promise((r) => setTimeout(r, delays[attempt]));
        continue;
      }
      throw err;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('Network request failed');
}

export async function fetchListservActivity(): Promise<ListservActivityResponse | null> {
  if (_listservMemCache && Date.now() - _listservMemCache.ts < CLIENT_CACHE_TTL_MS) {
    return _listservMemCache.data;
  }
  const url = window.location.pathname.startsWith('/ds')
    ? '/ds/api/listserv/activity'
    : '/api/listserv/activity';
  try {
    const res = await fetchWithRetry(url, { method: 'GET', credentials: 'omit' });
    if (!res.ok) return _listservMemCache ? _listservMemCache.data : null;
    const data: ListservActivityResponse = await res.json();
    _listservMemCache = { ts: Date.now(), data };
    return data;
  } catch {
    return _listservMemCache ? _listservMemCache.data : null;
  }
}

export async function checkDatabaseHealth(): Promise<{ connected: boolean; server?: string }> {
  try {
    const res = await fetch(`${API_BASE_URL}/health`, { method: 'GET', credentials: 'omit' });
    if (!res.ok) return { connected: false };
    const data = await res.json();
    return { connected: data.status === 'connected', server: data.server };
  } catch {
    return { connected: false };
  }
}

export interface MeetingsByYearPoint {
  year: string;
  count: number;
}

const _meetingsByYearMemCache = new Map<string, { ts: number; data: MeetingsByYearPoint[] }>();
const _bundleMemCache = new Map<string, { ts: number; data: LiveBundleResponse }>();
const CLIENT_CACHE_TTL_MS = 5 * 60 * 1000;

const _contributionsByYearMemCache = new Map<string, { ts: number; data: MeetingsByYearPoint[] }>();

export async function fetchContributionsByYear(
  endYear: number = 2026,
  years: number = 10,
  committeeId: string = 'ALL',
  category: string = 'ALL'
): Promise<MeetingsByYearPoint[] | null> {
  const key = `${endYear}_${years}_${committeeId}_${category}`;
  const cached = _contributionsByYearMemCache.get(key);
  if (cached && Date.now() - cached.ts < CLIENT_CACHE_TTL_MS) {
    return cached.data;
  }
  try {
    const params = new URLSearchParams({
      end_year: String(endYear),
      years: String(years)
    });
    if (committeeId && committeeId !== 'ALL') params.set('committee_id', committeeId);
    if (category && category !== 'ALL') params.set('category', category);
    const res = await fetchWithRetry(`${API_BASE_URL}/contributions-by-year?${params.toString()}`, {
      method: 'GET',
      credentials: 'omit'
    });
    if (!res.ok) return cached ? cached.data : null;
    const data: MeetingsByYearPoint[] = await res.json();
    _contributionsByYearMemCache.set(key, { ts: Date.now(), data });
    return data;
  } catch (err) {
    console.warn('Contributions-by-year endpoint unreachable:', err);
    return cached ? cached.data : null;
  }
}

export async function fetchMeetingsByYear(
  endYear: number = 2026,
  years: number = 10,
  committeeId: string = 'ALL',
  category: string = 'ALL'
): Promise<MeetingsByYearPoint[] | null> {
  const key = `${endYear}_${years}_${committeeId}_${category}`;
  const cached = _meetingsByYearMemCache.get(key);
  if (cached && Date.now() - cached.ts < CLIENT_CACHE_TTL_MS) {
    return cached.data;
  }
  try {
    const params = new URLSearchParams({
      end_year: String(endYear),
      years: String(years)
    });
    if (committeeId && committeeId !== 'ALL') params.set('committee_id', committeeId);
    if (category && category !== 'ALL') params.set('category', category);
    const res = await fetchWithRetry(`${API_BASE_URL}/meetings-by-year?${params.toString()}`, {
      method: 'GET',
      credentials: 'omit'
    });
    if (!res.ok) return cached ? cached.data : null;
    const data: MeetingsByYearPoint[] = await res.json();
    _meetingsByYearMemCache.set(key, { ts: Date.now(), data });
    return data;
  } catch (err) {
    console.warn('Meetings-by-year endpoint unreachable:', err);
    return cached ? cached.data : null;
  }
}

export async function fetchLiveDatabaseData(
  year: number = 2025,
  refresh: boolean = false
): Promise<LiveBundleResponse | null> {
  const key = `year_${year}`;
  if (!refresh) {
    const cached = _bundleMemCache.get(key);
    if (cached && Date.now() - cached.ts < CLIENT_CACHE_TTL_MS) {
      return cached.data;
    }
  }
  try {
    const refreshParam = refresh ? '&refresh=1' : '';
    const res = await fetchWithRetry(`${API_BASE_URL}/data?year=${year}${refreshParam}`, {
      method: 'GET',
      credentials: 'omit'
    });
    if (!res.ok) return null;
    const data: LiveBundleResponse = await res.json();
    if (data && data.connected) {
      _bundleMemCache.set(key, { ts: Date.now(), data });
    }
    return data;
  } catch (err) {
    console.warn('Live database connection unreachable, using local data:', err);
    return null;
  }
}
