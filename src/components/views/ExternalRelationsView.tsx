import React, { useState, useEffect } from 'react';
import { CompleteDashboardKPIs } from '../../utils/kpiEngine';
import { FilterState, LiaisonStatement, LiaisonDirection } from '../../types';
import { KpiCard } from '../common/KpiCard';
import { Pagination } from '../common/Pagination';
import {
  Share2,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Building,
  Search,
  Filter
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from 'recharts';

interface ExternalRelationsViewProps {
  kpis: CompleteDashboardKPIs;
  filter: FilterState;
}

export const ExternalRelationsView: React.FC<ExternalRelationsViewProps> = ({ kpis, filter }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [directionFilter, setDirectionFilter] = useState<'ALL' | LiaisonDirection>('ALL');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 50;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, directionFilter, filter.committeeId, filter.groupCategory, filter.year, filter.month]);

  const { externalRelations } = kpis;

  const partnerChartData = Object.entries(externalRelations.byPartner).map(([partner, data]) => ({
    partner,
    lsIn: data.in,
    lsOut: data.out,
    total: data.total
  })).sort((a, b) => b.total - a.total);

  const filteredLiaisons = externalRelations.liaisonsList.filter((ls) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      (ls.code && ls.code.toLowerCase().includes(q)) ||
      (ls.meetingName && ls.meetingName.toLowerCase().includes(q)) ||
      ls.partnerOrganization.toLowerCase().includes(q) ||
      ls.subject.toLowerCase().includes(q);
    const matchesDirection = directionFilter === 'ALL' || ls.direction === directionFilter;
    return matchesSearch && matchesDirection;
  });

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Total Liaison Statements"
          value={externalRelations.totalLS}
          subtitle="Inter-organizational communications"
          icon={Share2}
          color="blue"
          badge={{
            text: 'LS Flow',
            variant: 'info'
          }}
        />

        <KpiCard
          title="Incoming Liaisons (LS IN)"
          value={externalRelations.lsInCount}
          subtitle="Requests and reports received"
          icon={ArrowDownLeft}
          color="purple"
          badge={{
            text: `${externalRelations.lsInCount} Inbound`,
            variant: 'info'
          }}
        />

        <KpiCard
          title="Outgoing Liaisons (LS OUT)"
          value={externalRelations.lsOutCount}
          subtitle="Statements transmitted to partners"
          icon={ArrowUpRight}
          color="green"
          badge={{
            text: `${externalRelations.lsOutCount} Outbound`,
            variant: 'success'
          }}
        />

        <KpiCard
          title="Key Standardization Partners"
          value={Object.keys(externalRelations.byPartner).length}
          subtitle="3GPP, ITU-T, IEEE, CEN/CENELEC"
          icon={Building}
          color="slate"
          badge={{
            text: 'Partner SDOs',
            variant: 'info'
          }}
        />
      </div>

      {/* Partners Exchange Breakdown */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-base font-bold text-slate-900 mb-1">
          Liaisons In / Out Exchange by Standardisation Body (SDO)
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          Tracking incoming vs outgoing communication volume across external partners
        </p>

        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={partnerChartData}
              layout="vertical"
              margin={{ top: 10, right: 30, left: 60, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis
                type="category"
                dataKey="partner"
                tick={{ fontSize: 11 }}
                width={130}
              />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
              <Bar dataKey="lsIn" name="Incoming (LS IN)" fill="#0284c7" radius={[0, 3, 3, 0]} />
              <Bar dataKey="lsOut" name="Outgoing (LS OUT)" fill="#0066b2" radius={[0, 3, 3, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Liaison Statements Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Liaison Statements Registry</h3>
            <p className="text-xs text-slate-500">
              Complete history of transmitted and received liaison communications
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search partner or subject..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 w-52"
              />
            </div>

            <select
              value={directionFilter}
              onChange={(e) => setDirectionFilter(e.target.value as any)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none bg-white"
            >
              <option value="ALL">All Directions (IN & OUT)</option>
              <option value="IN">Incoming Only (LS IN)</option>
              <option value="OUT">Outgoing Only (LS OUT)</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 w-28">Direction</th>
                <th className="py-3 px-4">Document / TDoc</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Partner SDO / Body</th>
                <th className="py-3 px-4">Subject</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLiaisons.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No liaison statements found for this period.
                  </td>
                </tr>
              ) : (
                filteredLiaisons.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((ls) => {
                  const statusNormalized = ls.status.toLowerCase();
                  let statusBadgeClass = 'bg-blue-100 text-blue-800';
                  if (statusNormalized.includes('accepted') || statusNormalized.includes('available') || statusNormalized.includes('closed') || statusNormalized.includes('answered')) {
                    statusBadgeClass = 'bg-emerald-100 text-emerald-800';
                  } else if (statusNormalized.includes('revised') || statusNormalized.includes('reserved') || statusNormalized.includes('pending')) {
                    statusBadgeClass = 'bg-amber-100 text-amber-800';
                  } else if (statusNormalized.includes('withdrawn') || statusNormalized.includes('rejected')) {
                    statusBadgeClass = 'bg-rose-100 text-rose-800';
                  }

                  return (
                    <tr key={ls.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                            ls.direction === 'IN'
                              ? 'bg-purple-100 text-purple-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {ls.direction === 'IN' ? (
                            <>
                              <ArrowDownLeft className="w-3 h-3" />
                              <span>LS IN</span>
                            </>
                          ) : (
                            <>
                              <ArrowUpRight className="w-3 h-3" />
                              <span>LS OUT</span>
                            </>
                          )}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 font-mono text-[11px]">{ls.code || ls.id}</div>
                        {ls.meetingName && (
                          <div className="text-[10px] text-slate-500">{ls.meetingName}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{ls.date}</td>
                      <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">{ls.partnerOrganization}</td>
                      <td className="py-3 px-4 text-slate-800 max-w-md">{ls.subject}</td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${statusBadgeClass}`}>
                          {ls.status}
                        </span>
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
          totalItems={filteredLiaisons.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
        />
      </div>
    </div>
  );
};
