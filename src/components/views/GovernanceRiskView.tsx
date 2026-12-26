import React, { useMemo, useState } from 'react';
import {
  Committee,
  Contribution,
  FilterState,
  Official,
  WorkItem,
  WorkingGroup
} from '../../types';
import { Pagination } from '../common/Pagination';
import {
  AlertTriangle,
  Download,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal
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
}

type DimensionKey = 'global' | 'chairs' | 'rapporteurs' | 'contribs';
type RiskLevel = 'Critical' | 'High' | 'Moderate' | 'Balanced';

interface BodyRiskRow {
  id: string;
  label: string;
  type: string;
  chairCount: number;
  rapCount: number;
  contribCount: number;
  chairCr1: number;
  chairCr2: number;
  rapCr1: number;
  rapCr2: number;
  contribCr1: number;
  contribCr2: number;
  chairScore: number;
  rapScore: number;
  contribScore: number;
  compositeScore: number;
  hhi: number;
  topActor: string;
  topActorShare: number;
  topCountry: string;
  topCountryShare: number;
  riskLevel: RiskLevel;
}

const isInternalActor = (raw: string): boolean => {
  const n = (raw || '').trim().toLowerCase();
  if (!n) return true;
  if (n === 'etsi' || n === 'etsi secretariat' || n === 'secretariat' || n === 'etsi member' || n === 'unknown') return true;
  if (n.includes('etsi secretariat')) return true;
  if (n.includes('european telecommunications standards institute')) return true;
  if (n === 'wg/tg chair' || n === 'chair' || n === 'tc chair' || n === 'isg chair' || n === 'rapporteur' || n === 'secretary') return true;
  if (/^(chair|vice[- ]?chair|secretary|rapporteur|wg\/tg|etsi)\b/.test(n) && !n.includes('gmbh') && !n.includes('ltd') && !n.includes('inc')) {
    return true;
  }
  return false;
};

const computeConcentration = (counts: Record<string, number>) => {
  const vals = Object.entries(counts)
    .filter(([k, v]) => v > 0 && k)
    .sort((a, b) => b[1] - a[1]);
  const total = vals.reduce((s, [, v]) => s + v, 0);
  if (total === 0) {
    return { total: 0, cr1: 0, cr2: 0, hhi: 0, topName: '', topPct: 0 };
  }
  const shares = vals.map(([, v]) => (v / total) * 100);
  const cr1 = Math.round(shares[0] || 0);
  const cr2 = Math.round((shares[0] || 0) + (shares[1] || 0));
  const hhi = Math.round(shares.reduce((s, sh) => s + sh * sh, 0));
  return {
    total,
    cr1,
    cr2,
    hhi,
    topName: vals[0]?.[0] || '',
    topPct: cr1
  };
};

const RISK_COLORS: Record<RiskLevel, string> = {
  Critical: '#dc2626',
  High: '#d97706',
  Moderate: '#0284c7',
  Balanced: '#16a34a'
};

