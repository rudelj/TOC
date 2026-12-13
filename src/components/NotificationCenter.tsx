import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Bell,
  X,
  Calendar,
  RefreshCw,
  Star,
  Check,
  CheckCircle2,
  Share2,
  Bookmark,
  BookOpen,
  Users,
  UserCheck,
  History,
  Plus,
  Search,
  Building2
} from 'lucide-react';
import { Committee, Meeting, WorkingGroup } from '../types';
import { TabKey } from './NavigationTabs';
import {
  NotificationChannel,
  TocNotificationPreferences
} from '../utils/notificationsStorage';
import {
  BadgeVariant,
  ComputedNotificationsResult,
  EntityFilterType,
  formatRelativeDays,
  NotifTabKey,
  TocNotificationItem
} from '../utils/notificationsEngine';

interface NotificationCenterProps {
  prefs: TocNotificationPreferences;
  computed: ComputedNotificationsResult;
  committees: Committee[];
  workingGroups: WorkingGroup[];
  meetings: Meeting[];
  selectedCommittee?: Committee;
  onOpenPanel: () => void;
  onToggleFollowBody: (committee: Committee) => void;
  onToggleFollowWg: (wg: WorkingGroup) => void;
  onToggleFollowMeeting: (meeting: Meeting) => void;
  onSelectOfficerProfile: (officerName: string) => void;
  onFollowOfficerGroups: (officerName: string) => void;
  onToggleEntityChannel: (collection: 'bodies' | 'wgs', entityId: string, channel: NotificationChannel) => void;
  onDismissItem: (itemId: string) => void;
  onClearTab: (tab: 'meetings' | 'datachanges', visibleItemIds: string[]) => void;
  onUnfollowAll: () => void;
  onNavigateFromNotif: (committeeId: string, tab: TabKey) => void;
}

const CHANNEL_LABELS: { key: NotificationChannel; label: string; title: string }[] = [
  { key: 'meetings', label: 'Meetings', title: 'Track Plenary & Ad-hoc meetings' },
  { key: 'governance', label: 'Mandates', title: 'Track expiring official mandates' },
  { key: 'wpm', label: 'WPM', title: 'Track missing rapporteurs & late work items' },
  { key: 'activity', label: 'Members & LS', title: 'Track member churn & external liaisons' }
];

function getBadgeStyle(variant: BadgeVariant): string {
  switch (variant) {
    case 'meeting':
    case 'followed_meeting':
      return 'bg-[#e0e7ff] text-[#3730a3] border-[#c7d2fe]';
    case 'wg_meeting':
    case 'meeting_activity':
      return 'bg-[#eff6ff] text-[#1d4ed8] border-[#bfdbfe]';
    case 'liaison_in':
      return 'bg-[#dcfce7] text-[#15803d] border-[#bbf7d0]';
    case 'liaison_out':
      return 'bg-[#e0f2fe] text-[#0369a1] border-[#bae6fd]';
    case 'expired':
    case 'wpm_late':
    case 'member_left':
      return 'bg-[#fee2e2] text-[#b91c1c] border-[#fca5a5]';
    case 'critical':
      return 'bg-[#ffedd5] text-[#c2410c] border-[#fed7aa]';
    case 'warning':
    case 'wpm_norap':
      return 'bg-[#fef3c7] text-[#92400e] border-[#fde68a]';
    case 'member_join':
      return 'bg-[#dcfce7] text-[#15803d] border-[#bbf7d0]';
    case 'subscribed':
      return 'bg-[#ccfbf1] text-[#0f766e] border-[#99f6e4]';
    default:
      return 'bg-[#f1f5f9] text-[#475569] border-[#dbe2ea]';
  }
}

