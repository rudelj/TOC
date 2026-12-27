import React, { useMemo, useState, useEffect } from 'react';
import { CompleteDashboardKPIs } from '../../utils/kpiEngine';
import { FilterState, Committee, WorkingGroup } from '../../types';
import { KpiCard } from '../common/KpiCard';
import { FollowGroupButton } from '../common/FollowGroupButton';
import { Pagination } from '../common/Pagination';
import {
  CalendarCheck,
  FileText,
  BookmarkCheck,
  Clock,
  UserCheck,
  Share2,
  AlertTriangle,
  ArrowUpRight,
  ShieldCheck,
  Bookmark,
  Search,
  Users,
  Mail
} from 'lucide-react';
import { fetchListservActivity, fetchContributionsByYear, ListservActivityResponse, ListservTbActivity, MeetingsByYearPoint } from '../../services/api';
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  Line,
  LabelList
} from 'recharts';

interface OverviewViewProps {
  kpis: CompleteDashboardKPIs;
  filter: FilterState;
  committees: Committee[];
  workingGroups?: WorkingGroup[];
  onNavigateTab: (tab: any) => void;
  onSelectCommittee?: (committeeId: string) => void;
  isFollowingSelected?: boolean;
  followedBodyIds?: Set<string>;
  followedWgIds?: Set<string>;
  onToggleFollow?: (committee: Committee) => void;
  onToggleFollowWg?: (wg: WorkingGroup) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  kpis,
  filter,
  committees,
  workingGroups = [],
  onNavigateTab,
  onSelectCommittee,
  isFollowingSelected = false,
  followedBodyIds,
  followedWgIds,
  onToggleFollow,
  onToggleFollowWg
}) => {
  const [dirSearch, setDirSearch] = useState('');
  const [listservData, setListservData] = useState<ListservActivityResponse | null>(null);
  const [contribsByYear, setContribsByYear] = useState<MeetingsByYearPoint[] | null>(null);
  useEffect(() => {
    fetchListservActivity().then((d) => { if (d) setListservData(d); });
  }, []);
  useEffect(() => {
    fetchContributionsByYear(filter.year || 2026, 10, filter.committeeId, filter.groupCategory).then((d) => {
      if (d) setContribsByYear(d);
    });
  }, [filter.year, filter.committeeId, filter.groupCategory]);
  const [dirType, setDirType] = useState<'ALL' | 'TC' | 'ISG' | 'SDG' | 'WG' | 'OTHER' | 'FOLLOWING'>('ALL');
  const [dirPage, setDirPage] = useState(1);
  const dirPageSize = 50;

  useEffect(() => {
    setDirPage(1);
  }, [dirSearch, dirType, filter.committeeId, filter.groupCategory]);

  const selectedCommitteeObj = committees.find((c) => c.id === filter.committeeId);

  const scopedWorkingGroups = useMemo(() => {
    return workingGroups.filter((wg) => {
      if (filter.committeeId !== 'ALL') return wg.committeeId === filter.committeeId;
      if (filter.groupCategory !== 'ALL') {
        const parent = committees.find((c) => c.id === wg.committeeId);
        if (!parent) return false;
        if (filter.groupCategory === 'OTHER') return parent.type === 'SC' || parent.type === 'TB';
        return parent.type === filter.groupCategory;
      }
      return true;
    });
  }, [workingGroups, filter.committeeId, filter.groupCategory, committees]);

  const directoryItems = useMemo(() => {
    type DirRow =
      | { kind: 'body'; item: Committee; code: string; name: string; type: string; parent: string; to: string; committeeId: string; isFollowing: boolean }
      | { kind: 'wg'; item: WorkingGroup; code: string; name: string; type: string; parent: string; to: string; committeeId: string; isFollowing: boolean };

    const rows: DirRow[] = [];
    if (filter.committeeId === 'ALL') {
      committees.forEach((c) => {
        rows.push({
          kind: 'body',
          item: c,
          code: c.code,
          name: c.name,
          type: c.type,
          parent: 'ETSI Technical Body',
          to: c.leadTechnicalOfficer,
          committeeId: c.id,
          isFollowing: Boolean(followedBodyIds?.has(c.id))
        });
      });
    }
    scopedWorkingGroups.forEach((wg) => {
      rows.push({
        kind: 'wg',
        item: wg,
        code: wg.code,
        name: wg.name,
        type: wg.type || 'WG',
        parent: wg.parentCode,
        to: wg.leadTechnicalOfficer,
        committeeId: wg.committeeId,
        isFollowing: Boolean(followedWgIds?.has(wg.id))
      });
    });

    const q = dirSearch.trim().toLowerCase();
    return rows.filter((r) => {
      if (dirType === 'FOLLOWING' && !r.isFollowing) return false;
      else if (dirType === 'WG' && r.kind !== 'wg') return false;
      else if (dirType === 'TC' && !(r.kind === 'body' && r.type === 'TC')) return false;
      else if (dirType === 'ISG' && !(r.kind === 'body' && r.type === 'ISG')) return false;
      else if (dirType === 'SDG' && !(r.kind === 'body' && r.type === 'SDG')) return false;
      else if (dirType === 'OTHER' && !(r.kind === 'body' && (r.type === 'SC' || r.type === 'TB'))) return false;

      if (!q) return true;
      return (
        r.code.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q) ||
        r.to.toLowerCase().includes(q) ||
        r.parent.toLowerCase().includes(q)
      );
    });
  }, [committees, scopedWorkingGroups, filter.committeeId, dirSearch, dirType, followedBodyIds, followedWgIds]);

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

      {/* Scoped Working Groups Quick-Follow Strip when a committee is selected */}
      {selectedCommitteeObj && scopedWorkingGroups.length > 0 && onToggleFollowWg && (
        <div className="bg-white rounded-[8px] border border-[#dbe2ea] px-4 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#003764]">
            <Users className="w-4 h-4 text-[#0066b2]" />
            <span>Working Groups in {selectedCommitteeObj.code} ({scopedWorkingGroups.length}):</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 flex-1">
            {scopedWorkingGroups.map((wg) => {
              const isWgFollowing = Boolean(followedWgIds?.has(wg.id));
              return (
                <button
                  key={wg.id}
                  type="button"
                  onClick={() => onToggleFollowWg(wg)}
                  title={`${wg.name} — Click to ${isWgFollowing ? 'unfollow' : 'follow'} Working Group alerts`}
                  className={`btn-row-action ${isWgFollowing ? 'following' : ''}`}
                >
                  <Bookmark className="w-3 h-3" />
                  <span>{wg.code}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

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

      {/* Mailing List Activity Panel (LISTSERV_DB) */}
      {listservData && (() => {
        const stripKey = (s: string) => s.toUpperCase().replace(/^(TC|ISG|SC|SDG|WG|TB)\s+/i, '').trim();
        const selKey = selectedCommitteeObj ? stripKey(selectedCommitteeObj.code) : '';
        const scopedTb: ListservTbActivity | null = selKey
          ? (listservData.by_key?.[selKey] || listservData.by_key?.[selKey.split(/[\s_/()-]+/)[0]] || null)
          : null;
        const allTbs = listservData.tbs || Object.values(listservData.by_key || {});
        const topActive = [...allTbs].sort((a, b) => b.total_emails_ytd - a.total_emails_ytd).slice(0, 6);
        const watchTbs = [...allTbs].filter((t) => t.health === 'Declining' || t.health === 'Dormant')
          .sort((a, b) => (a.yoy_pct ?? -999) - (b.yoy_pct ?? -999)).slice(0, 6);
        const s = listservData.summary;
        const badgeCls = (h: string) =>
          h === 'Active'
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
            : h === 'Declining'
              ? 'bg-amber-50 text-amber-700 border-amber-200'
              : 'bg-rose-50 text-rose-700 border-rose-200';
        return (
          <div className="bg-white rounded-[8px] border border-[#dbe2ea] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#0066b2]" />
                <h3 className="text-sm font-bold text-[#003764]">
                  Mailing List Activity ({listservData.year})
                  {scopedTb ? ` — ${scopedTb.tb_key1}` : ''}
                </h3>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold border border-slate-200">
                  {listservData.mode === 'SNAPSHOT' ? `Snapshot ${listservData.snapshot_date || ''}` : 'Live LISTSERV_DB'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">Active: {s.active_tbs}</span>
                <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">Declining: {s.declining_tbs}</span>
                <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">Dormant: {s.dormant_tbs}</span>
              </div>
            </div>

            {scopedTb ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-[6px] p-3">
                  <div className="text-[11px] text-[#64748b] font-semibold uppercase">Emails ({listservData.year})</div>
                  <div className="text-xl font-extrabold text-[#003764] tabular-nums mt-0.5">{scopedTb.total_emails_ytd.toLocaleString()}</div>
                  <div className="text-[11px] text-[#64748b]">vs {scopedTb.total_emails_prev_year.toLocaleString()} in {listservData.prev_year}</div>
                </div>
                <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-[6px] p-3">
                  <div className="text-[11px] text-[#64748b] font-semibold uppercase">YoY Trend</div>
                  <div className={`text-xl font-extrabold tabular-nums mt-0.5 ${(scopedTb.yoy_pct ?? 0) < -30 ? 'text-rose-600' : (scopedTb.yoy_pct ?? 0) > 0 ? 'text-emerald-600' : 'text-slate-700'}`}>
                    {scopedTb.yoy_pct !== null ? `${scopedTb.yoy_pct > 0 ? '+' : ''}${scopedTb.yoy_pct}%` : 'new'}
                  </div>
                  <div className="mt-0.5"><span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${badgeCls(scopedTb.health)}`}>{scopedTb.health}</span></div>
                </div>
                <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-[6px] p-3">
                  <div className="text-[11px] text-[#64748b] font-semibold uppercase">Subscribers</div>
                  <div className="text-xl font-extrabold text-[#0f172a] tabular-nums mt-0.5">{scopedTb.total_subscribers.toLocaleString()}</div>
                  <div className="text-[11px] text-[#64748b]">{scopedTb.lists_count} list(s) · {scopedTb.emails_per_subscriber} msg/sub</div>
                </div>
                <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-[6px] p-3">
                  <div className="text-[11px] text-[#64748b] font-semibold uppercase">Last Post</div>
                  <div className="text-base font-extrabold text-[#0f172a] tabular-nums mt-1">{scopedTb.last_email_at ? scopedTb.last_email_at.slice(0, 10) : 'Never'}</div>
                  <div className="text-[11px] text-[#64748b]">{scopedTb.days_since_last_email !== null ? `${scopedTb.days_since_last_email} day(s) ago` : '—'}</div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
                <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-[6px] p-3 flex flex-col justify-center">
                  <div className="text-[11px] text-[#64748b] font-semibold uppercase">Total Emails Sent ({listservData.year})</div>
                  <div className="text-2xl font-extrabold text-[#003764] tabular-nums mt-1">{s.total_emails_ytd.toLocaleString()}</div>
                  <div className="text-[11px] text-[#64748b] mt-1">
                    vs {s.total_emails_prev_year.toLocaleString()} in {listservData.prev_year} ·{' '}
                    <span className={`font-bold ${(s.yoy_pct ?? 0) >= 0 ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {s.yoy_pct !== null ? `${s.yoy_pct > 0 ? '+' : ''}${s.yoy_pct}% YoY` : '—'}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#64748b] mt-1">{s.total_tbs} Technical Bodies covered</div>
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase text-[#64748b] mb-1.5">Most Active Technical Bodies</div>
                  <div className="flex flex-wrap gap-1.5">
                    {topActive.map((t) => (
                      <span key={t.tb_key1} className="inline-flex items-center gap-1 px-2 py-1 rounded-[6px] border bg-emerald-50 border-emerald-200 text-emerald-800 text-[11px] font-semibold tabular-nums">
                        <strong>{t.tb_key1}</strong> {t.total_emails_ytd.toLocaleString()}
                        <span className="opacity-75">({t.yoy_pct !== null ? `${t.yoy_pct > 0 ? '+' : ''}${t.yoy_pct}%` : 'new'})</span>
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase text-[#64748b] mb-1.5">Declining / Dormant (Churn Watch)</div>
                  <div className="flex flex-wrap gap-1.5">
                    {watchTbs.length > 0 ? watchTbs.map((t) => (
                      <span key={t.tb_key1} className={`inline-flex items-center gap-1 px-2 py-1 rounded-[6px] border text-[11px] font-semibold tabular-nums ${badgeCls(t.health)}`}>
                        <strong>{t.tb_key1}</strong> {t.health === 'Dormant' ? `Dormant${t.days_since_last_email !== null ? ` · ${t.days_since_last_email}d` : ''}` : `${t.yoy_pct}%`}
                      </span>
                    )) : <span className="text-[11px] text-[#94a3b8]">No declining or dormant TBs.</span>}
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* Contributions per Year (Last 10 Years) */}
      <div className="bg-white rounded-[8px] border border-[#dbe2ea] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-bold text-[#003764]">
              Contributions per Year (Last 10 Years — {(filter.year || 2026) - 9}–{filter.year || 2026})
            </h3>
            <p className="text-[11px] text-[#64748b]">
              Live aggregation from NGPPDB.dbo.ViewContribution (excluding 3GPP)
            </p>
          </div>
          {contribsByYear && (
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#eff6ff] text-[#003764] border border-[#bfdbfe] tabular-nums">
              10Y Total: {contribsByYear.reduce((s, p) => s + p.count, 0).toLocaleString()}
            </span>
          )}
        </div>
        {contribsByYear ? (
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={contribsByYear} margin={{ top: 22, right: 16, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} width={52} />
                <Tooltip
                  formatter={(v: number) => [v.toLocaleString(), 'Contributions']}
                  contentStyle={{ borderRadius: 6, borderColor: '#cbd5e1', fontSize: 12 }}
                />
                <Bar dataKey="count" name="Contributions" fill="#0066b2" radius={[4, 4, 0, 0]}>
                  <LabelList
                    dataKey="count"
                    position="top"
                    formatter={(v: number) => v.toLocaleString()}
                    style={{ fontSize: 11, fill: '#003764', fontWeight: 700 }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-[180px] flex items-center justify-center text-xs text-[#64748b]">
            Loading 10-year contributions trend…
          </div>
        )}
      </div>

      {/* Critical Action Alerts Banner (if any) */}
      {(kpis.officials.urgentCandidatureNeededCount > 0 ||
        kpis.workItems.wiWithoutRapporteurCount > 0 ||
        kpis.workItems.overloadedRapporteurs.length > 0) && (
        <div className="bg-amber-50 border border-amber-200 rounded-[8px] p-4 shadow-sm">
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
              <ComposedChart data={kpis.monthlyTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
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
              </ComposedChart>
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
                        className="bg-blue-600 h-2 rounded-full transition-colors duration-500"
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
                    <div className="text-[11px] text-slate-500">{c.acronym}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold text-slate-900">
                    {c.contributionsCount} contributions
                  </div>
                  <div className="text-[11px] font-medium text-blue-600">{c.percentageOfTotal}% share</div>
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
            <div className="bg-blue-50 border border-blue-200 rounded-[8px] p-3 text-center">
              <span className="text-xs font-semibold text-blue-700 uppercase">Incoming (LS IN)</span>
              <div className="text-2xl font-extrabold text-blue-900 mt-1">
                {kpis.externalRelations.lsInCount}
              </div>
            </div>
            <div className="bg-sky-50 border border-sky-200 rounded-[8px] p-3 text-center">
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

      {/* DSBI-style Technical Bodies & Working Groups Directory (Follow Subscriptions) */}
      {(onToggleFollow || onToggleFollowWg) && (
        <div className="ds-table-card">
          <div className="ds-table-header-bar">
            <div>
              <h3 className="text-[0.95rem] font-bold text-[#1f2937] flex items-center gap-2">
                <span>Technical Bodies &amp; Working Groups Directory</span>
                <span className="text-[0.8rem] font-medium text-[#64748b]">
                  ({directoryItems.length} result{directoryItems.length !== 1 ? 's' : ''})
                </span>
              </h3>
              <p className="text-[11px] text-[#64748b] mt-0.5">
                Follow any TC, ISG, SDG, or Working Group to track its meetings, WPM deliverables &amp; officials in Notification Center (cookies).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    { key: 'ALL', label: 'All' },
                    { key: 'TC', label: 'TC' },
                    { key: 'ISG', label: 'ISG' },
                    { key: 'SDG', label: 'SDG' },
                    { key: 'WG', label: `WGs (${scopedWorkingGroups.length})` },
                    { key: 'OTHER', label: 'SC & TB' },
                    { key: 'FOLLOWING', label: 'Following' }
                  ] as const
                ).map((pill) => (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => setDirType(pill.key)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                      dirType === pill.key
                        ? 'bg-[#003764] text-white border-[#003764]'
                        : 'bg-white text-[#475569] border-[#dbe2ea] hover:border-[#0066b2] hover:text-[#0066b2]'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#94a3b8] absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={dirSearch}
                  onChange={(e) => setDirSearch(e.target.value)}
                  placeholder="Search body, WG, or Lead TO..."
                  className="ds-input !pl-8 !py-1.5 !text-xs !w-52"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[520px]">
            <table className="ds-etsi-table">
              <thead>
                <tr>
                  <th>Code / Name</th>
                  <th>Type</th>
                  <th>Parent / Scope</th>
                  <th>Lead Technical Officer</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {directoryItems.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      No technical bodies or working groups matching this filter.
                    </td>
                  </tr>
                ) : (
                  directoryItems
                    .slice((dirPage - 1) * dirPageSize, dirPage * dirPageSize)
                    .map((row) => (
                      <tr
                        key={`${row.kind}-${row.item.id}`}
                        onClick={() => {
                          if (onSelectCommittee) onSelectCommittee(row.committeeId);
                        }}
                        className="cursor-pointer"
                      >
                        <td>
                          <div className="font-bold text-[#0066b2]">{row.code}</div>
                          <div className="text-xs text-[#475569]">{row.name}</div>
                        </td>
                        <td>
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                              row.kind === 'wg'
                                ? 'bg-[#eff6ff] text-[#1d4ed8] border-[#bfdbfe]'
                                : row.type === 'ISG'
                                ? 'bg-[#e0f2fe] text-[#0369a1] border-[#bae6fd]'
                                : row.type === 'SDG'
                                ? 'bg-[#dcfce7] text-[#15803d] border-[#bbf7d0]'
                                : 'bg-[#f1f5f9] text-[#003764] border-[#cbd5e1]'
                            }`}
                          >
                            {row.type}
                          </span>
                        </td>
                        <td className="text-xs text-[#64748b]">{row.parent}</td>
                        <td className="text-xs font-medium text-[#1f2937]">{row.to}</td>
                        <td className="text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (row.kind === 'body' && onToggleFollow) {
                                onToggleFollow(row.item);
                              } else if (row.kind === 'wg' && onToggleFollowWg) {
                                onToggleFollowWg(row.item);
                              }
                            }}
                            title={row.isFollowing ? `Following - Click to unfollow ${row.code}` : `Follow ${row.code}`}
                            className={`btn-row-action ${row.isFollowing ? 'following' : ''}`}
                          >
                            <Bookmark className="w-3.5 h-3.5" />
                            <span>{row.isFollowing ? 'Following' : 'Follow'}</span>
                          </button>
                        </td>
                      </tr>
                    ))
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={dirPage}
            totalItems={directoryItems.length}
            pageSize={dirPageSize}
            onPageChange={setDirPage}
          />
        </div>
      )}
    </div>
  );
};