export const GovernanceRiskView: React.FC<GovernanceRiskViewProps> = ({
  filter,
  committees,
  workingGroups,
  officials,
  workItems,
  contributions
}) => {
  const [dimension, setDimension] = useState<DimensionKey>('global');
  const [searchTerm, setSearchTerm] = useState('');
  const [riskFilter, setRiskFilter] = useState<'ALL' | RiskLevel>('ALL');
  const [highThreshold, setHighThreshold] = useState(50);
  const [criticalThreshold, setCriticalThreshold] = useState(70);
  const [showThresholds, setShowThresholds] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 50;

  const { rows, dominantActors, concentratedCountries } = useMemo(() => {
    const commIds = new Set(
      committees
        .filter((c) => {
          if (filter.committeeId !== 'ALL') return c.id === filter.committeeId;
          if (filter.groupCategory !== 'ALL') {
            if (filter.groupCategory === 'OTHER') return !['TC', 'ISG', 'SDG'].includes(c.type);
            return c.type === filter.groupCategory;
          }
          return true;
        })
        .map((c) => c.id)
    );

    const targets: { id: string; label: string; type: string; keys: Set<string> }[] = [];
    committees.forEach((c) => {
      if (!commIds.has(c.id)) return;
      targets.push({
        id: c.id,
        label: c.code,
        type: c.type,
        keys: new Set([c.id, c.code, c.name])
      });
    });
    workingGroups.forEach((wg) => {
      if (!commIds.has(wg.committeeId)) return;
      targets.push({
        id: wg.id,
        label: wg.code,
        type: wg.type || 'WG',
        keys: new Set([wg.id, wg.code, wg.name])
      });
    });

    const chairsByTarget: Record<string, Record<string, number>> = {};
    const rapsByTarget: Record<string, Record<string, number>> = {};
    const contribsByTarget: Record<string, Record<string, number>> = {};
    const countriesByTarget: Record<string, Record<string, number>> = {};

    const bump = (map: Record<string, Record<string, number>>, key: string, actor: string) => {
      if (!actor || isInternalActor(actor)) return;
      if (!map[key]) map[key] = {};
      map[key][actor] = (map[key][actor] || 0) + 1;
    };

    const norm = (s: string) => (s || '').toLowerCase().replace(/[\s\-_]+/g, '');
    const wgLookupByComm: Record<string, Map<string, string>> = {};
    workingGroups.forEach((wg) => {
      if (!commIds.has(wg.committeeId)) return;
      if (!wgLookupByComm[wg.committeeId]) wgLookupByComm[wg.committeeId] = new Map();
      const map = wgLookupByComm[wg.committeeId];
      map.set(norm(wg.code), wg.id);
      map.set(norm(wg.name), wg.id);
      const shortPart = wg.code.split(' ').slice(1).join(' ');
      if (shortPart) map.set(norm(shortPart), wg.id);
      const nameShort = wg.name.split(' ').slice(1).join(' ');
      if (nameShort) map.set(norm(nameShort), wg.id);
    });

    const matchWgId = (committeeId: string, subgroup?: string): string | null => {
      if (!subgroup) return null;
      const map = wgLookupByComm[committeeId];
      if (!map) return null;
      return map.get(norm(subgroup)) || null;
    };

    officials.forEach((o) => {
      if (!commIds.has(o.committeeId)) return;
      bump(chairsByTarget, o.committeeId, o.organization);
      const wgId = matchWgId(o.committeeId, (o as any).subgroupName || (o as any).bodyName || '');
      if (wgId) bump(chairsByTarget, wgId, o.organization);
      if ((o as any).country) {
        const ctry = String((o as any).country).trim().toUpperCase();
        if (ctry && ctry.length <= 3) {
          if (!countriesByTarget[o.committeeId]) countriesByTarget[o.committeeId] = {};
          countriesByTarget[o.committeeId][ctry] = (countriesByTarget[o.committeeId][ctry] || 0) + 1;
        }
      }
    });

    workItems.forEach((wi) => {
      if (!commIds.has(wi.committeeId)) return;
      const org = wi.rapporteur?.organization || '';
      bump(rapsByTarget, wi.committeeId, org);
      const wgId = matchWgId(wi.committeeId, wi.subgroupName);
      if (wgId) bump(rapsByTarget, wgId, org);
    });

    contributions.forEach((c) => {
      if (!commIds.has(c.committeeId)) return;
      const yr = parseInt((c.date || '').slice(0, 4), 10);
      if (yr && filter.year && yr !== filter.year) return;
      bump(contribsByTarget, c.committeeId, c.memberName);
      const wgId = matchWgId(c.committeeId, (c as any).subgroupName || c.meetingName?.split(' ')[0]);
      if (wgId) bump(contribsByTarget, wgId, c.memberName);
    });

    const evalRows: BodyRiskRow[] = [];
    const actorCritCount: Record<string, number> = {};
    const countryConcCount: Record<string, number> = {};

    targets.forEach((t) => {
      const ch = computeConcentration(chairsByTarget[t.id] || {});
      const rp = computeConcentration(rapsByTarget[t.id] || {});
      const ct = computeConcentration(contribsByTarget[t.id] || {});
      const ctry = computeConcentration(countriesByTarget[t.id] || {});

      if (ch.total === 0 && rp.total === 0 && ct.total === 0) return;

      const activeDims: { score: number; hhi: number; actor: string; pct: number }[] = [];
      if (ch.total > 0) activeDims.push({ score: Math.min(100, Math.round(ch.cr1 * 0.65 + ch.cr2 * 0.35)), hhi: ch.hhi, actor: ch.topName, pct: ch.topPct });
      if (rp.total > 0) activeDims.push({ score: Math.min(100, Math.round(rp.cr1 * 0.65 + rp.cr2 * 0.35)), hhi: rp.hhi, actor: rp.topName, pct: rp.topPct });
      if (ct.total > 0) activeDims.push({ score: Math.min(100, Math.round(ct.cr1 * 0.65 + ct.cr2 * 0.35)), hhi: ct.hhi, actor: ct.topName, pct: ct.topPct });

      const compositeScore = Math.round(
        activeDims.reduce((s, d) => s + d.score, 0) / activeDims.length
      );
      const avgHhi = Math.round(
        activeDims.reduce((s, d) => s + d.hhi, 0) / activeDims.length
      );
      const dominant = activeDims.sort((a, b) => b.pct - a.pct)[0];

      const maxCr1 = Math.max(ch.cr1, rp.cr1, ct.cr1);
      const maxCr2 = Math.max(ch.cr2, rp.cr2, ct.cr2);
      let riskLevel: RiskLevel = 'Balanced';
      if (compositeScore >= criticalThreshold || maxCr1 >= criticalThreshold) {
        riskLevel = 'Critical';
      } else if (compositeScore >= highThreshold || maxCr2 >= 75) {
        riskLevel = 'High';
      } else if (compositeScore >= 35) {
        riskLevel = 'Moderate';
      }

      if ((riskLevel === 'Critical' || riskLevel === 'High') && dominant?.actor) {
        actorCritCount[dominant.actor] = (actorCritCount[dominant.actor] || 0) + 1;
      }
      if (ctry.topName && ctry.topPct >= highThreshold) {
        countryConcCount[ctry.topName] = (countryConcCount[ctry.topName] || 0) + 1;
      }

      evalRows.push({
        id: t.id,
        label: t.label,
        type: t.type,
        chairCount: ch.total,
        rapCount: rp.total,
        contribCount: ct.total,
        chairCr1: ch.cr1,
        chairCr2: ch.cr2,
        rapCr1: rp.cr1,
        rapCr2: rp.cr2,
        contribCr1: ct.cr1,
        contribCr2: ct.cr2,
        chairScore: ch.total > 0 ? Math.min(100, Math.round(ch.cr1 * 0.65 + ch.cr2 * 0.35)) : 0,
        rapScore: rp.total > 0 ? Math.min(100, Math.round(rp.cr1 * 0.65 + rp.cr2 * 0.35)) : 0,
        contribScore: ct.total > 0 ? Math.min(100, Math.round(ct.cr1 * 0.65 + ct.cr2 * 0.35)) : 0,
        compositeScore,
        hhi: avgHhi,
        topActor: dominant?.actor || '—',
        topActorShare: dominant?.pct || 0,
        topCountry: ctry.topName || '—',
        topCountryShare: ctry.topPct || 0,
        riskLevel
      });
    });

    evalRows.sort((a, b) => b.compositeScore - a.compositeScore || b.hhi - a.hhi);

    const dominantActorsList = Object.entries(actorCritCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    const concentratedCountriesList = Object.entries(countryConcCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    return {
      rows: evalRows,
      dominantActors: dominantActorsList,
      concentratedCountries: concentratedCountriesList
    };
  }, [committees, workingGroups, officials, workItems, contributions, filter, highThreshold, criticalThreshold]);

  const criticalCount = rows.filter((r) => r.riskLevel === 'Critical').length;
  const highCount = rows.filter((r) => r.riskLevel === 'High').length;
  const moderateCount = rows.filter((r) => r.riskLevel === 'Moderate').length;
  const balancedCount = rows.filter((r) => r.riskLevel === 'Balanced').length;
  const avgHhi = rows.length > 0 ? Math.round(rows.reduce((s, r) => s + r.hhi, 0) / rows.length) : 0;
  const avgScore = rows.length > 0 ? Math.round(rows.reduce((s, r) => s + r.compositeScore, 0) / rows.length) : 0;

  const top12Data = useMemo(() => {
    const scoreKey =
      dimension === 'chairs'
        ? 'chairScore'
        : dimension === 'rapporteurs'
          ? 'rapScore'
          : dimension === 'contribs'
            ? 'contribScore'
            : 'compositeScore';
    return [...rows]
      .filter((r) => r[scoreKey] > 0)
      .sort((a, b) => b[scoreKey] - a[scoreKey])
      .slice(0, 12)
      .map((r) => ({ name: r.label, score: r[scoreKey], level: r.riskLevel }));
  }, [rows, dimension]);

  const distributionData = [
    { name: 'Critical', value: criticalCount, color: RISK_COLORS.Critical },
    { name: 'High', value: highCount, color: RISK_COLORS.High },
    { name: 'Moderate', value: moderateCount, color: RISK_COLORS.Moderate },
    { name: 'Balanced', value: balancedCount, color: RISK_COLORS.Balanced }
  ];

  const filteredRows = rows.filter((r) => {
    const matchRisk = riskFilter === 'ALL' || r.riskLevel === riskFilter;
    const q = searchTerm.trim().toLowerCase();
    const matchSearch =
      !q ||
      r.label.toLowerCase().includes(q) ||
      r.topActor.toLowerCase().includes(q) ||
      r.type.toLowerCase().includes(q);
    return matchRisk && matchSearch;
  });

  const paginatedRows = filteredRows.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const exportCsv = () => {
    const header = ['Body/WG', 'Type', 'Risk Level', 'Score', 'HHI', 'Top Actor', 'Top Share %', 'Chairs CR1%', 'Rapporteurs CR1%', 'Contribs CR1%'];
    const csvRows = [
      header.join(','),
      ...filteredRows.map((r) =>
        [
          `"${r.label}"`,
          r.type,
          r.riskLevel,
          r.compositeScore,
          r.hhi,
          `"${r.topActor.replace(/"/g, '""')}"`,
          r.topActorShare,
          r.chairCr1,
          r.rapCr1,
          r.contribCr1
        ].join(',')
      )
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `etsi_governance_risk_${filter.year}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-white rounded-[8px] border border-[#dbe2ea] border-l-4 border-l-[#003764] p-4 flex flex-wrap items-center justify-between gap-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
        <div>
          <div className="flex items-center gap-2 text-[#003764] font-bold text-base">
            <ShieldAlert className="w-5 h-5 text-[#dc2626]" />
            <span>Committee Concentration &amp; Governance Risk Detector</span>
          </div>
          <p className="text-xs text-[#64748b] mt-0.5">
            Automatically identifies TCs, ISGs and WGs where 1 or 2 actors (or a single country) concentrate a critical share of{' '}
            <strong>Chairs</strong>, <strong>Rapporteurs</strong> or <strong>Contributions</strong> (excluding ETSI Secretariat staff).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowThresholds((v) => !v)}
            className="ds-btn ds-btn-default"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Thresholds ({highThreshold}% / {criticalThreshold}%)</span>
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="ds-btn ds-btn-default"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export DG CSV</span>
          </button>
        </div>
      </div>

      {showThresholds && (
        <div className="bg-slate-50 rounded-[8px] border border-[#dbe2ea] p-4 flex flex-wrap items-center gap-6 text-xs">
          <label className="flex items-center gap-2 font-semibold text-slate-700">
            High Risk (CR1 / Score) ≥
            <input
              type="number"
              min={20}
              max={90}
              value={highThreshold}
              onChange={(e) => setHighThreshold(Math.max(20, Math.min(90, Number(e.target.value) || 50)))}
              className="w-16 px-2 py-1 border border-slate-300 rounded bg-white"
            />
            %
          </label>
          <label className="flex items-center gap-2 font-semibold text-slate-700">
            Critical Risk (CR1 / Score) ≥
            <input
              type="number"
              min={30}
              max={100}
              value={criticalThreshold}
              onChange={(e) => setCriticalThreshold(Math.max(30, Math.min(100, Number(e.target.value) || 70)))}
              className="w-16 px-2 py-1 border border-slate-300 rounded bg-white"
            />
            %
          </label>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => setRiskFilter(riskFilter === 'Critical' ? 'ALL' : 'Critical')}
          className="cursor-pointer bg-white rounded-[8px] border border-[#dbe2ea] border-l-4 border-l-[#dc2626] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-md transition"
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Critical Risk</div>
              <div className="text-3xl font-extrabold text-slate-900 mt-1">{criticalCount}</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100 text-[11px]">
            <span className="text-slate-500">Out of {rows.length} bodies/WGs evaluated</span>
            <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-bold">CR1 ≥ {criticalThreshold}%</span>
          </div>
        </div>

        <div
          onClick={() => setRiskFilter(riskFilter === 'High' ? 'ALL' : 'High')}
          className="cursor-pointer bg-white rounded-[8px] border border-[#dbe2ea] border-l-4 border-l-[#d97706] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-md transition"
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">High Risk</div>
              <div className="text-3xl font-extrabold text-slate-900 mt-1">{highCount}</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100 text-[11px]">
            <span className="text-slate-500">Dominance or duopoly detected</span>
            <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-bold">CR2 ≥ 75%</span>
          </div>
        </div>

        <div className="bg-white rounded-[8px] border border-[#dbe2ea] border-l-4 border-l-[#8b5cf6] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Average HHI Index</div>
              <div className="text-3xl font-extrabold text-slate-900 mt-1">{avgHhi}</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-violet-50 text-violet-600 flex items-center justify-center">
              <Scale className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100 text-[11px]">
            <span className="text-slate-500">Avg risk score: {avgScore}/100</span>
            <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-bold">
              {avgHhi >= 2500 ? 'CONCENTRATED' : avgHhi >= 1500 ? 'MODERATE' : 'DIVERSIFIED'}
            </span>
          </div>
        </div>

        <div
          onClick={() => setRiskFilter(riskFilter === 'Balanced' ? 'ALL' : 'Balanced')}
          className="cursor-pointer bg-white rounded-[8px] border border-[#dbe2ea] border-l-4 border-l-[#16a34a] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-md transition"
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Balanced Bodies</div>
              <div className="text-3xl font-extrabold text-slate-900 mt-1">{balancedCount}</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100 text-[11px]">
            <span className="text-slate-500">{moderateCount} under moderate watch</span>
            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold">NEUTRAL</span>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white rounded-[8px] border border-[#dbe2ea] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Top 12 Most Concentrated Committees / WGs</h3>
              <p className="text-xs text-slate-500">Composite governance risk score (0–100)</p>
            </div>
            <div className="inline-flex rounded-md border border-slate-200 overflow-hidden text-xs font-semibold">
              {(
                [
                  ['global', 'Global'],
                  ['chairs', 'Chairs'],
                  ['rapporteurs', 'Rapporteurs'],
                  ['contribs', 'Contribs']
                ] as [DimensionKey, string][]
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setDimension(k)}
                  className={`px-3 py-1.5 transition ${
                    dimension === k ? 'bg-[#003764] text-white' : 'bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={top12Data} layout="vertical" margin={{ top: 0, right: 20, left: 20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11, fill: '#334155' }} />
                <Tooltip
                  formatter={(v: number) => [`Score: ${v}/100`, 'Risk Score']}
                  contentStyle={{ borderRadius: '8px', borderColor: '#dbe2ea', fontSize: '12px' }}
                />
                <Bar dataKey="score" radius={[0, 4, 4, 0]}>
                  {top12Data.map((entry, idx) => (
                    <Cell
                      key={`bar-${idx}`}
                      fill={
                        entry.score >= criticalThreshold
                          ? '#dc2626'
                          : entry.score >= highThreshold
                            ? '#d97706'
                            : '#0284c7'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-[8px] border border-[#dbe2ea] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-2">Risk Distribution</h3>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={distributionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={38}
                    outerRadius={60}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {distributionData.map((d, i) => (
                      <Cell key={`pie-${i}`} fill={d.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-[11px] font-medium text-slate-600 mb-4">
              {distributionData.map((d) => (
                <span key={d.name} className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }} />
                  {d.name}: <strong>{d.value}</strong>
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-100 pt-3">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Dominant Actors (Critical / High)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {dominantActors.length > 0 ? (
                  dominantActors.map(([actor, cnt]) => (
                    <span
                      key={actor}
                      className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold"
                    >
                      {actor} ({cnt})
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-400">None in current scope</span>
                )}
              </div>
            </div>

            {concentratedCountries.length > 0 && (
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Concentrated Countries (≥ {highThreshold}%)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {concentratedCountries.map(([ctry, cnt]) => (
                    <span
                      key={ctry}
                      className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold"
                    >
                      {ctry} ({cnt})
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Evaluated Bodies Table */}
      <div className="ds-table-card">
        <div className="ds-table-header-bar flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#003764]">
              Governance Risk Register ({filteredRows.length} results)
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(['ALL', 'Critical', 'High', 'Moderate', 'Balanced'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  setRiskFilter(lvl);
                  setCurrentPage(1);
                }}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                  riskFilter === lvl
                    ? 'bg-[#003764] text-white border-[#003764]'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {lvl === 'ALL' ? 'All' : lvl}
              </button>
            ))}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                data-ds-search="true"
                placeholder="Search body or actor..."
                className="pl-8 pr-3 py-1 border border-slate-300 rounded text-xs bg-white min-w-[190px]"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-[#f8fafc] border-b border-[#dbe2ea] text-[10px] font-bold uppercase text-slate-500">
                <th className="px-4 py-2.5">Body / WG</th>
                <th className="px-4 py-2.5">Type</th>
                <th className="px-4 py-2.5">Risk Level</th>
                <th className="px-4 py-2.5 text-right">Score</th>
                <th className="px-4 py-2.5 text-right">HHI</th>
                <th className="px-4 py-2.5">Top Actor (Share)</th>
                <th className="px-4 py-2.5 text-right">Chairs CR1</th>
                <th className="px-4 py-2.5 text-right">Raps CR1</th>
                <th className="px-4 py-2.5 text-right">Contribs CR1</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedRows.map((r) => (
                <tr key={r.id} className="hover:bg-[#f1f7fc]">
                  <td className="px-4 py-2.5 font-semibold text-[#003764]">{r.label}</td>
                  <td className="px-4 py-2.5">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[10px]">
                      {r.type}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className="px-2 py-0.5 rounded-full text-white text-[10px] font-bold"
                      style={{ backgroundColor: RISK_COLORS[r.riskLevel] }}
                    >
                      {r.riskLevel}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right font-bold text-slate-800">{r.compositeScore}/100</td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-slate-600">{r.hhi}</td>
                  <td className="px-4 py-2.5 text-slate-700">
                    {r.topActor} <span className="text-slate-400 font-semibold">({r.topActorShare}%)</span>
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{r.chairCount > 0 ? `${r.chairCr1}%` : '—'}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{r.rapCount > 0 ? `${r.rapCr1}%` : '—'}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{r.contribCount > 0 ? `${r.contribCr1}%` : '—'}</td>
                </tr>
              ))}
              {paginatedRows.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                    No evaluated bodies match your current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          totalItems={filteredRows.length}
          currentPage={currentPage}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
        />
      </div>
    </div>
  );
};
