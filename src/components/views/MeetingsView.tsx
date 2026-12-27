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
  Search,
  Bookmark
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LabelList
} from 'recharts';
import { fetchMeetingsByYear, MeetingsByYearPoint } from '../../services/api';

interface MeetingsViewProps {
  kpis: CompleteDashboardKPIs;
  filter: FilterState;
  followedMeetingIds?: Set<string>;
  onToggleFollowMeeting?: (meeting: Meeting) => void;
}

export const MeetingsView: React.FC<MeetingsViewProps> = ({
  kpis,
  filter,
  followedMeetingIds,
  onToggleFollowMeeting
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'PL' | 'ad_hoc'>('all');
  const [followedOnly, setFollowedOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [yearlyMeetings, setYearlyMeetings] = useState<MeetingsByYearPoint[]>([]);
  const [isLoadingYearly, setIsLoadingYearly] = useState(false);
  const pageSize = 50;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, typeFilter, followedOnly, filter.committeeId, filter.groupCategory, filter.year, filter.month]);

  useEffect(() => {
    let active = true;
    const endYear = filter.year || 2026;
    setIsLoadingYearly(true);
    fetchMeetingsByYear(endYear, 10, filter.committeeId, filter.groupCategory).then((rows) => {
      if (!active) return;
      if (rows && rows.length > 0) {
        setYearlyMeetings(rows);
      } else {
        setYearlyMeetings([
          { year: String(endYear), count: kpis.meetings.totalMeetings }
        ]);
      }
      setIsLoadingYearly(false);
    });
    return () => {
      active = false;
    };
  }, [filter.year, filter.committeeId, filter.groupCategory, kpis.meetings.totalMeetings]);

  const { meetings } = kpis;

  // Filter meetings list
  const filteredList = meetings.meetingsList.filter((m) => {
    const matchesSearch =
      m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.committeeId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (m.subgroupName && m.subgroupName.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesType = typeFilter === 'all' || m.plenaryType === typeFilter;
    const matchesFollowed = !followedOnly || Boolean(followedMeetingIds?.has(m.id));
    return matchesSearch && matchesType && matchesFollowed;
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
          subtitle={
            meetings.totalDelegates > 0
              ? `${meetings.totalDelegates} registered delegates (meetings with registration data)`
              : 'No registered delegate data recorded'
          }
          icon={Users}
          color="green"
          badge={{
            text: meetings.totalDelegates > 0 ? `${meetings.participationRatio}% Turnout Ratio` : 'Turnout N/A',
            variant:
              meetings.totalDelegates === 0
                ? 'info'
                : meetings.participationRatio >= 75
                ? 'success'
                : 'warning'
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

      {/* Meetings per Year (Last 10 Years) */}
      <div className="bg-white rounded-[8px] border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Meetings per Year</h3>
            <p className="text-xs text-slate-500">
              Annual evolution over the last 10 years ({(filter.year || 2026) - 9}–{filter.year || 2026})
            </p>
          </div>
          {isLoadingYearly && (
            <span className="text-[11px] font-medium text-slate-400">Loading 10-year history...</span>
          )}
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={yearlyMeetings} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis tick={{ fontSize: 11, fill: '#475569' }} allowDecimals={false} />
              <Tooltip
                cursor={{ fill: '#f1f5f9' }}
                formatter={(value: number) => [`${value} meetings`, 'Meetings']}
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderRadius: '8px',
                  borderColor: '#dbe2ea',
                  fontSize: '12px'
                }}
              />
              <Bar dataKey="count" name="Meetings" fill="#003764" radius={[4, 4, 0, 0]} maxBarSize={64}>
                <LabelList
                  dataKey="count"
                  position="top"
                  formatter={(v: number) => (v > 0 ? v.toLocaleString() : '')}
                  style={{ fontSize: '10px', fontWeight: 700, fill: '#003764' }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Distribution Charts with Counts & Percentages */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            title: 'Meeting Type Distribution',
            subtitle: 'Plenary sessions vs Ad-hoc meetings',
            data: plenaryPieData
          },
          {
            title: 'Attendance Format',
            subtitle: 'Physical F2F, Remote virtual, or Hybrid',
            data: formatPieData
          },
          {
            title: 'Technical Body Scope',
            subtitle: 'Full Committee (TC) vs Working Group (WG)',
            data: bodyPieData
          }
        ].map((chart) => {
          const total = chart.data.reduce((sum, item) => sum + (item.value || 0), 0);
          return (
            <div key={chart.title} className="bg-white rounded-[8px] border border-slate-200 p-5 shadow-sm flex flex-col">
              <h3 className="text-sm font-bold text-slate-900 mb-1">{chart.title}</h3>
              <p className="text-xs text-slate-500 mb-3">{chart.subtitle}</p>
              <div className="relative h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chart.data}
                      cx="50%"
                      cy="50%"
                      innerRadius={46}
                      outerRadius={70}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {chart.data.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: number, name: string) => {
                        const pct = total > 0 ? ((value / total) * 100).toFixed(1) : '0.0';
                        return [`${value.toLocaleString()} (${pct}%)`, name];
                      }}
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderRadius: '8px',
                        borderColor: '#dbe2ea',
                        fontSize: '12px'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-lg font-extrabold text-[#003764] leading-tight">
                    {total.toLocaleString()}
                  </span>
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    Total
                  </span>
                </div>
              </div>
              <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
                {chart.data.map((item) => {
                  const pct = total > 0 ? ((item.value / total) * 100).toFixed(1) : '0.0';
                  return (
                    <div key={item.name} className="flex items-center justify-between text-xs gap-2">
                      <span className="flex items-center gap-2 text-slate-600 truncate">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="truncate">{item.name}</span>
                      </span>
                      <span className="font-semibold text-slate-800 whitespace-nowrap tabular-nums">
                        {item.value.toLocaleString()}{' '}
                        <span className="text-slate-400 font-medium">({pct}%)</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Detailed Meetings Table matching DS .table-card */}
      <div className="ds-table-card">
        <div className="ds-table-header-bar">
          <div>
            <h3 className="text-[0.95rem] font-bold text-[#1f2937] flex items-center gap-2">
              <span>Meetings Log &amp; Turnout Analysis</span>
              <span className="text-[0.8rem] font-medium text-[#64748b]">
                ({filteredList.length} result{filteredList.length > 1 ? 's' : ''})
              </span>
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#94a3b8] absolute left-2.5 top-2.5" />
              <input
                type="text"
                data-ds-search="true"
                placeholder="Search meeting name (/)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="ds-input !pl-8 !py-1.5 !text-xs !w-52"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              className="ds-input !w-auto !py-1.5 !text-xs cursor-pointer"
            >
              <option value="all">All Types (PL &amp; Ad-hoc)</option>
              <option value="PL">Plenary Only</option>
              <option value="ad_hoc">Ad-hoc Only</option>
            </select>
            {followedMeetingIds && followedMeetingIds.size > 0 && (
              <button
                type="button"
                onClick={() => setFollowedOnly((prev) => !prev)}
                className={`btn-row-action !py-1.5 ${followedOnly ? 'following' : ''}`}
                title="Show only followed meetings"
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>Followed ({followedMeetingIds.size})</span>
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto max-h-[calc(100vh-280px)]">
          <table className="ds-etsi-table">
            <thead>
              <tr>
                <th>Meeting Name</th>
                <th>Date</th>
                <th>Type</th>
                <th>Format</th>
                <th>Level</th>
                <th className="text-right">
                  <span
                    className="cursor-help underline decoration-dotted decoration-slate-400 underline-offset-4"
                    title="Actual attendees (Participants) compared to total registered/invited delegates for this meeting."
                  >
                    Participants / Delegates
                  </span>
                </th>
                <th className="text-center">
                  <span
                    className="cursor-help underline decoration-dotted decoration-slate-400 underline-offset-4"
                    title="Attendance rate: (Participants ÷ Registered Delegates) × 100."
                  >
                    Turnout Ratio
                  </span>
                </th>
                <th className="text-right">
                  <span
                    className="cursor-help underline decoration-dotted decoration-slate-400 underline-offset-4"
                    title="Net number of contributions submitted for this meeting (excluding withdrawn or duplicate entries)."
                  >
                    Net Submitted
                  </span>
                </th>
                <th className="text-right">
                  <span
                    className="cursor-help underline decoration-dotted decoration-slate-400 underline-offset-4"
                    title="Number of submitted contributions treated/reviewed during this meeting (e.g. approved, noted, revised, or agreed)."
                  >
                    Addressed
                  </span>
                </th>
                <th className="text-center">
                  <span
                    className="cursor-help underline decoration-dotted decoration-slate-400 underline-offset-4"
                    title="Share of submitted contributions treated during this meeting: (Addressed ÷ Net Submitted) × 100."
                  >
                    Addressed %
                  </span>
                </th>
                {onToggleFollowMeeting && <th className="text-right">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filteredList.length === 0 ? (
                <tr>
                  <td colSpan={onToggleFollowMeeting ? 11 : 10} className="py-8 text-center text-slate-400">
                    No meetings found matching the selected filter.
                  </td>
                </tr>
              ) : (
                filteredList.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((m) => {
                  const hasRegistered = m.delegatesRegistered !== null && m.delegatesRegistered > 0;
                  const turnout = hasRegistered
                    ? Math.round((m.participantsCount / (m.delegatesRegistered as number)) * 100)
                    : null;
                  const addressedRate = m.contributionsSubmitted > 0
                    ? Math.round((m.contributionsAddressed / m.contributionsSubmitted) * 100)
                    : 0;
                  const isFollowingMtg = Boolean(followedMeetingIds?.has(m.id));

                  return (
                    <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900">
                        <div>{m.name}</div>
                        {m.subgroupName && (
                          <div className="text-[11px] font-medium text-[#64748b] mt-0.5">
                            Group: {m.subgroupName}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{m.date}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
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
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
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
                        {hasRegistered
                          ? `${m.participantsCount} / ${m.delegatesRegistered}`
                          : `${m.participantsCount} / —`}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {turnout === null ? (
                          <span
                            className="text-slate-400 font-medium cursor-help"
                            title="No invited/registered delegate count (INVITED_NUMB) recorded in DSDB for this meeting."
                          >
                            —
                          </span>
                        ) : (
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
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-slate-900">
                        {m.contributionsSubmitted}
                      </td>
                      <td className="py-3 px-4 text-right font-medium text-emerald-700">
                        {m.contributionsAddressed}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 font-bold text-slate-800 text-[11px]">
                          {addressedRate}%
                        </span>
                      </td>
                      {onToggleFollowMeeting && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleFollowMeeting(m);
                            }}
                            title={isFollowingMtg ? 'Following - Click to unfollow meeting' : 'Follow this meeting'}
                            className={`btn-row-action ${isFollowingMtg ? 'following' : ''}`}
                          >
                            <Bookmark className="w-3.5 h-3.5" />
                            <span>{isFollowingMtg ? 'Following' : 'Follow'}</span>
                          </button>
                        </td>
                      )}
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