function getItemIconBox(item: TocNotificationItem): { bg: string; icon: React.ReactNode } {
  if (item.tab === 'meetings') {
    if (item.badgeVariant === 'liaison_in' || item.badgeVariant === 'liaison_out') {
      return { bg: 'bg-[#e0f2fe] text-[#0369a1]', icon: <Share2 className="w-3.5 h-3.5" /> };
    }
    if (item.entityType === 'wg') {
      return { bg: 'bg-[#eff6ff] text-[#2563eb]', icon: <Users className="w-3.5 h-3.5" /> };
    }
    return { bg: 'bg-[#e0e7ff] text-[#3730a3]', icon: <Calendar className="w-3.5 h-3.5" /> };
  }
  if (item.badgeVariant === 'subscribed') {
    return { bg: 'bg-[#ccfbf1] text-[#0f766e]', icon: <Bookmark className="w-3.5 h-3.5 fill-current" /> };
  }
  if (item.entityType === 'meeting') {
    return { bg: 'bg-[#e0e7ff] text-[#3730a3]', icon: <Calendar className="w-3.5 h-3.5" /> };
  }
  if (item.badgeVariant === 'expired' || item.badgeVariant === 'critical' || item.badgeVariant === 'warning') {
    return {
      bg: item.badgeVariant === 'expired' ? 'bg-[#fee2e2] text-[#dc2626]' : 'bg-[#ffedd5] text-[#c2410c]',
      icon: <UserCheck className="w-3.5 h-3.5" />
    };
  }
  if (item.badgeVariant === 'wpm_norap' || item.badgeVariant === 'wpm_late') {
    return { bg: 'bg-[#fef3c7] text-[#b45309]', icon: <BookOpen className="w-3.5 h-3.5" /> };
  }
  if (item.entityType === 'wg') {
    return { bg: 'bg-[#eff6ff] text-[#2563eb]', icon: <Users className="w-3.5 h-3.5" /> };
  }
  return { bg: 'bg-[#f0fdf4] text-[#16a34a]', icon: <Building2 className="w-3.5 h-3.5" /> };
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  prefs,
  computed,
  committees,
  workingGroups,
  meetings,
  selectedCommittee,
  onOpenPanel,
  onToggleFollowBody,
  onToggleFollowWg,
  onToggleFollowMeeting,
  onSelectOfficerProfile,
  onFollowOfficerGroups,
  onToggleEntityChannel,
  onDismissItem,
  onClearTab,
  onUnfollowAll,
  onNavigateFromNotif
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const [activeNotifTab, setActiveNotifTab] = useState<NotifTabKey>('meetings');
  const [entityFilter, setEntityFilter] = useState<EntityFilterType>('all');
  const [historyMode, setHistoryMode] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const [browseScope, setBrowseScope] = useState<'none' | 'bodies' | 'wgs' | 'meetings'>('none');
  const panelRef = useRef<HTMLDivElement>(null);

  // Technical Officers list from committees
  const technicalOfficers = useMemo(() => {
    const counts: Record<string, number> = {};
    committees.forEach((c) => {
      const to = (c.leadTechnicalOfficer || '').trim();
      if (!to || to === 'ETSI Secretariat') return;
      counts[to] = (counts[to] || 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count }));
  }, [committees]);

  const selectedOfficerStats = useMemo(() => {
    if (!prefs.technicalOfficer) return { total: 0, followed: 0 };
    const assigned = committees.filter((c) => c.leadTechnicalOfficer === prefs.technicalOfficer);
    const followed = assigned.filter((c) => Boolean(prefs.followed.bodies[c.id])).length;
    return { total: assigned.length, followed };
  }, [prefs.technicalOfficer, prefs.followed.bodies, committees]);

  // Unified quick-add catalog across Bodies (TC/ISG/SDG), Working Groups, and Meetings
  const quickCatalog = useMemo(() => {
    const q = quickSearch.trim().toLowerCase();
    if (!q && browseScope === 'none') return { bodies: [], wgs: [], meetings: [] };

    const showBodies = browseScope === 'bodies' || (browseScope === 'none' && Boolean(q));
    const showWgs = browseScope === 'wgs' || (browseScope === 'none' && Boolean(q));
    const showMtgs = browseScope === 'meetings' || (browseScope === 'none' && Boolean(q));

    const matchedBodies = showBodies
      ? committees
          .filter(
            (c) =>
              !q ||
              c.code.toLowerCase().includes(q) ||
              c.name.toLowerCase().includes(q) ||
              c.leadTechnicalOfficer.toLowerCase().includes(q)
          )
          .slice(0, 30)
      : [];

    const matchedWgs = showWgs
      ? workingGroups
          .filter(
            (w) =>
              !q ||
              w.code.toLowerCase().includes(q) ||
              w.name.toLowerCase().includes(q) ||
              w.parentCode.toLowerCase().includes(q)
          )
          .slice(0, 30)
      : [];

    const matchedMtgs = showMtgs
      ? meetings
          .filter(
            (m) =>
              !q ||
              m.name.toLowerCase().includes(q) ||
              m.date.includes(q) ||
              (m.subgroupName && m.subgroupName.toLowerCase().includes(q))
          )
          .slice(0, 30)
      : [];

    return { bodies: matchedBodies, wgs: matchedWgs, meetings: matchedMtgs };
  }, [quickSearch, browseScope, committees, workingGroups, meetings]);

  // Outside click & Esc close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleToggleBell = () => {
    setNotifOpen((prev) => {
      const nextOpen = !prev;
      if (nextOpen) {
        onOpenPanel();
        setHistoryMode(false);
      }
      return nextOpen;
    });
  };

  const handleTabSwitch = (tab: NotifTabKey) => {
    setActiveNotifTab(tab);
    setHistoryMode(false);
  };

  const rawActiveItems =
    activeNotifTab === 'meetings' ? computed.activeMeetings : computed.activeDataChanges;
  const rawClearedItems =
    activeNotifTab === 'meetings' ? computed.clearedMeetings : computed.clearedDataChanges;
  const sourceList = historyMode ? rawClearedItems : rawActiveItems;

  const filteredItems = useMemo(() => {
    if (activeNotifTab === 'subscriptions') return [];
    if (entityFilter === 'all') return sourceList;
    return sourceList.filter((i) => i.entityType === entityFilter);
  }, [activeNotifTab, sourceList, entityFilter]);

  return (
    <div className="relative" ref={panelRef}>
      {/* DSBI Circular Bell Button */}
      <button
        type="button"
        id="notif-bell-btn"
        onClick={handleToggleBell}
        title="Notification Center & Subscriptions (Cookies)"
        className="relative bg-[#f1f5f9] hover:bg-[#e2e8f0] border border-[#dbe2ea] w-[36px] h-[36px] rounded-full flex items-center justify-center cursor-pointer text-[#475569] hover:text-[#003764] transition-colors"
      >
        <Bell className="w-[17px] h-[17px]" />
        {computed.unreadCount > 0 && !notifOpen && (
          <span className="absolute -top-[3px] -right-[3px] bg-[#ef4444] text-white text-[0.65rem] font-bold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center border-2 border-white">
            {computed.unreadCount > 99 ? '99+' : computed.unreadCount}
          </span>
        )}
      </button>

      {/* DSBI Notification Panel Popover */}
      {notifOpen && (
        <div
          id="notif-panel"
          className="fixed sm:absolute top-[56px] sm:top-[44px] right-2 sm:right-0 w-[calc(100vw-16px)] sm:w-[495px] bg-white border border-[#dbe2ea] rounded-[8px] shadow-[0_16px_36px_-4px_rgba(15,23,42,0.16),0_6px_16px_-4px_rgba(15,23,42,0.08)] z-[1000] overflow-hidden"
        >
          {/* DSBI Light Panel Header */}
          <div className="px-4 py-3 bg-[#f8fafc] border-b border-[#dbe2ea] flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-[0.92rem] text-[#0f172a]">
              <Bell className="w-4 h-4 text-[#003764]" />
              <span>Notification Center</span>
            </div>
            <div className="flex items-center gap-3">
              {activeNotifTab !== 'subscriptions' && rawActiveItems.length > 0 && !historyMode && (
                <button
                  type="button"
                  onClick={() => {
                    onClearTab(
                      activeNotifTab,
                      rawActiveItems.map((i) => i.id)
                    );
                  }}
                  className="text-[0.75rem] font-semibold text-[#0066b2] hover:underline cursor-pointer"
                >
                  {activeNotifTab === 'meetings' ? 'Clear meetings' : 'Clear governance changes'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="text-[#64748b] hover:text-[#0f172a] p-0.5 rounded cursor-pointer"
                title="Close panel (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* DSBI 3-Tab Strip */}
          <div className="flex gap-1 px-2 pt-1.5 bg-[#f1f5f9] border-b border-[#dbe2ea] text-[0.76rem] font-semibold">
            <button
              type="button"
              onClick={() => handleTabSwitch('meetings')}
              className={`flex-1 py-2 px-2 flex items-center justify-center gap-1.5 rounded-t-[6px] transition-colors cursor-pointer ${
                activeNotifTab === 'meetings'
                  ? 'bg-white text-[#003764] border border-[#dbe2ea] border-b-white -mb-[1px]'
                  : 'text-[#64748b] hover:text-[#1f2937] border border-transparent'
              }`}
            >
              <Calendar className="w-3.5 h-3.5 text-[#4338ca]" />
              <span>Meetings</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#e0e7ff] text-[#3730a3]">
                {computed.activeMeetings.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleTabSwitch('datachanges')}
              className={`flex-1 py-2 px-2 flex items-center justify-center gap-1.5 rounded-t-[6px] transition-colors cursor-pointer ${
                activeNotifTab === 'datachanges'
                  ? 'bg-white text-[#003764] border border-[#dbe2ea] border-b-white -mb-[1px]'
                  : 'text-[#64748b] hover:text-[#1f2937] border border-transparent'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#d97706]" />
              <span>Changes &amp; WPM</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#fef3c7] text-[#92400e]">
                {computed.activeDataChanges.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleTabSwitch('subscriptions')}
              className={`flex-1 py-2 px-2 flex items-center justify-center gap-1.5 rounded-t-[6px] transition-colors cursor-pointer ${
                activeNotifTab === 'subscriptions'
                  ? 'bg-white text-[#003764] border border-[#dbe2ea] border-b-white -mb-[1px]'
                  : 'text-[#64748b] hover:text-[#1f2937] border border-transparent'
              }`}
            >
              <Star className="w-3.5 h-3.5 text-[#eab308] fill-[#eab308]" />
              <span>Following</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#dbeafe] text-[#1d4ed8]">
                {computed.totalFollowed}
              </span>
            </button>
          </div>

          {/* DSBI Entity Type Filter Bar (All | TC/ISG/SDG | Working Groups | Meetings) */}
          {activeNotifTab !== 'subscriptions' && (
            <div className="px-3.5 py-2 bg-[#f8fafc] border-b border-[#e2e8f0] flex items-center gap-1.5 flex-wrap">
              <span className="text-[0.68rem] font-bold uppercase tracking-wider text-[#94a3b8] mr-0.5">
                FILTER:
              </span>
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'body', label: 'TC / ISG / SDG' },
                  { key: 'wg', label: 'Working Groups' },
                  { key: 'meeting', label: 'Meetings' }
                ] as { key: EntityFilterType; label: string }[]
              ).map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setEntityFilter(pill.key)}
                  className={`px-2.5 py-0.5 rounded-full text-[0.71rem] font-semibold border transition-colors cursor-pointer ${
                    entityFilter === pill.key
                      ? 'bg-[#091e3a] text-white border-[#091e3a]'
                      : 'bg-white text-[#475569] border-[#cbd5e1] hover:border-[#0066b2] hover:text-[#0066b2]'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          )}

          {/* Body */}
          <div className="max-h-[430px] overflow-y-auto divide-y divide-[#f1f5f9]">
            {activeNotifTab !== 'subscriptions' ? (
              <>
                {historyMode && (
                  <div className="px-4 py-2 bg-[#f8fafc] border-b border-[#dbe2ea] flex items-center justify-between text-xs">
                    <span className="text-[#475569] font-semibold inline-flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5 text-[#0066b2]" />
                      Archived {activeNotifTab === 'meetings' ? 'Meetings' : 'Changes'} ({rawClearedItems.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setHistoryMode(false)}
                      className="text-[#0066b2] font-semibold hover:underline cursor-pointer"
                    >
                      Back to Active
                    </button>
                  </div>
                )}

                {computed.totalFollowed === 0 ? (
                  <div className="p-7 text-center">
                    <div className="w-11 h-11 rounded-full bg-[#eff6ff] text-[#0066b2] flex items-center justify-center mx-auto mb-2.5">
                      <Bookmark className="w-5 h-5" />
                    </div>
                    <h4 className="text-sm font-bold text-[#0f172a]">No followed items</h4>
                    <p className="text-xs text-[#64748b] mt-1 max-w-xs mx-auto">
                      Follow any Meeting, Working Group, TC, ISG, or SDG across TOC to receive targeted alerts (stored in cookies).
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveNotifTab('subscriptions')}
                        className="ds-btn ds-btn-primary text-xs py-1.5 px-3"
                      >
                        Manage Subscriptions
                      </button>
                      {selectedCommittee && (
                        <button
                          type="button"
                          onClick={() => onToggleFollowBody(selectedCommittee)}
                          className="ds-btn ds-btn-default text-xs py-1.5 px-3"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Follow {selectedCommittee.code}</span>
                        </button>
                      )}
                    </div>
                  </div>
                ) : filteredItems.length === 0 ? (
                  rawClearedItems.length > 0 && !historyMode && rawActiveItems.length === 0 ? (
                    <div className="p-7 text-center">
                      <div className="w-11 h-11 rounded-full bg-[#dcfce7] text-[#16a34a] flex items-center justify-center mx-auto mb-2.5">
                        <CheckCircle2 className="w-6 h-6" />
                      </div>
                      <h4 className="text-sm font-bold text-[#0f172a]">All caught up!</h4>
                      <p className="text-xs text-[#64748b] mt-1">
                        {activeNotifTab === 'meetings'
                          ? 'All meeting alerts have been cleared.'
                          : 'All governance & activity alerts have been cleared.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => setHistoryMode(true)}
                        className="mt-3 ds-btn ds-btn-default text-xs py-1 px-3"
                      >
                        View History ({rawClearedItems.length})
                      </button>
                    </div>
                  ) : (
                    <div className="p-7 text-center text-xs text-[#64748b]">
                      <div className="font-semibold text-[#1f2937] mb-1">
                        {activeNotifTab === 'meetings'
                          ? 'No matching meeting alerts'
                          : 'No matching governance or activity alerts'}
                      </div>
                      <span>Try switching filter pills or follow more Meetings, Working Groups, or Bodies.</span>
                    </div>
                  )
                ) : (
                  filteredItems.slice(0, 60).map((item) => {
                    const iconBox = getItemIconBox(item);
                    return (
                      <div
                        key={item.id}
                        onClick={() => {
                          onNavigateFromNotif(item.committeeId || 'ALL', item.navigateTab);
                          setNotifOpen(false);
                        }}
                        className="group/card px-3.5 py-2.5 hover:bg-[#f1f7fc] transition-colors cursor-pointer flex items-start gap-2.5 relative"
                      >
                        <div
                          className={`w-[30px] h-[30px] rounded-[6px] flex items-center justify-center shrink-0 mt-0.5 ${iconBox.bg}`}
                        >
                          {iconBox.icon}
                        </div>

                        <div className="min-w-0 flex-1 pr-5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[0.8rem] font-bold text-[#0f172a] truncate">
                              {item.title}
                            </span>
                            <span
                              className={`text-[0.64rem] font-bold px-1.5 py-[1px] rounded border uppercase tracking-wide ${getBadgeStyle(
                                item.badgeVariant
                              )}`}
                            >
                              {item.badgeLabel}
                            </span>
                          </div>
                          <div className="text-[0.76rem] text-[#334155] mt-0.5 line-clamp-2 leading-snug">
                            {item.description}
                          </div>
                          <div className="text-[0.69rem] text-[#94a3b8] mt-1">
                            {historyMode ? '[Archived] • ' : ''}
                            {item.meta}
                          </div>
                        </div>

                        {!historyMode && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDismissItem(item.id);
                            }}
                            title="Dismiss notification"
                            className="opacity-0 group-hover/card:opacity-100 text-[#94a3b8] hover:text-[#dc2626] p-1 rounded transition-opacity cursor-pointer absolute top-2 right-2"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </>
            ) : (
              /* TAB 3: FOLLOWING (DSBI Subscriptions Tab adapted for Bodies, Working Groups & Meetings) */
              <div className="divide-y divide-[#e2e8f0]">
                {/* Technical Officer Profile Quick-Subscribe */}
                <div className="px-4 py-2.5 bg-[#f8fafc] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#003764]">
                      Technical Officer Profile (Cookie)
                    </span>
                    <span className="text-[10px] text-[#64748b]">1-click follow your bodies</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={prefs.technicalOfficer}
                      onChange={(e) => onSelectOfficerProfile(e.target.value)}
                      className="ds-input !py-1 !text-xs flex-1 min-w-[180px] cursor-pointer"
                    >
                      <option value="">-- Select your Technical Officer name --</option>
                      {technicalOfficers.map((to) => (
                        <option key={to.name} value={to.name}>
                          {to.name} ({to.count} {to.count > 1 ? 'bodies' : 'body'})
                        </option>
                      ))}
                    </select>
                    {prefs.technicalOfficer && (
                      <button
                        type="button"
                        onClick={() => onFollowOfficerGroups(prefs.technicalOfficer)}
                        className={`px-2.5 py-1 rounded-[4px] text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0 ${
                          selectedOfficerStats.followed === selectedOfficerStats.total &&
                          selectedOfficerStats.total > 0
                            ? 'bg-[#dcfce7] text-[#15803d] border border-[#bbf7d0]'
                            : 'bg-[#0066b2] hover:bg-[#005a9c] text-white'
                        }`}
                      >
                        {selectedOfficerStats.followed === selectedOfficerStats.total &&
                        selectedOfficerStats.total > 0 ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>All {selectedOfficerStats.total} Followed</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            <span>Follow My {selectedOfficerStats.total}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {/* Quick Search / Browse across TC/ISG/SDG, Working Groups, Meetings */}
                <div className="px-4 py-2.5 bg-white space-y-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#94a3b8] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={quickSearch}
                      onChange={(e) => setQuickSearch(e.target.value)}
                      placeholder="Follow TC/ISG/SDG, Working Group (CYBER QSC), or Meeting..."
                      className="ds-input !pl-8 !py-1.5 !text-xs"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-semibold text-[#94a3b8] uppercase">Browse:</span>
                    {(
                      [
                        { key: 'bodies', label: `Bodies (${committees.length})` },
                        { key: 'wgs', label: `Working Groups (${workingGroups.length})` },
                        { key: 'meetings', label: `Meetings (${meetings.length})` }
                      ] as const
                    ).map((b) => (
                      <button
                        key={b.key}
                        type="button"
                        onClick={() => setBrowseScope((prev) => (prev === b.key ? 'none' : b.key))}
                        className={`px-2 py-0.5 rounded-[4px] text-[10px] font-semibold border cursor-pointer transition-colors ${
                          browseScope === b.key
                            ? 'bg-[#003764] text-white border-[#003764]'
                            : 'bg-[#f8fafc] text-[#475569] border-[#dbe2ea] hover:border-[#0066b2] hover:text-[#0066b2]'
                        }`}
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>

                  {(quickCatalog.bodies.length > 0 ||
                    quickCatalog.wgs.length > 0 ||
                    quickCatalog.meetings.length > 0) && (
                    <div className="max-h-[170px] overflow-y-auto border border-[#dbe2ea] rounded-[6px] divide-y divide-[#f1f5f9]">
                      {quickCatalog.bodies.map((c) => {
                        const isFollowed = Boolean(prefs.followed.bodies[c.id]);
                        return (
                          <div
                            key={c.id}
                            className="px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs hover:bg-[#f8fafc]"
                          >
                            <div className="min-w-0">
                              <span className="font-bold text-[#003764]">{c.code}</span>
                              <span className="text-[#64748b] ml-1.5 truncate">{c.name}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => onToggleFollowBody(c)}
                              className={`btn-row-action !py-0.5 !px-2 !text-[11px] ${isFollowed ? 'following' : ''}`}
                            >
                              <Bookmark className="w-3 h-3" />
                              <span>{isFollowed ? 'Following' : 'Follow'}</span>
                            </button>
                          </div>
                        );
                      })}

                      {quickCatalog.wgs.map((w) => {
                        const isFollowed = Boolean(prefs.followed.wgs[w.id]);
                        return (
                          <div
                            key={w.id}
                            className="px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs hover:bg-[#f8fafc]"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[9px] font-bold px-1 py-0.2 rounded bg-[#eff6ff] text-[#1d4ed8] border border-[#bfdbfe]">
                                  {w.type}
                                </span>
                                <span className="font-bold text-[#003764]">{w.code}</span>
                                <span className="text-[10px] text-[#94a3b8]">({w.parentCode})</span>
                              </div>
                              <div className="text-[11px] text-[#64748b] truncate">{w.name}</div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onToggleFollowWg(w)}
                              className={`btn-row-action !py-0.5 !px-2 !text-[11px] ${isFollowed ? 'following' : ''}`}
                            >
                              <Bookmark className="w-3 h-3" />
                              <span>{isFollowed ? 'Following' : 'Follow'}</span>
                            </button>
                          </div>
                        );
                      })}

                      {quickCatalog.meetings.map((m) => {
                        const isFollowed = Boolean(prefs.followed.meetings[m.id]);
                        return (
                          <div
                            key={m.id}
                            className="px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs hover:bg-[#f8fafc]"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[9px] font-bold px-1 py-0.2 rounded bg-[#e0e7ff] text-[#3730a3] border border-[#c7d2fe]">
                                  MTG
                                </span>
                                <span className="font-bold text-[#003764] truncate">{m.name}</span>
                              </div>
                              <div className="text-[10px] text-[#94a3b8]">
                                {m.date} • {m.locationType.toUpperCase()}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onToggleFollowMeeting(m)}
                              className={`btn-row-action !py-0.5 !px-2 !text-[11px] ${isFollowed ? 'following' : ''}`}
                            >
                              <Bookmark className="w-3 h-3" />
                              <span>{isFollowed ? 'Following' : 'Follow'}</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* DSBI Active Subscriptions Summary Header */}
                <div className="px-4 py-2 bg-[#f8fafc] flex items-center justify-between text-[0.73rem] text-[#64748b]">
                  <span>
                    Active Subscriptions (<strong className="text-[#0f172a]">{computed.totalFollowed}</strong>)
                  </span>
                  <div className="flex items-center gap-2.5">
                    <span>Click name to view • Cookie-saved</span>
                    {computed.totalFollowed > 1 && (
                      <button
                        type="button"
                        onClick={onUnfollowAll}
                        className="text-[#dc2626] hover:underline font-semibold cursor-pointer"
                      >
                        Unfollow all
                      </button>
                    )}
                  </div>
                </div>

                {computed.totalFollowed === 0 ? (
                  <div className="p-6 text-center text-xs text-[#64748b]">
                    No active subscriptions yet. Follow any TC/ISG/SDG, Working Group, or Meeting using the Follow buttons or search bar above.
                  </div>
                ) : (
                  <div className="divide-y divide-[#f1f5f9]">
                    {/* 1. Technical Bodies (TC / ISG / SDG / SC / TB) */}
                    {computed.followedBodies.length > 0 && (
                      <div>
                        <div className="px-3.5 pt-2.5 pb-1 text-[0.7rem] font-bold uppercase tracking-wider text-[#64748b] flex items-center gap-1.5 bg-[#fafbfc]">
                          <Building2 className="w-3.5 h-3.5 text-[#0066b2]" />
                          <span>Technical Bodies — TC / ISG / SDG ({computed.followedBodies.length})</span>
                        </div>
                        {computed.followedBodies.map((grp) => {
                          const cnt = computed.alertsCountByTarget[grp.id] || 0;
                          return (
                            <div key={grp.id} className="px-3.5 py-2.5 hover:bg-[#f8fafc] border-t border-[#f1f5f9]">
                              <div className="flex items-start justify-between gap-2">
                                <div
                                  onClick={() => {
                                    onNavigateFromNotif(grp.id, 'overview');
                                    setNotifOpen(false);
                                  }}
                                  className="min-w-0 cursor-pointer group/title"
                                >
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-xs font-bold text-[#003764] group-hover/title:underline">
                                      {grp.code}
                                    </span>
                                    <span className="text-xs text-[#475569] truncate max-w-[230px]">
                                      {grp.name}
                                    </span>
                                    {cnt > 0 && (
                                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-[#fef3c7] text-[#92400e]">
                                        {cnt}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[10px] text-[#94a3b8] mt-0.5">
                                    TO: {grp.leadTechnicalOfficer} • Followed {formatRelativeDays(grp.followedAt)}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const found = committees.find((c) => c.id === grp.id) || {
                                      id: grp.id,
                                      code: grp.code,
                                      name: grp.name,
                                      type: 'TC' as const,
                                      description: grp.name,
                                      leadTechnicalOfficer: grp.leadTechnicalOfficer
                                    };
                                    onToggleFollowBody(found);
                                  }}
                                  className="bg-[#fef2f2] hover:bg-[#fee2e2] border border-[#fecaca] text-[#dc2626] px-2 py-0.5 rounded-[4px] text-[11px] font-semibold cursor-pointer shrink-0"
                                >
                                  Unfollow
                                </button>
                              </div>
                              <div className="mt-1.5 flex flex-wrap items-center gap-1">
                                {CHANNEL_LABELS.map((ch) => {
                                  const enabled = grp.channels[ch.key];
                                  return (
                                    <button
                                      key={ch.key}
                                      type="button"
                                      title={ch.title}
                                      onClick={() => onToggleEntityChannel('bodies', grp.id, ch.key)}
                                      className={`px-2 py-0.5 rounded-full text-[10px] border transition-colors cursor-pointer inline-flex items-center gap-1 ${
                                        enabled
                                          ? 'bg-[#eff6ff] border-[#93c5fd] text-[#1d4ed8] font-semibold'
                                          : 'bg-[#f8fafc] border-[#e2e8f0] text-[#94a3b8] line-through'
                                      }`}
                                    >
                                      {enabled && <Check className="w-2.5 h-2.5" />}
                                      <span>{ch.label}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* 2. Working Groups */}
                    {computed.followedWgs.length > 0 && (
                      <div>
                        <div className="px-3.5 pt-2.5 pb-1 text-[0.7rem] font-bold uppercase tracking-wider text-[#64748b] flex items-center gap-1.5 bg-[#fafbfc]">
                          <Users className="w-3.5 h-3.5 text-[#2563eb]" />
                          <span>Working Groups ({computed.followedWgs.length})</span>
                        </div>
                        {computed.followedWgs.map((wg) => {
                          const cnt = computed.alertsCountByTarget[wg.id] || 0;
                          return (
                            <div key={wg.id} className="px-3.5 py-2.5 hover:bg-[#f8fafc] border-t border-[#f1f5f9]">
                              <div className="flex items-start justify-between gap-2">
                                <div
                                  onClick={() => {
                                    onNavigateFromNotif(wg.committeeId, 'workItems');
                                    setNotifOpen(false);
                                  }}
                                  className="min-w-0 cursor-pointer group/title"
                                >
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-[#eff6ff] text-[#1d4ed8] border border-[#bfdbfe]">
                                      {wg.type}
                                    </span>
                                    <span className="text-xs font-bold text-[#003764] group-hover/title:underline">
                                      {wg.code}
                                    </span>
                                    {cnt > 0 && (
                                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-[#fef3c7] text-[#92400e]">
                                        {cnt}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-[#475569] truncate max-w-[300px]">
                                    {wg.name}
                                  </div>
                                  <div className="text-[10px] text-[#94a3b8] mt-0.5">
                                    {wg.parentCode} • Followed {formatRelativeDays(wg.followedAt)}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const found = workingGroups.find((x) => x.id === wg.id) || {
                                      id: wg.id,
                                      tbId: wg.tbId,
                                      code: wg.code,
                                      name: wg.name,
                                      type: wg.type,
                                      committeeId: wg.committeeId,
                                      parentCode: wg.parentCode,
                                      leadTechnicalOfficer: wg.leadTechnicalOfficer
                                    };
                                    onToggleFollowWg(found);
                                  }}
                                  className="bg-[#fef2f2] hover:bg-[#fee2e2] border border-[#fecaca] text-[#dc2626] px-2 py-0.5 rounded-[4px] text-[11px] font-semibold cursor-pointer shrink-0"
                                >
                                  Unfollow
                                </button>
                              </div>
                              <div className="mt-1.5 flex flex-wrap items-center gap-1">
                                {CHANNEL_LABELS.slice(0, 3).map((ch) => {
                                  const enabled = wg.channels[ch.key];
                                  return (
                                    <button
                                      key={ch.key}
                                      type="button"
                                      title={ch.title}
                                      onClick={() => onToggleEntityChannel('wgs', wg.id, ch.key)}
                                      className={`px-2 py-0.5 rounded-full text-[10px] border transition-colors cursor-pointer inline-flex items-center gap-1 ${
                                        enabled
                                          ? 'bg-[#eff6ff] border-[#93c5fd] text-[#1d4ed8] font-semibold'
                                          : 'bg-[#f8fafc] border-[#e2e8f0] text-[#94a3b8] line-through'
                                      }`}
                                    >
                                      {enabled && <Check className="w-2.5 h-2.5" />}
                                      <span>{ch.label}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* 3. Followed Meetings */}
                    {computed.followedMeetings.length > 0 && (
                      <div>
                        <div className="px-3.5 pt-2.5 pb-1 text-[0.7rem] font-bold uppercase tracking-wider text-[#64748b] flex items-center gap-1.5 bg-[#fafbfc]">
                          <Calendar className="w-3.5 h-3.5 text-[#4338ca]" />
                          <span>Meetings ({computed.followedMeetings.length})</span>
                        </div>
                        {computed.followedMeetings.map((mtg) => (
                          <div
                            key={mtg.id}
                            className="px-3.5 py-2.5 hover:bg-[#f8fafc] border-t border-[#f1f5f9] flex items-center justify-between gap-2"
                          >
                            <div
                              onClick={() => {
                                onNavigateFromNotif(mtg.committeeId || 'ALL', 'meetings');
                                setNotifOpen(false);
                              }}
                              className="min-w-0 cursor-pointer group/title"
                            >
                              <div className="text-xs font-bold text-[#003764] group-hover/title:underline truncate">
                                {mtg.name}
                              </div>
                              <div className="text-[10px] text-[#94a3b8] mt-0.5">
                                {mtg.date || 'Scheduled'} • {mtg.locationType.toUpperCase()} • Followed{' '}
                                {formatRelativeDays(mtg.followedAt)}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                const found = meetings.find((x) => x.id === mtg.id) || {
                                  id: mtg.id,
                                  committeeId: mtg.committeeId,
                                  name: mtg.name,
                                  date: mtg.date,
                                  plenaryType: mtg.plenaryType,
                                  locationType: (mtg.locationType as any) || 'remote',
                                  bodyType: 'WG' as const,
                                  participantsCount: 0,
                                  delegatesRegistered: 0,
                                  contributionsSubmitted: 0,
                                  contributionsRevised: 0,
                                  contributionsWithdrawn: 0,
                                  contributionsAddressed: 0
                                };
                                onToggleFollowMeeting(found);
                              }}
                              className="bg-[#fef2f2] hover:bg-[#fee2e2] border border-[#fecaca] text-[#dc2626] px-2 py-0.5 rounded-[4px] text-[11px] font-semibold cursor-pointer shrink-0"
                            >
                              Unfollow
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
