import React, { useState, useMemo } from 'react';
import {
  COMMITTEES,
  MEETINGS,
  MEMBERS,
  CONTRIBUTIONS,
  WORK_ITEMS,
  OFFICIALS,
  LIAISONS
} from './data/mockData';
import { FilterState } from './types';
import { computeDashboardKPIs } from './utils/kpiEngine';
import { Header } from './components/Header';
import { NavigationTabs, TabKey } from './components/NavigationTabs';
import { OverviewView } from './components/views/OverviewView';
import { MeetingsView } from './components/views/MeetingsView';
import { MembersView } from './components/views/MembersView';
import { ContributionsView } from './components/views/ContributionsView';
import { WorkItemsView } from './components/views/WorkItemsView';
import { useEffect } from 'react';
import { OfficialsView } from './components/views/OfficialsView';
import { ExternalRelationsView } from './components/views/ExternalRelationsView';
import { fetchLiveDatabaseData } from './services/api';

export function App() {
  // Master data states
  const [committees, setCommittees] = useState(COMMITTEES);
  const [meetings, setMeetings] = useState(MEETINGS);
  const [members, setMembers] = useState(MEMBERS);
  const [contributions, setContributions] = useState(CONTRIBUTIONS);
  const [workItems, setWorkItems] = useState(WORK_ITEMS);
  const [officials, setOfficials] = useState(OFFICIALS);
  const [liaisons, setLiaisons] = useState(LIAISONS);

  // Live database connection state
  const [isLiveDb, setIsLiveDb] = useState<boolean>(false);
  const [isLoadingLiveDb, setIsLoadingLiveDb] = useState<boolean>(false);

  // Read initial values from URL search query params for deep-linking
  const getInitialUrlState = () => {
    if (typeof window === 'undefined') {
      return { tab: 'overview' as TabKey, filter: null };
    }
    const sp = new URLSearchParams(window.location.search);
    const validTabs: TabKey[] = [
      'overview',
      'meetings',
      'members',
      'contributions',
      'workItems',
      'officials',
      'externalRelations'
    ];
    const rawTab = sp.get('tab') as TabKey;
    const tab: TabKey = validTabs.includes(rawTab) ? rawTab : 'overview';
    const comm = sp.get('committee') || 'ALL';
    const cat = (sp.get('category') as any) || 'ALL';
    const y = parseInt(sp.get('year') || '', 10) || 2026;
    const m = sp.has('month') ? parseInt(sp.get('month') || '0', 10) : 0;
    const vm = m === 0 ? 'yearly' : 'monthly';
    return {
      tab,
      filter: {
        groupCategory: cat,
        committeeId: comm,
        year: y,
        month: m,
        viewMode: vm as 'yearly' | 'monthly'
      }
    };
  };

  const initialUrlState = useMemo(() => getInitialUrlState(), []);

  // Filter state
  const [filter, setFilter] = useState<FilterState>(
    initialUrlState.filter || {
      groupCategory: 'ALL',
      committeeId: 'ALL',
      year: 2026,
      month: 0,
      viewMode: 'yearly'
    }
  );

  // Active navigation tab
  const [activeTab, setActiveTab] = useState<TabKey>(initialUrlState.tab);

  // Attempt live connection to SQL Server (etsibase) on startup or year change
  useEffect(() => {
    let isCancelled = false;

    async function loadLiveDatabase() {
      setIsLoadingLiveDb(true);
      try {
        const liveBundle = await fetchLiveDatabaseData(filter.year);
        if (!isCancelled && liveBundle && liveBundle.connected) {
          if (liveBundle.committees && liveBundle.committees.length > 0) {
            setCommittees(liveBundle.committees);
          }
          if (liveBundle.meetings && liveBundle.meetings.length > 0) {
            setMeetings(liveBundle.meetings);
          }
          if (liveBundle.workItems && liveBundle.workItems.length > 0) {
            setWorkItems(liveBundle.workItems);
          }
          if (liveBundle.officials && liveBundle.officials.length > 0) {
            setOfficials(liveBundle.officials);
          }
          if (liveBundle.liaisons && liveBundle.liaisons.length > 0) {
            setLiaisons(liveBundle.liaisons);
          }
          if (liveBundle.contributions && liveBundle.contributions.length > 0) {
            setContributions(liveBundle.contributions);
          }
          if (liveBundle.members && liveBundle.members.length > 0) {
            setMembers(liveBundle.members);
          }
          setIsLiveDb(true);
        }
      } catch (err) {
        console.warn('Live SQL Server unreachable, keeping local dataset:', err);
      } finally {
        if (!isCancelled) setIsLoadingLiveDb(false);
      }
    }

    loadLiveDatabase();

    return () => {
      isCancelled = true;
    };
  }, [filter.year]);

  // Sync URL query params on tab or filter change
  useEffect(() => {
    const params = new URLSearchParams();
    if (activeTab !== 'overview') params.set('tab', activeTab);
    if (filter.committeeId !== 'ALL') params.set('committee', filter.committeeId);
    if (filter.groupCategory !== 'ALL') params.set('category', filter.groupCategory);
    if (filter.year !== 2026) params.set('year', filter.year.toString());
    if (filter.month !== 0) params.set('month', filter.month.toString());

    const qs = params.toString();
    const newUrl = window.location.pathname + (qs ? `?${qs}` : '');
    window.history.replaceState(null, '', newUrl);
  }, [activeTab, filter]);

  // Handle browser back/forward buttons
  useEffect(() => {
    const handlePopState = () => {
      const sp = new URLSearchParams(window.location.search);
      const validTabs: TabKey[] = [
        'overview',
        'meetings',
        'members',
        'contributions',
        'workItems',
        'officials',
        'externalRelations'
      ];
      const rawTab = sp.get('tab') as TabKey;
      setActiveTab(validTabs.includes(rawTab) ? rawTab : 'overview');
      setFilter((prev) => ({
        ...prev,
        committeeId: sp.get('committee') || 'ALL',
        groupCategory: (sp.get('category') as any) || 'ALL',
        year: parseInt(sp.get('year') || '', 10) || prev.year,
        month: sp.has('month') ? parseInt(sp.get('month') || '0', 10) : prev.month,
        viewMode: sp.get('month') === '0' || !sp.has('month') ? 'yearly' : 'monthly'
      }));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Compute all metrics dynamically based on current filter & data
  const kpis = useMemo(() => {
    return computeDashboardKPIs(
      filter,
      committees,
      meetings,
      members,
      contributions,
      workItems,
      officials,
      liaisons
    );
  }, [filter, committees, meetings, members, contributions, workItems, officials, liaisons]);

  // Handler for generating an executive report dossier
  const handleExportReport = () => {
    const committeeLabel =
      filter.committeeId === 'ALL'
        ? 'All Technical Bodies'
        : committees.find((c) => c.id === filter.committeeId)?.code || filter.committeeId;

    const periodLabel = filter.month === 0 ? `Year ${filter.year}` : `Month ${filter.month}/${filter.year}`;

    const reportSummary = {
      title: `ETSI Technical Officer Monitoring Report - ${committeeLabel}`,
      generatedAt: new Date().toISOString(),
      scope: {
        committee: committeeLabel,
        period: periodLabel,
        viewMode: filter.viewMode
      },
      kpiSummary: {
        meetings: {
          total: kpis.meetings.totalMeetings,
          plenary: kpis.meetings.plenaryCount,
          adHoc: kpis.meetings.adHocCount,
          participants: kpis.meetings.totalParticipants,
          participationRatio: `${kpis.meetings.participationRatio}%`,
          netContributionsSubmitted: kpis.meetings.contributionsSubmitted,
          contributionsAddressed: kpis.meetings.contributionsAddressed,
          addressedRatio: `${kpis.meetings.addressedRatio}%`
        },
        members: {
          totalActive: kpis.members.totalActiveMembers,
          newMembers: kpis.members.newMembersCount,
          leftMembers: kpis.members.leftMembersCount,
          top5ContributionShare: `${kpis.members.top5ContributionShare}%`,
          topContributors: kpis.members.topContributors
        },
        contributions: {
          total: kpis.contributions.totalContributions,
          approvalRate: `${kpis.contributions.approvalRate}%`,
          byStatus: kpis.contributions.byStatus,
          byType: kpis.contributions.byType
        },
        workItems: {
          activeWIs: kpis.workItems.totalActiveWIs,
          newWIs: kpis.workItems.newWIsCount,
          stoppedWIs: kpis.workItems.stoppedWIsCount,
          publications: kpis.workItems.publicationsCount,
          milestoneAverageDelayDays: `${kpis.workItems.milestoneAverageDelayDays} days`,
          wiWithoutRapporteur: kpis.workItems.wiWithoutRapporteurCount,
          overloadedRapporteursCount: kpis.workItems.overloadedRapporteurs.length
        },
        officials: {
          total: kpis.officials.totalOfficials,
          urgentCandidatureNeededCount: kpis.officials.urgentCandidatureNeededCount,
          alerts: kpis.officials.alerts.map((a) => ({
            name: a.official.name,
            role: a.official.role,
            termEnd: a.official.termEndDate,
            level: a.alertLevel,
            recommendation: a.recommendation
          }))
        },
        externalRelations: {
          totalLS: kpis.externalRelations.totalLS,
          lsIn: kpis.externalRelations.lsInCount,
          lsOut: kpis.externalRelations.lsOutCount,
          partnerDistribution: kpis.externalRelations.byPartner
        }
      }
    };

    const blob = new Blob([JSON.stringify(reportSummary, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ETSI-TOC-Report-${filter.committeeId}-${filter.year}${filter.month > 0 ? `-M${filter.month}` : ''}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#f4f6fa] flex flex-col font-sans text-[#1f2937]">
      {/* DSBI Header */}
      <Header
        committees={committees}
        filter={filter}
        onFilterChange={setFilter}
        kpis={kpis}
        onExportReport={handleExportReport}
        isLiveDb={isLiveDb}
        isLoadingLiveDb={isLoadingLiveDb}
      />

      {/* DSBI Navy Sticky Navigation Tabs */}
      <NavigationTabs activeTab={activeTab} onTabChange={setActiveTab} kpis={kpis} />

      {/* Main View Area matching DSBI .main-content max-width 1440px */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5">
        {activeTab === 'overview' && (
          <OverviewView
            kpis={kpis}
            filter={filter}
            committees={committees}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'meetings' && <MeetingsView kpis={kpis} filter={filter} />}

        {activeTab === 'members' && <MembersView kpis={kpis} filter={filter} />}

        {activeTab === 'contributions' && <ContributionsView kpis={kpis} filter={filter} />}

        {activeTab === 'workItems' && <WorkItemsView kpis={kpis} filter={filter} committees={committees} />}

        {activeTab === 'officials' && <OfficialsView kpis={kpis} filter={filter} committees={committees} />}

        {activeTab === 'externalRelations' && (
          <ExternalRelationsView kpis={kpis} filter={filter} />
        )}
      </main>

      {/* DSBI Footer */}
      <footer className="bg-white border-t border-[#dbe2ea] py-3.5 mt-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between text-xs text-[#64748b] gap-2">
          <div className="flex items-center space-x-2">
            <span className="font-bold text-[#003764]">ETSI Technical Officer Cockpit (TOC)</span>
            <span>•</span>
            <span>European Telecommunications Standards Institute</span>
          </div>
          <div className="flex items-center space-x-2 text-[11px]">
            <span>ETSI TWP Directives Compliant</span>
            <span>•</span>
            <span>Charter Aligned with DSBI</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
