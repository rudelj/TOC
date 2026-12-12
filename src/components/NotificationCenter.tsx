import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Bell,
  X,
  Calendar,
  ShieldAlert,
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
  Search
} from 'lucide-react';
import { Committee } from '../types';
import { TabKey } from './NavigationTabs';
import {
  NotificationChannel,
  TocNotificationPreferences
} from '../utils/notificationsStorage';
import {
  BadgeVariant,
  ComputedNotificationsResult,
  formatRelativeDays,
  GovernanceFilterType,
  MeetingsFilterType,
  NotifTabKey,
  TocNotificationItem
} from '../utils/notificationsEngine';

interface NotificationCenterProps {
  prefs: TocNotificationPreferences;
  computed: ComputedNotificationsResult;
  committees: Committee[];
  selectedCommittee?: Committee;
  onOpenPanel: () => void;
  onToggleFollow: (committee: Committee) => void;
  onSelectOfficerProfile: (officerName: string) => void;
  onFollowOfficerGroups: (officerName: string) => void;
  onToggleGroupChannel: (committeeId: string, channel: NotificationChannel) => void;
  onDismissItem: (itemId: string) => void;
  onClearTab: (tab: 'meetings' | 'governance', visibleItemIds: string[]) => void;
  onUnfollowAll: () => void;
  onNavigateFromNotif: (committeeId: string, tab: TabKey) => void;
}

const CHANNEL_LABELS: { key: NotificationChannel; label: string; title: string }[] = [
  { key: 'meetings', label: 'Meetings', title: 'Track Plenary & Ad-hoc meetings for this group' },
  { key: 'governance', label: 'Mandates', title: 'Track expiring official mandates for this group' },
  { key: 'wpm', label: 'WPM', title: 'Track missing rapporteurs & late work items for this group' },
  { key: 'activity', label: 'Members & LS', title: 'Track member churn & external liaison statements' }
];

function getBadgeStyle(variant: BadgeVariant): string {
  switch (variant) {
    case 'plenary':
      return 'bg-[#e0e7ff] text-[#3730a3] border-[#c7d2fe]';
    case 'adhoc':
      return 'bg-[#eff6ff] text-[#1d4ed8] border-[#bfdbfe]';
    case 'liaison_in':
      return 'bg-[#dcfce7] text-[#15803d] border-[#bbf7d0]';
    case 'liaison_out':
      return 'bg-[#e0f2fe] text-[#0369a1] border-[#bae6fd]';
    case 'expired':
      return 'bg-[#fee2e2] text-[#b91c1c] border-[#fca5a5]';
    case 'critical':
      return 'bg-[#ffedd5] text-[#c2410c] border-[#fed7aa]';
    case 'warning':
      return 'bg-[#fef3c7] text-[#92400e] border-[#fde68a]';
    case 'wpm_norap':
      return 'bg-[#fef3c7] text-[#92400e] border-[#fde68a]';
    case 'wpm_late':
      return 'bg-[#fee2e2] text-[#b91c1c] border-[#fca5a5]';
    case 'member_left':
      return 'bg-[#fee2e2] text-[#b91c1c] border-[#fca5a5]';
    case 'member_join':
      return 'bg-[#dcfce7] text-[#15803d] border-[#bbf7d0]';
    case 'subscribed':
      return 'bg-[#ccfbf1] text-[#0f766e] border-[#99f6e4]';
    default:
      return 'bg-[#f1f5f9] text-[#475569] border-[#dbe2ea]';
  }
}

