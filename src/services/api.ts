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

export async function fetchMeetingsByYear(
  endYear: number = 2026,
  years: number = 10,
  committeeId: string = 'ALL',
  category: string = 'ALL'
): Promise<MeetingsByYearPoint[] | null> {
  try {
    const params = new URLSearchParams({
      end_year: String(endYear),
      years: String(years)
    });
    if (committeeId && committeeId !== 'ALL') params.set('committee_id', committeeId);
    if (category && category !== 'ALL') params.set('category', category);
    const res = await fetch(`${API_BASE_URL}/meetings-by-year?${params.toString()}`, {
      method: 'GET',
      credentials: 'omit'
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    console.warn('Meetings-by-year endpoint unreachable:', err);
    return null;
  }
}

export async function fetchLiveDatabaseData(
  year: number = 2025,
  refresh: boolean = false
): Promise<LiveBundleResponse | null> {
  try {
    const refreshParam = refresh ? '&refresh=1' : '';
    const res = await fetch(`${API_BASE_URL}/data?year=${year}${refreshParam}`, {
      method: 'GET',
      credentials: 'omit'
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    console.warn('Live database connection unreachable, using local data:', err);
    return null;
  }
}
