import React, { useState } from 'react';
import { CompleteDashboardKPIs, RapporteurWorkload } from '../../utils/kpiEngine';
import { FilterState, WorkItem, DeliverableType } from '../../types';
import { KpiCard } from '../common/KpiCard';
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
  ExternalLink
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
}

export const WorkItemsView: React.FC<WorkItemsViewProps> = ({ kpis }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [deliverableFilter, setDeliverableFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const { workItems } = kpis;

  // Chart data: Active WIs by deliverable type
  const deliverableBarData = Object.entries(workItems.activeWIsByType).map(([type, count]) => ({
    type,
    active: count,
    publications: workItems.publicationsByType[type as DeliverableType] || 0
  }));

  const filteredWorkItems = workItems.workItemsList.filter((wi) => {
    const matchesSearch =
      wi.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      wi.reference.toLowerCase().includes(searchTerm.toLowerCase()) ||
      wi.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (wi.rapporteur?.name && wi.rapporteur.name.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesDeliverable =
      deliverableFilter === 'ALL' || wi.deliverableType === deliverableFilter;
    const displayStatus = wi.effectivePeriodStatus || wi.status;
    const matchesStatus = statusFilter === 'ALL' || displayStatus === statusFilter;

    return matchesSearch && matchesDeliverable && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* KPI Cards Row 1 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Active Work Items"
          value={workItems.totalActiveWIs}
          subtitle="Under development in committee"
          icon={BookmarkCheck}
          color="blue"
          badge={{
            text: 'Current Pipeline',
            variant: 'info'
          }}
        />

        <KpiCard
          title="New Work Items (nWI)"
          value={workItems.newWIsCount}
          subtitle="Adopted in this period"
          icon={PlusCircle}
          color="green"
          badge={{
            text: `+${workItems.newWIsCount} Created`,
            variant: 'success'
          }}
        />

        <KpiCard
          title="Stopped / Abandoned WIs"
          value={workItems.stoppedWIsCount}
          subtitle="Work items formally halted"
          icon={XCircle}
          color={workItems.stoppedWIsCount > 0 ? 'red' : 'slate'}
          badge={{
            text: workItems.stoppedWIsCount > 0 ? 'Halted' : 'None',
            variant: workItems.stoppedWIsCount > 0 ? 'danger' : 'info'
          }}
        />

        <KpiCard
          title="Publications Delivered"
          value={workItems.publicationsCount}
          subtitle="Standards officially published"
          icon={BookOpen}
          color="purple"
          badge={{
            text: 'Delivered Standards',
            variant: 'success'
          }}
        />
      </div>

      {/* KPI Cards Row 2: Milestone Delays & Governance Risks */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard
          title="Milestone Average Delay"
          value={`${workItems.milestoneAverageDelayDays} Days`}
          subtitle="Gap between target and achieved dates"
          icon={Clock}
          color={workItems.milestoneAverageDelayDays > 25 ? 'red' : 'amber'}
          badge={{
            text:
              workItems.milestoneAverageDelayDays > 25
                ? 'High Schedule Slippage'
                : 'Controlled Delay',
            variant: workItems.milestoneAverageDelayDays > 25 ? 'danger' : 'warning'
          }}
        />

        <KpiCard
          title="WIs Without Rapporteur"
          value={workItems.wiWithoutRapporteurCount}
          subtitle="Orphaned deliverables with no editor"
          icon={UserX}
          color={workItems.wiWithoutRapporteurCount > 0 ? 'red' : 'green'}
          badge={{
            text:
              workItems.wiWithoutRapporteurCount > 0
                ? 'Urgent Action Required'
                : 'All Assigned',
            variant: workItems.wiWithoutRapporteurCount > 0 ? 'danger' : 'success'
          }}
        />

        <KpiCard
          title="Overloaded Rapporteurs"
          value={workItems.overloadedRapporteurs.length}
          subtitle="Rapporteurs assigned to 2+ active WIs"
          icon={Users}
          color={workItems.overloadedRapporteurs.length > 0 ? 'amber' : 'blue'}
          badge={{
            text:
              workItems.overloadedRapporteurs.length > 0
                ? 'Delivery Risk'
                : 'Balanced Workload',
            variant: workItems.overloadedRapporteurs.length > 0 ? 'warning' : 'info'
          }}
        />
      </div>

      {/* Section 1: Critical Risks & Rapporteur Health */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* WIs Without Rapporteur Warning Box */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center space-x-2 text-rose-700 font-bold mb-1">
            <UserX className="w-5 h-5" />
            <h3 className="text-base">Work Items without Rapporteur ({workItems.wiWithoutRapporteurCount})</h3>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Deliverables lacking a designated editor risk stall and formal withdrawal under ETSI Directives.
          </p>

          {workItems.wiWithoutRapporteurList.length === 0 ? (
            <div className="p-4 bg-emerald-50 text-emerald-800 rounded-lg text-xs font-semibold flex items-center space-x-2">
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              <span>All active work items have a designated rapporteur.</span>
            </div>
          ) : (
            <div className="space-y-3">
              {workItems.wiWithoutRapporteurList.map((wi) => (
                <div
                  key={wi.id}
                  className="p-3 rounded-lg bg-rose-50 border border-rose-200 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-xs text-rose-950">{wi.code}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-200 text-rose-900">
                      ETSI {wi.deliverableType}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-slate-900">{wi.title}</div>
                  <div className="flex items-center justify-between text-[11px] text-slate-600 pt-1">
                    <span>Target Date: {wi.targetPublicationDate}</span>
                    <span className="text-rose-700 font-bold">Action: Appoint Rapporteur</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Rapporteur Workload & Overload Matrix */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center space-x-2 text-slate-900 font-bold mb-1">
            <Users className="w-5 h-5 text-blue-700" />
            <h3 className="text-base">Rapporteur Workload Matrix</h3>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Monitoring multi-WI accumulation to anticipate editorial bottlenecks and delivery delays.
          </p>

          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {workItems.allRapporteursWorkload.map((r) => (
              <div
                key={r.name}
                className={`p-3 rounded-lg border text-xs transition-colors ${
                  r.isOverloaded
                    ? 'bg-amber-50/70 border-amber-200'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-900">{r.name}</span>
                    <span className="text-slate-500 text-[11px] ml-1.5">({r.organization})</span>
                  </div>
                  <span
                    className={`font-bold px-2 py-0.5 rounded-full text-[10px] ${
                      r.isOverloaded
                        ? 'bg-amber-200 text-amber-900 font-extrabold'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {r.activeWIsCount} Active WIs {r.isOverloaded ? '(Overload Risk)' : ''}
                  </span>
                </div>
                <div className="mt-1.5 space-y-1">
                  {r.workItems.map((item) => (
                    <div key={item.id} className="text-[11px] text-slate-600 flex items-center space-x-1">
                      <span className="font-mono text-slate-800 font-semibold">{item.code}:</span>
                      <span className="truncate">{item.title}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Deliverable Breakdown Chart */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-base font-bold text-slate-900 mb-1">
          Work Items & Publications per Deliverable Standard Type
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          European Standard (EN), Technical Specification (TS), Technical Report (TR), Group Spec (GS), Group Report (GR)
        </p>

        <div className="h-64">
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

      {/* Comprehensive Work Items Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Work Items Lifecycle & Milestone Registry</h3>
            <p className="text-xs text-slate-500">
              Tracking progress, assigned rapporteurs, and target vs achieved dates
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search code, reference, title..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 w-52"
              />
            </div>

            <select
              value={deliverableFilter}
              onChange={(e) => setDeliverableFilter(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none bg-white"
            >
              <option value="ALL">All Deliverable Types</option>
              <option value="TS">TS (Technical Specification)</option>
              <option value="EN">EN (European Standard)</option>
              <option value="TR">TR (Technical Report)</option>
              <option value="GS">GS (Group Specification)</option>
              <option value="GR">GR (Group Report)</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none bg-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="active">Active</option>
              <option value="new">New</option>
              <option value="published">Published</option>
              <option value="stopped">Stopped</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">WI Code</th>
                <th className="py-3 px-4">Deliverable</th>
                <th className="py-3 px-4">Reference</th>
                <th className="py-3 px-4">Title</th>
                <th className="py-3 px-4">Rapporteur</th>
                <th className="py-3 px-4">Target Pub. Date</th>
                <th className="py-3 px-4 text-center">Avg Delay</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredWorkItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No work items found matching this selection.
                  </td>
                </tr>
              ) : (
                filteredWorkItems.map((wi) => (
                  <tr key={wi.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-blue-900 whitespace-nowrap">
                      {wi.code}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-semibold px-2 py-0.5 rounded text-[10px] bg-slate-100 text-slate-800">
                        {wi.deliverableType}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-700 whitespace-nowrap">
                      {wi.reference}
                    </td>
                    <td className="py-3 px-4 text-slate-900 max-w-sm">{wi.title}</td>
                    <td className="py-3 px-4">
                      {wi.rapporteur ? (
                        <div>
                          <div className="font-semibold text-slate-900">{wi.rapporteur.name}</div>
                          <div className="text-[10px] text-slate-500">{wi.rapporteur.organization}</div>
                        </div>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 animate-pulse">
                          No Rapporteur!
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {wi.targetPublicationDate}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`font-bold px-2 py-0.5 rounded text-[10px] ${
                          wi.averageDelayDays > 20
                            ? 'bg-rose-100 text-rose-800'
                            : wi.averageDelayDays > 0
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {wi.averageDelayDays > 0 ? `+${wi.averageDelayDays}d` : `${wi.averageDelayDays}d`}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          (wi.effectivePeriodStatus || wi.status) === 'published'
                            ? 'bg-emerald-100 text-emerald-800'
                            : (wi.effectivePeriodStatus || wi.status) === 'stopped'
                            ? 'bg-rose-100 text-rose-800'
                            : (wi.effectivePeriodStatus || wi.status) === 'new'
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {wi.effectivePeriodStatus || wi.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