function getItemIconBox(item: TocNotificationItem): { bg: string; icon: React.ReactNode } {
  if (item.subType === 'plenary' || item.subType === 'adhoc') {
    return {
      bg: 'bg-[#e0e7ff] text-[#3730a3]',
      icon: <Calendar className="w-3.5 h-3.5" />
    };
  }
  if (item.subType === 'liaison') {
    return {
      bg: 'bg-[#e0f2fe] text-[#0369a1]',
      icon: <Share2 className="w-3.5 h-3.5" />
    };
  }
  if (item.subType === 'mandate') {
    return {
      bg: item.badgeVariant === 'expired' ? 'bg-[#fee2e2] text-[#dc2626]' : 'bg-[#ffedd5] text-[#c2410c]',
      icon: <UserCheck className="w-3.5 h-3.5" />
    };
  }
  if (item.subType === 'wpm') {
    return {
      bg: 'bg-[#fef3c7] text-[#b45309]',
      icon: <BookOpen className="w-3.5 h-3.5" />
    };
  }
  if (item.subType === 'member') {
    return {
      bg: 'bg-[#f0fdf4] text-[#16a34a]',
      icon: <Users className="w-3.5 h-3.5" />
    };
  }
  return {
    bg: 'bg-[#ccfbf1] text-[#0f766e]',
    icon: <Bookmark className="w-3.5 h-3.5 fill-current" />
  };
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  prefs,
  computed,
  committees,
  selectedCommittee,
  onOpenPanel,
  onToggleFollow,
  onSelectOfficerProfile,
  onFollowOfficerGroups,
  onToggleGroupChannel,
  onDismissItem,
  onClearTab,
  onUnfollowAll,
  onNavigateFromNotif
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const [activeNotifTab, setActiveNotifTab] = useState<NotifTabKey>('meetings');
  const [meetingsFilter, setMeetingsFilter] = useState<MeetingsFilterType>('all');
  const [governanceFilter, setGovernanceFilter] = useState<GovernanceFilterType>('all');
  const [historyMode, setHistoryMode] = useState(false);
  const [groupSearchQuery, setGroupSearchQuery] = useState('');
  const [browseAllGroups, setBrowseAllGroups] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  // Distinct Technical Officers with group counts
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

  // Selected officer's assigned committees and how many are already followed
  const selectedOfficerStats = useMemo(() => {
    if (!prefs.technicalOfficer) return { total: 0, followed: 0 };
    const assigned = committees.filter((c) => c.leadTechnicalOfficer === prefs.technicalOfficer);
    const followed = assigned.filter((c) => Boolean(prefs.followedGroups[c.id])).length;
    return { total: assigned.length, followed };
  }, [prefs.technicalOfficer, prefs.followedGroups, committees]);

  // Filtered catalog inside Following tab for quick adding/toggling
  const catalogMatches = useMemo(() => {
    const q = groupSearchQuery.trim().toLowerCase();
    if (!q && !browseAllGroups) return [];
    const list = committees.filter((c) => {
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.leadTechnicalOfficer.toLowerCase().includes(q)
      );
    });
    return list;
  }, [committees, groupSearchQuery, browseAllGroups]);

  // Close popover on outside click or Esc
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

  // Current tab items with filter applied
  const rawActiveItems =
    activeNotifTab === 'meetings' ? computed.activeMeetings : computed.activeGovernance;
  const rawClearedItems =
    activeNotifTab === 'meetings' ? computed.clearedMeetings : computed.clearedGovernance;
  const sourceList = historyMode ? rawClearedItems : rawActiveItems;

  const filteredItems = useMemo(() => {
    if (activeNotifTab === 'meetings') {
      if (meetingsFilter === 'all') return sourceList;
      return sourceList.filter((i) => i.subType === meetingsFilter);
    }
    if (activeNotifTab === 'governance') {
      if (governanceFilter === 'all') return sourceList;
      if (governanceFilter === 'mandate') {
        return sourceList.filter((i) => i.subType === 'mandate' || i.subType === 'subscription');
      }
      return sourceList.filter((i) => i.subType === governanceFilter);
    }
    return [];
  }, [activeNotifTab, sourceList, meetingsFilter, governanceFilter]);

  return (
    <div className="relative" ref={panelRef}>
      {/* DS Circular Notification Bell Button */}
      <button
        type="button"
        id="notif-bell-btn"
        onClick={handleToggleBell}
        title="Notification Center & Subscriptions (Cookie-based)"
        className="relative bg-[#f1f5f9] hover:bg-[#e2e8f0] border border-[#dbe2ea] w-[36px] h-[36px] rounded-full flex items-center justify-center cursor-pointer text-[#475569] hover:text-[#003764] transition-colors"
      >
        <Bell className="w-[17px] h-[17px]" />
        {computed.unreadCount > 0 && !notifOpen && (
          <span className="absolute -top-[3px] -right-[3px] bg-[#ef4444] text-white text-[0.65rem] font-bold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center border-2 border-white">
            {computed.unreadCount > 99 ? '99+' : computed.unreadCount}
          </span>
        )}
      </button>

      {/* DS Notification Center Popover */}
      {notifOpen && (
        <div
          id="notif-panel"
          className="fixed sm:absolute top-[56px] sm:top-[44px] right-2 sm:right-0 w-[calc(100vw-16px)] sm:w-[490px] bg-white border border-[#dbe2ea] rounded-[8px] shadow-[0_16px_36px_-4px_rgba(15,23,42,0.16),0_6px_16px_-4px_rgba(15,23,42,0.08)] z-[1000] overflow-hidden"
        >
          {/* DS Light Slate Header Bar */}
          <div className="px-4 py-3 bg-[#f8fafc] border-b border-[#dbe2ea] flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-[0.92rem] text-[#0f172a]">
              <Bell className="w-4 h-4 text-[#003764]" />
              <span>Notification Center</span>
            </div>
            <div className="flex items-center gap-3">
              {activeNotifTab !== 'following' && rawActiveItems.length > 0 && !historyMode && (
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
                  {activeNotifTab === 'meetings' ? 'Clear meetings' : 'Clear governance alerts'}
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

          {/* DS 3-Tab Sub-Navigation Strip */}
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
              onClick={() => handleTabSwitch('governance')}
              className={`flex-1 py-2 px-2 flex items-center justify-center gap-1.5 rounded-t-[6px] transition-colors cursor-pointer ${
                activeNotifTab === 'governance'
                  ? 'bg-white text-[#003764] border border-[#dbe2ea] border-b-white -mb-[1px]'
                  : 'text-[#64748b] hover:text-[#1f2937] border border-transparent'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 text-[#d97706]" />
              <span>Governance</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#fef3c7] text-[#92400e]">
                {computed.activeGovernance.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleTabSwitch('following')}
              className={`flex-1 py-2 px-2 flex items-center justify-center gap-1.5 rounded-t-[6px] transition-colors cursor-pointer ${
                activeNotifTab === 'following'
                  ? 'bg-white text-[#003764] border border-[#dbe2ea] border-b-white -mb-[1px]'
                  : 'text-[#64748b] hover:text-[#1f2937] border border-transparent'
              }`}
            >
              <Star className="w-3.5 h-3.5 text-[#eab308] fill-[#eab308]" />
              <span>Following</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#dbeafe] text-[#1d4ed8]">
                {computed.followedCount}
              </span>
            </button>
          </div>

          {/* DS Entity/Type Filter Pill Bar (Meetings & Governance tabs only) */}
          {activeNotifTab !== 'following' && (
            <div className="px-3.5 py-2 bg-white border-b border-[#f1f5f9] flex items-center gap-1.5 flex-wrap">
              <span className="text-[0.68rem] font-bold uppercase tracking-wider text-[#94a3b8] mr-1">
                FILTER:
              </span>
              {activeNotifTab === 'meetings' ? (
                <>
                  {(
                    [
                      { key: 'all', label: 'All' },
                      { key: 'plenary', label: 'Plenary' },
                      { key: 'adhoc', label: 'Ad-hoc' },
                      { key: 'liaison', label: 'Liaisons' }
                    ] as { key: MeetingsFilterType; label: string }[]
                  ).map((pill) => (
                    <button
                      key={pill.key}
                      type="button"
                      onClick={() => setMeetingsFilter(pill.key)}
                      className={`px-2.5 py-0.5 rounded-full text-[0.72rem] font-semibold border transition-colors cursor-pointer ${
                        meetingsFilter === pill.key
                          ? 'bg-[#091e3a] text-white border-[#091e3a]'
                          : 'bg-white text-[#475569] border-[#dbe2ea] hover:border-[#0066b2] hover:text-[#0066b2]'
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </>
              ) : (
                <>
                  {(
                    [
                      { key: 'all', label: 'All' },
                      { key: 'mandate', label: 'Mandates' },
                      { key: 'wpm', label: 'WPM / Delays' },
                      { key: 'member', label: 'Members' }
                    ] as { key: GovernanceFilterType; label: string }[]
                  ).map((pill) => (
                    <button
                      key={pill.key}
                      type="button"
                      onClick={() => setGovernanceFilter(pill.key)}
                      className={`px-2.5 py-0.5 rounded-full text-[0.72rem] font-semibold border transition-colors cursor-pointer ${
                        governanceFilter === pill.key
                          ? 'bg-[#091e3a] text-white border-[#091e3a]'
                          : 'bg-white text-[#475569] border-[#dbe2ea] hover:border-[#0066b2] hover:text-[#0066b2]'
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </>
              )}
            </div>
          )}

          {/* Body */}
          <div className="max-h-[420px] overflow-y-auto divide-y divide-[#f1f5f9]">
            {activeNotifTab !== 'following' ? (
              <>
                {/* History Notice Banner */}
                {historyMode && (
                  <div className="px-4 py-2 bg-[#f8fafc] border-b border-[#dbe2ea] flex items-center justify-between text-xs">
                    <span className="text-[#475569] font-semibold inline-flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5 text-[#0066b2]" />
                      Archived {activeNotifTab === 'meetings' ? 'Meetings' : 'Governance'} ({rawClearedItems.length})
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

                {computed.followedCount === 0 ? (
                  <div className="p-7 text-center">
                    <div className="w-11 h-11 rounded-full bg-[#eff6ff] text-[#0066b2] flex items-center justify-center mx-auto mb-2.5">
                      <Bookmark className="w-5 h-5" />
                    </div>
                    <h4 className="text-sm font-bold text-[#0f172a]">No followed groups</h4>
                    <p className="text-xs text-[#64748b] mt-1 max-w-xs mx-auto">
                      Select your Technical Officer profile or follow individual groups to receive cookie-saved alerts.
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveNotifTab('following')}
                        className="ds-btn ds-btn-primary text-xs py-1.5 px-3"
                      >
                        Manage Subscriptions
                      </button>
                      {selectedCommittee && (
                        <button
                          type="button"
                          onClick={() => onToggleFollow(selectedCommittee)}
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
                          ? 'All meeting & liaison alerts have been cleared.'
                          : 'All governance & WPM alerts have been cleared.'}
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
                          ? 'No matching meetings or liaisons'
                          : 'No matching governance or WPM alerts'}
                      </div>
                      <span>Try switching filter pills or enabling channels in the Following tab.</span>
                    </div>
                  )
                ) : (
                  filteredItems.slice(0, 60).map((item) => {
                    const iconBox = getItemIconBox(item);
                    return (
                      <div
                        key={item.id}
                        onClick={() => {
                          onNavigateFromNotif(item.committeeId, item.navigateTab);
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
              /* TAB 3: FOLLOWING (Technical Officer Profile + Cookie Group Subscriptions & Per-Group Channels) */
              <div className="divide-y divide-[#e2e8f0]">
                {/* Technical Officer Profile Quick-Subscribe */}
                <div className="px-4 py-3 bg-[#f8fafc] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#003764]">
                      Technical Officer Profile (Cookie)
                    </span>
                    <span className="text-[10px] text-[#64748b]">1-click subscribe to your groups</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={prefs.technicalOfficer}
                      onChange={(e) => onSelectOfficerProfile(e.target.value)}
                      className="ds-input !py-1.5 !text-xs flex-1 min-w-[180px] cursor-pointer"
                    >
                      <option value="">-- Select your Technical Officer name --</option>
                      {technicalOfficers.map((to) => (
                        <option key={to.name} value={to.name}>
                          {to.name} ({to.count} {to.count > 1 ? 'groups' : 'group'})
                        </option>
                      ))}
                    </select>
                    {prefs.technicalOfficer && (
                      <button
                        type="button"
                        onClick={() => onFollowOfficerGroups(prefs.technicalOfficer)}
                        className={`px-2.5 py-1.5 rounded-[4px] text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0 ${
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
                            <span>Follow My {selectedOfficerStats.total} Groups</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {/* Quick Group Search / Picker */}
                <div className="px-4 py-2.5 bg-white">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 text-[#94a3b8] absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={groupSearchQuery}
                        onChange={(e) => setGroupSearchQuery(e.target.value)}
                        placeholder="Add or toggle any group (e.g. CYBER, NFV, ERM)..."
                        className="ds-input !pl-8 !py-1.5 !text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setBrowseAllGroups((prev) => !prev)}
                      className="ds-btn ds-btn-default !py-1.5 !px-2.5 !text-[11px] shrink-0"
                    >
                      {browseAllGroups ? 'Hide List' : `All (${committees.length})`}
                    </button>
                  </div>

                  {catalogMatches.length > 0 && (
                    <div className="mt-2 max-h-[160px] overflow-y-auto border border-[#dbe2ea] rounded-[6px] divide-y divide-[#f1f5f9]">
                      {catalogMatches.map((c) => {
                        const isFollowed = Boolean(prefs.followedGroups[c.id]);
                        return (
                          <div
                            key={c.id}
                            className="px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs hover:bg-[#f8fafc]"
                          >
                            <div className="min-w-0">
                              <span className="font-bold text-[#003764]">{c.code}</span>
                              <span className="text-[#64748b] ml-1.5 truncate">{c.name}</span>
                              <div className="text-[10px] text-[#94a3b8]">
                                TO: {c.leadTechnicalOfficer}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onToggleFollow(c)}
                              className={`px-2 py-0.5 rounded-[4px] text-[11px] border font-semibold cursor-pointer shrink-0 ${
                                isFollowed
                                  ? 'bg-[#eff6ff] border-[#3b82f6] text-[#1d4ed8]'
                                  : 'bg-white border-[#dbe2ea] text-[#475569] hover:border-[#0066b2] hover:text-[#0066b2]'
                              }`}
                            >
                              {isFollowed ? 'Following' : 'Follow'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* DS Active Subscriptions Summary Bar */}
                <div className="px-4 py-2 bg-[#fafbfc] flex items-center justify-between text-[0.72rem] text-[#64748b]">
                  <span>
                    Active Subscriptions (<strong className="text-[#0f172a]">{computed.followedCount}</strong>)
                  </span>
                  <div className="flex items-center gap-2.5">
                    <span>Click name to open • Saved in cookies</span>
                    {computed.followedCount > 1 && (
                      <button
                        type="button"
                        onClick={onUnfollowAll}
                        className="text-[#dc2626] hover:underline font-semibold cursor-pointer"
                      >
                        Clear all
                      </button>
                    )}
                  </div>
                </div>

                {/* Followed Group Cards with Per-Group Channel Toggles */}
                {computed.followedCount === 0 ? (
                  <div className="p-6 text-center text-xs text-[#64748b]">
                    No active group subscriptions yet. Pick your TO profile above or search any committee to follow.
                  </div>
                ) : (
                  <div className="divide-y divide-[#f1f5f9]">
                    {computed.followedList.map((grp) => {
                      const groupAlertsCount = computed.alertsCountByGroup[grp.id] || 0;
                      return (
                        <div key={grp.id} className="px-4 py-3 hover:bg-[#fafbfc] transition-colors">
                          <div className="flex items-start justify-between gap-2">
                            <div
                              onClick={() => {
                                onNavigateFromNotif(grp.id, 'overview');
                                setNotifOpen(false);
                              }}
                              className="min-w-0 cursor-pointer group/title"
                            >
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs font-bold text-[#003764] group-hover/title:text-[#0066b2] group-hover/title:underline">
                                  {grp.code}
                                </span>
                                <span className="text-xs text-[#475569] truncate max-w-[240px]">
                                  {grp.name}
                                </span>
                                {groupAlertsCount > 0 && (
                                  <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-[#fef3c7] text-[#92400e]">
                                    {groupAlertsCount} alert{groupAlertsCount > 1 ? 's' : ''}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[#94a3b8] mt-0.5">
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
                                onToggleFollow(found);
                              }}
                              className="bg-[#fef2f2] hover:bg-[#fee2e2] border border-[#fecaca] text-[#dc2626] px-2.5 py-1 rounded-[4px] text-[11px] font-semibold cursor-pointer shrink-0"
                            >
                              Unfollow
                            </button>
                          </div>

                          {/* Per-Group Channel Preferences (Cookie-saved) */}
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] text-[#94a3b8] font-medium mr-0.5">Alerts:</span>
                            {CHANNEL_LABELS.map((ch) => {
                              const enabled = grp.channels[ch.key];
                              return (
                                <button
                                  key={ch.key}
                                  type="button"
                                  title={ch.title}
                                  onClick={() => onToggleGroupChannel(grp.id, ch.key)}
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
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
