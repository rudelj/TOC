import React, { useState, useEffect } from 'react';
import {
  CompleteDashboardKPIs,
  normalizeContributionStatus,
  normalizeContributionType
} from '../../utils/kpiEngine';
import { FilterState, Contribution, ContributionStatus, ContributionType } from '../../types';
import { KpiCard } from '../common/KpiCard';
import { Pagination } from '../common/Pagination';
import {
  FileText,
  CheckCircle2,
  FileQuestion,
  FileEdit,
  Search,
  Filter,
  Layers
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';

interface ContributionsViewProps {
  kpis: CompleteDashboardKPIs;
  filter: FilterState;
}

export const ContributionsView: React.FC<ContributionsViewProps> = ({ kpis, filter }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 50;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, typeFilter, filter.committeeId, filter.groupCategory, filter.year, filter.month]);

  const { contributions } = kpis;

  const statusColors: Record<ContributionStatus, string> = {
    Approved: '#16a34a',
    Accepted: '#16a34a',
    Available: '#0ea5e9',
    Noted: '#0066b2',
    Revised: '#d97706',
    Reserved: '#8b5cf6',
    Withdrawn: '#64748b',
    Postponed: '#0284c7',
    Rejected: '#dc2626'
  };

  const statusPieData = Object.entries(contributions.byStatus).map(([status, count]) => ({
    name: status,
    value: count,
    color: statusColors[status as ContributionStatus] || '#94a3b8'
  })).filter((d) => d.value > 0);

  const typeLabels: Record<ContributionType, string> = {
    nWI: 'New Work Item (nWI)',
    draft_WI: 'Draft Standard / TS',
    discussion: 'Discussion / Study',
    LS: 'Liaison Statement',
    other: 'Other'
  };

  const typeBarData = Object.entries(contributions.byType).map(([type, count]) => ({
    name: typeLabels[type as ContributionType] || type,
    typeKey: type,
    count: count
  }));

  const filteredContributions = contributions.contributionsList.filter((c) => {
    const matchesSearch =
      c.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.memberName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus =
      statusFilter === 'ALL' || normalizeContributionStatus(c.status) === statusFilter;
    const matchesType =
      typeFilter === 'ALL' || normalizeContributionType(c.type) === typeFilter;
    return matchesSearch && matchesStatus && matchesType;
  });

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Total Contributions"
          value={contributions.totalContributions}
          subtitle="Submitted across all committee sessions"
          icon={FileText}
          color="blue"
          badge={{
            text: `${contributions.approvalRate}% Approved`,
            variant: 'info'
          }}
        />

        <KpiCard
          title="Approved Contributions"
          value={contributions.byStatus.Approved || 0}
          subtitle="Formally adopted by consensus"
          icon={CheckCircle2}
          color="green"
          badge={{
            text: 'Consensus Reached',
            variant: 'success'
          }}
        />

        <KpiCard
          title="New Work Item Proposals (nWI)"
          value={contributions.byType.nWI || 0}
          subtitle="New standardization initiatives"
          icon={FileQuestion}
          color="purple"
          badge={{
            text: 'nWI Inflow',
            variant: 'info'
          }}
        />

        <KpiCard
          title="Revisions & Withdrawals"
          value={(contributions.byStatus.Revised || 0) + (contributions.byStatus.Withdrawn || 0)}
          subtitle={`${contributions.byStatus.Revised || 0} revised • ${contributions.byStatus.Withdrawn || 0} withdrawn`}
          icon={FileEdit}
          color="amber"
          badge={{
            text: 'Modifications',
            variant: 'warning'
          }}
        />
      </div>

      {/* Breakdown Charts: Status and Type */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Breakdown */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 mb-1">Contributions by Status</h3>
          <p className="text-xs text-slate-500 mb-4">
            Decision outcome (Approved, Noted, Revised, Withdrawn, Postponed, Rejected)
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 items-center gap-4">
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {statusPieData.map((entry, index) => (
                      <Cell key={`status-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-2">
              {Object.entries(contributions.byStatus).map(([status, count]) => {
                const total = contributions.totalContributions;
                const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
                return (
                  <div key={status} className="flex items-center justify-between text-xs py-1 px-2 rounded-lg bg-slate-50">
                    <div className="flex items-center space-x-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: statusColors[status as ContributionStatus] || '#94a3b8' }}
                      ></span>
                      <span className="font-semibold text-slate-800">{status}</span>
                    </div>
                    <span className="font-bold text-slate-700">
                      {count} <span className="text-[10px] text-slate-400 font-normal">({percentage}%)</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Type Breakdown */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 mb-1">Contributions by Type</h3>
          <p className="text-xs text-slate-500 mb-4">
            Nature of input (nWI proposal, draft TS, discussion, liaison, other)
          </p>

          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={typeBarData}
                layout="vertical"
                margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fontSize: 10 }}
                  width={110}
                />
                <Tooltip />
                <Bar dataKey="count" name="Count" fill="#0066b2" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Contributions Registry Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Contribution Registry</h3>
            <p className="text-xs text-slate-500">
              Filter by contribution code, submitting member, document title, status, or type
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search code, title, member..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 w-52"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none bg-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="Approved">Approved / Accepted</option>
              <option value="Available">Available</option>
              <option value="Noted">Noted</option>
              <option value="Revised">Revised</option>
              <option value="Reserved">Reserved</option>
              <option value="Withdrawn">Withdrawn</option>
              <option value="Postponed">Postponed</option>
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none bg-white"
            >
              <option value="ALL">All Document Types</option>
              <option value="nWI">New Work Item (nWI)</option>
              <option value="draft_WI">Draft Standard / WI</option>
              <option value="discussion">Discussion / Study</option>
              <option value="LS">Liaison Statement</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Document Code</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Title</th>
                <th className="py-3 px-4">Submitting Member</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredContributions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No contributions match the selected criteria.
                  </td>
                </tr>
              ) : (
                filteredContributions.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-blue-900 whitespace-nowrap">
                      {c.code}
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{c.date}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800 max-w-md">{c.title}</td>
                    <td className="py-3 px-4 text-slate-700">{c.memberName}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-800">
                        {typeLabels[c.type] || c.type}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className="px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white shadow-sm"
                        style={{ backgroundColor: statusColors[c.status] || '#64748b' }}
                      >
                        {c.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          currentPage={currentPage}
          totalItems={filteredContributions.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
        />
      </div>
    </div>
  );
};
