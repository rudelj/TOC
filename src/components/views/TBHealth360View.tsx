import React, { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  PieChart,
  Pie,
  LabelList
} from 'recharts';
import {
  Activity,
  ShieldCheck,
  AlertTriangle,
  ShieldAlert,
  Download,
  Search,
  Mail,
  X,
  ArrowUpRight,
  Info,
  CheckCircle2
} from 'lucide-react';
import {
  Committee,
  WorkingGroup,
  Meeting,
  WorkItem,
  Official,
  LiaisonStatement,
  Contribution,
  FilterState
} from '../../types';
import {
  fetchListservActivity,
  ListservActivityResponse,
  ListservListActivity,
  ListservTbActivity
} from '../../services/api';
import { TabKey } from '../NavigationTabs';

interface TBHealth360ViewProps {
  filter: FilterState;
  committees: Committee[];
  workingGroups: WorkingGroup[];
  meetings: Meeting[];
  workItems: WorkItem[];
  officials: Official[];
  liaisons: LiaisonStatement[];
  contributions: Contribution[];
  onNavigateTab: (tab: TabKey) => void;
  onSelectCommittee: (committeeId: string) => void;
}

type HealthStatus = 'Healthy' | 'Watch' | 'At Risk';

interface BodyHealthRow {
  committee: Committee;
  id: string;
  code: string;
  name: string;
  type: string;
  family: 'TC' | 'ISG' | 'SDG' | 'SC & TB';
  healthScore: number;
  status: HealthStatus;
  deliveryScore: number | null;
  govScore: number;
  participationScore: number;
  emailScore: number | null;
  liaisonScore: number;
  activeWIs: number;
  overdueWIs: number;
  unassignedWIs: number;
  hhi: number;
  expiringOfficials: number;
  totalOfficials: number;
  meetingsCount: number;
  contribsCount: number;
  turnoutRatio: number | null;
  liaisonsCount: number;
  email: ListservTbActivity | null;
  emailAlert: boolean;
  attachedLists: ListservListActivity[];
}

const STATUS_META: Record<HealthStatus, { color: string; bg: string; border: string; text: string }> = {
  Healthy: { color: '#16a34a', bg: '#ecfdf5', border: '#a7f3d0', text: '#047857' },
  Watch: { color: '#d97706', bg: '#fffbeb', border: '#fde68a', text: '#b45309' },
  'At Risk': { color: '#dc2626', bg: '#fef2f2', border: '#fecaca', text: '#b91c1c' }
};

function normalizeFamily(rawType: string): 'TC' | 'ISG' | 'SDG' | 'SC & TB' {
  const t = (rawType || 'TC').toUpperCase().trim();
  if (t === 'ISG') return 'ISG';
  if (t === 'SDG') return 'SDG';
  if (t === 'SC' || t === 'TB') return 'SC & TB';
  return 'TC';
}

function isExpiringSoon(dateStr?: string | null, days = 90): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return false;
  const diffDays = (d.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= days;
}

function computeHhi(items: string[]): number {
  const filtered = items.map((s) => (s || '').trim()).filter((s) => s && s.toLowerCase() !== 'unknown');
  if (filtered.length === 0) return 0;
  const counts: Record<string, number> = {};
  filtered.forEach((k) => {
    counts[k] = (counts[k] || 0) + 1;
  });
  const total = filtered.length;
  let sumSq = 0;
  Object.values(counts).forEach((c) => {
    const share = (c / total) * 100;
    sumSq += share * share;
  });
  return Math.round(sumSq);
}

function clamp(v: number, lo = 0, hi = 100): number {
  return Math.max(lo, Math.min(hi, Math.round(v)));
}

