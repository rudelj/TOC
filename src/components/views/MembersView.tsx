import React, { useState } from 'react';
import { CompleteDashboardKPIs } from '../../utils/kpiEngine';
import { FilterState, Member } from '../../types';
import { KpiCard } from '../common/KpiCard';
import {
  Users,
  UserPlus,
  UserMinus,
  Award,
  Search,
  Building,
  Flag,
  TrendingUp,
  FileText
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';

interface MembersViewProps {
  kpis: CompleteDashboardKPIs;
  filter: FilterState;
}

export const MembersView: React.FC<MembersViewProps> = ({ kpis }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const { members } = kpis;

  const filteredContributors = members.allContributors.filter((m) =>
    m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.acronym.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Active Members"
          value={members.totalActiveMembers}
          subtitle="Registered member organizations"
          icon={Users}
          color="blue"
          badge={{
            text: 'Active Roster',
            variant: 'info'
          }}
        />

        <KpiCard
          title="New Members"
          value={`+${members.newMembersCount}`}
          subtitle="Joined during this period"
          icon={UserPlus}
          color="green"
          badge={{
            text: `${members.newMembersCount} New`,
            variant: 'success'
          }}
        />

        <KpiCard
          title="Members Who Left"
          value={members.leftMembersCount}
          subtitle="Resignations / Churn in period"
          icon={UserMinus}
          color={members.leftMembersCount > 0 ? 'red' : 'slate'}
          badge={{
            text: members.leftMembersCount > 0 ? 'Churn Alert' : 'Zero Churn',
            variant: members.leftMembersCount > 0 ? 'danger' : 'success'
          }}
        />

        <KpiCard
          title="Top 5 Contribution Dominance"
          value={`${members.top5ContributionShare}%`}
          subtitle="Share of all submitted contributions"
          icon={Award}
          color="purple"
          badge={{
            text: 'Top 5 Concentration',
            variant: members.top5ContributionShare > 70 ? 'warning' : 'info'
          }}
        />
      </div>

      {/* Top 5 Leaderboard & Member Churn Dynamics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top 5 Leaderboard */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Top 5 Contributing Member Organizations
              </h3>
              <p className="text-xs text-slate-500">
                Key industrial and institutional drivers of technical standardization
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 bg-purple-50 text-purple-700 rounded-lg border border-purple-200">
              {members.top5ContributionShare}% of committee output
            </span>
          </div>

          <div className="space-y-4">
            {members.topContributors.map((c, index) => (
              <div key={c.memberId} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium">
                  <div className="flex items-center space-x-2">
                    <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-[11px] font-bold flex items-center justify-center">
                      {index + 1}
                    </span>
                    <span className="font-bold text-slate-900">{c.name}</span>
                    <span className="text-slate-500">({c.acronym})</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-slate-900">{c.contributionsCount} contributions</span>
                    <span className="text-blue-600 font-semibold">({c.percentageOfTotal}%)</span>
                  </div>
                </div>
                {/* Visual Share Bar */}
                <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-blue-700 to-sky-500 h-2.5 rounded-full transition-all duration-700"
                    style={{ width: `${Math.min(c.percentageOfTotal * 2, 100)}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100">
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={members.topContributors} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="acronym" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="contributionsCount" name="Contributions" fill="#00457C" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Member Churn & Roster Movement */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-5 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Membership Dynamics</h3>
            <p className="text-xs text-slate-500 mb-4">New joiners and resignations in this period</p>

            {/* New Members List */}
            <div className="space-y-2 mb-4">
              <div className="flex items-center space-x-1.5 text-xs font-semibold text-emerald-700">
                <UserPlus className="w-4 h-4" />
                <span>Newly Joined ({members.newMembersCount})</span>
              </div>
              {members.newMembers.length === 0 ? (
                <p className="text-xs text-slate-400 italic">No new members joined in this period.</p>
              ) : (
                members.newMembers.map((m) => (
                  <div
                    key={m.id}
                    className="p-2 rounded-lg bg-emerald-50/60 border border-emerald-100 text-xs flex justify-between items-center"
                  >
                    <div>
                      <div className="font-bold text-emerald-950">{m.name}</div>
                      <div className="text-[10px] text-emerald-700">Joined on {m.joinedDate}</div>
                    </div>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-200 text-emerald-800">
                      {m.country}
                    </span>
                  </div>
                ))
              )}
            </div>

            {/* Leavers List */}
            <div className="space-y-2">
              <div className="flex items-center space-x-1.5 text-xs font-semibold text-rose-700">
                <UserMinus className="w-4 h-4" />
                <span>Departures / Resignations ({members.leftMembersCount})</span>
              </div>
              {members.leftMembers.length === 0 ? (
                <p className="text-xs text-slate-400 italic">No members left in this period.</p>
              ) : (
                members.leftMembers.map((m) => (
                  <div
                    key={m.id}
                    className="p-2 rounded-lg bg-rose-50/60 border border-rose-100 text-xs flex justify-between items-center"
                  >
                    <div>
                      <div className="font-bold text-rose-950">{m.name}</div>
                      <div className="text-[10px] text-rose-700">Left on {m.leftDate}</div>
                    </div>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-200 text-rose-800">
                      {m.country}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600">
            <span className="font-semibold text-slate-800">Technical Officer Note:</span> Track leavers
            closely to reassign any pending work items or rapporteur roles held by departing entities.
          </div>
        </div>
      </div>

      {/* Complete Member Contributions Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">All Contributing Members</h3>
            <p className="text-xs text-slate-500">
              Contribution count and proportion across the active committee
            </p>
          </div>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search member name or acronym..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 w-56"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 w-12 text-center">Rank</th>
                <th className="py-3 px-4">Member Organization</th>
                <th className="py-3 px-4">Acronym</th>
                <th className="py-3 px-4 text-right">Contributions Submitted</th>
                <th className="py-3 px-4 text-right">% of Total Output</th>
                <th className="py-3 px-4">Activity Indicator</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredContributors.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No contributing members found for this filter.
                  </td>
                </tr>
              ) : (
                filteredContributors.map((c, idx) => (
                  <tr key={c.memberId} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 text-center font-bold text-slate-500">{idx + 1}</td>
                    <td className="py-3 px-4 font-bold text-slate-900">{c.name}</td>
                    <td className="py-3 px-4 text-slate-600">{c.acronym}</td>
                    <td className="py-3 px-4 text-right font-bold text-blue-900">
                      {c.contributionsCount}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-slate-700">
                      {c.percentageOfTotal}%
                    </td>
                    <td className="py-3 px-4">
                      <div className="w-32 bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-blue-600 h-2 rounded-full"
                          style={{ width: `${Math.min(c.percentageOfTotal * 3, 100)}%` }}
                        ></div>
                      </div>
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
