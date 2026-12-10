import React, { useState, useEffect } from 'react';
import { CompleteDashboardKPIs } from '../../utils/kpiEngine';
import { FilterState, Meeting } from '../../types';
import { KpiCard } from '../common/KpiCard';
import { Pagination } from '../common/Pagination';
import {
  CalendarCheck,
  Users,
  FileCheck,
  CheckCircle,
  MapPin,
  Laptop,
  Layers,
  ArrowUpDown,
  Search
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

interface MeetingsViewProps {
  kpis: CompleteDashboardKPIs;
  filter: FilterState;
}

export const MeetingsView: React.FC<MeetingsViewProps> = ({ kpis, filter }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'PL' | 'ad_hoc'>('all');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 50;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, typeFilter, filter.committeeId, filter.groupCategory, filter.year, filter.month]);

  const { meetings } = kpis;

  // Filter meetings list
  const filteredList = meetings.meetingsList.filter((m) => {
    const matchesSearch =
      m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.committeeId.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = typeFilter === 'all' || m.plenaryType === typeFilter;
    return matchesSearch && matchesType;
  });

  // Chart data: Plenary vs Ad-hoc
  const plenaryPieData = [
    { name: 'Plenary (PL)', value: meetings.plenaryCount, color: '#003764' },
    { name: 'Ad-hoc Sessions', value: meetings.adHocCount, color: '#0284c7' }
  ];

  // Chart data: Location Format (F2F, Remote, Hybrid)
  const formatPieData = [
    { name: 'Face to Face (F2F)', value: meetings.f2fCount, color: '#16a34a' },
    { name: 'Remote (Virtual)', value: meetings.remoteCount, color: '#0066b2' },
    { name: 'Hybrid', value: meetings.hybridCount, color: '#d97706' }
  ];

  // Chart data: Body Level (WG vs TC)
  const bodyPieData = [
    { name: 'Technical Committee (TC)', value: meetings.tcCount, color: '#003764' },
    { name: 'Working Group (WG)', value: meetings.wgCount, color: '#0284c7' }
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Total Meetings"
          value={meetings.totalMeetings}
          subtitle={`${meetings.plenaryCount} Plenary • ${meetings.adHocCount} Ad-hoc`}
          icon={CalendarCheck}
          color="blue"
          badge={{
            text: `${meetings.tcCount} TC / ${meetings.wgCount} WG`,
            variant: 'info'
          }}
        />

        <KpiCard
          title="Turnout & Participants"
          value={meetings.totalParticipants}
          subtitle={`${meetings.totalDelegates} registered delegates`}
          icon={Users}
          color="green"
          badge={{
            text: `${meetings.participationRatio}% Turnout Ratio`,
            variant: meetings.participationRatio >= 75 ? 'success' : 'warning'
          }}
        />

        <KpiCard
          title="Net Contributions Submitted"
          value={meetings.contributionsSubmitted}
          subtitle={`Excluding ${meetings.contributionsRevised} revised & ${meetings.contributionsWithdrawn} withdrawn`}
          icon={FileCheck}
          color="purple"
          badge={{
            text: 'Net Valid Inputs',
            variant: 'info'
          }}
        />

        <KpiCard
          title="Contributions Addressed"
          value={meetings.contributionsAddressed}
          subtitle={`${meetings.addressedRatio}% of submitted contributions`}
          icon={CheckCircle}
          color="green"
          badge={{
            text: `${meetings.addressedRatio}% Addressed`,
            variant: meetings.addressedRatio >= 80 ? 'success' : 'warning'
          }}
        />
      </div>

      {/* Distribution Charts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Plenary vs Ad-hoc */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-1">Meeting Type Distribution</h3>
          <p className="text-xs text-slate-500 mb-4">Plenary sessions vs Ad-hoc meetings</p>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={plenaryPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={70}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {plenaryPieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Location Type (F2F vs Remote vs Hybrid) */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-1">Attendance Format</h3>
          <p className="text-xs text-slate-500 mb-4">Physical F2F, Remote virtual, or Hybrid</p>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={formatPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={70}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {formatPieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Body Type (WG vs TC) */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-1">Technical Body Scope</h3>
          <p className="text-xs text-slate-500 mb-4">Full Committee (TC) vs Working Group (WG)</p>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={bodyPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={70}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {bodyPieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Detailed Meetings Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Meetings Log & Turnout Analysis</h3>
            <p className="text-xs text-slate-500">
              Detailed tracking of participant ratios and contribution resolution
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search meeting name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 w-48"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none bg-white"
            >
              <option value="all">All Types (PL & Ad-hoc)</option>
              <option value="PL">Plenary Only</option>
              <option value="ad_hoc">Ad-hoc Only</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Meeting Name</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Format</th>
                <th className="py-3 px-4">Level</th>
                <th className="py-3 px-4 text-right">Participants / Delegates</th>
                <th className="py-3 px-4 text-center">Turnout Ratio</th>
                <th className="py-3 px-4 text-right">Net Submitted</th>
                <th className="py-3 px-4 text-right">Addressed</th>
                <th className="py-3 px-4 text-center">Addressed %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredList.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-400">
                    No meetings found matching the selected filter.
                  </td>
                </tr>
              ) : (
                filteredList.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((m) => {
                  const turnout = m.delegatesRegistered > 0
                    ? Math.round((m.participantsCount / m.delegatesRegistered) * 100)
                    : 0;
                  const addressedRate = m.contributionsSubmitted > 0
                    ? Math.round((m.contributionsAddressed / m.contributionsSubmitted) * 100)
                    : 0;

                  return (
                    <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900">{m.name}</td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{m.date}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                            m.plenaryType === 'PL'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-teal-100 text-teal-800'
                          }`}
                        >
                          {m.plenaryType === 'PL' ? 'Plenary' : 'Ad-hoc'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                            m.locationType === 'F2F'
                              ? 'bg-emerald-100 text-emerald-800'
                              : m.locationType === 'remote'
                              ? 'bg-sky-100 text-sky-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {m.locationType === 'F2F' ? 'F2F' : m.locationType === 'remote' ? 'Remote' : 'Hybrid'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-medium text-slate-700">{m.bodyType}</span>
                      </td>
                      <td className="py-3 px-4 text-right font-medium text-slate-900">
                        {m.participantsCount} / {m.delegatesRegistered}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`font-bold ${
                            turnout >= 80
                              ? 'text-emerald-700'
                              : turnout >= 65
                              ? 'text-amber-700'
                              : 'text-rose-700'
                          }`}
                        >
                          {turnout}%
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-slate-900">
                        {m.contributionsSubmitted}
                      </td>
                      <td className="py-3 px-4 text-right font-medium text-emerald-700">
                        {m.contributionsAddressed}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 font-bold text-slate-800 text-[10px]">
                          {addressedRate}%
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
          totalItems={filteredList.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
        />
      </div>
    </div>
  );
};
