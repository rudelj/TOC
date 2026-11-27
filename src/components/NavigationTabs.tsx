import React from 'react';
import {
  LayoutDashboard,
  CalendarCheck,
  Users,
  FileText,
  BookmarkCheck,
  UserCheck,
  Share2
} from 'lucide-react';
import { CompleteDashboardKPIs } from '../utils/kpiEngine';

export type TabKey =
  | 'overview'
  | 'meetings'
  | 'members'
  | 'contributions'
  | 'workItems'
  | 'officials'
  | 'externalRelations';

interface NavigationTabsProps {
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
  kpis: CompleteDashboardKPIs;
}

export const NavigationTabs: React.FC<NavigationTabsProps> = ({
  activeTab,
  onTabChange,
  kpis
}) => {
  const tabs = [
    {
      key: 'overview' as TabKey,
      label: 'Overview & Trends',
      shortLabel: 'Overview',
      icon: LayoutDashboard,
      badge: null
    },
    {
      key: 'meetings' as TabKey,
      label: 'Meetings',
      shortLabel: 'Meetings',
      icon: CalendarCheck,
      badge: kpis.meetings.totalMeetings > 0 ? kpis.meetings.totalMeetings : null
    },
    {
      key: 'members' as TabKey,
      label: 'Members & Churn',
      shortLabel: 'Members',
      icon: Users,
      badge: kpis.members.newMembersCount > 0 ? `+${kpis.members.newMembersCount}` : null
    },
    {
      key: 'contributions' as TabKey,
      label: 'Contributions',
      shortLabel: 'Contributions',
      icon: FileText,
      badge: kpis.contributions.totalContributions > 0 ? kpis.contributions.totalContributions : null
    },
    {
      key: 'workItems' as TabKey,
      label: 'Work Items & Rapporteurs',
      shortLabel: 'Work Items',
      icon: BookmarkCheck,
      badge:
        kpis.workItems.wiWithoutRapporteurCount > 0
          ? kpis.workItems.wiWithoutRapporteurCount
          : null,
      badgeColor: 'rose',
      badgeTitle: `${kpis.workItems.wiWithoutRapporteurCount} Deliverables without Rapporteur`
    },
    {
      key: 'officials' as TabKey,
      label: 'Officials & Mandates',
      shortLabel: 'Officials',
      icon: UserCheck,
      badge:
        kpis.officials.urgentCandidatureNeededCount > 0
          ? kpis.officials.urgentCandidatureNeededCount
          : null,
      badgeColor: 'rose',
      badgeTitle: `${kpis.officials.urgentCandidatureNeededCount} Expiring/Critical Mandates`
    },
    {
      key: 'externalRelations' as TabKey,
      label: 'External Relations (LS)',
      shortLabel: 'Liaisons (LS)',
      icon: Share2,
      badge: kpis.externalRelations.totalLS > 0 ? kpis.externalRelations.totalLS : null
    }
  ];

  return (
    <nav className="bg-[#003764] sticky top-[60px] z-20 shadow-[0_2px_4px_rgba(0,0,0,0.08)]">
      <div className="max-w-[1440px] mx-auto px-2 sm:px-4 lg:px-6">
        <div className="flex items-center justify-between sm:justify-start space-x-1 sm:space-x-1.5 overflow-x-auto py-0 scrollbar-thin scrollbar-thumb-white/20 scrollbar-track-transparent">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => onTabChange(tab.key)}
                className={`relative flex items-center space-x-1.5 px-2.5 xl:px-3 py-2.5 text-[0.74rem] xl:text-[0.77rem] font-semibold uppercase tracking-[0.015em] whitespace-nowrap transition-all duration-150 flex-shrink-0 ${
                  isActive
                    ? 'text-white bg-[#0066b2]'
                    : 'text-[#c7d8ed] hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 flex-shrink-0 ${isActive ? 'text-[#38bdf8]' : 'text-[#94a3b8]'}`} />
                <span className="hidden xl:inline">{tab.label}</span>
                <span className="xl:hidden">{tab.shortLabel}</span>
                {tab.badge !== null && (
                  <span
                    title={(tab as any).badgeTitle}
                    className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ml-0.5 shadow-2xs ${
                      tab.badgeColor === 'rose'
                        ? 'bg-[#dc2626] text-white animate-pulse'
                        : 'bg-white/20 text-white'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
                {/* DSBI Active Cyan Bottom Bar */}
                {isActive && (
                  <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#38bdf8]"></div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
