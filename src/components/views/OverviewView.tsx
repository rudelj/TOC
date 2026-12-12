import React from 'react';
import { CompleteDashboardKPIs } from '../../utils/kpiEngine';
import { FilterState, Committee } from '../../types';
import { KpiCard } from '../common/KpiCard';
import { FollowGroupButton } from '../common/FollowGroupButton';
import {
  CalendarCheck,
  FileText,
  BookmarkCheck,
  Clock,
  UserCheck,
  Share2,
  AlertTriangle,
  ArrowUpRight,
  TrendingUp,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  LineChart,
  Line
} from 'recharts';

interface OverviewViewProps {
  kpis: CompleteDashboardKPIs;
  filter: FilterState;
  committees: Committee[];
  onNavigateTab: (tab: any) => void;
  isFollowingSelected?: boolean;
  onToggleFollow?: (committee: Committee) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  kpis,
  filter,
  committees,
  onNavigateTab,
  isFollowingSelected = false,
  onToggleFollow
}) => {
  const selectedCommitteeObj = committees.find((c) => c.id === filter.committeeId);
  const committeeTitle = selectedCommitteeObj
    ? `${selectedCommitteeObj.code} (${selectedCommitteeObj.type}) - ${selectedCommitteeObj.name}`
    : filter.groupCategory === 'TC'
    ? 'All Technical Committees (19 TCs Consolidated)'
    : filter.groupCategory === 'ISG'
    ? 'All Industry Specification Groups (15 ISGs Consolidated)'
    : filter.groupCategory === 'SDG'
    ? 'All Software Development Groups (4 SDGs Consolidated)'
    : filter.groupCategory === 'OTHER'
    ? 'All Special Committees & Other TBs (5 Bodies Consolidated)'
    : `All Technical Bodies (${committees.length} Committees: TC / ISG / SDG / TB)`;

  const periodLabel = filter.month === 0
    ? `Year ${filter.year} (Full Year)`
    : `${new Date(filter.year, filter.month - 1).toLocaleString('default', { month: 'long' })} ${filter.year}`;

  return (
    <div className="space-y-6">
      {/* Executive Hero Banner matching tnm.etsi.org/ds */}
      <div className="bg-gradient-to-br from-[#0f172a] via-[#003764] to-[#005a9c] text-white rounded-[8px] p-5 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.06),0_2px_4px_-1px_rgba(0,0,0,0.03)] border border-[#1e293b]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-[#38bdf8] text-[0.72rem] font-bold uppercase tracking-[0.06em]">
              <span className="w-2 h-2 rounded-full bg-[#38bdf8] inline-block" />
              <span>Technical Body Cockpit</span>
              <span>•</span>
              <span>{periodLabel}</span>
            </div>
            <h2 className="text-[1.35rem] font-bold mt-1 tracking-tight text-white">{committeeTitle}</h2>
            {selectedCommitteeObj ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#cbd5e1] mt-2">
                <span>{selectedCommitteeObj.description}</span>
                <span className="hidden sm:inline text-white/30">•</span>
                <span className="inline-flex items-center space-x-1.5 bg-white/12 backdrop-blur-xs px-2.5 py-0.5 rounded-full text-white font-medium border border-white/20">
                  <UserCheck className="w-3.5 h-3.5 text-[#38bdf8]" />
                  <span>Lead Technical Officer: <strong className="text-white font-bold">{selectedCommitteeObj.leadTechnicalOfficer}</strong></span>
                </span>
                {onToggleFollow && (
                  <FollowGroupButton
                    variant="dark"
                    isFollowing={isFollowingSelected}
                    onClick={() => onToggleFollow(selectedCommitteeObj)}
                    label={`Follow ${selectedCommitteeObj.code}`}
                    followingLabel={`Following ${selectedCommitteeObj.code}`}
                  />
                )}
              </div>
            ) : (
              <p className="text-xs text-[#cbd5e1] mt-1 max-w-3xl">
                Consolidated governance overview of all active ETSI Technical Bodies and Working Groups supervised by the ETSI Secretariat.
              </p>
            )}
          </div>
          <div
            onClick={() => onNavigateTab('workItems')}
            className="flex items-center space-x-3 bg-white/10 hover:bg-white/15 transition-colors backdrop-blur-sm px-4 py-2.5 rounded-[8px] border border-white/15 cursor-pointer shrink-0"
          >
            <ShieldCheck className="w-5 h-5 text-[#38bdf8]" />
            <div className="text-right">
              <div className="text-[11px] text-[#cbd5e1] font-medium">Active Deliverables</div>
              <div className="text-base font-bold text-white">
                {kpis.workItems.totalActiveWIs} In Pipeline →
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Grid (clickable cards matching DS .stat-card) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <KpiCard
          title="Meetings"
          value={kpis.meetings.totalMeetings}
          subtitle={`${kpis.meetings.totalParticipants} attendees (${kpis.meetings.participationRatio}% turnout)`}
          icon={CalendarCheck}
          color="blue"
          onClick={() => onNavigateTab('meetings')}
          badge={{
            text: `${kpis.meetings.plenaryCount} PL / ${kpis.meetings.adHocCount} Ad-hoc`,
            variant: 'info'
          }}
        />

        <KpiCard
          title="Contributions"
          value={kpis.contributions.totalContributions}
          subtitle={`${kpis.contributions.approvalRate}% approved rate`}
          icon={FileText}
          color="green"
          onClick={() => onNavigateTab('contributions')}
          badge={{
            text: `${kpis.meetings.contributionsSubmitted} Net Submitted`,
            variant: 'success'
          }}
        />

        <KpiCard
          title="Active Work Items"
          value={kpis.workItems.totalActiveWIs}
          subtitle={`${kpis.workItems.newWIsCount} new, ${kpis.workItems.publicationsCount} published`}
          icon={BookmarkCheck}
          color="purple"
          onClick={() => onNavigateTab('workItems')}
          badge={{
            text: `${kpis.workItems.stoppedWIsCount} stopped`,
            variant: kpis.workItems.stoppedWIsCount > 0 ? 'warning' : 'info'
          }}
        />

        <KpiCard
          title="Avg Milestone Delay"
          value={`${kpis.workItems.milestoneAverageDelayDays} days`}
          subtitle="Target vs achieved date"
          icon={Clock}
          color={kpis.workItems.milestoneAverageDelayDays > 20 ? 'red' : 'amber'}
          onClick={() => onNavigateTab('workItems')}
          badge={{
            text: kpis.workItems.milestoneAverageDelayDays > 20 ? 'High Delay' : 'On Track',
            variant: kpis.workItems.milestoneAverageDelayDays > 20 ? 'danger' : 'warning'
          }}
        />

        <KpiCard
          title="Officials & Mandates"
          value={kpis.officials.totalOfficials}
          subtitle={`${kpis.officials.urgentCandidatureNeededCount} mandate alerts`}
          icon={UserCheck}
          color={kpis.officials.urgentCandidatureNeededCount > 0 ? 'red' : 'blue'}
          onClick={() => onNavigateTab('officials')}
          badge={
            kpis.officials.urgentCandidatureNeededCount > 0
              ? { text: 'Call to Launch', variant: 'danger' }
              : { text: 'Up to Date', variant: 'success' }
          }
        />

        <KpiCard
          title="External Relations"
          value={kpis.externalRelations.totalLS}
          subtitle={`${kpis.externalRelations.lsInCount} IN / ${kpis.externalRelations.lsOutCount} OUT`}
          icon={Share2}
          color="slate"
          onClick={() => onNavigateTab('externalRelations')}
          badge={{
            text: 'Liaison Statements',
            variant: 'info'
          }}
        />
      </div>

      {/* Critical Action Alerts Banner (if any) */}
      {(kpis.officials.urgentCandidatureNeededCount > 0 ||
        kpis.workItems.wiWithoutRapporteurCount > 0 ||
        kpis.workItems.overloadedRapporteurs.length > 0) && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-start space-x-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="space-y-1.5 flex-1">
              <h4 className="text-sm font-bold text-amber-900">
                Action Items Requiring Technical Officer Follow-up
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-amber-800">
                {kpis.workItems.wiWithoutRapporteurCount > 0 && (
                  <div
                    onClick={() => onNavigateTab('workItems')}
                    className="bg-white/80 p-2.5 rounded-lg border border-amber-200 cursor-pointer hover:bg-white transition-colors"
                  >
                    <span className="font-semibold text-rose-700">
                      {kpis.workItems.wiWithoutRapporteurCount} WI without Rapporteur
                    </span>
                    <p className="mt-0.5 text-slate-600">
                      Risk of standstill. Designate rapporteur at next session.
                    </p>
                  </div>
                )}

                {kpis.officials.urgentCandidatureNeededCount > 0 && (
                  <div
                    onClick={() => onNavigateTab('officials')}
                    className="bg-white/80 p-2.5 rounded-lg border border-amber-200 cursor-pointer hover:bg-white transition-colors"
                  >
                    <span className="font-semibold text-rose-700">
                      {kpis.officials.urgentCandidatureNeededCount} Official Mandate(s) Expiring
                    </span>
                    <p className="mt-0.5 text-slate-600">
                      Launch Call for Candidatures to avoid leadership void.
                    </p>
                  </div>
                )}

                {kpis.workItems.overloadedRapporteurs.length > 0 && (
                  <div
                    onClick={() => onNavigateTab('workItems')}
                    className="bg-white/80 p-2.5 rounded-lg border border-amber-200 cursor-pointer hover:bg-white transition-colors"
                  >
                    <span className="font-semibold text-amber-800">
                      {kpis.workItems.overloadedRapporteurs.length} Overloaded Rapporteur(s)
                    </span>
                    <p className="mt-0.5 text-slate-600">
                      Rapporteurs leading 2+ active deliverables simultaneously.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Charts: Yearly / Monthly Activity Evolution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Evolution Chart across the 12 months */}
        <div className="lg:col-span-2 bg-white rounded-[8px] border border-[#dbe2ea] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-[0.96rem] font-bold text-[#1f2937]">
                Activity Trends & Volume ({filter.year})
              </h3>
              <p className="text-xs text-[#64748b]">
                Monthly distribution of meetings, contributions, and participants
              </p>
            </div>
            <div className="flex items-center space-x-2 text-xs">
              <span className="flex items-center space-x-1">
                <span className="w-2.5 h-2.5 bg-[#003764] rounded-sm"></span>
                <span>Contributions</span>
              </span>
              <span className="flex items-center space-x-1">
                <span className="w-2.5 h-2.5 bg-[#16a34a] rounded-sm"></span>
                <span>Participants</span>
              </span>
              <span className="flex items-center space-x-1">
                <span className="w-2.5 h-2.5 bg-[#009fe3] rounded-sm"></span>
                <span>Meetings</span>
              </span>
            </div>
          </div>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={kpis.monthlyTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="monthLabel" tick={{ fontSize: 11 }} />
                <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderRadius: '8px',
                    borderColor: '#dbe2ea',
                    fontSize: '12px'
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar yAxisId="left" dataKey="contributions" name="Contributions" fill="#003764" radius={[3, 3, 0, 0]} />
                <Bar yAxisId="left" dataKey="meetingsCount" name="Meetings" fill="#009fe3" radius={[3, 3, 0, 0]} />
                <Line yAxisId="right" type="monotone" dataKey="participants" name="Participants" stroke="#16a34a" strokeWidth={2} dot={{ r: 3 }} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Deliverables & Publications Distribution */}
        <div className="bg-white rounded-[8px] border border-[#dbe2ea] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Active Deliverable Breakdown</h3>
            <p className="text-xs text-slate-500 mb-4">Distribution by ETSI document standard type</p>

            <div className="space-y-3">
              {Object.entries(kpis.workItems.activeWIsByType).map(([type, count]) => {
                const total = kpis.workItems.totalActiveWIs;
                const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
                return (
                  <div key={type} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-slate-700 font-semibold">{type} (ETSI {type})</span>
                      <span className="text-slate-500">
                        {count} WI ({percentage}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs text-slate-600 mb-2">
              <span className="font-semibold text-slate-800">Publications in period:</span>
              <span className="font-bold text-blue-700 text-sm">
                {kpis.workItems.publicationsCount} Publications
              </span>
            </div>
            <button
              onClick={() => onNavigateTab('workItems')}
              className="w-full text-center text-xs text-blue-600 hover:text-blue-800 font-medium py-1.5 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors flex items-center justify-center space-x-1"
            >
              <span>View all work items and milestones</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Highlights: Top Contributors & External Relations Flow */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Top 5 Contributors Card */}
        <div className="bg-white rounded-[8px] border border-[#dbe2ea] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Top 5 Member Contributors</h3>
              <p className="text-xs text-slate-500">
                Represents {kpis.members.top5ContributionShare}% of all submitted contributions
              </p>
            </div>
            <button
              onClick={() => onNavigateTab('members')}
              className="text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center space-x-1"
            >
              <span>Full Roster</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {kpis.members.topContributors.map((c, idx) => (
              <div
                key={c.memberId}
                className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 hover:bg-slate-100/80 transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-800 font-bold text-xs flex items-center justify-center">
                    {idx + 1}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">{c.name}</div>
                    <div className="text-[10px] text-slate-500">{c.acronym}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold text-slate-900">
                    {c.contributionsCount} contributions
                  </div>
                  <div className="text-[10px] font-medium text-blue-600">{c.percentageOfTotal}% share</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* External Relations: Liaison Flow */}
        <div className="bg-white rounded-[8px] border border-[#dbe2ea] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Liaison Statements (LS) Exchange</h3>
              <p className="text-xs text-slate-500">
                Collaboration with external bodies (3GPP, ITU-T, IEEE, CEN/CENELEC)
              </p>
            </div>
            <button
              onClick={() => onNavigateTab('externalRelations')}
              className="text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center space-x-1"
            >
              <span>Details</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-center">
              <span className="text-xs font-semibold text-blue-700 uppercase">Incoming (LS IN)</span>
              <div className="text-2xl font-extrabold text-blue-900 mt-1">
                {kpis.externalRelations.lsInCount}
              </div>
            </div>
            <div className="bg-sky-50 border border-sky-200 rounded-xl p-3 text-center">
              <span className="text-xs font-semibold text-sky-700 uppercase">Outgoing (LS OUT)</span>
              <div className="text-2xl font-extrabold text-sky-900 mt-1">
                {kpis.externalRelations.lsOutCount}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-700 mb-1">Top Liaison Partners:</div>
            {Object.entries(kpis.externalRelations.byPartner).slice(0, 4).map(([partner, counts]) => (
              <div
                key={partner}
                className="flex items-center justify-between text-xs py-1.5 px-2 bg-slate-50 rounded-lg"
              >
                <span className="font-medium text-slate-800">{partner}</span>
                <span className="text-slate-600">
                  <span className="text-blue-700 font-semibold">{counts.in} IN</span> /{' '}
                  <span className="text-sky-700 font-semibold">{counts.out} OUT</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
