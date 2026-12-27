import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  COMMITTEES,
  MEETINGS,
  MEMBERS,
  CONTRIBUTIONS,
  WORK_ITEMS,
  OFFICIALS,
  LIAISONS
} from './data/mockData';
import { FilterState, Meeting, WorkingGroup } from './types';
import { computeDashboardKPIs } from './utils/kpiEngine';
import { Header } from './components/Header';
import { NavigationTabs, TabKey } from './components/NavigationTabs';
import { FilterPanel } from './components/common/FilterPanel';
import { OverviewView } from './components/views/OverviewView';
import { MeetingsView } from './components/views/MeetingsView';
import { MembersView } from './components/views/MembersView';
import { ContributionsView } from './components/views/ContributionsView';
import { WorkItemsView } from './components/views/WorkItemsView';
import { OfficialsView } from './components/views/OfficialsView';
import { ExternalRelationsView } from './components/views/ExternalRelationsView';
import { GovernanceRiskView } from './components/views/GovernanceRiskView';
import { DeliveryRadarView } from './components/views/DeliveryRadarView';
import { TBHealth360View } from './components/views/TBHealth360View';
import { fetchLiveDatabaseData } from './services/api';
import { Download, RefreshCw, Share2, CheckCircle2 } from 'lucide-react';
import {
  clearNotificationTab,
  dismissSingleNotification,
  followTechnicalOfficerGroups,
  loadNotificationPreferences,
  markNotificationsViewed,
  NotificationChannel,
  setTechnicalOfficerProfile,
  TocNotificationPreferences,
  toggleEntityChannel,
  toggleFollowBody,
  toggleFollowMeeting,
  toggleFollowWorkingGroup,
  unfollowAllEntities
} from './utils/notificationsStorage';
import { computeTocNotifications } from './utils/notificationsEngine';

