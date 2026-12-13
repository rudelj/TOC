import React from 'react';
import { Share2, Check } from 'lucide-react';
import { Committee, Meeting, WorkingGroup } from '../types';
import { TabKey } from './NavigationTabs';
import { NotificationCenter } from './NotificationCenter';
import {
  NotificationChannel,
  TocNotificationPreferences
} from '../utils/notificationsStorage';
import { ComputedNotificationsResult } from '../utils/notificationsEngine';

interface HeaderProps {
  isLoadingLiveDb?: boolean;
  onLogoClick: () => void;
  onShareLink: () => void;
  copiedLink?: boolean;
  committees: Committee[];
  workingGroups: WorkingGroup[];
  meetings: Meeting[];
  selectedCommittee?: Committee;
  notifPrefs: TocNotificationPreferences;
  computedNotifs: ComputedNotificationsResult;
  onOpenNotifPanel: () => void;
  onToggleFollowBody: (committee: Committee) => void;
  onToggleFollowWg: (wg: WorkingGroup) => void;
  onToggleFollowMeeting: (meeting: Meeting) => void;
  onSelectOfficerProfile: (officerName: string) => void;
  onFollowOfficerGroups: (officerName: string) => void;
  onToggleEntityChannel: (collection: 'bodies' | 'wgs', entityId: string, channel: NotificationChannel) => void;
  onDismissNotifItem: (itemId: string) => void;
  onClearNotifTab: (tab: 'meetings' | 'datachanges', visibleItemIds: string[]) => void;
  onUnfollowAll: () => void;
  onNavigateFromNotif: (committeeId: string, tab: TabKey) => void;
}

export const Header: React.FC<HeaderProps> = ({
  isLoadingLiveDb = false,
  onLogoClick,
  onShareLink,
  copiedLink = false,
  committees,
  workingGroups,
  meetings,
  selectedCommittee,
  notifPrefs,
  computedNotifs,
  onOpenNotifPanel,
  onToggleFollowBody,
  onToggleFollowWg,
  onToggleFollowMeeting,
  onSelectOfficerProfile,
  onFollowOfficerGroups,
  onToggleEntityChannel,
  onDismissNotifItem,
  onClearNotifTab,
  onUnfollowAll,
  onNavigateFromNotif
}) => {
  return (
    <>
      {/* Top 3px DS progress/accent bar */}
      <div
        className="ds-progress-bar"
        style={{
          width: isLoadingLiveDb ? '75%' : '100%',
          opacity: isLoadingLiveDb ? 1 : 0.9
        }}
      />

      {/* Exact DSBI White Header (non-sticky so .etsi-nav pins cleanly at top: 0) */}
      <header className="bg-white border-b border-[#dbe2ea] px-4 sm:px-6 py-[10px]">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          {/* Brand Section */}
          <div className="flex items-center gap-4">
            <img
              src="./etsi_logo.png"
              alt="ETSI - The Standards People"
              onClick={onLogoClick}
              title="ETSI Technical Officer Cockpit"
              className="h-[42px] w-auto cursor-pointer transition-transform duration-150 hover:scale-[1.02] hover:opacity-95 block"
            />
            <div className="w-[1px] h-[28px] bg-[#dbe2ea]" />
            <h1 className="text-[1.25rem] sm:text-[1.35rem] font-semibold text-[#003764] tracking-[-0.01em]">
              Technical Officer Cockpit
            </h1>
          </div>

          {/* Right Utility Actions matching DS */}
          <div className="flex items-center justify-between sm:justify-end gap-3 text-[0.88rem]">
            {/* Copy Shareable Link Button */}
            <button
              type="button"
              onClick={onShareLink}
              title="Copier le lien direct de cette page pour vos collègues"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] border border-[#dbe2ea] bg-white hover:bg-[#f8fafc] hover:border-[#cbd5e1] text-[#0066b2] text-[0.8rem] font-medium transition-all cursor-pointer"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#16a34a]" />
                  <span className="text-[#16a34a] font-semibold">Link Copied</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share View</span>
                </>
              )}
            </button>

            {/* DSBI Cookie-Based Notification Center */}
            <NotificationCenter
              prefs={notifPrefs}
              computed={computedNotifs}
              committees={committees}
              workingGroups={workingGroups}
              meetings={meetings}
              selectedCommittee={selectedCommittee}
              onOpenPanel={onOpenNotifPanel}
              onToggleFollowBody={onToggleFollowBody}
              onToggleFollowWg={onToggleFollowWg}
              onToggleFollowMeeting={onToggleFollowMeeting}
              onSelectOfficerProfile={onSelectOfficerProfile}
              onFollowOfficerGroups={onFollowOfficerGroups}
              onToggleEntityChannel={onToggleEntityChannel}
              onDismissItem={onDismissNotifItem}
              onClearTab={onClearNotifTab}
              onUnfollowAll={onUnfollowAll}
              onNavigateFromNotif={onNavigateFromNotif}
            />
          </div>
        </div>
      </header>
    </>
  );
};
