import React, { useMemo, useState } from 'react';
import {
  Committee,
  Contribution,
  FilterState,
  LiaisonStatement,
  WorkItem
} from '../../types';
import { Pagination } from '../common/Pagination';
import { useEmbeddedModalStyle } from '../../hooks/useEmbeddedModalStyle';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Download,
  Search,
  ShieldAlert,
  UserX,
  X,
  Zap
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

interface DeliveryRadarViewProps {
  filter: FilterState;
  committees: Committee[];
  workItems: WorkItem[];
  contributions: Contribution[];
  liaisons: LiaisonStatement[];
  kpis?: {
    meetings: { totalMeetings: number };
    contributions: { totalContributions: number };
    officials: { totalOfficials: number };
    externalRelations: { totalLS: number };
  };
  onNavigateTab?: (tab: any) => void;
}

type RiskLevel = 'critical' | 'high' | 'moderate' | 'onTrack';

interface FactorScore {
  key: string;
  label: string;
  points: number;
  maxPoints: number;
  detail: string;
}

interface RadarItem {
  workItem: WorkItem;
  committeeCode: string;
  committeeName: string;
  leadTechnicalOfficer: string;
  isCriticalDeliverable: boolean;
  isStfFunded: boolean;
  riskScore: number;
  riskLevel: RiskLevel;
  daysToTarget: number | null;
  predictedSlipDays: number;
  rapporteurActiveCount: number;
  pendingLsCount: number;
  committeeContribCount: number;
  factors: FactorScore[];
  flags: string[];
  recommendation: string;
}

