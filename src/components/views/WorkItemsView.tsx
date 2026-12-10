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
  X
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
  const pageSize = 50;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, deliverableFilter, statusFilter, lateFilter, filter.committeeId, filter.groupCategory, filter.year, filter.month]);

  const { workItems } = kpis;
  const selectedComm = committees?.find((c) => c.id === filter.committeeId);

  // Late work items count
  const lateWIsCount = useMemo(() => {
    return workItems.workItemsList.filter((wi) => wi.isLate).length;
  }, [workItems.workItemsList]);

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
      {/* Header Banner - Technical Officer Platform WPM Sync */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-bold text-[#0066b2] uppercase tracking-wider">
            <BookmarkCheck className="w-4 h-4" />
            <span>ETSI Work Programme Management (WPM) Registry</span>
          </div>
          <h2 className="text-lg font-bold text-slate-900 mt-1">
            {selectedComm
              ? `${selectedComm.code} — Full Work Programme Deliverables`
              : 'All Active ETSI Work Programme Deliverables (WPM Consolidated)'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Synchronized with ETSI TOP Platform (`tnm.etsi.org/top`) and live WPM database records.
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
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-[#cbd5e1] hover:border-[#0066b2] bg-slate-50 hover:bg-[#e0f2fe] text-xs font-semibold text-[#003764] transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#0066b2]" />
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
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <h3 className="text-base font-bold text-slate-900 mb-1">
          Work Items & Publications per Deliverable Class
        </h3>
        <p className="text-xs text-slate-500 mb-4">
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
              <Bar dataKey="active" name="Active Work Items" fill="#0066b2" radius={[3, 3, 0, 0]} />
              <Bar dataKey="publications" name="Publications in Period" fill="#16a34a" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Comprehensive Work Programme Table matching TOP */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
              <span>Technical Body Work Programme (WPM) Registry</span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {filteredWorkItems.length} Deliverable{filteredWorkItems.length > 1 ? 's' : ''}
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Deliverable reference, technical scope, supporting companies, rapporteurs, and schedule milestones.
            </p>
          </div>

          {/* Filters Bar */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Search Box */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search WI, Title, Sponsor, Rapporteur..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 w-56 bg-slate-50 focus:bg-white"
              />
            </div>

            {/* Deliverable Type Filter */}
            <select
              value={deliverableFilter}
              onChange={(e) => setDeliverableFilter(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none bg-white cursor-pointer"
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
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none bg-white cursor-pointer"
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
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none bg-white cursor-pointer"
            >
              <option value="ALL">All Schedules</option>
              <option value="late">Late Deliverables Only</option>
              <option value="onTrack">On Track</option>
            </select>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#f8fafc] text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Deliverable / Standard</th>
                <th className="py-3 px-4">Title & Scope</th>
                <th className="py-3 px-4">Rapporteur</th>
                <th className="py-3 px-4">Status & Next Milestone</th>
                <th className="py-3 px-4">Schedule Targets</th>
                <th className="py-3 px-4 text-center">Links</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredWorkItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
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
    </div>
  );
};
