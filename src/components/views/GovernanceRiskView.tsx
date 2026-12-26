import React, { useMemo, useState } from 'react';
import {
  Committee,
  Contribution,
  FilterState,
  Member,
  Official,
  WorkItem,
  WorkingGroup
} from '../../types';
import { Pagination } from '../common/Pagination';
import { useEmbeddedModalStyle } from '../../hooks/useEmbeddedModalStyle';
import { fetchListservActivity, ListservActivityResponse, ListservTbActivity } from '../../services/api';
import {
  AlertTriangle,
  Download,
  Globe,
  Info,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  X
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';

interface GovernanceRiskViewProps {
  filter: FilterState;
  committees: Committee[];
  workingGroups: WorkingGroup[];
  officials: Official[];
  workItems: WorkItem[];
  contributions: Contribution[];
  members?: Member[];
}

type DimensionKey = 'global' | 'chairs' | 'rapporteurs' | 'contributions';
type RiskLevel = 'critical' | 'high' | 'moderate' | 'balanced';

interface Thresholds {
  cr1Warning: number;
  cr1Critical: number;
  cr2Warning: number;
  countryWarning: number;
  countryCritical: number;
  minChairsSample: number;
  minRapporteursSample: number;
  minContribsSample: number;
}

const DEFAULT_THRESHOLDS: Thresholds = {
  cr1Warning: 50,
  cr1Critical: 70,
  cr2Warning: 75,
  countryWarning: 50,
  countryCritical: 70,
  minChairsSample: 2,
  minRapporteursSample: 2,
  minContribsSample: 5
};

const EXCLUDED_KEYWORDS = [
  'ETSI SECRETARIAT',
  'EUROPEAN TELECOMMUNICATIONS STANDARDS INSTITUTE',
  'ETSI STAFF',
  'ETSI MEMBER'
];

const CHAIR_ROLES = new Set(['Chair', 'Vice-Chair', 'WG_Chair', 'SDG_Lead']);

const LEGAL_SUFFIX_RE = /\b(S\.?A\.?S\.?|S\.?A\.?|S\.?R\.?L\.?|S\.?P\.?A\.?|GMBH|AG|LTD\.?|LIMITED|LLC|INC\.?|CORP\.?|CORPORATION|PLC|AB|OY|BV|NV|CO\.?|TECHNOLOGIES|TECHNOLOGY|TELECOMMUNICATIONS|TELECOM|GROUP|HOLDINGS|INTERNATIONAL)\b/gi;

function isExcludedActor(raw?: string): boolean {
  if (!raw) return true;
  const t = raw.trim().toUpperCase();
  if (!t || t === 'ETSI' || t === 'N/A' || t === 'UNKNOWN' || t === 'NONE' || t.startsWith('ETSI (')) {
    return true;
  }
  return EXCLUDED_KEYWORDS.some((kw) => t.includes(kw));
}

function normalizeActorName(raw: string): string {
  const t = raw.trim().replace(/\s+/g, ' ');
  if (!t) return 'Unknown';
  const stripped = t.replace(/,/g, ' ').replace(LEGAL_SUFFIX_RE, ' ').replace(/\s+/g, ' ').trim();
  const base = stripped.length >= 2 ? stripped : t;
  const up = base.toUpperCase();
  if (up.startsWith('HUAWEI')) return 'Huawei';
  if (up.startsWith('NOKIA')) return 'Nokia';
  if (up.startsWith('ERICSSON')) return 'Ericsson';
  if (up.startsWith('ORANGE')) return 'Orange';
  if (up.startsWith('QUALCOMM')) return 'Qualcomm';
  if (up.startsWith('SIEMENS')) return 'Siemens';
  if (up.startsWith('SAMSUNG')) return 'Samsung';
  if (up.startsWith('APPLE')) return 'Apple';
  if (up.startsWith('GOOGLE')) return 'Google';
  if (up.startsWith('MICROSOFT')) return 'Microsoft';
  if (up.startsWith('INTEL')) return 'Intel';
  if (up.startsWith('CISCO')) return 'Cisco';
  if (up.startsWith('THALES')) return 'Thales';
  if (up.startsWith('AIRBUS')) return 'Airbus';
  if (up.startsWith('VODAFONE')) return 'Vodafone';
  if (up.startsWith('DEUTSCHE TELEKOM')) return 'Deutsche Telekom';
  if (up.startsWith('TELEFONICA')) return 'Telefónica';
  if (up.startsWith('ZTE')) return 'ZTE';
  if (up.startsWith('XIAOMI')) return 'Xiaomi';
  if (up.startsWith('NEC')) return 'NEC';
  if (up.startsWith('NTT')) return 'NTT';
  if (up.startsWith('FRAUNHOFER')) return 'Fraunhofer';
  return base;
}

function normalizeCountryCode(raw?: string): string {
  const t = (raw || '').trim().toUpperCase();
  if (!t || t === 'EU' || t === 'N/A' || t === 'NULL' || t === 'NONE' || t === 'XX') return '';
  return t;
}

interface ActorStat {
  label: string;
  count: number;
  percentage: number;
  country?: string;
}

interface DimensionResult {
  key: 'chairs' | 'rapporteurs' | 'contributions';
  label: string;
  total: number;
  qualified: boolean;
  uniqueActors: number;
  uniqueCountries: number;
  cr1: number;
  cr2: number;
  hhi: number;
  countryCr1: number;
  knownCountryTotal: number;
  topActors: ActorStat[];
  topCountries: ActorStat[];
  score: number;
  flags: string[];
}

interface BodyRiskRow {
  id: string;
  code: string;
  name: string;
  bodyLevel: 'committee' | 'wg';
  bodyType: string;
  parentCommitteeId: string;
  parentCommitteeCode: string;
  leadTechnicalOfficer: string;
  riskScore: number;
  riskLevel: RiskLevel;
  qualifiedDimensions: number;
  maxCr1: number;
  maxCr2: number;
  maxCountryCr1: number;
  avgHhi: number;
  dominantActor: string;
  dominantActorDimension: string;
  dominantCountry: string;
  dominantCountryShare: number;
  chairs: DimensionResult;
  rapporteurs: DimensionResult;
  contributions: DimensionResult;
  flags: string[];
  recommendation: string;
}

const RISK_META: Record<RiskLevel, { label: string; bg: string; text: string; border: string; hex: string }> = {
  critical: { label: 'Critical', bg: 'bg-[#fee2e2]', text: 'text-[#b91c1c]', border: 'border-[#fecaca]', hex: '#dc2626' },
  high: { label: 'High', bg: 'bg-[#fef3c7]', text: 'text-[#b45309]', border: 'border-[#fde68a]', hex: '#d97706' },
  moderate: { label: 'Moderate', bg: 'bg-[#e0f2fe]', text: 'text-[#0369a1]', border: 'border-[#bae6fd]', hex: '#0284c7' },
  balanced: { label: 'Balanced', bg: 'bg-[#dcfce7]', text: 'text-[#15803d]', border: 'border-[#bbf7d0]', hex: '#16a34a' }
};

function isDateInFilter(dateStr: string | undefined, filter: FilterState): boolean {
  if (!dateStr) return false;
  const yr = parseInt(dateStr.slice(0, 4), 10);
  if (yr && yr !== filter.year) return false;
  if (filter.month > 0) {
    const m = parseInt(dateStr.slice(5, 7), 10);
    if (m && m !== filter.month) return false;
  }
  return true;
}

function evaluateDimension(
  key: 'chairs' | 'rapporteurs' | 'contributions',
  label: string,
  items: { actor: string; country: string }[],
  minSample: number,
  th: Thresholds
): DimensionResult {
  const total = items.length;
  const actorMap = new Map<string, { count: number; country: string }>();
  const countryMap = new Map<string, number>();
  let knownCountryTotal = 0;

  for (const item of items) {
    const existing = actorMap.get(item.actor);
    if (existing) {
      existing.count += 1;
      if (!existing.country && item.country) existing.country = item.country;
    } else {
      actorMap.set(item.actor, { count: 1, country: item.country });
    }
    if (item.country) {
      countryMap.set(item.country, (countryMap.get(item.country) || 0) + 1);
      knownCountryTotal += 1;
    }
  }

  const topActors: ActorStat[] = Array.from(actorMap.entries())
    .map(([lbl, info]) => ({
      label: lbl,
      count: info.count,
      percentage: total > 0 ? Math.round((info.count / total) * 1000) / 10 : 0,
      country: info.country || undefined
    }))
    .sort((a, b) => b.count - a.count);

  const topCountries: ActorStat[] = Array.from(countryMap.entries())
    .map(([lbl, count]) => ({
      label: lbl,
      count,
      percentage: knownCountryTotal > 0 ? Math.round((count / knownCountryTotal) * 1000) / 10 : 0
    }))
    .sort((a, b) => b.count - a.count);

  const cr1 = topActors[0]?.percentage || 0;
  const cr2 = Math.min(100, Math.round(((topActors[0]?.percentage || 0) + (topActors[1]?.percentage || 0)) * 10) / 10);
  const countryCr1 = topCountries[0]?.percentage || 0;
  const hhi = Math.round(
    topActors.reduce((sum, a) => {
      const sh = total > 0 ? (a.count / total) * 100 : 0;
      return sum + sh * sh;
    }, 0)
  );
  const qualified = total >= minSample;
  const flags: string[] = [];
  let score = 0;

  if (qualified) {
    const hhiNorm = Math.min(100, hhi / 100);
    const countryWeight = knownCountryTotal >= minSample ? countryCr1 : cr1 * 0.6;
    score = Math.round(Math.min(100, cr1 * 0.4 + cr2 * 0.25 + hhiNorm * 0.2 + countryWeight * 0.15));

    if (cr1 >= th.cr1Critical) flags.push(`${label}: Single-actor dominance (${cr1.toFixed(0)}%)`);
    else if (cr1 >= th.cr1Warning) flags.push(`${label}: High top-actor share (${cr1.toFixed(0)}%)`);

    if (actorMap.size >= 2 && cr2 >= th.cr2Warning && cr1 < th.cr1Critical) {
      flags.push(`${label}: Duopoly (${cr2.toFixed(0)}%)`);
    }

    if (knownCountryTotal >= minSample) {
      if (countryCr1 >= th.countryCritical) {
        flags.push(`${label}: Dominant country (${topCountries[0].label} ${countryCr1.toFixed(0)}%)`);
      } else if (countryCr1 >= th.countryWarning) {
        flags.push(`${label}: Country concentration (${topCountries[0].label} ${countryCr1.toFixed(0)}%)`);
      }
    }

    if (hhi >= 2500 && total >= 3) {
      flags.push(`${label}: High HHI (${hhi})`);
    }
  }

  return {
    key,
    label,
    total,
    qualified,
    uniqueActors: actorMap.size,
    uniqueCountries: countryMap.size,
    cr1,
    cr2,
    hhi,
    countryCr1,
    knownCountryTotal,
    topActors: topActors.slice(0, 8),
    topCountries: topCountries.slice(0, 8),
    score,
    flags
  };
}

export const GovernanceRiskView: React.FC<GovernanceRiskViewProps> = ({
  filter,
  committees,
  workingGroups,
  officials,
  workItems,
  contributions,
  members = []
}) => {
  const [dimension, setDimension] = useState<DimensionKey>('global');
  const [searchTerm, setSearchTerm] = useState('');
  const [riskFilter, setRiskFilter] = useState<'all' | RiskLevel>('all');
  const [levelFilter, setLevelFilter] = useState<'all' | 'committee' | 'wg'>('all');
  const [thresholds, setThresholds] = useState<Thresholds>(DEFAULT_THRESHOLDS);
  const [showThresholds, setShowThresholds] = useState(false);
  const [selectedRow, setSelectedRow] = useState<BodyRiskRow | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const { overlayClass: modalOverlayClass, overlayStyle: modalOverlayStyle } = useEmbeddedModalStyle('z-50');
  const pageSize = 50;
  const [listservData, setListservData] = useState<ListservActivityResponse | null>(null);
  React.useEffect(() => {
    fetchListservActivity().then((d) => { if (d) setListservData(d); });
  }, []);
  const findEmailActivity = (code: string, parentCode?: string): ListservTbActivity | null => {
    if (!listservData?.by_key) return null;
    const strip = (s: string) => s.toUpperCase().replace(/^(TC|ISG|SC|SDG|WG|TB)\s+/i, '').trim();
    const k1 = strip(code);
    if (listservData.by_key[k1]) return listservData.by_key[k1];
    const t1 = k1.split(/[\s_/()-]+/)[0];
    if (t1 && listservData.by_key[t1]) return listservData.by_key[t1];
    if (parentCode) {
      const k2 = strip(parentCode);
      if (listservData.by_key[k2]) return listservData.by_key[k2];
    }
    return null;
  };

  const summary = useMemo(() => {
    // 1. Build country lookup map from members, officials, contributions
    const countryLookup = new Map<string, string>();
    const regCountry = (org?: string, ctry?: string) => {
      const cc = normalizeCountryCode(ctry);
      if (!cc || !org || isExcludedActor(org)) return;
      const norm = normalizeActorName(org).toLowerCase();
      if (norm && !countryLookup.has(norm)) countryLookup.set(norm, cc);
      const raw = org.trim().toLowerCase();
      if (raw && !countryLookup.has(raw)) countryLookup.set(raw, cc);
    };
    members.forEach((m) => {
      regCountry(m.acronym, m.country);
      regCountry(m.name, m.country);
    });
    officials.forEach((o) => regCountry(o.organization, (o as any).country));
    contributions.forEach((c) => regCountry(c.memberName, (c as any).country));

    const resolveCountry = (org: string, direct?: string): string => {
      const cc = normalizeCountryCode(direct);
      if (cc) return cc;
      return countryLookup.get(normalizeActorName(org).toLowerCase()) || countryLookup.get(org.trim().toLowerCase()) || '';
    };

    const scopedCommittees = committees.filter((c) => {
      if (filter.committeeId !== 'ALL') return c.id === filter.committeeId;
      if (filter.groupCategory !== 'ALL') {
        if (filter.groupCategory === 'OTHER') return c.type === 'SC' || c.type === 'TB';
        return c.type === filter.groupCategory;
      }
      return true;
    });
    const commIds = new Set(scopedCommittees.map((c) => c.id));
    const commMap = new Map(committees.map((c) => [c.id, c]));

    const netContribs = contributions.filter((c) => {
      if (!commIds.has(c.committeeId) || !isDateInFilter(c.date, filter)) return false;
      const st = (c.status || '').toLowerCase();
      return st !== 'revised' && st !== 'withdrawn' && !isExcludedActor(c.memberName);
    });
    const activeWIs = workItems.filter(
      (wi) =>
        commIds.has(wi.committeeId) &&
        wi.status !== 'stopped' &&
        wi.rapporteur &&
        wi.rapporteur.organization &&
        !isExcludedActor(wi.rapporteur.organization)
    );
    const activeChairs = officials.filter(
      (o) => commIds.has(o.committeeId) && CHAIR_ROLES.has(o.role) && !isExcludedActor(o.organization)
    );

    const rows: BodyRiskRow[] = [];

    const evalBody = (meta: {
      id: string;
      code: string;
      name: string;
      bodyLevel: 'committee' | 'wg';
      bodyType: string;
      parentCommitteeId: string;
      parentCommitteeCode: string;
      leadTechnicalOfficer: string;
      chairsItems: { actor: string; country: string }[];
      rapItems: { actor: string; country: string }[];
      contribItems: { actor: string; country: string }[];
    }) => {
      const ch = evaluateDimension('chairs', 'Chairs', meta.chairsItems, thresholds.minChairsSample, thresholds);
      const rp = evaluateDimension('rapporteurs', 'Rapporteurs', meta.rapItems, thresholds.minRapporteursSample, thresholds);
      const ct = evaluateDimension('contributions', 'Contributions', meta.contribItems, thresholds.minContribsSample, thresholds);
      const qualified = [
        { dim: ch, weight: 0.35 },
        { dim: rp, weight: 0.35 },
        { dim: ct, weight: 0.3 }
      ].filter((d) => d.dim.qualified);
      if (qualified.length === 0) return;

      const weightSum = qualified.reduce((s, d) => s + d.weight, 0);
      const riskScore = Math.round(qualified.reduce((s, d) => s + d.dim.score * (d.weight / weightSum), 0));
      const maxCr1 = Math.max(...qualified.map((d) => d.dim.cr1));
      const maxCr2 = Math.max(...qualified.map((d) => d.dim.cr2));
      const countryQualified = qualified.filter((d) => d.dim.knownCountryTotal >= 2);
      const maxCountryCr1 = countryQualified.length > 0 ? Math.max(...countryQualified.map((d) => d.dim.countryCr1)) : 0;
      const avgHhi = Math.round(qualified.reduce((s, d) => s + d.dim.hhi, 0) / qualified.length);

      let riskLevel: RiskLevel = 'balanced';
      if (riskScore >= 70 || maxCr1 >= thresholds.cr1Critical || maxCountryCr1 >= thresholds.countryCritical) {
        riskLevel = 'critical';
      } else if (
        riskScore >= 50 ||
        maxCr1 >= thresholds.cr1Warning ||
        maxCr2 >= thresholds.cr2Warning ||
        maxCountryCr1 >= thresholds.countryWarning
      ) {
        riskLevel = 'high';
      } else if (riskScore >= 30) {
        riskLevel = 'moderate';
      }

      let dominantActor = '—';
      let dominantActorDimension = '';
      let maxActorPct = -1;
      for (const q of qualified) {
        if (q.dim.topActors[0] && q.dim.cr1 > maxActorPct) {
          maxActorPct = q.dim.cr1;
          dominantActor = q.dim.topActors[0].label;
          dominantActorDimension = q.dim.label;
        }
      }

      let dominantCountry = '';
      let dominantCountryShare = 0;
      for (const q of countryQualified) {
        if (q.dim.topCountries[0] && q.dim.countryCr1 > dominantCountryShare) {
          dominantCountryShare = q.dim.countryCr1;
          dominantCountry = q.dim.topCountries[0].label;
        }
      }

      const flags = Array.from(new Set([...ch.flags, ...rp.flags, ...ct.flags]));
      const recParts: string[] = [];
      if (riskLevel === 'balanced') {
        recParts.push('Balanced governance: maintain quarterly monitoring and the current diversity of contributors.');
      } else {
        if (ch.qualified && ch.cr1 >= thresholds.cr1Warning) {
          recParts.push(`Broaden the leadership team (Chairs/Vice-Chairs) through an open Call for Candidatures to reduce exposure to ${ch.topActors[0]?.label || 'a single actor'}`);
        }
        if (rp.qualified && rp.cr1 >= thresholds.cr1Warning) {
          recParts.push(`Encourage co-rapporteurship on upcoming Work Items to diversify beyond ${rp.topActors[0]?.label || 'a single actor'}`);
        }
        if (ct.qualified && ct.cr1 >= thresholds.cr1Warning) {
          recParts.push(`Invite broader independent contributions to rebalance the technical weight of ${ct.topActors[0]?.label || 'a single actor'}`);
        }
        if (dominantCountry && dominantCountryShare >= thresholds.countryWarning) {
          recParts.push(`Monitor geographic balance (${dominantCountry} at ${dominantCountryShare.toFixed(0)}%) in line with ETSI neutrality principles`);
        }
      }

      rows.push({
        id: meta.id,
        code: meta.code,
        name: meta.name,
        bodyLevel: meta.bodyLevel,
        bodyType: meta.bodyType,
        parentCommitteeId: meta.parentCommitteeId,
        parentCommitteeCode: meta.parentCommitteeCode,
        leadTechnicalOfficer: meta.leadTechnicalOfficer,
        riskScore,
        riskLevel,
        qualifiedDimensions: qualified.length,
        maxCr1,
        maxCr2,
        maxCountryCr1,
        avgHhi,
        dominantActor,
        dominantActorDimension,
        dominantCountry,
        dominantCountryShare,
        chairs: ch,
        rapporteurs: rp,
        contributions: ct,
        flags,
        recommendation: recParts.length > 0 ? recParts.join('. ') + (riskLevel === 'balanced' ? '' : '.') : 'Monitor mandate renewals and rapporteur distribution ahead of the next plenary.'
      });
    };

    // Parent Committees
    for (const c of scopedCommittees) {
      evalBody({
        id: c.id,
        code: c.code,
        name: c.name,
        bodyLevel: 'committee',
        bodyType: c.type,
        parentCommitteeId: c.id,
        parentCommitteeCode: c.code,
        leadTechnicalOfficer: c.leadTechnicalOfficer,
        chairsItems: activeChairs
          .filter((o) => o.committeeId === c.id)
          .map((o) => ({ actor: normalizeActorName(o.organization), country: resolveCountry(o.organization, (o as any).country) })),
        rapItems: activeWIs
          .filter((wi) => wi.committeeId === c.id)
          .map((wi) => ({ actor: normalizeActorName(wi.rapporteur!.organization), country: resolveCountry(wi.rapporteur!.organization, (wi.rapporteur as any)?.country) })),
        contribItems: netContribs
          .filter((ct) => ct.committeeId === c.id)
          .map((ct) => ({ actor: normalizeActorName(ct.memberName), country: resolveCountry(ct.memberName, (ct as any).country) }))
      });
    }

    // Working Groups / Subgroups
    const wgDedup = new Map<string, WorkingGroup>();
    for (const wg of workingGroups) {
      if (commIds.has(wg.committeeId)) {
        wgDedup.set(`${wg.committeeId}::${wg.code.trim().toLowerCase()}`, wg);
      }
    }
    for (const wg of wgDedup.values()) {
      const parent = commMap.get(wg.committeeId);
      const wgCode = wg.code.trim().toLowerCase();
      const wgName = wg.name.trim().toLowerCase();
      const matchesSub = (val?: string) => {
        const s = (val || '').trim().toLowerCase();
        if (!s) return false;
        return s === wgCode || s === wgName || s.endsWith(` ${wgCode}`) || wgCode.endsWith(` ${s}`);
      };
      evalBody({
        id: wg.id,
        code: wg.code,
        name: wg.name,
        bodyLevel: 'wg',
        bodyType: wg.type || 'WG',
        parentCommitteeId: wg.committeeId,
        parentCommitteeCode: parent?.code || wg.parentCode,
        leadTechnicalOfficer: wg.leadTechnicalOfficer || parent?.leadTechnicalOfficer || 'ETSI Secretariat',
        chairsItems: activeChairs
          .filter((o) => o.committeeId === wg.committeeId && ((o as any).tbId === wg.tbId || matchesSub((o as any).subgroupTitle)))
          .map((o) => ({ actor: normalizeActorName(o.organization), country: resolveCountry(o.organization, (o as any).country) })),
        rapItems: activeWIs
          .filter((wi) => wi.committeeId === wg.committeeId && matchesSub(wi.subgroupName))
          .map((wi) => ({ actor: normalizeActorName(wi.rapporteur!.organization), country: resolveCountry(wi.rapporteur!.organization, (wi.rapporteur as any)?.country) })),
        contribItems: netContribs
          .filter((ct) => ct.committeeId === wg.committeeId && matchesSub((ct as any).subgroupName))
          .map((ct) => ({ actor: normalizeActorName(ct.memberName), country: resolveCountry(ct.memberName, (ct as any).country) }))
      });
    }

    rows.sort((a, b) => b.riskScore - a.riskScore || b.maxCr1 - a.maxCr1 || a.code.localeCompare(b.code));

    const actorMap = new Map<string, Set<string>>();
    const countryMap = new Map<string, Set<string>>();
    for (const r of rows) {
      if (r.riskLevel !== 'critical' && r.riskLevel !== 'high') continue;
      if (r.dominantActor && r.dominantActor !== '—') {
        const set = actorMap.get(r.dominantActor) || new Set();
        set.add(r.code);
        actorMap.set(r.dominantActor, set);
      }
      if (r.dominantCountry && r.dominantCountryShare >= thresholds.countryWarning) {
        const set = countryMap.get(r.dominantCountry) || new Set();
        set.add(r.code);
        countryMap.set(r.dominantCountry, set);
      }
    }

    return {
      bodies: rows,
      totalEvaluated: rows.length,
      criticalCount: rows.filter((r) => r.riskLevel === 'critical').length,
      highCount: rows.filter((r) => r.riskLevel === 'high').length,
      moderateCount: rows.filter((r) => r.riskLevel === 'moderate').length,
      balancedCount: rows.filter((r) => r.riskLevel === 'balanced').length,
      avgRiskScore: rows.length > 0 ? Math.round(rows.reduce((s, r) => s + r.riskScore, 0) / rows.length) : 0,
      avgHhi: rows.length > 0 ? Math.round(rows.reduce((s, r) => s + r.avgHhi, 0) / rows.length) : 0,
      topActors: Array.from(actorMap.entries())
        .map(([name, s]) => ({ name, count: s.size }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8),
      topCountries: Array.from(countryMap.entries())
        .map(([code, s]) => ({ code, count: s.size }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8)
    };
  }, [committees, workingGroups, officials, workItems, contributions, members, filter, thresholds]);

  const top12Data = useMemo(() => {
    return summary.bodies
      .map((b) => {
        const score =
          dimension === 'global'
            ? b.riskScore
            : dimension === 'chairs'
              ? b.chairs.score
              : dimension === 'rapporteurs'
                ? b.rapporteurs.score
                : b.contributions.score;
        return { code: b.code, score, riskLevel: b.riskLevel };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12);
  }, [summary.bodies, dimension]);

  const distributionData = [
    { name: 'Critical', value: summary.criticalCount, color: RISK_META.critical.hex },
    { name: 'High', value: summary.highCount, color: RISK_META.high.hex },
    { name: 'Moderate', value: summary.moderateCount, color: RISK_META.moderate.hex },
    { name: 'Balanced', value: summary.balancedCount, color: RISK_META.balanced.hex }
  ];

  const filteredRows = summary.bodies.filter((b) => {
    if (riskFilter !== 'all' && b.riskLevel !== riskFilter) return false;
    if (levelFilter !== 'all' && b.bodyLevel !== levelFilter) return false;
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      b.code.toLowerCase().includes(q) ||
      b.name.toLowerCase().includes(q) ||
      b.dominantActor.toLowerCase().includes(q) ||
      b.dominantCountry.toLowerCase().includes(q)
    );
  });

  const paginatedRows = filteredRows.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const exportCsv = () => {
    const header = ['Code', 'Level', 'Type', 'Risk Level', 'Score', 'HHI', 'Top Actor', 'Chairs CR1%', 'Rapporteurs CR1%', 'Contribs CR1%', 'Dominant Country'];
    const lines = [
      header.join(','),
      ...filteredRows.map((r) =>
        [
          `"${r.code}"`,
          r.bodyLevel,
          r.bodyType,
          r.riskLevel,
          r.riskScore,
          r.avgHhi,
          `"${r.dominantActor.replace(/"/g, '""')}"`,
          r.chairs.qualified ? r.chairs.cr1 : '',
          r.rapporteurs.qualified ? r.rapporteurs.cr1 : '',
          r.contributions.qualified ? r.contributions.cr1 : '',
          r.dominantCountry ? `${r.dominantCountry} (${r.dominantCountryShare}%)` : ''
        ].join(',')
      )
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ETSI-TOC-Governance-Risk-${filter.committeeId}-${filter.year}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-white border border-[#dbe2ea] border-l-4 border-l-[#003764] rounded-[8px] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-[1.05rem] font-extrabold text-[#003764] flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-[#dc2626]" />
            Committee Concentration &amp; Governance Risk Detector
          </h2>
          <p className="text-[0.8rem] text-[#475569] mt-0.5">
            Automatically identifies TCs, ISGs and WGs where 1 or 2 actors (or a single country) concentrate a critical share of{' '}
            <strong>Chairs</strong>, <strong>Rapporteurs</strong> or <strong>Contributions</strong>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowThresholds((v) => !v)}
            className={`ds-btn ${showThresholds ? 'ds-btn-primary' : 'ds-btn-default'}`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Thresholds ({thresholds.cr1Warning}% / {thresholds.cr1Critical}%)</span>
          </button>
          <button type="button" onClick={exportCsv} className="ds-btn ds-btn-default">
            <Download className="w-3.5 h-3.5" />
            <span>Export DG CSV</span>
          </button>
        </div>
      </div>

      {showThresholds && (
        <div className="bg-[#eef4fc] border border-[#bfdbfe] rounded-[8px] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label className="block text-[11px] font-bold text-[#003764] mb-1">Top-1 Warning (CR1): {thresholds.cr1Warning}%</label>
            <input type="range" min={30} max={70} step={5} value={thresholds.cr1Warning} onChange={(e) => setThresholds((p) => ({ ...p, cr1Warning: Number(e.target.value) }))} className="w-full accent-[#0066b2]" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#b91c1c] mb-1">Top-1 Critical (CR1): {thresholds.cr1Critical}%</label>
            <input type="range" min={50} max={95} step={5} value={thresholds.cr1Critical} onChange={(e) => setThresholds((p) => ({ ...p, cr1Critical: Number(e.target.value) }))} className="w-full accent-[#dc2626]" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#b45309] mb-1">Duopoly Warning (CR2): {thresholds.cr2Warning}%</label>
            <input type="range" min={55} max={95} step={5} value={thresholds.cr2Warning} onChange={(e) => setThresholds((p) => ({ ...p, cr2Warning: Number(e.target.value) }))} className="w-full accent-[#d97706]" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#003764] mb-1">Country Warning (CR1): {thresholds.countryWarning}%</label>
            <input type="range" min={30} max={80} step={5} value={thresholds.countryWarning} onChange={(e) => setThresholds((p) => ({ ...p, countryWarning: Number(e.target.value) }))} className="w-full accent-[#0066b2]" />
          </div>
          <div className="flex items-end">
            <button type="button" onClick={() => setThresholds(DEFAULT_THRESHOLDS)} className="ds-btn ds-btn-default w-full justify-center">
              Reset Thresholds
            </button>
          </div>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => setRiskFilter(riskFilter === 'critical' ? 'all' : 'critical')}
          className="cursor-pointer bg-white rounded-[8px] border border-[#dbe2ea] border-l-4 border-l-[#dc2626] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-md transition"
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Critical Risk</div>
              <div className="text-3xl font-extrabold text-slate-900 mt-1">{summary.criticalCount}</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center"><ShieldAlert className="w-4 h-4" /></div>
          </div>
          <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100 text-[11px]">
            <span className="text-slate-500">Out of {summary.totalEvaluated} bodies/WGs evaluated</span>
            <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-bold">CR1 ≥ {thresholds.cr1Critical}%</span>
          </div>
        </div>

        <div
          onClick={() => setRiskFilter(riskFilter === 'high' ? 'all' : 'high')}
          className="cursor-pointer bg-white rounded-[8px] border border-[#dbe2ea] border-l-4 border-l-[#d97706] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-md transition"
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">High Risk</div>
              <div className="text-3xl font-extrabold text-slate-900 mt-1">{summary.highCount}</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center"><AlertTriangle className="w-4 h-4" /></div>
          </div>
          <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100 text-[11px]">
            <span className="text-slate-500">Dominance or duopoly detected</span>
            <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-bold">CR2 ≥ {thresholds.cr2Warning}%</span>
          </div>
        </div>

        <div className="bg-white rounded-[8px] border border-[#dbe2ea] border-l-4 border-l-[#8b5cf6] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Average HHI Index</div>
              <div className="text-3xl font-extrabold text-slate-900 mt-1">{summary.avgHhi}</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-violet-50 text-violet-600 flex items-center justify-center"><Scale className="w-4 h-4" /></div>
          </div>
          <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100 text-[11px]">
            <span className="text-slate-500">Avg risk score: {summary.avgRiskScore}/100</span>
            <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-bold">
              {summary.avgHhi >= 2500 ? 'CONCENTRATED' : summary.avgHhi >= 1500 ? 'MODERATE' : 'OPEN'}
            </span>
          </div>
        </div>

        <div
          onClick={() => setRiskFilter(riskFilter === 'balanced' ? 'all' : 'balanced')}
          className="cursor-pointer bg-white rounded-[8px] border border-[#dbe2ea] border-l-4 border-l-[#16a34a] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-md transition"
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Balanced Bodies</div>
              <div className="text-3xl font-extrabold text-slate-900 mt-1">{summary.balancedCount}</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center"><ShieldCheck className="w-4 h-4" /></div>
          </div>
          <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100 text-[11px]">
            <span className="text-slate-500">{summary.moderateCount} under moderate watch</span>
            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold">NEUTRAL</span>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white border border-[#dbe2ea] rounded-[8px] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-[0.9rem] font-bold text-[#003764]">Top 12 Most Concentrated Committees / WGs</h3>
              <p className="text-[11px] text-[#64748b]">
                {dimension === 'global' ? 'Composite governance risk score (0–100)' : `Concentration score on ${dimension}`}
              </p>
            </div>
            <div className="inline-flex bg-[#f1f5f9] rounded-[6px] p-0.5 text-[11px]">
              {(
                [
                  ['global', 'Global'],
                  ['chairs', 'Chairs'],
                  ['rapporteurs', 'Rapporteurs'],
                  ['contributions', 'Contribs']
                ] as [DimensionKey, string][]
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setDimension(k)}
                  className={`px-2.5 py-1 rounded-[5px] font-semibold transition-colors ${
                    dimension === k ? 'bg-[#003764] text-white' : 'text-[#475569] hover:text-[#003764]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
          <div className="h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={top12Data} layout="vertical" margin={{ left: 10, right: 20, top: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis dataKey="code" type="category" width={118} tick={{ fontSize: 11, fill: '#1f2937', fontWeight: 600 }} />
                <Tooltip formatter={(v: number) => [`${v}/100`, 'Score']} contentStyle={{ borderRadius: 6, borderColor: '#cbd5e1', fontSize: 12 }} />
                <Bar dataKey="score" radius={[0, 4, 4, 0]}>
                  {top12Data.map((d, i) => (
                    <Cell key={`cell-${i}`} fill={RISK_META[d.riskLevel].hex} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#dbe2ea] rounded-[8px] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col gap-3">
          <div>
            <h3 className="text-[0.9rem] font-bold text-[#003764]">Risk Distribution</h3>
            <div className="h-[140px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={distributionData} dataKey="value" nameKey="name" innerRadius={38} outerRadius={58} paddingAngle={2}>
                    {distributionData.map((d, i) => <Cell key={i} fill={d.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 6, borderColor: '#cbd5e1', fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap justify-center gap-2 text-[11px]">
              {distributionData.map((d) => (
                <span key={d.name} className="inline-flex items-center gap-1 font-semibold text-[#334155]">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }} />
                  {d.name}: {d.value}
                </span>
              ))}
            </div>
          </div>

          <div className="border-t border-[#e2e8f0] pt-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748b] mb-1.5 flex items-center gap-1">
              <Users className="w-3 h-3" /> Dominant Actors (Critical / High)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {summary.topActors.length > 0 ? (
                summary.topActors.slice(0, 6).map((a) => (
                  <button
                    key={a.name}
                    type="button"
                    onClick={() => setSearchTerm(a.name)}
                    className="text-[11px] px-2 py-0.5 rounded bg-[#f1f5f9] hover:bg-[#e2e8f0] text-[#003764] font-semibold transition-colors"
                  >
                    {a.name} ({a.count})
                  </button>
                ))
              ) : (
                <span className="text-[11px] text-[#94a3b8]">No critical dominance detected.</span>
              )}
            </div>
          </div>

          {summary.topCountries.length > 0 && (
            <div className="border-t border-[#e2e8f0] pt-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748b] mb-1.5 flex items-center gap-1">
                <Globe className="w-3 h-3" /> Concentrated Countries (≥ {thresholds.countryWarning}%)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {summary.topCountries.slice(0, 6).map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => setSearchTerm(c.code)}
                    className="text-[11px] px-2 py-0.5 rounded bg-[#fef3c7] hover:bg-[#fde68a] text-[#b45309] font-semibold transition-colors"
                  >
                    {c.code} ({c.count})
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-[#dbe2ea] rounded-[8px] shadow-[0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden">
        <div className="p-4 border-b border-[#e2e8f0] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#64748b] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                data-ds-search="true"
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                placeholder="Search committee, WG, actor, country..."
                className="pl-8 pr-3 py-1.5 text-xs border border-[#cbd5e1] rounded-[6px] w-[250px] focus:outline-none focus:ring-2 focus:ring-[#0066b2]/30 focus:border-[#0066b2]"
              />
            </div>
            <div className="inline-flex bg-[#f1f5f9] rounded-[6px] p-0.5 text-[11px]">
              {([['all', 'All'], ['committee', 'TC / ISG / SDG'], ['wg', 'WG / Subgroups']] as const).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => { setLevelFilter(k); setCurrentPage(1); }}
                  className={`px-2.5 py-1 rounded-[5px] font-semibold transition-colors ${
                    levelFilter === k ? 'bg-white text-[#003764] shadow-sm' : 'text-[#475569] hover:text-[#003764]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            {(['all', 'critical', 'high', 'moderate', 'balanced'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => { setRiskFilter(k); setCurrentPage(1); }}
                className={`px-2.5 py-1 rounded-full font-semibold border transition-colors ${
                  riskFilter === k ? 'bg-[#003764] text-white border-[#003764]' : 'bg-white text-[#475569] border-[#cbd5e1] hover:bg-[#f8fafc]'
                }`}
              >
                {k === 'all' ? `All (${summary.totalEvaluated})` : RISK_META[k].label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#f8fafc] border-b border-[#dbe2ea]">
              <tr className="text-[11px] font-bold uppercase tracking-wider text-[#64748b]">
                <th className="py-2.5 px-4">Committee / WG</th>
                <th className="py-2.5 px-3">Risk</th>
                <th className="py-2.5 px-3">Chairs (CR1)</th>
                <th className="py-2.5 px-3">Rapporteurs (CR1)</th>
                <th className="py-2.5 px-3">Contributions (CR1)</th>
                <th className="py-2.5 px-3">Dominant Country</th>
                <th className="py-2.5 px-3 text-right">Email Activity ({listservData?.year || 2026})</th>
                <th className="py-2.5 px-3">Signals</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f5f9] text-xs">
              {paginatedRows.length === 0 ? (
                <tr><td colSpan={8} className="py-10 text-center text-[#64748b]">No committee or working group found for these criteria.</td></tr>
              ) : (
                paginatedRows.map((r) => {
                  const meta = RISK_META[r.riskLevel];
                  return (
                    <tr key={r.id} onClick={() => setSelectedRow(r)} className="hover:bg-[#f0f7ff] cursor-pointer transition-colors">
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <span className={`text-[11px] font-bold px-1.5 py-0.5 rounded uppercase ${r.bodyLevel === 'committee' ? 'bg-[#003764] text-white' : 'bg-[#e0f2fe] text-[#0369a1]'}`}>{r.bodyType}</span>
                          <span className="font-bold text-[#003764]">{r.code}</span>
                        </div>
                        <div className="text-[11px] text-[#64748b] truncate max-w-[230px]" title={r.name}>
                          {r.bodyLevel === 'wg' ? `${r.parentCommitteeCode} · ` : ''}{r.name}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className={`text-sm font-extrabold ${meta.text}`}>{r.riskScore}</span>
                          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-[4px] border ${meta.bg} ${meta.text} ${meta.border}`}>{meta.label}</span>
                        </div>
                        <div className="text-[11px] text-[#64748b] mt-0.5">HHI {r.avgHhi}</div>
                      </td>
                      <td className="py-2.5 px-3 tabular-nums">{r.chairs.qualified ? `${r.chairs.cr1.toFixed(0)}% (${r.chairs.topActors[0]?.label || ''})` : '—'}</td>
                      <td className="py-2.5 px-3 tabular-nums">{r.rapporteurs.qualified ? `${r.rapporteurs.cr1.toFixed(0)}% (${r.rapporteurs.topActors[0]?.label || ''})` : '—'}</td>
                      <td className="py-2.5 px-3 tabular-nums">{r.contributions.qualified ? `${r.contributions.cr1.toFixed(0)}% (${r.contributions.topActors[0]?.label || ''})` : '—'}</td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {r.dominantCountry ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border bg-[#f8fafc] text-[#334155] border-[#e2e8f0]">
                            <Globe className="w-3 h-3" /> {r.dominantCountry} {r.dominantCountryShare.toFixed(0)}%
                          </span>
                        ) : <span className="text-[11px] text-[#94a3b8]">—</span>}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap tabular-nums">
                        {(() => {
                          const ea = findEmailActivity(r.code, r.parentCommitteeCode);
                          if (!ea) return <span className="text-[11px] text-[#94a3b8]">—</span>;
                          const badge =
                            ea.health === 'Active'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : ea.health === 'Declining'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200';
                          const yoy = ea.yoy_pct !== null ? `${ea.yoy_pct > 0 ? '+' : ''}${ea.yoy_pct}%` : 'new';
                          return (
                            <div className="inline-flex flex-col items-end">
                              <span className="font-bold text-[#003764]">{ea.total_emails_ytd.toLocaleString()}</span>
                              <span className={`text-[11px] font-semibold px-1.5 py-0.2 rounded-full border ${badge}`}>
                                {ea.health === 'Dormant' ? `Dormant${ea.days_since_last_email !== null ? ` · ${ea.days_since_last_email}d` : ''}` : yoy}
                              </span>
                            </div>
                          );
                        })()}
                      </td>
                      <td className="py-2.5 px-3 max-w-[220px]">
                        {r.flags.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {r.flags.slice(0, 2).map((fl) => <span key={fl} className="text-[11px] px-1.5 py-0.5 rounded bg-[#f1f5f9] text-[#334155] font-medium">{fl}</span>)}
                            {r.flags.length > 2 && <span className="text-[11px] px-1.5 py-0.5 rounded bg-[#e2e8f0] text-[#475569] font-semibold">+{r.flags.length - 2}</span>}
                          </div>
                        ) : (
                          <span className="text-[11px] text-[#16a34a] inline-flex items-center gap-1 font-medium"><ShieldCheck className="w-3 h-3" /> No alerts</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-[#e2e8f0] flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748b]">
          <div className="flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-[#0066b2]" />
            <span>Click any row to inspect actor &amp; country breakdowns and DG recommendations.</span>
          </div>
          <Pagination currentPage={currentPage} onPageChange={setCurrentPage} totalItems={filteredRows.length} pageSize={pageSize} />
        </div>
      </div>

      {/* Methodology note */}
      <div className="bg-[#f8fafc] border border-[#dbe2ea] rounded-[8px] px-4 py-3 text-[11px] text-[#475569] flex flex-wrap items-start gap-2">
        <Info className="w-4 h-4 text-[#0066b2] shrink-0 mt-0.5" />
        <p>
          <strong>Methodology:</strong> The concentration risk score combines <strong>CR1</strong> (top-1 actor share, 40%), <strong>CR2</strong> (top-2 actors share, 25%), normalized <strong>HHI</strong> (20%), and <strong>country concentration</strong> (15%) across qualified dimensions (Chairs, Rapporteurs, and net Contributions excluding Revised/Withdrawn).
        </p>
      </div>

      {/* Detail Modal */}
      {selectedRow && (
        <div className={modalOverlayClass} style={modalOverlayStyle} onClick={() => setSelectedRow(null)}>
          <div className="bg-white rounded-[8px] border border-[#dbe2ea] shadow-2xl max-w-4xl w-full max-h-[680px] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-[#003764] text-white px-5 py-4 flex items-start justify-between gap-3 rounded-t-[10px]">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-white/15 uppercase">{selectedRow.bodyType}</span>
                  <h3 className="text-lg font-extrabold">{selectedRow.code}</h3>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${RISK_META[selectedRow.riskLevel].bg} ${RISK_META[selectedRow.riskLevel].text}`}>
                    {RISK_META[selectedRow.riskLevel].label} · {selectedRow.riskScore}/100
                  </span>
                </div>
                <p className="text-xs text-[#c7d8ed] mt-1">{selectedRow.name} · TO: {selectedRow.leadTechnicalOfficer}</p>
              </div>
              <button type="button" onClick={() => setSelectedRow(null)} className="text-white/80 hover:text-white p-1" aria-label="Close"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div className={`rounded-[8px] border p-3.5 ${RISK_META[selectedRow.riskLevel].bg} ${RISK_META[selectedRow.riskLevel].border}`}>
                <div className={`text-xs font-bold uppercase tracking-wider mb-1 ${RISK_META[selectedRow.riskLevel].text}`}>DG &amp; Secretariat Recommendation</div>
                <p className="text-sm text-[#1f2937] leading-relaxed">{selectedRow.recommendation}</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[selectedRow.chairs, selectedRow.rapporteurs, selectedRow.contributions].map((dim) => (
                  <div key={dim.key} className="border border-[#dbe2ea] rounded-[8px] p-3 bg-[#f8fafc]">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-[#003764]">{dim.label}</span>
                      <span className="text-[11px] font-semibold text-slate-500">n={dim.total} · HHI {dim.hhi}</span>
                    </div>
                    {dim.topActors.length === 0 ? (
                      <div className="text-[11px] text-slate-400">No qualified records.</div>
                    ) : (
                      <div className="space-y-1">
                        {dim.topActors.slice(0, 5).map((a) => (
                          <div key={a.label} className="flex items-center justify-between text-[11px]">
                            <span className="truncate text-slate-700">{a.label}</span>
                            <span className="font-bold text-slate-900 tabular-nums">{a.count} ({a.percentage}%)</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