export const TBHealth360View: React.FC<TBHealth360ViewProps> = ({
  filter,
  committees,
  meetings,
  workItems,
  officials,
  liaisons,
  contributions,
  onNavigateTab,
  onSelectCommittee
}) => {
  const [listservData, setListservData] = useState<ListservActivityResponse | null>(null);
  const [familyFilter, setFamilyFilter] = useState<'ALL' | 'TC' | 'ISG' | 'SDG' | 'SC & TB'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'NOT_HEALTHY' | HealthStatus | 'EMAIL_ALERT'>('ALL');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'score_asc' | 'score_desc' | 'code' | 'email_desc'>('score_asc');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    fetchListservActivity().then((res) => {
      if (mounted && res) setListservData(res);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const rows = useMemo<BodyHealthRow[]>(() => {
    const validCommittees = committees.filter((c) => {
      const k = `${c.code} ${c.name}`.toUpperCase();
      return !k.includes('3GPP');
    });

    const today = Date.now();
    const byKey = listservData?.by_key || {};
    const allLists = listservData?.lists || [];

    return validCommittees.map((c) => {
      const family = normalizeFamily(c.type);
      const codeUpper = (c.code || '').toUpperCase().trim();

      const cWIs = workItems.filter((w) => w.committeeId === c.id);
      const activeWIs = cWIs.length;
      const overdueWIs = cWIs.filter((w) => {
        if (w.isLate) return true;
        const target = w.nextTargetDate || w.targetPublicationDate;
        if (!target) return false;
        const t = new Date(target).getTime();
        return !isNaN(t) && t < today;
      }).length;
      const unassignedWIs = cWIs.filter(
        (w) => !w.rapporteur || !w.rapporteur.name || w.rapporteur.name.trim() === '' || w.rapporteur.name.toLowerCase() === 'tbd'
      ).length;

      let deliveryScore: number | null = null;
      if (activeWIs > 0) {
        const onTimeRatio = (activeWIs - overdueWIs) / activeWIs;
        const assignedRatio = (activeWIs - unassignedWIs) / activeWIs;
        deliveryScore = clamp(onTimeRatio * 65 + assignedRatio * 35);
      }

      const cOfficials = officials.filter((o) => o.committeeId === c.id);
      const expiringOfficials = cOfficials.filter((o) => isExpiringSoon(o.termEndDate, 90)).length;

      const cContribs = contributions.filter((ct) => ct.committeeId === c.id);
      const contribActors = cContribs.map((ct) => ct.memberName || '');
      const hhi = computeHhi(contribActors);
      const diversityPart = hhi > 0 ? clamp(100 - (hhi / 10000) * 100) : 75;
      const mandateContinuity =
        cOfficials.length > 0 ? clamp(((cOfficials.length - expiringOfficials) / cOfficials.length) * 100) : 75;
      const govScore = clamp(diversityPart * 0.65 + mandateContinuity * 0.35);

      const cMeetings = meetings.filter((m) => m.committeeId === c.id);
      const mtgScore = clamp(Math.min(100, (cMeetings.length / 20) * 100));
      const cScore = clamp(Math.min(100, (Math.log10(cContribs.length + 1) / Math.log10(500)) * 100));
      let invitedSum = 0;
      let attSum = 0;
      cMeetings.forEach((m) => {
        if (m.delegatesRegistered !== null && m.delegatesRegistered > 0) {
          invitedSum += m.delegatesRegistered;
          attSum += m.participantsCount;
        }
      });
      const turnoutRatio = invitedSum > 0 ? Math.round((attSum / invitedSum) * 100) : null;
      const participationScore =
        turnoutRatio !== null
          ? clamp(mtgScore * 0.35 + cScore * 0.35 + Math.min(100, turnoutRatio) * 0.3)
          : clamp(mtgScore * 0.5 + cScore * 0.5);

      const bareKey = codeUpper.replace(/^(TC|ISG|SDG|SC|TB)\s+/i, '').trim();
      const email = byKey[codeUpper] || byKey[bareKey] || null;
      const attachedLists = allLists.filter((l) => {
        const lk = (l.tb_key1 || '').toUpperCase().trim();
        return lk === codeUpper || lk === bareKey;
      });
      let emailScore: number | null = null;
      let emailAlert = false;
      if (email) {
        const yoy = email.yoy_pct ?? 0;
        const days = email.days_since_last_email ?? 999;
        emailAlert = email.health === 'Dormant' || email.health === 'Declining' || yoy < -30 || days > 90;
        if (email.health === 'Dormant' || days > 90 || email.total_emails_ytd === 0) {
          emailScore = clamp(Math.max(10, 30 - Math.min(20, (days - 90) / 10)));
        } else if (email.health === 'Declining' || yoy < -30) {
          emailScore = clamp(50 + Math.max(-25, (yoy + 30) * 0.5));
        } else {
          emailScore = clamp(82 + Math.min(18, Math.max(-10, yoy * 0.35)));
        }
      }

      const cLiaisons = liaisons.filter((l) => l.committeeId === c.id);
      const liaisonScore = clamp(Math.min(100, 35 + cLiaisons.length * 10));

      // Re-weighted composite score (automatically neutralizes null dimensions)
      const dims: Array<{ score: number | null; weight: number }> = [
        { score: deliveryScore, weight: 0.25 },
        { score: govScore, weight: 0.25 },
        { score: participationScore, weight: 0.20 },
        { score: emailScore, weight: 0.20 },
        { score: liaisonScore, weight: 0.10 }
      ];
      let totalW = 0;
      let weightedSum = 0;
      dims.forEach((d) => {
        if (d.score !== null) {
          totalW += d.weight;
          weightedSum += d.score * d.weight;
        }
      });
      const healthScore = totalW > 0 ? clamp(weightedSum / totalW) : 50;
      const status: HealthStatus = healthScore >= 75 ? 'Healthy' : healthScore >= 55 ? 'Watch' : 'At Risk';

      return {
        committee: c,
        id: c.id,
        code: c.code,
        name: c.name,
        type: c.type,
        family,
        healthScore,
        status,
        deliveryScore,
        govScore,
        participationScore,
        emailScore,
        liaisonScore,
        activeWIs,
        overdueWIs,
        unassignedWIs,
        hhi,
        expiringOfficials,
        totalOfficials: cOfficials.length,
        meetingsCount: cMeetings.length,
        contribsCount: cContribs.length,
        turnoutRatio,
        liaisonsCount: cLiaisons.length,
        email,
        emailAlert,
        attachedLists
      };
    });
  }, [committees, meetings, workItems, officials, liaisons, contributions, listservData]);

  const globalScopedRows = useMemo(() => {
    const gc = (filter.groupCategory || 'ALL') as string;
    return rows.filter((r) => {
      if (filter.committeeId !== 'ALL' && r.id !== filter.committeeId) return false;
      if (gc !== 'ALL') {
        if (gc === 'OTHER' || gc === 'SC & TB') {
          if (r.family !== 'SC & TB') return false;
        } else if (r.family !== gc) {
          return false;
        }
      }
      return true;
    });
  }, [rows, filter.committeeId, filter.groupCategory]);

  const scopedRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return globalScopedRows
      .filter((r) => {
        if (familyFilter !== 'ALL' && r.family !== familyFilter) return false;
        if (statusFilter === 'NOT_HEALTHY' && r.status === 'Healthy') return false;
        else if (statusFilter === 'EMAIL_ALERT' && !r.emailAlert) return false;
        else if (statusFilter !== 'ALL' && statusFilter !== 'NOT_HEALTHY' && statusFilter !== 'EMAIL_ALERT' && r.status !== statusFilter) return false;
        if (q && !`${r.code} ${r.name} ${r.type}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'score_asc') return a.healthScore - b.healthScore;
        if (sortBy === 'score_desc') return b.healthScore - a.healthScore;
        if (sortBy === 'email_desc') return (b.email?.total_emails_ytd || 0) - (a.email?.total_emails_ytd || 0);
        return a.code.localeCompare(b.code);
      });
  }, [globalScopedRows, familyFilter, statusFilter, search, sortBy]);

  const kpi = useMemo(() => {
    const total = globalScopedRows.length;
    const healthy = globalScopedRows.filter((r) => r.status === 'Healthy').length;
    const watch = globalScopedRows.filter((r) => r.status === 'Watch').length;
    const atRisk = globalScopedRows.filter((r) => r.status === 'At Risk').length;
    const emailAlerts = globalScopedRows.filter((r) => r.emailAlert).length;
    const avgScore = total > 0 ? Math.round(globalScopedRows.reduce((s, r) => s + r.healthScore, 0) / total) : 0;
    return { total, healthy, watch, atRisk, emailAlerts, avgScore };
  }, [globalScopedRows]);

  const pieData = [
    { name: 'Healthy', value: kpi.healthy, color: '#16a34a' },
    { name: 'Watch', value: kpi.watch, color: '#d97706' },
    { name: 'At Risk', value: kpi.atRisk, color: '#dc2626' }
  ];

  const topWatchChart = useMemo(
    () =>
      [...globalScopedRows]
        .sort((a, b) => a.healthScore - b.healthScore)
        .slice(0, 12)
        .map((r) => ({ name: r.code, score: r.healthScore, status: r.status })),
    [globalScopedRows]
  );

  const selectedRow = useMemo(() => rows.find((r) => r.id === selectedId) || null, [rows, selectedId]);

  const exportCsv = () => {
    const header = [
      'Body',
      'Type',
      'Health Score',
      'Status',
      'Delivery Score',
      'Gov Score',
      'Participation Score',
      'Email Score',
      'Liaison Score',
      'Active WIs',
      'Overdue WIs',
      'HHI',
      'Meetings',
      'Contributions',
      'Emails 2026',
      'Email YoY %',
      'Email Health'
    ];
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csvRows = [
      header.map(esc).join(','),
      ...scopedRows.map((r) =>
        [
          r.code,
          r.family,
          r.healthScore,
          r.status,
          r.deliveryScore ?? 'N/A',
          r.govScore,
          r.participationScore,
          r.emailScore ?? 'N/A',
          r.liaisonScore,
          r.activeWIs,
          r.overdueWIs,
          r.hhi,
          r.meetingsCount,
          r.contribsCount,
          r.email?.total_emails_ytd ?? 0,
          r.email?.yoy_pct ?? '',
          r.email?.health ?? 'N/A'
        ]
          .map(esc)
          .join(',')
      )
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `etsi_tb_health_360_${filter.year}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const jumpTo = (committeeId: string, tab: TabKey) => {
    setSelectedId(null);
    onSelectCommittee(committeeId);
    onNavigateTab(tab);
  };

  // Single-TB Executive 360° Dashboard when a specific Technical Body is selected
  const singleBody = filter.committeeId !== 'ALL' && globalScopedRows.length === 1 ? globalScopedRows[0] : null;
  const portfolioAvgs = useMemo(() => {
    const avg = (vals: number[]) => (vals.length > 0 ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0);
    return {
      overall: avg(rows.map((r) => r.healthScore)),
      delivery: avg(rows.map((r) => r.deliveryScore).filter((v): v is number => v !== null)),
      gov: avg(rows.map((r) => r.govScore)),
      participation: avg(rows.map((r) => r.participationScore)),
      email: avg(rows.map((r) => r.emailScore).filter((v): v is number => v !== null)),
      liaison: avg(rows.map((r) => r.liaisonScore)),
      meetings: avg(rows.map((r) => r.meetingsCount)),
      contribs: avg(rows.map((r) => r.contribsCount)),
      emailsYtd: avg(rows.map((r) => r.email?.total_emails_ytd).filter((v): v is number => v !== undefined))
    };
  }, [rows]);

  const singleMonthlyData = useMemo(() => {
    if (!singleBody) return [];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const mtgCnt = new Array(12).fill(0);
    const ctbCnt = new Array(12).fill(0);
    meetings.forEach((m) => {
      if (m.committeeId !== singleBody.id || !m.date) return;
      const d = new Date(m.date);
      if (!isNaN(d.getTime())) mtgCnt[d.getMonth()] += 1;
    });
    contributions.forEach((c) => {
      if (c.committeeId !== singleBody.id || !c.date) return;
      const d = new Date(c.date);
      if (!isNaN(d.getTime())) ctbCnt[d.getMonth()] += 1;
    });
    return months.map((label, idx) => ({ month: label, meetings: mtgCnt[idx], contributions: ctbCnt[idx] }));
  }, [singleBody, meetings, contributions]);

  if (singleBody) {
    const sm = STATUS_META[singleBody.status];
    const dims = [
      { label: 'Delivery (WPM)', score: singleBody.deliveryScore, etsiAvg: portfolioAvgs.delivery, weight: '25%' },
      { label: 'Governance & Mandates', score: singleBody.govScore, etsiAvg: portfolioAvgs.gov, weight: '25%' },
      { label: 'Meetings & Contributions', score: singleBody.participationScore, etsiAvg: portfolioAvgs.participation, weight: '20%' },
      { label: 'Email Vitality (LISTSERV)', score: singleBody.emailScore, etsiAvg: portfolioAvgs.email, weight: '20%' },
      { label: 'External Relations (Liaisons)', score: singleBody.liaisonScore, etsiAvg: portfolioAvgs.liaison, weight: '10%' }
    ];
    const barChartData = dims
      .filter((d) => d.score !== null)
      .map((d) => ({ name: d.label, score: d.score as number, etsiAvg: d.etsiAvg }));

    const alerts: Array<{ level: 'warn' | 'bad' | 'ok'; text: string }> = [];
    if (singleBody.overdueWIs > 0) {
      alerts.push({
        level: 'warn',
        text: `${singleBody.overdueWIs} of ${singleBody.activeWIs} active Work Items are overdue (check Delivery Radar).`
      });
    }
    if (singleBody.unassignedWIs > 0) {
      alerts.push({
        level: 'bad',
        text: `${singleBody.unassignedWIs} active Work Item(s) have no rapporteur assigned.`
      });
    }
    if (singleBody.expiringOfficials > 0) {
      alerts.push({
        level: 'warn',
        text: `${singleBody.expiringOfficials} of ${singleBody.totalOfficials} official mandate(s) expire within 90 days.`
      });
    }
    if (singleBody.email && singleBody.emailAlert) {
      alerts.push({
        level: 'bad',
        text: `Mailing list activity alert: ${singleBody.email.health} (${singleBody.email.yoy_pct !== null ? `${singleBody.email.yoy_pct > 0 ? '+' : ''}${singleBody.email.yoy_pct}% YoY` : 'no YoY baseline'}).`
      });
    }
    if (singleBody.attachedLists.some((l) => l.health === 'Dormant' || l.health === 'Declining')) {
      const dormantCnt = singleBody.attachedLists.filter((l) => l.health === 'Dormant').length;
      const declCnt = singleBody.attachedLists.filter((l) => l.health === 'Declining').length;
      alerts.push({
        level: 'warn',
        text: `Sub-lists watch: ${dormantCnt} dormant and ${declCnt} declining mailing list(s) under ${singleBody.code}.`
      });
    }
    if (alerts.length === 0) {
      alerts.push({ level: 'ok', text: 'No major delivery, mandate or mailing list risk detected.' });
    }

    return (
      <div className="space-y-5">
        {/* Single-TB Header */}
        <div className="bg-white rounded-[8px] border border-[#dbe2ea] border-l-4 border-l-[#003764] p-4 flex flex-wrap items-center justify-between gap-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Activity className="w-5 h-5 text-[#0066b2]" />
              <span className="text-[#003764] font-extrabold text-base">
                {singleBody.code} — {singleBody.name}
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-bold">{singleBody.family}</span>
              <span
                className="px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap"
                style={{ backgroundColor: sm.bg, color: sm.text, border: `1px solid ${sm.border}` }}
              >
                {singleBody.healthScore}/100 · {singleBody.status}
              </span>
              {listservData && (
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    listservData.mode === 'LIVE'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  LISTSERV: {listservData.mode === 'LIVE' ? 'LIVE' : `Snapshot ${listservData.snapshot_date || ''}`}
                </span>
              )}
            </div>
            <p className="text-xs text-[#64748b] mt-1">
              Executive 360° diagnostic vs ETSI average ({portfolioAvgs.overall}/100) — clear the Technical Body selector above to return to the full portfolio view.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => onSelectCommittee('ALL')} className="ds-btn ds-btn-default text-xs">
              ← All Bodies
            </button>
            <button type="button" onClick={exportCsv} className="ds-btn ds-btn-default text-xs">
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* 4 Single-TB Operational Volume KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div
            onClick={() => jumpTo(singleBody.id, 'meetings')}
            className="cursor-pointer bg-white rounded-[8px] border border-[#dbe2ea] border-l-4 border-l-[#0066b2] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-md transition"
          >
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Meetings ({filter.year})</div>
            <div className="text-3xl font-extrabold text-[#003764] mt-1 tabular-nums">
              {singleBody.meetingsCount.toLocaleString()}
            </div>
            <div className="text-[11px] text-slate-500 mt-3 pt-2 border-t border-slate-100 flex justify-between">
              <span>ETSI Avg: {portfolioAvgs.meetings}</span>
              <span className="font-semibold text-slate-700">
                Turnout: {singleBody.turnoutRatio !== null ? `${singleBody.turnoutRatio}%` : '—'}
              </span>
            </div>
          </div>

          <div
            onClick={() => jumpTo(singleBody.id, 'contributions')}
            className="cursor-pointer bg-white rounded-[8px] border border-[#dbe2ea] border-l-4 border-l-[#8b5cf6] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-md transition"
          >
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Contributions ({filter.year})</div>
            <div className="text-3xl font-extrabold text-slate-900 mt-1 tabular-nums">
              {singleBody.contribsCount.toLocaleString()}
            </div>
            <div className="text-[11px] text-slate-500 mt-3 pt-2 border-t border-slate-100 flex justify-between">
              <span>ETSI Avg: {portfolioAvgs.contribs.toLocaleString()}</span>
              <span className="font-bold text-violet-700">
                {singleBody.meetingsCount > 0 ? `${(singleBody.contribsCount / singleBody.meetingsCount).toFixed(1)} / mtg` : '—'}
              </span>
            </div>
          </div>

          <div className="bg-white rounded-[8px] border border-[#dbe2ea] border-l-4 border-l-[#16a34a] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Emails Sent ({filter.year})</div>
            <div className="text-3xl font-extrabold text-slate-900 mt-1 tabular-nums">
              {singleBody.email ? singleBody.email.total_emails_ytd.toLocaleString() : '—'}
            </div>
            <div className="text-[11px] text-slate-500 mt-3 pt-2 border-t border-slate-100 flex justify-between">
              <span>{singleBody.email ? `${singleBody.email.lists_count} lists · ${singleBody.email.total_subscribers.toLocaleString()} subs` : 'No list mapped'}</span>
              {singleBody.email && singleBody.email.yoy_pct !== null ? (
                <span className={`font-bold ${singleBody.email.yoy_pct >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                  {singleBody.email.yoy_pct > 0 ? '+' : ''}{singleBody.email.yoy_pct}% YoY
                </span>
              ) : (
                <span>Avg {portfolioAvgs.emailsYtd}</span>
              )}
            </div>
          </div>

          <div className="bg-white rounded-[8px] border border-[#dbe2ea] border-l-4 p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]" style={{ borderLeftColor: sm.color }}>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Overall Health Score</div>
            <div className="text-3xl font-extrabold mt-1 tabular-nums" style={{ color: sm.color }}>
              {singleBody.healthScore}<span className="text-base text-slate-400 font-bold">/100</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-3 pt-2 border-t border-slate-100 flex justify-between">
              <span>{singleBody.activeWIs > 0 ? `${singleBody.activeWIs} WIs · ${singleBody.overdueWIs} late` : `HHI ${singleBody.hhi}`}</span>
              <span className="font-bold" style={{ color: sm.text }}>{singleBody.status}</span>
            </div>
          </div>
        </div>

        {/* Monthly Meetings & Contributions Pulse + 5 Dimensions & Alerts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 bg-white rounded-[8px] border border-[#dbe2ea] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <div className="mb-3 flex items-center justify-between flex-wrap gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{singleBody.code} Monthly Activity Pulse ({filter.year})</h3>
                <p className="text-xs text-slate-500">Real meetings held and contributions submitted per month</p>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-slate-600 font-semibold">
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#0066b2]" /> Contributions</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#16a34a]" /> Meetings</span>
              </div>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={singleMonthlyData} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#334155' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip />
                  <Bar dataKey="contributions" name="Contributions" fill="#0066b2" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="meetings" name="Meetings" fill="#16a34a" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-[8px] border border-[#dbe2ea] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-2.5">5 Health Dimensions vs ETSI Avg</h3>
              <div className="space-y-2">
                {dims.map((d) => (
                  <div key={d.label}>
                    <div className="flex justify-between text-[11px] mb-0.5">
                      <span className="font-semibold text-slate-700">{d.label}</span>
                      <span className="tabular-nums font-bold text-slate-800">
                        {d.score === null ? 'N/A' : `${d.score}`}{' '}
                        <span className="text-[10px] font-normal text-slate-400">(avg {d.etsiAvg})</span>
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${d.score ?? 0}%`,
                          backgroundColor: d.score === null ? '#cbd5e1' : d.score >= 75 ? '#16a34a' : d.score >= 55 ? '#d97706' : '#dc2626'
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">Key Signals &amp; Alerts</h4>
              <div className="space-y-1.5">
                {alerts.map((al, idx) => (
                  <div
                    key={idx}
                    className={`rounded-md p-2 text-[11px] border leading-snug ${
                      al.level === 'bad'
                        ? 'bg-rose-50 border-rose-200 text-rose-800'
                        : al.level === 'warn'
                        ? 'bg-amber-50 border-amber-200 text-amber-800'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    }`}
                  >
                    {al.text}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Attached Mailing Lists Table */}
        <div className="ds-table-card">
          <div className="ds-table-header-bar flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#003764]">
              <Mail className="w-4 h-4" />
              <span>Attached Mailing Lists — {singleBody.code} ({singleBody.attachedLists.length})</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => jumpTo(singleBody.id, 'overview')} className="ds-btn ds-btn-default text-xs">
                Overview <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => jumpTo(singleBody.id, 'meetings')} className="ds-btn ds-btn-default text-xs">
                Meetings <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => jumpTo(singleBody.id, 'contributions')} className="ds-btn ds-btn-default text-xs">
                Contributions <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          {singleBody.attachedLists.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-[#f8fafc] border-b border-[#dbe2ea] text-[10px] font-bold uppercase text-slate-500">
                    <th className="px-4 py-2.5">List Name</th>
                    <th className="px-3 py-2.5 text-right">Subscribers</th>
                    <th className="px-3 py-2.5 text-right">Emails 2026</th>
                    <th className="px-3 py-2.5 text-right">Emails 2025</th>
                    <th className="px-3 py-2.5 text-right">YoY</th>
                    <th className="px-3 py-2.5">Last Post</th>
                    <th className="px-4 py-2.5 text-center">Health</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {singleBody.attachedLists.map((l) => (
                    <tr key={l.listname} className="hover:bg-[#f1f7fc]">
                      <td className="px-4 py-2 font-semibold text-[#003764]">{l.listname}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{l.subscribers}</td>
                      <td className="px-3 py-2 text-right tabular-nums font-bold">{l.emails_ytd}</td>
                      <td className="px-3 py-2 text-right tabular-nums text-slate-500">{l.emails_prev_year}</td>
                      <td className={`px-3 py-2 text-right tabular-nums font-semibold ${l.yoy_pct !== null && l.yoy_pct < -30 ? 'text-rose-600' : l.yoy_pct !== null && l.yoy_pct >= 0 ? 'text-emerald-700' : 'text-slate-600'}`}>
                        {l.yoy_pct !== null ? `${l.yoy_pct > 0 ? '+' : ''}${l.yoy_pct}%` : '—'}
                      </td>
                      <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{l.last_email_at ? l.last_email_at.slice(0, 10) : '—'}</td>
                      <td className="px-4 py-2 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${
                            l.health === 'Active'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : l.health === 'Declining'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {l.health}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-6 text-center text-xs text-slate-400">
              No mailing lists mapped to {singleBody.code} in LISTSERV_DB.
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-white rounded-[8px] border border-[#dbe2ea] border-l-4 border-l-[#003764] p-4 flex flex-wrap items-center justify-between gap-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
        <div>
          <div className="flex items-center gap-2 text-[#003764] font-bold text-base flex-wrap">
            <Activity className="w-5 h-5 text-[#0066b2]" />
            <span>TB Health 360° — Unified Technical Body Vitality</span>
            <span
              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 cursor-help"
              title="Weights: Delivery 25% (re-weighted if 0 WPM WIs), Governance 25%, Participation & Contributions 20%, LISTSERV Email Vitality 20%, External Relations 10%."
            >
              <Info className="w-3 h-3" />
              Composite 0–100
            </span>
            {listservData && (
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  listservData.mode === 'LIVE'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}
              >
                LISTSERV: {listservData.mode === 'LIVE' ? 'LIVE' : `Snapshot ${listservData.snapshot_date || ''}`}
              </span>
            )}
          </div>
          <p className="text-xs text-[#64748b] mt-0.5">
            Cross-functional health score combining WPM delivery, governance concentration, meetings/contributions, mailing list activity (3GPP excluded) and liaisons.
          </p>
        </div>
        <button type="button" onClick={exportCsv} className="ds-btn ds-btn-default">
          <Download className="w-3.5 h-3.5" />
          <span>Export DG CSV</span>
        </button>
      </div>

      {/* 4 Clickable KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => setStatusFilter('ALL')}
          className="cursor-pointer bg-white rounded-[8px] border border-[#dbe2ea] border-l-4 border-l-[#003764] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-md transition"
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Active Bodies</div>
              <div className="text-3xl font-extrabold text-slate-900 mt-1 tabular-nums">{kpi.total}</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-slate-100 text-[#003764] flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100 text-[11px]">
            <span className="text-slate-500">TC / ISG / SDG / SC &amp; TB</span>
            <span className="px-2 py-0.5 rounded bg-slate-100 text-[#003764] font-bold">Avg {kpi.avgScore}/100</span>
          </div>
        </div>

        <div
          onClick={() => setStatusFilter(statusFilter === 'Healthy' ? 'ALL' : 'Healthy')}
          className="cursor-pointer bg-white rounded-[8px] border border-[#dbe2ea] border-l-4 border-l-[#16a34a] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-md transition"
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Healthy Bodies</div>
              <div className="text-3xl font-extrabold text-emerald-700 mt-1 tabular-nums">{kpi.healthy}</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100 text-[11px]">
            <span className="text-slate-500">Balanced &amp; active</span>
            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold">Score ≥ 75</span>
          </div>
        </div>

        <div
          onClick={() => setStatusFilter(statusFilter === 'Watch' ? 'ALL' : 'Watch')}
          className="cursor-pointer bg-white rounded-[8px] border border-[#dbe2ea] border-l-4 border-l-[#d97706] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-md transition"
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Under Watch</div>
              <div className="text-3xl font-extrabold text-amber-600 mt-1 tabular-nums">{kpi.watch}</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100 text-[11px]">
            <span className="text-slate-500">Monitor closely</span>
            <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-bold">55–74</span>
          </div>
        </div>

        <div
          onClick={() => setStatusFilter(statusFilter === 'EMAIL_ALERT' ? 'ALL' : 'EMAIL_ALERT')}
          className="cursor-pointer bg-white rounded-[8px] border border-[#dbe2ea] border-l-4 border-l-[#dc2626] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-md transition"
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">At Risk / Quiet Email</div>
              <div className="text-3xl font-extrabold text-rose-600 mt-1 tabular-nums">
                {kpi.atRisk} <span className="text-base font-bold text-slate-400">/ {kpi.emailAlerts}</span>
              </div>
            </div>
            <div className="w-9 h-9 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100 text-[11px]">
            <span className="text-slate-500">Score &lt; 55 / email drop</span>
            <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-bold">Action Needed</span>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white rounded-[8px] border border-[#dbe2ea] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <div className="mb-3">
            <h3 className="text-sm font-bold text-slate-900">Top 12 Bodies to Watch (Lowest Health Score)</h3>
            <p className="text-xs text-slate-500">Composite TB Health 360° score (0–100)</p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topWatchChart} layout="vertical" margin={{ top: 0, right: 36, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={88} tick={{ fontSize: 11, fill: '#334155' }} />
                <Tooltip formatter={(val: number) => [`${val}/100`, 'Health Score']} />
                <Bar dataKey="score" radius={[0, 4, 4, 0]}>
                  {topWatchChart.map((d, i) => (
                    <Cell
                      key={`bar-${i}`}
                      fill={d.score >= 75 ? '#16a34a' : d.score >= 55 ? '#d97706' : '#dc2626'}
                    />
                  ))}
                  <LabelList dataKey="score" position="right" style={{ fontSize: 11, fill: '#334155', fontWeight: 700 }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-[8px] border border-[#dbe2ea] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-2">Health Distribution</h3>
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={42} outerRadius={68} paddingAngle={3} dataKey="value">
                    {pieData.map((d, i) => (
                      <Cell key={`pie-${i}`} fill={d.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs font-semibold text-slate-600 mt-2">
              {pieData.map((d) => (
                <span key={d.name} className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                  {d.name}: <strong className="tabular-nums">{d.value}</strong>
                </span>
              ))}
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed">
            <strong>Smart Re-weighting:</strong> Bodies with no active WPM Work Items (such as SDGs or SC &amp; TB) are evaluated across their active dimensions without penalty.
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="ds-table-card">
        <div className="ds-table-header-bar flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['ALL', 'TC', 'ISG', 'SDG', 'SC & TB'] as const).map((fam) => (
              <button
                key={fam}
                type="button"
                onClick={() => setFamilyFilter(fam)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition whitespace-nowrap ${
                  familyFilter === fam
                    ? 'bg-[#003764] text-white border-[#003764]'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {fam === 'ALL' ? 'All Bodies' : fam}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {([
              ['ALL', 'All'],
              ['NOT_HEALTHY', 'Not Healthy'],
              ['At Risk', 'At Risk'],
              ['Watch', 'Watch'],
              ['Healthy', 'Healthy']
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition whitespace-nowrap ${
                  statusFilter === key
                    ? key === 'NOT_HEALTHY' || key === 'At Risk'
                      ? 'bg-[#dc2626] text-white border-[#dc2626]'
                      : key === 'Watch'
                      ? 'bg-[#d97706] text-white border-[#d97706]'
                      : key === 'Healthy'
                      ? 'bg-[#16a34a] text-white border-[#16a34a]'
                      : 'bg-[#003764] text-white border-[#003764]'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="px-2 py-1 border border-slate-300 rounded text-xs bg-white text-slate-700"
            >
              <option value="score_asc">Sort: Lowest Health</option>
              <option value="score_desc">Sort: Highest Health</option>
              <option value="email_desc">Sort: Most Active Email</option>
              <option value="code">Sort: Body A–Z</option>
            </select>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                data-ds-search="true"
                placeholder="Search body..."
                className="pl-8 pr-3 py-1 border border-slate-300 rounded text-xs bg-white min-w-[180px]"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-[#f8fafc] border-b border-[#dbe2ea] text-[10px] font-bold uppercase text-slate-500">
                <th className="px-4 py-2.5 whitespace-nowrap">Body</th>
                <th className="px-3 py-2.5 whitespace-nowrap">Type</th>
                <th className="px-3 py-2.5 text-right whitespace-nowrap">Health Score</th>
                <th className="px-3 py-2.5 text-center whitespace-nowrap">Status</th>
                <th className="px-3 py-2.5 text-right whitespace-nowrap">Delivery</th>
                <th className="px-3 py-2.5 text-right whitespace-nowrap">Gov Score</th>
                <th className="px-3 py-2.5 text-right whitespace-nowrap">Meetings / Contribs</th>
                <th className="px-3 py-2.5 whitespace-nowrap">Email Activity (2026)</th>
                <th className="px-4 py-2.5 text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {scopedRows.map((r) => {
                const sm = STATUS_META[r.status];
                return (
                  <tr key={r.id} className="hover:bg-[#f1f7fc]">
                    <td className="px-4 py-2.5">
                      <div className="font-bold text-[#003764]">{r.code}</div>
                      <div className="text-[11px] text-slate-500 truncate max-w-[220px]">{r.name}</div>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[10px]">
                        {r.family}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-extrabold tabular-nums whitespace-nowrap" style={{ color: sm.color }}>
                      {r.healthScore}/100
                    </td>
                    <td className="px-3 py-2.5 text-center whitespace-nowrap">
                      <span
                        className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap"
                        style={{ backgroundColor: sm.bg, color: sm.text, border: `1px solid ${sm.border}` }}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums whitespace-nowrap text-slate-700">
                      {r.deliveryScore === null ? (
                        <span className="text-slate-400" title="No active WPM Work Items — re-weighted">N/A</span>
                      ) : (
                        <span>{r.deliveryScore}</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums whitespace-nowrap text-slate-700">
                      {r.govScore}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums whitespace-nowrap text-slate-700">
                      {r.meetingsCount} / {r.contribsCount}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      {r.email ? (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-semibold text-slate-800 tabular-nums">
                            {r.email.total_emails_ytd.toLocaleString()}
                          </span>
                          {r.email.yoy_pct !== null && (
                            <span
                              className={`text-[10px] font-bold ${
                                r.email.yoy_pct < -30 ? 'text-rose-600' : r.email.yoy_pct >= 0 ? 'text-emerald-700' : 'text-amber-700'
                              }`}
                            >
                              ({r.email.yoy_pct > 0 ? '+' : ''}
                              {r.email.yoy_pct}%)
                            </span>
                          )}
                          {r.emailAlert && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[9px] font-bold whitespace-nowrap">
                              {r.email.health === 'Dormant' ? 'Dormant' : 'Quiet / Declining'}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectCommittee(r.id);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                          try {
                            if (window.parent && window.parent !== window) {
                              window.parent.scrollTo({ top: 0, behavior: 'smooth' });
                            }
                          } catch {
                            // Ignore cross-origin scroll restrictions
                          }
                        }}
                        className="px-2.5 py-1 rounded bg-[#f1f5f9] hover:bg-[#e2e8f0] border border-[#cbd5e1] text-[#003764] font-semibold text-[11px] transition"
                      >
                        360° Detail
                      </button>
                    </td>
                  </tr>
                );
              })}
              {scopedRows.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                    No technical bodies match your current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 360° Detail Modal */}
      {selectedRow && (
        <div
          className="fixed inset-0 z-[9999] bg-slate-900/55 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setSelectedId(null)}
        >
          <div
            className="bg-white rounded-xl border border-[#dbe2ea] shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg font-extrabold text-[#003764]">
                    {selectedRow.code} — {selectedRow.name}
                  </h3>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[11px]">
                    {selectedRow.family}
                  </span>
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                    style={{
                      backgroundColor: STATUS_META[selectedRow.status].bg,
                      color: STATUS_META[selectedRow.status].text,
                      border: `1px solid ${STATUS_META[selectedRow.status].border}`
                    }}
                  >
                    {selectedRow.healthScore}/100 · {selectedRow.status}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {selectedRow.meetingsCount} meetings ({selectedRow.turnoutRatio !== null ? `${selectedRow.turnoutRatio}% turnout` : 'turnout —'}) · {selectedRow.contribsCount} contributions · {selectedRow.liaisonsCount} liaisons
                </p>
              </div>
              <button type="button" onClick={() => setSelectedId(null)} className="text-slate-400 hover:text-slate-700 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 5 Dimension Score Bars */}
            <div className="mt-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                5 Health Dimensions
              </div>
              <div className="space-y-2.5">
                {[
                  { label: 'Delivery (WPM)', score: selectedRow.deliveryScore, note: '25% weight · Re-weighted if 0 WIs' },
                  { label: 'Governance & Mandates', score: selectedRow.govScore, note: `25% weight · HHI ${selectedRow.hhi}` },
                  { label: 'Meetings & Contributions', score: selectedRow.participationScore, note: '20% weight' },
                  { label: 'Mailing List Vitality (LISTSERV)', score: selectedRow.emailScore, note: '20% weight' },
                  { label: 'External Relations (Liaisons)', score: selectedRow.liaisonScore, note: '10% weight' }
                ].map((d) => (
                  <div key={d.label}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-semibold text-slate-700">
                        {d.label} <span className="text-[10px] text-slate-400 font-normal">({d.note})</span>
                      </span>
                      <span className="font-bold tabular-nums text-slate-800">{d.score === null ? 'N/A' : `${d.score}/100`}</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${d.score ?? 0}%`,
                          backgroundColor: d.score === null ? '#cbd5e1' : d.score >= 75 ? '#16a34a' : d.score >= 55 ? '#d97706' : '#dc2626'
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Key Alerts */}
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="text-[10px] font-bold uppercase text-slate-500">Overdue / Unassigned WIs</div>
                <div className="font-extrabold text-slate-900 mt-1 tabular-nums">
                  {selectedRow.overdueWIs} overdue · {selectedRow.unassignedWIs} unassigned
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="text-[10px] font-bold uppercase text-slate-500">Mandates Expiring (&lt; 90d)</div>
                <div className="font-extrabold text-slate-900 mt-1 tabular-nums">
                  {selectedRow.expiringOfficials} / {selectedRow.totalOfficials} officials
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="text-[10px] font-bold uppercase text-slate-500">Email Vitality</div>
                <div className="font-extrabold mt-1 flex items-center gap-1.5">
                  {selectedRow.email ? (
                    <>
                      <CheckCircle2 className={`w-3.5 h-3.5 ${selectedRow.emailAlert ? 'text-rose-500' : 'text-emerald-600'}`} />
                      <span>{selectedRow.email.health}</span>
                    </>
                  ) : (
                    <span className="text-slate-400">No list mapped</span>
                  )}
                </div>
              </div>
            </div>

            {/* Attached LISTSERV Mailing Lists */}
            <div className="mt-5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                <Mail className="w-3.5 h-3.5" />
                <span>Attached Mailing Lists ({selectedRow.attachedLists.length})</span>
              </div>
              {selectedRow.attachedLists.length > 0 ? (
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-[11px] text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500 font-bold">
                        <th className="px-3 py-2">List</th>
                        <th className="px-3 py-2 text-right">Subscribers</th>
                        <th className="px-3 py-2 text-right">Emails 2026</th>
                        <th className="px-3 py-2 text-right">Emails 2025</th>
                        <th className="px-3 py-2 text-right">YoY</th>
                        <th className="px-3 py-2">Last Post</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedRow.attachedLists.map((l) => (
                        <tr key={l.listname}>
                          <td className="px-3 py-1.5 font-semibold text-[#003764]">{l.listname}</td>
                          <td className="px-3 py-1.5 text-right tabular-nums">{l.subscribers}</td>
                          <td className="px-3 py-1.5 text-right tabular-nums font-bold">{l.emails_ytd}</td>
                          <td className="px-3 py-1.5 text-right tabular-nums text-slate-500">{l.emails_prev_year}</td>
                          <td className={`px-3 py-1.5 text-right tabular-nums font-semibold ${l.yoy_pct !== null && l.yoy_pct < -30 ? 'text-rose-600' : 'text-slate-700'}`}>
                            {l.yoy_pct !== null ? `${l.yoy_pct > 0 ? '+' : ''}${l.yoy_pct}%` : '—'}
                          </td>
                          <td className="px-3 py-1.5 text-slate-500">{l.last_email_at ? l.last_email_at.slice(0, 10) : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg p-3">
                  {selectedRow.email
                    ? `Aggregate traffic: ${selectedRow.email.total_emails_ytd} emails in 2026 across ${selectedRow.email.lists_count} list(s) (${selectedRow.email.total_subscribers} subscribers).`
                    : 'No mailing list records available for this body.'}
                </div>
              )}
            </div>

            {/* Quick Cross-Navigation Links */}
            <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap gap-2 justify-end">
              <button
                type="button"
                onClick={() => jumpTo(selectedRow.id, 'overview')}
                className="ds-btn ds-btn-default text-xs"
              >
                Open Overview <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => jumpTo(selectedRow.id, 'deliveryRisk')}
                className="ds-btn ds-btn-default text-xs"
              >
                Delivery Radar <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => jumpTo(selectedRow.id, 'governance')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#003764] text-white text-xs font-semibold hover:bg-[#002849] transition"
              >
                Governance Risk <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