export function App() {
  // Embedded mode when hosted inside DIrectory-ServicesV2 (keeps DS Header & Nav)
  const isEmbedded = useMemo(
    () => new URLSearchParams(window.location.search).get('embedded') === '1',
    []
  );

  // Master data states
  const [committees, setCommittees] = useState(COMMITTEES);
  const [workingGroups, setWorkingGroups] = useState<WorkingGroup[]>([]);
  const [meetings, setMeetings] = useState(MEETINGS);
  const [members, setMembers] = useState(MEMBERS);
  const [contributions, setContributions] = useState(CONTRIBUTIONS);
  const [workItems, setWorkItems] = useState(WORK_ITEMS);
  const [officials, setOfficials] = useState(OFFICIALS);
  const [liaisons, setLiaisons] = useState(LIAISONS);

  // Live database connection state
  const [isLiveDb, setIsLiveDb] = useState<boolean>(false);
  const [isLoadingLiveDb, setIsLoadingLiveDb] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  // Cookie-based Notification Preferences & Subscriptions (DSBI pattern)
  const [notifPrefs, setNotifPrefs] = useState<TocNotificationPreferences>(() =>
    loadNotificationPreferences()
  );

  const followedBodyIds = useMemo(
    () => new Set(Object.keys(notifPrefs.followed.bodies)),
    [notifPrefs.followed.bodies]
  );

  const followedWgIds = useMemo(
    () => new Set(Object.keys(notifPrefs.followed.wgs)),
    [notifPrefs.followed.wgs]
  );

  const followedMeetingIds = useMemo(
    () => new Set(Object.keys(notifPrefs.followed.meetings)),
    [notifPrefs.followed.meetings]
  );

  const handleToggleFollowBody = useCallback(
    (committee: typeof COMMITTEES[number]) => {
      setNotifPrefs((prev) => {
        const { next, isNowFollowing } = toggleFollowBody(prev, committee);
        showToast(
          isNowFollowing ? `Now following: ${committee.code}` : `Unfollowed: ${committee.code}`
        );
        return next;
      });
    },
    [showToast]
  );

  const handleToggleFollowWg = useCallback(
    (wg: WorkingGroup) => {
      setNotifPrefs((prev) => {
        const { next, isNowFollowing } = toggleFollowWorkingGroup(prev, wg);
        showToast(isNowFollowing ? `Now following: ${wg.code}` : `Unfollowed: ${wg.code}`);
        return next;
      });
    },
    [showToast]
  );

  const handleToggleFollowMeeting = useCallback(
    (meeting: Meeting) => {
      const comm = committees.find((c) => c.id === meeting.committeeId);
      setNotifPrefs((prev) => {
        const { next, isNowFollowing } = toggleFollowMeeting(
          prev,
          meeting,
          comm?.leadTechnicalOfficer || 'ETSI Secretariat'
        );
        showToast(
          isNowFollowing ? `Now following: ${meeting.name}` : `Unfollowed: ${meeting.name}`
        );
        return next;
      });
    },
    [committees, showToast]
  );

  const handleSelectOfficerProfile = useCallback((officerName: string) => {
    setNotifPrefs((prev) => setTechnicalOfficerProfile(prev, officerName));
  }, []);

  const handleFollowOfficerGroups = useCallback(
    (officerName: string) => {
      setNotifPrefs((prev) => {
        const { next, addedCount } = followTechnicalOfficerGroups(prev, officerName, committees);
        showToast(
          addedCount > 0
            ? `Now following ${addedCount} group(s) assigned to ${officerName}`
            : `All bodies led by ${officerName} are already followed`
        );
        return next;
      });
    },
    [committees, showToast]
  );

  const handleToggleEntityChannel = useCallback(
    (collection: 'bodies' | 'wgs', entityId: string, channel: NotificationChannel) => {
      setNotifPrefs((prev) => toggleEntityChannel(prev, collection, entityId, channel));
    },
    []
  );

  const handleOpenNotifPanel = useCallback(() => {
    setNotifPrefs((prev) => markNotificationsViewed(prev));
  }, []);

  const handleDismissNotifItem = useCallback(
    (itemId: string) => {
      setNotifPrefs((prev) => dismissSingleNotification(prev, itemId));
      showToast('Notification dismissed');
    },
    [showToast]
  );

  const handleClearNotifTab = useCallback(
    (tab: 'meetings' | 'datachanges', visibleItemIds: string[]) => {
      setNotifPrefs((prev) => clearNotificationTab(prev, tab, visibleItemIds));
      showToast(
        tab === 'meetings' ? 'Meetings notifications cleared' : 'Governance changes cleared'
      );
    },
    [showToast]
  );

  const handleUnfollowAll = useCallback(() => {
    setNotifPrefs((prev) => unfollowAllEntities(prev));
    showToast('All subscriptions cleared');
  }, [showToast]);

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
      'externalRelations',
      'governance',
      'deliveryRisk',
      'health360'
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

  // Load live SQL Server data (etsibase)
  const loadLiveDatabase = useCallback(async (yearToLoad: number, forceRefresh = false) => {
    setIsLoadingLiveDb(true);
    try {
      const liveBundle = await fetchLiveDatabaseData(yearToLoad, forceRefresh);
      if (liveBundle && liveBundle.connected) {
        if (liveBundle.committees && liveBundle.committees.length > 0) {
          setCommittees(liveBundle.committees);
        }
        if (liveBundle.workingGroups && liveBundle.workingGroups.length > 0) {
          setWorkingGroups(liveBundle.workingGroups);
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
        if (forceRefresh) {
          showToast('Live SQL data refreshed from etsibase.');
        }
      } else if (forceRefresh) {
        showToast('Could not reach live SQL Server; keeping current dataset.');
      }
    } catch (err) {
      console.warn('Live SQL Server unreachable, keeping local dataset:', err);
      if (forceRefresh) {
        showToast('Refresh failed: SQL Server unreachable.');
      }
    } finally {
      setIsLoadingLiveDb(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadLiveDatabase(filter.year, false);
  }, [filter.year, loadLiveDatabase]);

  // DS Keyboard Shortcuts: "/" Search, "←" / "→" Pagination
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isInput) return;

      if (e.key === '/') {
        const searchEl = document.querySelector<HTMLInputElement>('[data-ds-search="true"]');
        if (searchEl) {
          e.preventDefault();
          searchEl.focus();
          searchEl.select();
        }
      } else if (e.key === 'ArrowLeft') {
        const prevBtn = document.querySelector<HTMLButtonElement>('button[title="Previous page (←)"]');
        if (prevBtn && !prevBtn.disabled) {
          e.preventDefault();
          prevBtn.click();
        }
      } else if (e.key === 'ArrowRight') {
        const nextBtn = document.querySelector<HTMLButtonElement>('button[title="Next page (→)"]');
        if (nextBtn && !nextBtn.disabled) {
          e.preventDefault();
          nextBtn.click();
        }
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  // Sync active tab with parent DS pill bar via postMessage in embedded mode
  useEffect(() => {
    if (!isEmbedded) return;
    const handleMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'toc:setTab') {
        const validTabs: TabKey[] = [
          'overview',
          'meetings',
          'members',
          'contributions',
          'workItems',
          'officials',
          'externalRelations',
          'governance',
          'deliveryRisk',
          'health360'
        ];
        if (validTabs.includes(event.data.tab)) {
          setActiveTab(event.data.tab);
        }
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [isEmbedded]);

  useEffect(() => {
    if (!isEmbedded || !window.parent || window.parent === window) return;
    window.parent.postMessage({ type: 'toc:tabChanged', tab: activeTab }, '*');
  }, [activeTab, isEmbedded]);

  // Auto-report actual content root height (NOT documentElement.scrollHeight) to prevent infinite +24px ratchet loop
  useEffect(() => {
    if (!isEmbedded || !window.parent || window.parent === window) return;
    let lastSent = 0;
    const sendHeight = () => {
      const rootEl = document.getElementById('toc-app-root');
      const h = rootEl ? Math.ceil(rootEl.getBoundingClientRect().height) : 900;
      if (h > 0 && Math.abs(h - lastSent) > 2) {
        lastSent = h;
        window.parent.postMessage({ type: 'toc:height', height: h }, '*');
      }
    };
    const raf = requestAnimationFrame(sendHeight);
    const t = setTimeout(sendHeight, 150);
    const ro = new ResizeObserver(() => sendHeight());
    const rootEl = document.getElementById('toc-app-root');
    if (rootEl) ro.observe(rootEl);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
      ro.disconnect();
    };
  }, [isEmbedded, activeTab]);

  // Sync URL query params on tab or filter change
  useEffect(() => {
    const params = new URLSearchParams();
    if (isEmbedded) params.set('embedded', '1');
    if (activeTab !== 'overview') params.set('tab', activeTab);
    if (filter.committeeId !== 'ALL') params.set('committee', filter.committeeId);
    if (filter.groupCategory !== 'ALL') params.set('category', filter.groupCategory);
    if (filter.year !== 2026) params.set('year', filter.year.toString());
    if (filter.month !== 0) params.set('month', filter.month.toString());

    const qs = params.toString();
    const newUrl = window.location.pathname + (qs ? `?${qs}` : '');
    window.history.replaceState(null, '', newUrl);
  }, [activeTab, filter, isEmbedded]);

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
        'externalRelations',
        'governance',
        'deliveryRisk',
        'health360'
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

  const selectedCommitteeObj = useMemo(
    () => committees.find((c) => c.id === filter.committeeId),
    [committees, filter.committeeId]
  );

  const computedNotifs = useMemo(
    () =>
      computeTocNotifications(
        notifPrefs,
        committees,
        workingGroups,
        meetings,
        officials,
        workItems,
        members,
        liaisons,
        filter.year
      ),
    [notifPrefs, committees, workingGroups, meetings, officials, workItems, members, liaisons, filter.year]
  );

  const handleNavigateFromNotif = useCallback((committeeId: string, tab: TabKey) => {
    setFilter((prev) => ({
      ...prev,
      groupCategory: 'ALL',
      committeeId: committeeId || 'ALL'
    }));
    setActiveTab(tab);
  }, []);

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

  const handleCopyShareLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    showToast('Direct shareable link copied to clipboard.');
    setTimeout(() => setCopiedLink(false), 2500);
  };

  return (
    <div id="toc-app-root" className={`${isEmbedded ? 'bg-[#f4f6fa]' : 'min-h-screen bg-[#f4f6fa]'} flex flex-col font-sans text-[#1f2937]`}>
      {/* DSBI Clean White Header (hidden when embedded inside DIrectory-ServicesV2) */}
      {!isEmbedded && (
        <Header
          isLoadingLiveDb={isLoadingLiveDb}
          onLogoClick={() => setActiveTab('overview')}
          onShareLink={handleCopyShareLink}
          copiedLink={copiedLink}
          committees={committees}
          workingGroups={workingGroups}
          meetings={meetings}
          selectedCommittee={selectedCommitteeObj}
          notifPrefs={notifPrefs}
          computedNotifs={computedNotifs}
          onOpenNotifPanel={handleOpenNotifPanel}
          onToggleFollowBody={handleToggleFollowBody}
          onToggleFollowWg={handleToggleFollowWg}
          onToggleFollowMeeting={handleToggleFollowMeeting}
          onSelectOfficerProfile={handleSelectOfficerProfile}
          onFollowOfficerGroups={handleFollowOfficerGroups}
          onToggleEntityChannel={handleToggleEntityChannel}
          onDismissNotifItem={handleDismissNotifItem}
          onClearNotifTab={handleClearNotifTab}
          onUnfollowAll={handleUnfollowAll}
          onNavigateFromNotif={handleNavigateFromNotif}
        />
      )}

      {/* DSBI Sticky Dark Navy Navigation Tabs (hidden when embedded inside DIrectory-ServicesV2) */}
      {!isEmbedded && (
        <NavigationTabs activeTab={activeTab} onTabChange={setActiveTab} kpis={kpis} />
      )}

      {/* Main View Area matching DSBI .main-content max-width 1440px */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5">
        {/* DS Top Action Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
          <div className="hidden sm:flex items-center gap-3 text-[0.78rem] text-[#64748b]">
            <span className="inline-flex items-center gap-1">
              <span className="ds-kbd">/</span> Search
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="ds-kbd">Esc</span> Back / Close
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="ds-kbd">←</span> <span className="ds-kbd">→</span> Navigate pages
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="ds-btn ds-btn-default"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{copiedLink ? 'Copied!' : 'Copy Link'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                handleExportReport();
                showToast('Executive JSON dossier exported.');
              }}
              className="ds-btn ds-btn-default"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Dossier</span>
            </button>
            <button
              type="button"
              onClick={() => loadLiveDatabase(filter.year, true)}
              disabled={isLoadingLiveDb}
              className="ds-btn ds-btn-default disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingLiveDb ? 'animate-spin' : ''}`} />
              <span>{isLoadingLiveDb ? 'Refreshing...' : 'Refresh'}</span>
            </button>
          </div>
        </div>

        {/* DS Unified Scope & Filter Card */}
        <FilterPanel
          committees={committees}
          officials={officials}
          filter={filter}
          onFilterChange={setFilter}
          isLiveDb={isLiveDb}
          isLoadingLiveDb={isLoadingLiveDb}
          followedIds={followedBodyIds}
          totalFollowedCount={computedNotifs.totalFollowed}
          onToggleFollow={handleToggleFollowBody}
        />

        {isLoadingLiveDb && !isLiveDb ? (
          <div className="space-y-4 animate-pulse" aria-label="Loading live data">
            <div className="h-24 rounded-[8px] bg-slate-200/80" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-28 rounded-[8px] bg-white border border-[#dbe2ea] p-4 space-y-3">
                  <div className="h-3 w-24 rounded bg-slate-200" />
                  <div className="h-7 w-20 rounded bg-slate-200" />
                  <div className="h-2.5 w-32 rounded bg-slate-100" />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 h-72 rounded-[8px] bg-white border border-[#dbe2ea]" />
              <div className="h-72 rounded-[8px] bg-white border border-[#dbe2ea]" />
            </div>
          </div>
        ) : (
        <div key={activeTab} className="app-view-enter">
          {activeTab === 'overview' && (
            <OverviewView
              kpis={kpis}
              filter={filter}
              committees={committees}
              workingGroups={workingGroups}
              onNavigateTab={setActiveTab}
              onSelectCommittee={(cId) =>
                setFilter((prev) => ({ ...prev, groupCategory: 'ALL', committeeId: cId }))
              }
              isFollowingSelected={Boolean(
                selectedCommitteeObj && followedBodyIds.has(selectedCommitteeObj.id)
              )}
              followedBodyIds={followedBodyIds}
              followedWgIds={followedWgIds}
              onToggleFollow={handleToggleFollowBody}
              onToggleFollowWg={handleToggleFollowWg}
            />
          )}

          {activeTab === 'meetings' && (
            <MeetingsView
              kpis={kpis}
              filter={filter}
              followedMeetingIds={followedMeetingIds}
              onToggleFollowMeeting={handleToggleFollowMeeting}
            />
          )}

          {activeTab === 'members' && <MembersView kpis={kpis} filter={filter} />}

          {activeTab === 'contributions' && <ContributionsView kpis={kpis} filter={filter} />}

          {activeTab === 'workItems' && (
            <WorkItemsView kpis={kpis} filter={filter} committees={committees} />
          )}

          {activeTab === 'officials' && (
            <OfficialsView kpis={kpis} filter={filter} committees={committees} />
          )}

          {activeTab === 'externalRelations' && (
            <ExternalRelationsView kpis={kpis} filter={filter} />
          )}

          {activeTab === 'governance' && (
            <GovernanceRiskView
              filter={filter}
              committees={committees}
              workingGroups={workingGroups}
              officials={officials}
              workItems={workItems}
              contributions={contributions}
              members={members}
            />
          )}

          {activeTab === 'deliveryRisk' && (
            <DeliveryRadarView
              filter={filter}
              committees={committees}
              workItems={workItems}
              contributions={contributions}
              liaisons={liaisons}
              kpis={kpis}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === 'health360' && (
            <TBHealth360View
              filter={filter}
              committees={committees}
              workingGroups={workingGroups}
              meetings={meetings}
              workItems={workItems}
              officials={officials}
              liaisons={liaisons}
              contributions={contributions}
              onNavigateTab={setActiveTab}
              onSelectCommittee={(id) =>
                setFilter((prev) => ({ ...prev, groupCategory: 'ALL', committeeId: id }))
              }
            />
          )}
        </div>
        )}
      </main>

      {/* DS Toast Container */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-2">
          <div className="ds-toast">
            <CheckCircle2 className="w-4 h-4 text-[#38bdf8] shrink-0" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* DSBI Footer */}
      {!isEmbedded && (
        <footer className="bg-white border-t border-[#dbe2ea] py-3.5 mt-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between text-xs text-[#64748b] gap-2">
          <div className="flex items-center space-x-2">
            <span className="font-bold text-[#003764]">ETSI Technical Officer Cockpit (TOC)</span>
            <span>•</span>
            <span>European Telecommunications Standards Institute</span>
          </div>
          <div className="flex items-center space-x-2 text-[11px]">
            <span>ETSI TWP Directives Compliant</span>
            <span>•</span>
            <span>Design Charter Aligned with DSBI (tnm.etsi.org/ds)</span>
          </div>
        </div>
        </footer>
      )}
    </div>
  );
}

export default App;