const RISK_META: Record<RiskLevel, { label: string; bg: string; text: string; border: string; hex: string }> = {
  critical: { label: 'Critical', bg: 'bg-[#fee2e2]', text: 'text-[#b91c1c]', border: 'border-[#fecaca]', hex: '#dc2626' },
  high: { label: 'High', bg: 'bg-[#fef3c7]', text: 'text-[#b45309]', border: 'border-[#fde68a]', hex: '#d97706' },
  moderate: { label: 'Moderate', bg: 'bg-[#e0f2fe]', text: 'text-[#0369a1]', border: 'border-[#bae6fd]', hex: '#0284c7' },
  onTrack: { label: 'On Track', bg: 'bg-[#dcfce7]', text: 'text-[#15803d]', border: 'border-[#bbf7d0]', hex: '#16a34a' }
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

export const DeliveryRadarView: React.FC<DeliveryRadarViewProps> = ({
  filter,
  committees,
  workItems,
  contributions,
  liaisons,
  kpis,
  onNavigateTab
}) => {
  const [riskFilter, setRiskFilter] = useState<'all' | RiskLevel>('all');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [priorityOnly, setPriorityOnly] = useState(false);
  const [unassignedOnly, setUnassignedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'score' | 'deadline' | 'slippage'>('score');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedItem, setSelectedItem] = useState<RadarItem | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const { overlayClass: modalOverlayClass, overlayStyle: modalOverlayStyle } = useEmbeddedModalStyle('z-50');
  const pageSize = 25;

  const summary = useMemo(() => {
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

    const activeWIs = workItems.filter(
      (wi) => commIds.has(wi.committeeId) && wi.status !== 'stopped' && wi.status !== 'published'
    );

    // Rapporteur active workload
    const rapCountMap = new Map<string, number>();
    activeWIs.forEach((wi) => {
      if (wi.rapporteur?.name?.trim()) {
        const key = ((wi.rapporteur as any).email || wi.rapporteur.name).trim().toLowerCase();
        rapCountMap.set(key, (rapCountMap.get(key) || 0) + 1);
      }
    });

    // Net contributions per committee in period
    const contribMap = new Map<string, number>();
    contributions.forEach((c) => {
      if (!commIds.has(c.committeeId) || !isDateInFilter(c.date, filter)) return;
      const st = (c.status || '').toLowerCase();
      if (st === 'revised' || st === 'withdrawn') return;
      contribMap.set(c.committeeId, (contribMap.get(c.committeeId) || 0) + 1);
    });

    // Pending inbound liaisons per committee
    const lsInMap = new Map<string, number>();
    liaisons.forEach((ls) => {
      if (!commIds.has(ls.committeeId)) return;
      if (ls.direction !== 'IN') return;
      const st = (ls.status || '').toLowerCase();
      if (st.includes('answered') || st.includes('closed') || st.includes('withdrawn')) return;
      lsInMap.set(ls.committeeId, (lsInMap.get(ls.committeeId) || 0) + 1);
    });

    const todayMs = Date.now();
    const byCommitteeMap = new Map<
      string,
      {
        committeeId: string;
        code: string;
        name: string;
        totalActive: number;
        criticalCount: number;
        highCount: number;
        moderateCount: number;
        onTrackCount: number;
        atRiskCount: number;
        avgRiskScore: number;
      }
    >();
    const byTypeMap = new Map<
      string,
      { critical: number; high: number; moderate: number; onTrack: number; total: number }
    >();

    const items: RadarItem[] = [];

    for (const wi of activeWIs) {
      const comm = commMap.get(wi.committeeId);
      const committeeCode = comm?.code || wi.committeeId;
      const committeeName = comm?.name || committeeCode;
      const leadTO = comm?.leadTechnicalOfficer || 'ETSI Secretariat';
      const stfNum = (wi as any).stfNumber || '';
      const isStfFunded = Boolean(stfNum && String(stfNum).trim().length > 0);
      const isCriticalDeliverable = wi.deliverableType === 'EN' || wi.deliverableType === 'EG' || isStfFunded;

      const flags: string[] = [];
      const factors: FactorScore[] = [];

      // 1. Schedule & Deadline (max 35) — exact order from tnm.etsi.org/TOC
      let daysToTarget: number | null = null;
      const targetStr = wi.nextTargetDate || wi.targetPublicationDate || wi.pubPlan;
      if (targetStr) {
        const dt = new Date(targetStr).getTime();
        if (!Number.isNaN(dt)) {
          daysToTarget = Math.round((dt - todayMs) / (1000 * 60 * 60 * 24));
        }
      }
      let schedPts = 0;
      let schedDetail = 'No target date available';
      if (wi.isLate && (daysToTarget === null || daysToTarget >= 0)) {
        schedPts = 28;
        schedDetail = 'Flagged as late in WPM schedule';
        flags.push('WPM Late Flag');
      } else if (daysToTarget !== null) {
        if (daysToTarget < -90) {
          schedPts = 35;
          schedDetail = `${Math.abs(daysToTarget)} days overdue`;
          flags.push(`Overdue (${Math.abs(daysToTarget)}d)`);
        } else if (daysToTarget < -30) {
          schedPts = 28;
          schedDetail = `${Math.abs(daysToTarget)} days overdue`;
          flags.push(`Overdue (${Math.abs(daysToTarget)}d)`);
        } else if (daysToTarget < 0) {
          schedPts = 22;
          schedDetail = `${Math.abs(daysToTarget)} days overdue`;
          flags.push(`Overdue (${Math.abs(daysToTarget)}d)`);
        } else if (daysToTarget <= 30) {
          schedPts = 14;
          schedDetail = `Due in ${daysToTarget} days`;
          flags.push(`Due soon (${daysToTarget}d)`);
        } else if (daysToTarget <= 60) {
          schedPts = 8;
          schedDetail = `Due in ${daysToTarget} days`;
        } else {
          schedPts = 0;
          schedDetail = `Due in ${daysToTarget} days`;
        }
      }
      factors.push({ key: 'schedule', label: 'Schedule & Deadline', points: schedPts, maxPoints: 35, detail: schedDetail });

      // 2. Milestone Delay Trend (max 20)
      const avgDelay = Math.max(0, (wi as any).averageDelayDays || 0);
      let delayPts = 0;
      if (avgDelay >= 120) delayPts = 20;
      else if (avgDelay >= 60) delayPts = 15;
      else if (avgDelay >= 30) delayPts = 10;
      else if (avgDelay >= 7) delayPts = 5;
      if (avgDelay >= 30) flags.push(`Avg delay ${avgDelay}d`);
      factors.push({
        key: 'delay',
        label: 'Milestone Delay Trend',
        points: delayPts,
        maxPoints: 20,
        detail: avgDelay > 0 ? `${avgDelay} days average delay` : 'No recorded milestone delay'
      });

      // 3. Rapporteur Health (max 25)
      const hasRap = Boolean(wi.rapporteur && wi.rapporteur.name && wi.rapporteur.name.trim());
      const rapKey = hasRap ? ((wi.rapporteur as any).email || wi.rapporteur!.name).trim().toLowerCase() : '';
      const rapCount = hasRap ? rapCountMap.get(rapKey) || 1 : 0;
      let rapPts = 0;
      let rapDetail = '';
      if (!hasRap) {
        rapPts = 25;
        rapDetail = 'No rapporteur assigned';
        flags.push('No Rapporteur');
      } else if (rapCount >= 5) {
        rapPts = 18;
        rapDetail = `Overloaded: leads ${rapCount} active WIs`;
        flags.push(`Overloaded Rap. (${rapCount} WIs)`);
      } else if (rapCount >= 3) {
        rapPts = 12;
        rapDetail = `Heavy load: leads ${rapCount} active WIs`;
        flags.push(`Heavy Rap. (${rapCount} WIs)`);
      } else if (rapCount === 2) {
        rapPts = 6;
        rapDetail = 'Leads 2 active WIs';
      } else {
        rapPts = 0;
        rapDetail = 'Dedicated rapporteur (1 active WI)';
      }
      factors.push({ key: 'rapporteur', label: 'Rapporteur Health', points: rapPts, maxPoints: 25, detail: rapDetail });

      // 4. Contribution Momentum (max 10)
      const commContribs = contribMap.get(wi.committeeId) || 0;
      let momPts = 0;
      let momDetail = `${commContribs} net contributions in period`;
      if (commContribs === 0) {
        momPts = 10;
        momDetail = 'No net contributions recorded in period';
        flags.push('Zero momentum');
      } else if (commContribs < 5) {
        momPts = 6;
        momDetail = `Low activity (${commContribs} contributions)`;
        flags.push('Low momentum');
      }
      factors.push({ key: 'momentum', label: 'Contribution Momentum', points: momPts, maxPoints: 10, detail: momDetail });

      // 5. Pending Liaisons LS IN (max 10)
      const pendingLs = lsInMap.get(wi.committeeId) || 0;
      let lsPts = 0;
      if (pendingLs >= 5) {
        lsPts = 10;
        flags.push(`${pendingLs} pending LS IN`);
      } else if (pendingLs >= 2) {
        lsPts = 5;
      }
      factors.push({
        key: 'liaisons',
        label: 'Pending Liaisons (LS IN)',
        points: lsPts,
        maxPoints: 10,
        detail: pendingLs > 0 ? `${pendingLs} unanswered/open inbound LS` : 'No pending inbound LS'
      });

      if (isCriticalDeliverable) {
        if (wi.deliverableType === 'EN') flags.unshift('EN / Harmonized');
        if (isStfFunded) flags.unshift(`STF ${stfNum}`);
      }

      let rawScore = factors.reduce((s, f) => s + f.points, 0);
      if (isCriticalDeliverable && rawScore >= 20) rawScore += 5;
      const riskScore = Math.min(100, Math.round(rawScore));

      let riskLevel: RiskLevel = 'onTrack';
      if (riskScore >= 65) riskLevel = 'critical';
      else if (riskScore >= 45) riskLevel = 'high';
      else if (riskScore >= 25) riskLevel = 'moderate';

      const overdueDays = daysToTarget !== null && daysToTarget < 0 ? Math.abs(daysToTarget) : 0;
      const predictedSlipDays = Math.round(
        overdueDays +
          avgDelay * 0.5 +
          (hasRap ? (rapCount >= 4 ? 25 : rapCount >= 2 ? 10 : 0) : 45) +
          (momPts >= 10 ? 20 : momPts >= 6 ? 10 : 0)
      );

      const recs: string[] = [];
      if (!hasRap) {
        recs.push('Appoint a dedicated rapporteur immediately or propose stopping/pausing the WI at the next plenary');
      } else if (rapCount >= 3) {
        recs.push(`Rebalance workload for ${wi.rapporteur!.name} (${rapCount} active WIs) by appointing a co-rapporteur`);
      }
      if (daysToTarget !== null && daysToTarget < 0) {
        recs.push('Trigger a schedule review with the Chair/TO and update the official WPM target publication date');
      } else if (daysToTarget !== null && daysToTarget <= 30 && riskScore >= 40) {
        recs.push('Escalate milestone readiness before the upcoming deadline to avoid late approval');
      }
      if (pendingLs >= 3) {
        recs.push(`Clear the backlog of ${pendingLs} open inbound Liaison Statements to unblock technical consensus`);
      }
      if (commContribs < 5) {
        recs.push('Issue a call for contributions ahead of the next WG/Plenary meeting');
      }
      if (recs.length === 0) {
        recs.push('Maintain standard Technical Officer milestone monitoring.');
      }

      items.push({
        workItem: wi,
        committeeCode,
        committeeName,
        leadTechnicalOfficer: leadTO,
        isCriticalDeliverable,
        isStfFunded,
        riskScore,
        riskLevel,
        daysToTarget,
        predictedSlipDays,
        rapporteurActiveCount: rapCount,
        pendingLsCount: pendingLs,
        committeeContribCount: commContribs,
        factors,
        flags,
        recommendation: recs.join('. ') + '.'
      });

      let cb = byCommitteeMap.get(wi.committeeId);
      if (!cb) {
        cb = {
          committeeId: wi.committeeId,
          code: committeeCode,
          name: committeeName,
          totalActive: 0,
          criticalCount: 0,
          highCount: 0,
          moderateCount: 0,
          onTrackCount: 0,
          atRiskCount: 0,
          avgRiskScore: 0
        };
        byCommitteeMap.set(wi.committeeId, cb);
      }
      cb.totalActive += 1;
      cb.avgRiskScore += riskScore;
      if (riskLevel === 'critical') cb.criticalCount += 1;
      else if (riskLevel === 'high') cb.highCount += 1;
      else if (riskLevel === 'moderate') cb.moderateCount += 1;
      else cb.onTrackCount += 1;
      cb.atRiskCount = cb.criticalCount + cb.highCount;

      const dtKey = wi.deliverableType || 'TS';
      let tb = byTypeMap.get(dtKey);
      if (!tb) {
        tb = { critical: 0, high: 0, moderate: 0, onTrack: 0, total: 0 };
        byTypeMap.set(dtKey, tb);
      }
      tb.total += 1;
      tb[riskLevel] += 1;
    }

    items.sort((a, b) => {
      if (b.riskScore !== a.riskScore) return b.riskScore - a.riskScore;
      if (a.isCriticalDeliverable !== b.isCriticalDeliverable) return a.isCriticalDeliverable ? -1 : 1;
      return b.predictedSlipDays - a.predictedSlipDays;
    });

    const byCommittee = Array.from(byCommitteeMap.values())
      .map((c) => ({ ...c, avgRiskScore: c.totalActive > 0 ? Math.round(c.avgRiskScore / c.totalActive) : 0 }))
      .sort((a, b) => b.atRiskCount - a.atRiskCount || b.avgRiskScore - a.avgRiskScore);

    const byDeliverableType = Array.from(byTypeMap.entries())
      .map(([type, counts]) => ({ type, ...counts }))
      .sort((a, b) => b.total - a.total);

    return {
      items,
      totalEvaluated: items.length,
      criticalCount: items.filter((i) => i.riskLevel === 'critical').length,
      highCount: items.filter((i) => i.riskLevel === 'high').length,
      moderateCount: items.filter((i) => i.riskLevel === 'moderate').length,
      onTrackCount: items.filter((i) => i.riskLevel === 'onTrack').length,
      criticalPriorityAtRiskCount: items.filter((i) => i.isCriticalDeliverable && (i.riskLevel === 'critical' || i.riskLevel === 'high')).length,
      unassignedCount: items.filter((i) => !i.workItem.rapporteur?.name).length,
      overdueCount: items.filter((i) => i.daysToTarget !== null && i.daysToTarget < 0).length,
      avgRiskScore: items.length > 0 ? Math.round(items.reduce((s, i) => s + i.riskScore, 0) / items.length) : 0,
      avgPredictedSlipDays: items.length > 0 ? Math.round(items.reduce((s, i) => s + i.predictedSlipDays, 0) / items.length) : 0,
      byCommittee,
      byDeliverableType
    };
  }, [committees, workItems, contributions, liaisons, filter]);

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return summary.items
      .filter((i) => {
        if (riskFilter !== 'all' && i.riskLevel !== riskFilter) return false;
        if (typeFilter === 'STF' && !i.isStfFunded) return false;
        if (typeFilter !== 'ALL' && typeFilter !== 'STF' && i.workItem.deliverableType !== typeFilter) return false;
        if (priorityOnly && !i.isCriticalDeliverable) return false;
        if (unassignedOnly && i.workItem.rapporteur?.name) return false;
        if (!q) return true;
        return (
          i.workItem.reference.toLowerCase().includes(q) ||
          i.workItem.title.toLowerCase().includes(q) ||
          i.committeeCode.toLowerCase().includes(q) ||
          (i.workItem.rapporteur?.name || '').toLowerCase().includes(q) ||
          (i.workItem.rapporteur?.organization || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'deadline') return (a.daysToTarget ?? 99999) - (b.daysToTarget ?? 99999);
        if (sortBy === 'slippage') return b.predictedSlipDays - a.predictedSlipDays || b.riskScore - a.riskScore;
        return b.riskScore - a.riskScore || b.predictedSlipDays - a.predictedSlipDays;
      });
  }, [summary.items, riskFilter, typeFilter, priorityOnly, unassignedOnly, searchTerm, sortBy]);

  const paginatedItems = filteredItems.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const top12Data = useMemo(
    () =>
      summary.byCommittee
        .filter((c) => c.atRiskCount > 0 || c.moderateCount > 0)
        .slice(0, 12)
        .map((c) => ({
          code: c.code.length > 14 ? c.code.slice(0, 14) + '…' : c.code,
          fullCode: c.code,
          Critical: c.criticalCount,
          High: c.highCount,
          Moderate: c.moderateCount
        })),
    [summary.byCommittee]
  );

  const distributionData = [
    { name: 'Critical', value: summary.criticalCount, color: RISK_META.critical.hex },
    { name: 'High', value: summary.highCount, color: RISK_META.high.hex },
    { name: 'Moderate', value: summary.moderateCount, color: RISK_META.moderate.hex },
    { name: 'On Track', value: summary.onTrackCount, color: RISK_META.onTrack.hex }
  ];

  const exportCsv = () => {
    const header = ['Reference', 'Committee', 'Type', 'Risk Level', 'Score', 'Predicted Slip (d)', 'Days to Target', 'Rapporteur', 'Flags'];
    const lines = [
      header.join(','),
      ...filteredItems.map((i) =>
        [
          `"${i.workItem.reference}"`,
          `"${i.committeeCode}"`,
          i.workItem.deliverableType,
          i.riskLevel,
          i.riskScore,
          i.predictedSlipDays,
          i.daysToTarget ?? '',
          `"${(i.workItem.rapporteur?.name || 'Unassigned').replace(/"/g, '""')}"`,
          `"${i.flags.join(' | ').replace(/"/g, '""')}"`
        ].join(',')
      )
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ETSI-Delivery-Radar-${filter.committeeId}-${filter.year}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedComm = committees.find((c) => c.id === filter.committeeId);
  const isSdgScope = filter.groupCategory === 'SDG' || selectedComm?.type === 'SDG';
  const isScScope =
    (filter.groupCategory as string) === 'SC_TB' ||
    (filter.groupCategory as string) === 'SC' ||
    (filter.groupCategory as string) === 'TB' ||
    selectedComm?.type === 'SC' ||
    selectedComm?.type === 'TB';
  if (summary.items.length === 0) {
    const emptyTitle = isSdgScope
      ? 'No WPM Work Items for Software Development Groups (SDGs)'
      : isScScope
        ? 'No WPM Work Items for Special Committees (SC & TB)'
        : selectedComm
          ? `No WPM Work Items for ${selectedComm.code}`
          : 'No WPM Work Items in Current Scope';
    const emptyBody = isSdgScope
      ? `Delivery Radar tracks slippage risk on normative Work Programme (WPM) deliverables (EN, TS, TR, GS, GR). ETSI SDGs${selectedComm ? ` (${selectedComm.code})` : ' (OCF, OOP, OSL, OSM, TFS)'} deliver open-source software releases instead of normative Work Items.`
      : isScScope
        ? `Delivery Radar tracks slippage risk on normative Work Programme (WPM) deliverables (EN, TS, TR, GS, GR). Special Committees${selectedComm ? ` (${selectedComm.code})` : ' (E3MAG, FC, IPR, OCG)'} focus on governance, finance, IPR and coordination rather than normative Work Items.`
        : `Delivery Radar tracks slippage risk on normative Work Programme (WPM) deliverables (EN, TS, TR, GS, GR). No active Work Items match the current filter.`;
    return (
      <div className="space-y-5">
        <div className="bg-white border border-[#dbe2ea] border-l-4 border-l-[#0066b2] rounded-[8px] p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-[8px] bg-[#eff6ff] border border-[#bfdbfe] text-[#0066b2] flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <h2 className="text-[1.05rem] font-extrabold text-[#003764]">
                {emptyTitle}
              </h2>
              <p className="text-[0.82rem] text-[#475569] mt-1 max-w-3xl leading-relaxed">
                {emptyBody}
              </p>

              {onNavigateTab && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
                  <button
                    type="button"
                    onClick={() => onNavigateTab('meetings')}
                    className="text-left bg-[#f8fafc] hover:bg-[#eff6ff] border border-[#dbe2ea] hover:border-[#0066b2] rounded-[8px] p-3.5 transition-colors cursor-pointer"
                  >
                    <div className="text-[11px] font-bold uppercase text-[#64748b]">Meetings</div>
                    <div className="text-2xl font-extrabold text-[#003764] tabular-nums mt-0.5">
                      {kpis?.meetings.totalMeetings ?? '—'}
                    </div>
                    <div className="text-[11px] font-semibold text-[#0066b2] mt-1">View Meetings →</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('contributions')}
                    className="text-left bg-[#f8fafc] hover:bg-[#eff6ff] border border-[#dbe2ea] hover:border-[#0066b2] rounded-[8px] p-3.5 transition-colors cursor-pointer"
                  >
                    <div className="text-[11px] font-bold uppercase text-[#64748b]">Contributions</div>
                    <div className="text-2xl font-extrabold text-[#003764] tabular-nums mt-0.5">
                      {kpis?.contributions.totalContributions ?? '—'}
                    </div>
                    <div className="text-[11px] font-semibold text-[#0066b2] mt-1">View Contributions →</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('officials')}
                    className="text-left bg-[#f8fafc] hover:bg-[#eff6ff] border border-[#dbe2ea] hover:border-[#0066b2] rounded-[8px] p-3.5 transition-colors cursor-pointer"
                  >
                    <div className="text-[11px] font-bold uppercase text-[#64748b]">Officials &amp; Mandates</div>
                    <div className="text-2xl font-extrabold text-[#003764] tabular-nums mt-0.5">
                      {kpis?.officials.totalOfficials ?? '—'}
                    </div>
                    <div className="text-[11px] font-semibold text-[#0066b2] mt-1">View Officials →</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('externalRelations')}
                    className="text-left bg-[#f8fafc] hover:bg-[#eff6ff] border border-[#dbe2ea] hover:border-[#0066b2] rounded-[8px] p-3.5 transition-colors cursor-pointer"
                  >
                    <div className="text-[11px] font-bold uppercase text-[#64748b]">Liaisons</div>
                    <div className="text-2xl font-extrabold text-[#003764] tabular-nums mt-0.5">
                      {kpis?.externalRelations.totalLS ?? '—'}
                    </div>
                    <div className="text-[11px] font-semibold text-[#0066b2] mt-1">View Liaisons →</div>
                  </button>
                </div>
              )}

              {onNavigateTab && (
                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => onNavigateTab('overview')}
                    className="ds-btn ds-btn-default"
                  >
                    Open Overview
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-white border border-[#dbe2ea] border-l-4 border-l-[#003764] rounded-[8px] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-[1.05rem] font-extrabold text-[#003764] flex items-center gap-2">
            <Activity className="w-5 h-5 text-[#dc2626]" />
            Delivery &amp; Mandate Risk Radar
          </h2>
          <p className="text-[0.8rem] text-[#475569] mt-0.5">
            Predicts slippage risk across active Work Items by combining <strong>schedule deadlines</strong>,{' '}
            <strong>milestone delays</strong>, <strong>rapporteur availability/overload</strong>,{' '}
            <strong>contribution momentum</strong>, and <strong>pending inbound liaisons</strong>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => { setPriorityOnly((v) => !v); setCurrentPage(1); }}
            className={`ds-btn ${priorityOnly ? 'ds-btn-primary' : 'ds-btn-default'}`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>EN / STF Priority ({summary.criticalPriorityAtRiskCount})</span>
          </button>
          <button type="button" onClick={exportCsv} className="ds-btn ds-btn-default">
            <Download className="w-3.5 h-3.5" />
            <span>Export DG CSV</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => { setRiskFilter(riskFilter === 'critical' ? 'all' : 'critical'); setCurrentPage(1); }}
          className="cursor-pointer bg-white rounded-[8px] border border-[#dbe2ea] border-l-4 border-l-[#dc2626] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-md transition"
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Critical Slippage Risk</div>
              <div className="text-3xl font-extrabold text-slate-900 mt-1">{summary.criticalCount}</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center"><ShieldAlert className="w-4 h-4" /></div>
          </div>
          <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100 text-[11px]">
            <span className="text-slate-500">Out of {summary.totalEvaluated} active WIs</span>
            <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-bold">{summary.overdueCount} OVERDUE</span>
          </div>
        </div>

        <div
          onClick={() => { setRiskFilter(riskFilter === 'high' ? 'all' : 'high'); setCurrentPage(1); }}
          className="cursor-pointer bg-white rounded-[8px] border border-[#dbe2ea] border-l-4 border-l-[#d97706] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-md transition"
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">High Risk Deliverables</div>
              <div className="text-3xl font-extrabold text-slate-900 mt-1">{summary.highCount}</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center"><AlertTriangle className="w-4 h-4" /></div>
          </div>
          <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100 text-[11px]">
            <span className="text-slate-500">Avg predicted slip: +{summary.avgPredictedSlipDays}d</span>
            <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-bold">SCORE ≥ 45</span>
          </div>
        </div>

        <div
          onClick={() => { setUnassignedOnly((v) => !v); setCurrentPage(1); }}
          className="cursor-pointer bg-white rounded-[8px] border border-[#dbe2ea] border-l-4 border-l-[#8b5cf6] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-md transition"
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Unassigned Active WIs</div>
              <div className="text-3xl font-extrabold text-slate-900 mt-1">{summary.unassignedCount}</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-violet-50 text-violet-600 flex items-center justify-center"><UserX className="w-4 h-4" /></div>
          </div>
          <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100 text-[11px]">
            <span className="text-slate-500">No rapporteur appointed</span>
            <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-bold">{summary.criticalPriorityAtRiskCount} EN/STF AT RISK</span>
          </div>
        </div>

        <div
          onClick={() => { setRiskFilter(riskFilter === 'onTrack' ? 'all' : 'onTrack'); setCurrentPage(1); }}
          className="cursor-pointer bg-white rounded-[8px] border border-[#dbe2ea] border-l-4 border-l-[#16a34a] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-md transition"
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">On Track Deliverables</div>
              <div className="text-3xl font-extrabold text-slate-900 mt-1">{summary.onTrackCount}</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center"><CheckCircle2 className="w-4 h-4" /></div>
          </div>
          <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100 text-[11px]">
            <span className="text-slate-500">{summary.moderateCount} under moderate watch</span>
            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold">AVG SCORE {summary.avgRiskScore}</span>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white border border-[#dbe2ea] rounded-[8px] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <h3 className="text-[0.9rem] font-bold text-[#003764]">Top 12 Committees by At-Risk Deliverables</h3>
          <p className="text-[11px] text-[#64748b] mb-3">Active Work Items grouped by slippage risk severity</p>
          <div className="h-[290px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={top12Data} layout="vertical" margin={{ left: 10, right: 20, top: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis dataKey="code" type="category" width={118} tick={{ fontSize: 11, fill: '#1f2937', fontWeight: 600 }} />
                <Tooltip contentStyle={{ borderRadius: 6, borderColor: '#cbd5e1', fontSize: 12 }} />
                <Bar dataKey="Critical" stackId="a" fill="#dc2626" />
                <Bar dataKey="High" stackId="a" fill="#d97706" />
                <Bar dataKey="Moderate" stackId="a" fill="#0284c7" radius={[0, 4, 4, 0]} />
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

          <div className="border-t border-[#e2e8f0] pt-3 space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748b]">By Deliverable Type</div>
            {summary.byDeliverableType.slice(0, 6).map((dt) => {
              const atRisk = dt.critical + dt.high;
              const pct = dt.total > 0 ? Math.round((atRisk / dt.total) * 100) : 0;
              return (
                <div key={dt.type}>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="font-bold text-[#003764]">{dt.type}</span>
                    <span className="text-slate-500 tabular-nums">{atRisk}/{dt.total} at risk ({pct}%)</span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden flex">
                    <div style={{ width: `${(dt.critical / Math.max(1, dt.total)) * 100}%` }} className="bg-[#dc2626]" />
                    <div style={{ width: `${(dt.high / Math.max(1, dt.total)) * 100}%` }} className="bg-[#d97706]" />
                    <div style={{ width: `${(dt.moderate / Math.max(1, dt.total)) * 100}%` }} className="bg-[#0284c7]" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Work Items Risk Table */}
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
                placeholder="Search WI, title, committee, rapporteur..."
                className="pl-8 pr-3 py-1.5 text-xs border border-[#cbd5e1] rounded-[6px] w-[260px]"
              />
            </div>
            <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setCurrentPage(1); }} className="px-2.5 py-1.5 text-xs border border-[#cbd5e1] rounded-[6px] bg-white">
              <option value="ALL">All Types</option>
              <option value="EN">EN</option>
              <option value="TS">TS</option>
              <option value="TR">TR</option>
              <option value="GS">GS</option>
              <option value="GR">GR</option>
              <option value="STF">STF Funded</option>
            </select>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value as any)} className="px-2.5 py-1.5 text-xs border border-[#cbd5e1] rounded-[6px] bg-white">
              <option value="score">Sort: Risk Score</option>
              <option value="slippage">Sort: Predicted Slip</option>
              <option value="deadline">Sort: Closest Deadline</option>
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            {(['all', 'critical', 'high', 'moderate', 'onTrack'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => { setRiskFilter(k); setCurrentPage(1); }}
                className={`px-2.5 py-1 rounded-full font-semibold border transition ${
                  riskFilter === k ? 'bg-[#003764] text-white border-[#003764]' : 'bg-white text-[#475569] border-[#cbd5e1]'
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
                <th className="py-2.5 px-4">Work Item</th>
                <th className="py-2.5 px-3">Committee</th>
                <th className="py-2.5 px-3">Risk</th>
                <th className="py-2.5 px-3 text-right">Pred. Slip</th>
                <th className="py-2.5 px-3">Rapporteur</th>
                <th className="py-2.5 px-3">Risk Signals</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f5f9] text-xs">
              {paginatedItems.map((i) => {
                const meta = RISK_META[i.riskLevel];
                return (
                  <tr key={i.workItem.id} onClick={() => setSelectedItem(i)} className="hover:bg-[#f0f7ff] cursor-pointer">
                    <td className="py-2.5 px-4">
                      <div className="font-bold text-[#003764]">{i.workItem.reference}</div>
                      <div className="text-[11px] text-[#64748b] truncate max-w-[300px]" title={i.workItem.title}>{i.workItem.title}</div>
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-700 whitespace-nowrap">{i.committeeCode}</td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className={`font-extrabold mr-1.5 ${meta.text}`}>{i.riskScore}</span>
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-[4px] border ${meta.bg} ${meta.text} ${meta.border}`}>{meta.label}</span>
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums font-bold text-slate-700">+{i.predictedSlipDays}d</td>
                    <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">{i.workItem.rapporteur?.name || <span className="text-rose-600 font-semibold">Unassigned</span>}</td>
                    <td className="py-2.5 px-3">
                      <div className="flex flex-wrap gap-1">
                        {i.flags.slice(0, 3).map((fl) => <span key={fl} className="text-[11px] px-1.5 py-0.5 rounded bg-[#f1f5f9] text-[#334155] font-medium">{fl}</span>)}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pagination currentPage={currentPage} onPageChange={setCurrentPage} totalItems={filteredItems.length} pageSize={pageSize} />
      </div>

      {/* Factor Breakdown Modal */}
      {selectedItem && (
        <div className={modalOverlayClass} style={modalOverlayStyle} onClick={() => setSelectedItem(null)}>
          <div className="bg-white rounded-[8px] border border-[#dbe2ea] shadow-2xl max-w-2xl w-full max-h-[680px] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-[#003764] text-white px-5 py-4 flex items-start justify-between gap-3 rounded-t-[10px]">
              <div>
                <h3 className="text-base font-extrabold">{selectedItem.workItem.reference} — Score {selectedItem.riskScore}/100</h3>
                <p className="text-xs text-[#c7d8ed] mt-0.5">{selectedItem.workItem.title}</p>
              </div>
              <button type="button" onClick={() => setSelectedItem(null)} aria-label="Close" className="text-white/80 hover:text-white p-1"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div className="space-y-2.5">
                {selectedItem.factors.map((f) => (
                  <div key={f.key} className="border border-slate-200 rounded-lg p-3 bg-slate-50">
                    <div className="flex items-center justify-between text-xs font-bold text-[#003764] mb-1">
                      <span>{f.label}</span>
                      <span>{f.points}/{f.maxPoints} pts</span>
                    </div>
                    <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden mb-1">
                      <div style={{ width: `${(f.points / f.maxPoints) * 100}%` }} className="h-full bg-[#dc2626]" />
                    </div>
                    <div className="text-[11px] text-slate-600">{f.detail}</div>
                  </div>
                ))}
              </div>
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                <strong className="block uppercase tracking-wider text-[11px] mb-1">Recommended Action</strong>
                {selectedItem.recommendation}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
