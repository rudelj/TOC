import React, { useState, useMemo, useEffect } from 'react';
import { CompleteDashboardKPIs } from '../../utils/kpiEngine';
import { FilterState, WorkItem, DeliverableType, Committee } from '../../types';
import { KpiCard } from '../common/KpiCard';
import { Pagination } from '../common/Pagination';
import {
  BookmarkCheck,
  PlusCircle,
  XCircle,
  BookOpen,
  Clock,
  AlertTriangle,
  UserX,
  Users,
  Search,
  CheckCircle,
  ExternalLink,
  FileText,
  FileCode,
  Building,
  Calendar,
  Layers,
  FileDown,
  Info,
  X,
  Mail,
  Send,
  Copy,
  ShieldAlert
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';

interface WorkItemsViewProps {
  kpis: CompleteDashboardKPIs;
  filter: FilterState;
  committees?: Committee[];
}

export const WorkItemsView: React.FC<WorkItemsViewProps> = ({ kpis, filter, committees }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [deliverableFilter, setDeliverableFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [lateFilter, setLateFilter] = useState<string>('ALL');
  const [selectedWiModal, setSelectedWiModal] = useState<WorkItem | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [viewportTop, setViewportTop] = useState<number | null>(null);
  const isEmbedded = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('embedded') === '1';
  const pageSize = 50;

  useEffect(() => {
    if (!isEmbedded) return;
    const onMessage = (e: MessageEvent) => {
      if (e.data && e.data.type === 'toc:viewport' && typeof e.data.top === 'number') {
        const docH = document.documentElement.scrollHeight || 1200;
        const nextTop = Math.max(24, Math.min(Math.round(e.data.top) + 32, Math.max(24, docH - 640)));
        setViewportTop(nextTop);
      }
    };
    window.addEventListener('message', onMessage);
    window.parent?.postMessage({ type: 'toc:requestViewport' }, '*');
    return () => window.removeEventListener('message', onMessage);
  }, [isEmbedded]);

  const modalOverlayClass = isEmbedded
    ? 'fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-start justify-center p-4 overflow-y-auto'
    : 'fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4';
  const modalOverlayStyle = isEmbedded && viewportTop !== null ? { paddingTop: `${viewportTop}px` } : undefined;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, deliverableFilter, statusFilter, lateFilter, filter.committeeId, filter.groupCategory, filter.year, filter.month]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedWiModal(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const { workItems } = kpis;
  const selectedComm = committees?.find((c) => c.id === filter.committeeId);

  // Late work items count
  const lateWIsCount = useMemo(() => {
    return workItems.workItemsList.filter((wi) => wi.isLate).length;
  }, [workItems.workItemsList]);

  // --- Standardization Milestone Schedule & Intelligent Communication Dispatcher ---
  interface MilestoneRow {
    pos: number;
    code: string;
    name: string;
    achievedDate: string | null;
    targetDate: string;
  }
  type DispatcherMode = 'smart' | 'tb_chair' | 'has_consultant';

  const [scheduleWi, setScheduleWi] = useState<WorkItem | null>(null);
  const [scheduleRows, setScheduleRows] = useState<MilestoneRow[]>([]);
  const [scheduleToast, setScheduleToast] = useState<string | null>(null);
  const [dispatcherWi, setDispatcherWi] = useState<WorkItem | null>(null);
  const [dispatcherMode, setDispatcherMode] = useState<DispatcherMode>('tb_chair');
  const [dispatcherForm, setDispatcherForm] = useState({ to: '', cc: '', subject: '', body: '' });

  const openScheduleModal = (wi: WorkItem) => {
    const rawTarget = wi.milestones?.find((m) => m.targetDate)?.targetDate;
    const baseDate = rawTarget ? new Date(rawTarget) : new Date();
    const fmt = (d: Date) => d.toISOString().slice(0, 10);
    const addDays = (d: Date, days: number) => {
      const n = new Date(d);
      n.setDate(n.getDate() + days);
      return fmt(n);
    };
    setScheduleRows([
      { pos: 1, code: '0', name: 'WI creation', achievedDate: addDays(baseDate, -180), targetDate: '' },
      { pos: 3, code: '0 p', name: 'WI proposed to TB', achievedDate: addDays(baseDate, -170), targetDate: '' },
      { pos: 4, code: '0 a', name: 'Work item adopted', achievedDate: addDays(baseDate, -150), targetDate: '' },
      { pos: 5, code: '1', name: 'Start of work', achievedDate: addDays(baseDate, -140), targetDate: '' },
      { pos: 6, code: '2', name: 'Early draft', achievedDate: addDays(baseDate, -90), targetDate: '' },
      { pos: 9, code: '4', name: 'Stable draft', achievedDate: null, targetDate: fmt(baseDate) },
      { pos: 10, code: '6', name: 'Final draft', achievedDate: null, targetDate: addDays(baseDate, 60) },
      { pos: 12, code: '8', name: 'Final draft endorsed by the Technical Group', achievedDate: null, targetDate: addDays(baseDate, 90) },
      { pos: 13, code: '8 A', name: 'Final draft registered by ETSI Secretariat', achievedDate: null, targetDate: addDays(baseDate, 104) },
      { pos: 14, code: '12', name: 'Publication', achievedDate: null, targetDate: addDays(baseDate, 134) },
    ]);
    setScheduleWi(wi);
  };

  const handleUpdateMilestoneDate = (pos: number, newDate: string) => {
    setScheduleRows((prev) => prev.map((r) => (r.pos === pos ? { ...r, targetDate: newDate } : r)));
    setScheduleToast(`Milestone #${pos} target date updated to ${newDate}`);
    setTimeout(() => setScheduleToast(null), 2600);
  };

  const openDispatcherModal = (wi: WorkItem, mode: DispatcherMode = 'tb_chair') => {
    setDispatcherMode(mode);
    setDispatcherWi(wi);
    const rappName = wi.rapporteur?.name || 'Rapporteur';
    const rappEmail = wi.rapporteur?.email || '';
    const refLabel = `${wi.reference}${wi.etsiNumber ? ` (${wi.etsiNumber})` : ''}`;
    const targetStr = wi.milestones?.find((m) => m.targetDate)?.targetDate || 'N/A';
    const nextMs = wi.status || 'Milestone Review';

    if (mode === 'tb_chair') {
      setDispatcherForm({
        to: 'TB Chair & Vice-Chairs',
        cc: rappEmail ? `${rappEmail}, ETSI Technical Officer` : 'ETSI Technical Officer',
        subject: `[ETSI TB Officials] TB Approval Rescheduling Action - ${refLabel}`,
        body: `Dear TB Chairman and Officials,\n\nRegarding Work Item: ${refLabel} - "${wi.title}".\n\nThe Work Programme schedule shows that the target date for the "${nextMs}" milestone (${targetStr}) requires attention.\n\nIn accordance with ETSI Technical Working Procedures (Directives Cl. 2.2), please note that the Rapporteur (${rappName}) is not empowered to postpone or modify the TB Approval date unilaterally.\n\nBest regards,\nETSI Technical Officer`,
      });
    } else if (mode === 'has_consultant') {
      setDispatcherForm({
        to: 'HAS / EC Consultant',
        cc: rappEmail ? `${rappEmail}, ETSI Technical Officer` : 'ETSI Technical Officer',
        subject: `[ETSI HEN Assessment] ${refLabel} - ${nextMs}`,
        body: `Dear HAS / EC Consultant,\n\nPlease find an update regarding Work Item ${refLabel} - "${wi.title}".\n\nCurrent Milestone: ${nextMs}\nTarget Date: ${targetStr}\nRapporteur: ${rappName}\n\nBest regards,\nETSI Technical Officer`,
      });
    } else {
      setDispatcherForm({
        to: rappEmail || rappName,
        cc: 'ETSI Technical Officer',
        subject: `[ETSI Work Programme] Action Required: ${refLabel}`,
        body: `Dear ${rappName},\n\nThis is a reminder regarding Work Item ${refLabel} - "${wi.title}".\n\nNext Milestone: ${nextMs}\nTarget Date: ${targetStr}\n\nPlease review and update the schedule accordingly.\n\nBest regards,\nETSI Technical Officer`,
      });
    }
  };

  const copyDispatcherText = () => {
    const full = `To: ${dispatcherForm.to}\nCC: ${dispatcherForm.cc}\nSubject: ${dispatcherForm.subject}\n\n${dispatcherForm.body}`;
    navigator.clipboard?.writeText(full);
    setScheduleToast('Message copied to clipboard');
    setTimeout(() => setScheduleToast(null), 2400);
  };

  // Chart data: Active WIs by deliverable type
  const deliverableBarData = Object.entries(workItems.activeWIsByType).map(([type, count]) => ({
    type,
    active: count,
    publications: workItems.publicationsByType[type as DeliverableType] || 0
  }));

  const filteredWorkItems = workItems.workItemsList.filter((wi) => {
    const term = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !term ||
      wi.code.toLowerCase().includes(term) ||
      wi.reference.toLowerCase().includes(term) ||
      wi.title.toLowerCase().includes(term) ||
      (wi.scope && wi.scope.toLowerCase().includes(term)) ||
      (wi.supportingCompanies && wi.supportingCompanies.toLowerCase().includes(term)) ||
      (wi.rapporteur?.name && wi.rapporteur.name.toLowerCase().includes(term)) ||
      (wi.etsiNumber && wi.etsiNumber.toLowerCase().includes(term));

    const matchesDeliverable =
      deliverableFilter === 'ALL' || wi.deliverableType === deliverableFilter;

    let matchesStatus = true;
    if (statusFilter !== 'ALL') {
      const rawS = (wi.currentStatus || '').toLowerCase();
      if (statusFilter === 'published') {
        matchesStatus = rawS.includes('published') || wi.status === 'published';
      } else if (statusFilter === 'proposed') {
        matchesStatus = rawS.includes('proposed') || rawS.includes('adopted');
      } else if (statusFilter === 'draft') {
        matchesStatus = rawS.includes('draft');
      } else if (statusFilter === 'approval') {
        matchesStatus = rawS.includes('approval');
      } else if (statusFilter === 'active') {
        matchesStatus = wi.status === 'active';
      } else if (statusFilter === 'stopped') {
        matchesStatus = wi.status === 'stopped';
      }
    }

    let matchesLate = true;
    if (lateFilter === 'late') {
      matchesLate = Boolean(wi.isLate);
    } else if (lateFilter === 'onTrack') {
      matchesLate = !wi.isLate && wi.status !== 'published';
    }

    return matchesSearch && matchesDeliverable && matchesStatus && matchesLate;
  });

  const getDeliverableBadgeColor = (deliv: string) => {
    switch (deliv) {
      case 'EN':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'TS':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'TR':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'GS':
      case 'GR':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-300';
    }
  };

  const getStatusBadge = (wi: WorkItem) => {
    const raw = wi.currentStatus || (wi.status === 'published' ? 'Published' : 'Active');
    const rawLower = raw.toLowerCase();

    if (rawLower.includes('published')) {
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
          <CheckCircle className="w-3 h-3 text-emerald-600" />
          <span>Published</span>
        </span>
      );
    }
    if (rawLower.includes('proposed') || rawLower.includes('adopted')) {
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-800 border border-sky-300">
          <PlusCircle className="w-3 h-3 text-sky-600" />
          <span>{raw}</span>
        </span>
      );
    }
    if (rawLower.includes('approval') || rawLower.includes('vote')) {
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800 border border-purple-300">
          <Clock className="w-3 h-3 text-purple-600" />
          <span>{raw}</span>
        </span>
      );
    }
    if (rawLower.includes('draft')) {
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-300">
          <FileCode className="w-3 h-3 text-blue-600" />
          <span>{raw}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-300">
        <span>{raw}</span>
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner matching tnm.etsi.org/ds */}
      <div className="bg-gradient-to-br from-[#0f172a] via-[#003764] to-[#005a9c] text-white rounded-[8px] p-5 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.06)] border border-[#1e293b] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[0.72rem] font-bold text-[#38bdf8] uppercase tracking-[0.06em]">
            <BookmarkCheck className="w-4 h-4" />
            <span>ETSI Work Programme Management (WPM) Registry</span>
          </div>
          <h2 className="text-[1.3rem] font-bold text-white mt-1">
            {selectedComm
              ? `${selectedComm.code} — Full Work Programme Deliverables`
              : 'All Active ETSI Work Programme Deliverables (WPM Consolidated)'}
          </h2>
          <p className="text-xs text-[#cbd5e1] mt-0.5">
            Synchronized with ETSI TOP Platform (tnm.etsi.org/top) and live WPM database records.
          </p>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <a
            href={
              selectedComm
                ? `https://portal.etsi.org/webapp/WorkProgram/ExpertSearch.asp?tbName=${selectedComm.code.replace('TC ', '')}`
                : `https://portal.etsi.org/webapp/WorkProgram/ExpertSearch.asp`
            }
            target="_blank"
            rel="noreferrer"
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-[4px] border border-white/25 hover:border-white/50 bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#38bdf8]" />
            <span>Open ETSI WPM Webapp</span>
          </a>
        </div>
      </div>

      {/* KPI Cards Row 1: Programme Status */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Total Work Items"
          value={workItems.workItemsList.length}
          subtitle="Registered in Work Programme"
          icon={BookmarkCheck}
          color="blue"
          badge={{
            text: `${workItems.totalActiveWIs} In Pipeline`,
            variant: 'info'
          }}
        />

        <KpiCard
          title="Published Standards"
          value={workItems.publicationsCount}
          subtitle="Officially delivered & published"
          icon={BookOpen}
          color="purple"
          badge={{
            text: 'Delivered',
            variant: 'success'
          }}
        />

        <KpiCard
          title="Delayed / Late WIs"
          value={lateWIsCount}
          subtitle="Work items exceeding schedule"
          icon={AlertTriangle}
          color={lateWIsCount > 0 ? 'red' : 'green'}
          badge={{
            text: lateWIsCount > 0 ? 'Schedule Risk' : 'On Track',
            variant: lateWIsCount > 0 ? 'danger' : 'success'
          }}
        />

        <KpiCard
          title="WIs Without Rapporteur"
          value={workItems.wiWithoutRapporteurCount}
          subtitle="Needs urgent assignment"
          icon={UserX}
          color={workItems.wiWithoutRapporteurCount > 0 ? 'amber' : 'green'}
          badge={{
            text: workItems.wiWithoutRapporteurCount > 0 ? 'Action Required' : 'Fully Staffed',
            variant: workItems.wiWithoutRapporteurCount > 0 ? 'warning' : 'success'
          }}
        />
      </div>

      {/* Deliverable Breakdown Chart */}
      <div className="bg-white rounded-[8px] border border-[#dbe2ea] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
        <h3 className="text-[0.96rem] font-bold text-[#1f2937] mb-1">
          Work Items & Publications per Deliverable Class
        </h3>
        <p className="text-xs text-[#64748b] mb-4">
          European Standard (EN), Technical Specification (TS), Technical Report (TR), Group Specification (GS), Group Report (GR)
        </p>

        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={deliverableBarData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="type" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
              <Bar dataKey="active" name="Active Work Items" fill="#003764" radius={[3, 3, 0, 0]} />
              <Bar dataKey="publications" name="Publications in Period" fill="#009fe3" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Comprehensive Work Programme Table matching DS .table-card */}
      <div className="ds-table-card">
        <div className="ds-table-header-bar">
          <div>
            <h3 className="text-[0.95rem] font-bold text-[#1f2937] flex items-center space-x-2">
              <span>Work Programme (WPM) Registry</span>
              <span className="text-[0.8rem] font-medium text-[#64748b]">
                ({filteredWorkItems.length} result{filteredWorkItems.length > 1 ? 's' : ''})
              </span>
            </h3>
          </div>

          {/* Filters Bar */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Search Box */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#94a3b8] absolute left-2.5 top-2.5" />
              <input
                type="text"
                data-ds-search="true"
                placeholder="Search WI, Title, Sponsor (/)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="ds-input !pl-8 !py-1.5 !text-xs !w-56"
              />
            </div>

            {/* Deliverable Type Filter */}
            <select
              value={deliverableFilter}
              onChange={(e) => setDeliverableFilter(e.target.value)}
              className="ds-input !w-auto !py-1.5 !text-xs cursor-pointer"
            >
              <option value="ALL">All Types</option>
              <option value="TS">TS (Specification)</option>
              <option value="TR">TR (Report)</option>
              <option value="EN">EN (European Std)</option>
              <option value="GS">GS (Group Spec)</option>
              <option value="GR">GR (Group Report)</option>
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="ds-input !w-auto !py-1.5 !text-xs cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="active">Active In Pipeline</option>
              <option value="published">Published</option>
              <option value="proposed">WI Proposed / Adopted</option>
              <option value="draft">In Draft (Early/Stable)</option>
              <option value="approval">In TB Approval</option>
              <option value="stopped">Stopped</option>
            </select>

            {/* Late Filter */}
            <select
              value={lateFilter}
              onChange={(e) => setLateFilter(e.target.value)}
              className="ds-input !w-auto !py-1.5 !text-xs cursor-pointer"
            >
              <option value="ALL">All Schedules</option>
              <option value="late">Late Deliverables Only</option>
              <option value="onTrack">On Track</option>
            </select>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-y-auto max-h-[calc(100vh-280px)]">
          <table className="ds-etsi-table w-full table-fixed">
            <thead>
              <tr>
                <th className="w-[14%]">Deliverable</th>
                <th className="w-[27%]">Title &amp; Scope</th>
                <th className="w-[15%]">Rapporteur</th>
                <th className="w-[15%]">Status &amp; Next</th>
                <th className="w-[13%]">Targets</th>
                <th className="w-[6%] text-center">Links</th>
                <th className="w-[10%] text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredWorkItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No work items found matching this selection.
                  </td>
                </tr>
              ) : (
                filteredWorkItems.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((wi) => {
                  const badgeColor = getDeliverableBadgeColor(wi.deliverableType);

                  return (
                    <tr
                      key={wi.id}
                      onClick={() => setSelectedWiModal(wi)}
                      className="hover:bg-[#f0f9ff]/50 transition-colors cursor-pointer group"
                    >
                      {/* Column 1: Deliverable / Standard */}
                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        <div className="flex items-center space-x-1.5">
                          <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${badgeColor}`}>
                            {wi.deliverableType}
                          </span>
                          <span className="font-mono font-bold text-[#003764] group-hover:text-[#0066b2]">
                            {wi.reference}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 mt-1">
                          {wi.code}
                        </div>
                        {wi.version && (
                          <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                            Version: {wi.version}
                          </div>
                        )}
                        {wi.subgroupName && wi.subgroupName !== wi.committeeId && (
                          <div className="mt-1">
                            <span className="text-[9px] font-medium px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 border border-slate-200">
                              {wi.subgroupName}
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Column 2: Title & Scope Preview */}
                      <td className="py-3.5 px-4 align-top max-w-md">
                        <div className="font-bold text-slate-900 line-clamp-2">
                          {wi.title}
                        </div>
                        {wi.scope && (
                          <div className="text-[11px] text-slate-500 line-clamp-2 mt-1">
                            {wi.scope}
                          </div>
                        )}
                        {wi.supportingCompanies && (
                          <div className="text-[10px] text-slate-600 mt-1 flex items-center space-x-1 truncate" title={wi.supportingCompanies}>
                            <Building className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="font-medium text-slate-700 truncate">
                              Sponsors: {wi.supportingCompanies}
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Column 3: Rapporteur */}
                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        {wi.rapporteur?.name ? (
                          <div>
                            <div className="font-semibold text-slate-900">{wi.rapporteur.name}</div>
                            {wi.rapporteur.email && (
                              <a
                                href={`mailto:${wi.rapporteur.email}`}
                                onClick={(e) => e.stopPropagation()}
                                className="text-[11px] text-blue-600 hover:underline block mt-0.5"
                              >
                                {wi.rapporteur.email}
                              </a>
                            )}
                            {wi.stfNumber && (
                              <div className="text-[10px] font-medium text-purple-700 bg-purple-50 border border-purple-200 px-1.5 py-0.2 rounded mt-1 inline-block">
                                STF #{wi.stfNumber}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            <AlertTriangle className="w-3 h-3" />
                            <span>No Rapporteur</span>
                          </span>
                        )}
                      </td>

                      {/* Column 4: Status & Next Milestone */}
                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        <div className="flex items-center space-x-1.5">
                          {getStatusBadge(wi)}
                          {wi.isLate && (
                            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-rose-600 text-white animate-pulse">
                              LATE!
                            </span>
                          )}
                        </div>
                        {wi.nextStatus && (
                          <div className="text-[11px] text-slate-600 mt-1.5">
                            <span className="font-medium text-slate-700">Next:</span> {wi.nextStatus}
                            {wi.nextTargetDate && (
                              <div className="text-[10px] font-mono text-slate-400">
                                Target: {wi.nextTargetDate}
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Column 5: Schedule Milestones */}
                      <td className="py-3.5 px-4 align-top whitespace-nowrap text-slate-600">
                        {wi.tbAppPlan && (
                          <div className="text-[11px]">
                            <span className="text-slate-500">TB Approval:</span>{' '}
                            <span className="font-mono font-medium text-slate-800">{wi.tbAppPlan}</span>
                          </div>
                        )}
                        <div className="text-[11px] mt-0.5">
                          <span className="text-slate-500">Target Pub:</span>{' '}
                          <span className="font-mono font-bold text-slate-900">{wi.targetPublicationDate}</span>
                        </div>
                        {wi.publicationDate && (
                          <div className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                            Published: {wi.publicationDate}
                          </div>
                        )}
                      </td>

                      {/* Column 6: External Links */}
                      <td className="py-3.5 px-4 align-top text-center whitespace-nowrap">
                        <div className="flex items-center justify-center space-x-2" onClick={(e) => e.stopPropagation()}>
                          {wi.wpmUrl && (
                            <a
                              href={wi.wpmUrl}
                              target="_blank"
                              rel="noreferrer"
                              title="Open in ETSI Work Programme Portal"
                              className="p-1.5 rounded-lg border border-slate-200 hover:border-[#0066b2] hover:bg-[#e0f2fe] text-slate-600 hover:text-[#0066b2] transition-colors"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                          {wi.pubUrl && (
                            <a
                              href={wi.pubUrl}
                              target="_blank"
                              rel="noreferrer"
                              title="Download Published PDF Standard"
                              className="p-1.5 rounded-lg border border-emerald-200 hover:border-emerald-500 hover:bg-emerald-50 text-emerald-700 transition-colors"
                            >
                              <FileDown className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </td>
                      <td className="text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openScheduleModal(wi);
                            }}
                            title="Standardization Milestone Schedule (WPMDB)"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#cbd5e1] bg-white hover:border-[#0066b2] hover:bg-[#f0f7ff] text-[#003764] text-[11px] font-semibold transition-colors"
                          >
                            <Calendar className="w-3.5 h-3.5 text-[#0066b2]" />
                            <span>Schedule</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openDispatcherModal(wi, 'tb_chair');
                            }}
                            title="Intelligent Communication Dispatcher"
                            className="p-1.5 rounded border border-[#cbd5e1] bg-white hover:border-[#0066b2] hover:bg-[#f0f7ff] text-[#003764] transition-colors"
                          >
                            <Mail className="w-3.5 h-3.5 text-[#0066b2]" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          currentPage={currentPage}
          totalItems={filteredWorkItems.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
        />
      </div>

      {/* Detail Modal for Selected Work Item */}
      {selectedWiModal && (
        <div className={modalOverlayClass} style={modalOverlayStyle}>
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-2xl w-full max-h-[680px] overflow-y-auto">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 flex items-start justify-between">
              <div>
                <div className="flex items-center space-x-2">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${getDeliverableBadgeColor(selectedWiModal.deliverableType)}`}>
                    {selectedWiModal.deliverableType}
                  </span>
                  <span className="font-mono font-bold text-sm text-[#003764]">
                    {selectedWiModal.reference}
                  </span>
                  {selectedWiModal.version && (
                    <span className="text-xs text-slate-500 font-mono">
                      (v{selectedWiModal.version})
                    </span>
                  )}
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-1">
                  {selectedWiModal.title}
                </h3>
                <div className="text-xs font-mono text-slate-500 mt-0.5">
                  Code: {selectedWiModal.code}
                </div>
              </div>

              <button
                onClick={() => setSelectedWiModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5 text-xs">
              {/* Technical Scope */}
              {selectedWiModal.scope && (
                <div>
                  <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] mb-1">
                    Technical Scope
                  </h4>
                  <p className="text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200/80 leading-relaxed">
                    {selectedWiModal.scope}
                  </p>
                </div>
              )}

              {/* Supporting Companies */}
              {selectedWiModal.supportingCompanies && (
                <div>
                  <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] mb-1">
                    Supporting Member Companies (Sponsors)
                  </h4>
                  <div className="text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200/80">
                    {selectedWiModal.supportingCompanies}
                  </div>
                </div>
              )}

              {/* Key Details Grid */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <div className="font-bold text-slate-800 uppercase tracking-wider text-[10px]">
                    Rapporteur
                  </div>
                  {selectedWiModal.rapporteur ? (
                    <div>
                      <div className="font-semibold text-slate-900">
                        {selectedWiModal.rapporteur.name}
                      </div>
                      <div className="text-slate-600">{selectedWiModal.rapporteur.organization}</div>
                      {selectedWiModal.rapporteur.email && (
                        <a
                          href={`mailto:${selectedWiModal.rapporteur.email}`}
                          className="text-blue-600 hover:underline block mt-0.5"
                        >
                          {selectedWiModal.rapporteur.email}
                        </a>
                      )}
                    </div>
                  ) : (
                    <div className="text-rose-600 font-semibold">No Rapporteur assigned</div>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <div className="font-bold text-slate-800 uppercase tracking-wider text-[10px]">
                    Current Status & Milestone
                  </div>
                  <div>
                    {getStatusBadge(selectedWiModal)}
                    {selectedWiModal.isLate && (
                      <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-600 text-white">
                        LATE!
                      </span>
                    )}
                  </div>
                  {selectedWiModal.nextStatus && (
                    <div className="text-slate-600 mt-1">
                      <span className="font-medium text-slate-700">Next Step:</span> {selectedWiModal.nextStatus}
                      {selectedWiModal.nextTargetDate && (
                        <span className="font-mono block text-slate-500">
                          Target: {selectedWiModal.nextTargetDate}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Milestones Schedule */}
              <div>
                <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] mb-2">
                  Lifecycle Schedule Dates
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-[10px] text-slate-500">TB Adoption</div>
                    <div className="font-mono font-bold text-slate-900 mt-0.5">
                      {selectedWiModal.tbAdoptionDate || '—'}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-[10px] text-slate-500">WG Approval</div>
                    <div className="font-mono font-bold text-slate-900 mt-0.5">
                      {selectedWiModal.wgAppPlan || '—'}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-[10px] text-slate-500">TB Approval</div>
                    <div className="font-mono font-bold text-slate-900 mt-0.5">
                      {selectedWiModal.tbAppPlan || '—'}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-[10px] text-slate-500">Target Publication</div>
                    <div className="font-mono font-bold text-blue-900 mt-0.5">
                      {selectedWiModal.targetPublicationDate || '—'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2">
                {selectedWiModal.wpmUrl && (
                  <a
                    href={selectedWiModal.wpmUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-[#0066b2] hover:bg-[#005a9c] text-white font-semibold transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open in ETSI WPM Webapp</span>
                  </a>
                )}
                {selectedWiModal.pubUrl && (
                  <a
                    href={selectedWiModal.pubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition-colors"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>Download Official PDF</span>
                  </a>
                )}
                <button
                  onClick={() => setSelectedWiModal(null)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* ============================================================ */}
      {/* MODAL 1: STANDARDIZATION MILESTONE SCHEDULE (WPMDB)          */}
      {/* ============================================================ */}
      {scheduleWi && (
        <div className={modalOverlayClass} style={modalOverlayStyle}>
          <div className="bg-white rounded-[12px] shadow-2xl border border-[#dbe2ea] w-full max-w-5xl max-h-[680px] flex flex-col overflow-hidden">
            <div className="bg-[#003764] text-white px-6 py-4 flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-base font-bold">{scheduleWi.reference}</span>
                  {scheduleWi.etsiNumber && (
                    <span className="px-2 py-0.5 rounded bg-[#0066b2] text-white text-xs font-semibold">
                      {scheduleWi.etsiNumber}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#c7d8ed] mt-1">{scheduleWi.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setScheduleWi(null)}
                className="text-white/80 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 py-3 bg-[#f8fafc] border-b border-[#dbe2ea] flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-[#1f2937]">
                <span className="text-[#64748b]">Rapporteur: </span>
                <span className="font-bold text-[#003764]">
                  {scheduleWi.rapporteur?.name || 'Unassigned'}
                  {scheduleWi.rapporteur?.email ? ` (${scheduleWi.rapporteur.email})` : ''}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openDispatcherModal(scheduleWi, 'smart')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#0066b2]/30 bg-white hover:bg-[#f0f7ff] text-[#0066b2] text-xs font-semibold"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Smart Role Dispatcher</span>
                </button>
                <button
                  type="button"
                  onClick={() => openDispatcherModal(scheduleWi, 'tb_chair')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-purple-300 bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-semibold"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>TB Chair (Cl. 2.2)</span>
                </button>
                <button
                  type="button"
                  onClick={() => openDispatcherModal(scheduleWi, 'has_consultant')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-indigo-300 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold"
                >
                  <Building className="w-3.5 h-3.5" />
                  <span>HAS / EC Consultant</span>
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#64748b] mb-3">
                Standardization Milestone Schedule (WPMDB)
              </h4>
              <div className="border border-[#dbe2ea] rounded-[8px] overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#f8fafc] text-[#64748b] uppercase border-b border-[#dbe2ea]">
                    <tr>
                      <th className="px-4 py-2.5">POS</th>
                      <th className="px-4 py-2.5">CODE</th>
                      <th className="px-4 py-2.5">MILESTONE NAME</th>
                      <th className="px-4 py-2.5">ACHIEVED DATE</th>
                      <th className="px-4 py-2.5">TARGET DATE</th>
                      <th className="px-4 py-2.5 text-right">ACTION</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#dbe2ea]">
                    {scheduleRows.map((row) => (
                      <tr key={row.pos} className="hover:bg-[#f1f7fc]">
                        <td className="px-4 py-2.5 font-mono text-[#64748b]">{row.pos}</td>
                        <td className="px-4 py-2.5 font-mono font-semibold text-[#003764]">{row.code}</td>
                        <td className="px-4 py-2.5 font-medium text-[#1f2937]">{row.name}</td>
                        <td className="px-4 py-2.5 font-mono text-[#64748b]">{row.achievedDate || '-'}</td>
                        <td className="px-4 py-2.5">
                          {row.achievedDate ? (
                            <span className="italic text-[#64748b]">Achieved</span>
                          ) : (
                            <input
                              type="date"
                              value={row.targetDate}
                              onChange={(e) => {
                                const val = e.target.value;
                                setScheduleRows((prev) =>
                                  prev.map((r) => (r.pos === row.pos ? { ...r, targetDate: val } : r))
                                );
                              }}
                              className="px-2.5 py-1 border border-[#cbd5e1] rounded text-xs font-mono text-[#1f2937]"
                            />
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          {!row.achievedDate && (
                            <button
                              type="button"
                              onClick={() => handleUpdateMilestoneDate(row.pos, row.targetDate)}
                              className="px-3 py-1 rounded bg-[#0066b2] hover:bg-[#005a9c] text-white text-xs font-semibold"
                            >
                              Update
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="px-6 py-3 bg-[#f8fafc] border-t border-[#dbe2ea] flex items-center justify-between">
              <span className="text-xs text-[#16a34a] font-semibold">{scheduleToast || ''}</span>
              <button
                type="button"
                onClick={() => setScheduleWi(null)}
                className="px-4 py-1.5 rounded border border-[#cbd5e1] bg-white hover:bg-slate-50 text-xs font-semibold text-[#1f2937]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 2: INTELLIGENT COMMUNICATION DISPATCHER                */}
      {/* ============================================================ */}
      {dispatcherWi && (
        <div className={isEmbedded ? 'fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-[1px] flex items-start justify-center p-4 overflow-y-auto' : 'fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4'} style={modalOverlayStyle}>
          <div className="bg-white rounded-[12px] shadow-2xl border border-[#dbe2ea] w-full max-w-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#dbe2ea] flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 text-[#003764] font-bold text-base">
                  <Mail className="w-5 h-5 text-[#0066b2]" />
                  <span>Intelligent Communication Dispatcher</span>
                </div>
                <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[11px] font-semibold">
                  {dispatcherMode === 'tb_chair'
                    ? 'Standard TB Approval Overdue (To TB Chair & Officials)'
                    : dispatcherMode === 'has_consultant'
                    ? 'HAS / EC Consultant Assessment'
                    : 'Smart Role Dispatcher (To Rapporteur)'}
                </span>
              </div>
              <button type="button" onClick={() => setDispatcherWi(null)} className="text-[#64748b] hover:text-[#1f2937]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {dispatcherMode === 'tb_chair' && (
                <div className="p-3 rounded-[8px] bg-purple-50 border border-purple-200 text-xs text-purple-800 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                  <span>
                    ETSI Directives Rule (Cl. 2.2): The Rapporteur cannot alter the &lsquo;TB approval&rsquo; milestone. Only the TB Chair / Plenary has the authority to reschedule TB Approval.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#64748b] mb-1">To (Addressees):</label>
                  <input
                    type="text"
                    value={dispatcherForm.to}
                    onChange={(e) => setDispatcherForm({ ...dispatcherForm, to: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-[#dbe2ea] rounded-[6px] text-[#1f2937]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#64748b] mb-1">CC (Copied):</label>
                  <input
                    type="text"
                    value={dispatcherForm.cc}
                    onChange={(e) => setDispatcherForm({ ...dispatcherForm, cc: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-[#dbe2ea] rounded-[6px] text-[#1f2937]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#64748b] mb-1">Subject:</label>
                <input
                  type="text"
                  value={dispatcherForm.subject}
                  onChange={(e) => setDispatcherForm({ ...dispatcherForm, subject: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs border border-[#dbe2ea] rounded-[6px] font-semibold text-[#1f2937]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#64748b] mb-1">Message Body:</label>
                <textarea
                  rows={8}
                  value={dispatcherForm.body}
                  onChange={(e) => setDispatcherForm({ ...dispatcherForm, body: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono border border-[#dbe2ea] rounded-[6px] text-[#1f2937]"
                />
              </div>
            </div>

            <div className="px-6 py-3 bg-[#f8fafc] border-t border-[#dbe2ea] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <a
                  href={`mailto:${encodeURIComponent(dispatcherForm.to)}?cc=${encodeURIComponent(dispatcherForm.cc)}&subject=${encodeURIComponent(dispatcherForm.subject)}&body=${encodeURIComponent(dispatcherForm.body)}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[6px] bg-[#0066b2] hover:bg-[#005a9c] text-white text-xs font-semibold"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Open in Outlook</span>
                </a>
                <button
                  type="button"
                  onClick={copyDispatcherText}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[6px] bg-[#1f2937] hover:bg-[#0f172a] text-white text-xs font-semibold"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Text</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setDispatcherWi(null)}
                className="px-4 py-2 rounded-[6px] border border-[#cbd5e1] bg-white hover:bg-slate-50 text-xs font-semibold text-[#1f2937]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
