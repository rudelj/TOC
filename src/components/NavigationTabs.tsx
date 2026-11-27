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
      icon: LayoutDashboard,
      badge: null
    },
    {
      key: 'meetings' as TabKey,
      label: 'Meetings',
      icon: CalendarCheck,
      badge: kpis.meetings.totalMeetings > 0 ? kpis.meetings.totalMeetings : null
    },
    {
      key: 'members' as TabKey,
      label: 'Members & Churn',
      icon: Users,
      badge: kpis.members.newMembersCount > 0 ? `+${kpis.members.newMembersCount}` : null
    },
    {
      key: 'contributions' as TabKey,
      label: 'Contributions',
      icon: FileText,
      badge: kpis.contributions.totalContributions > 0 ? kpis.contributions.totalContributions : null
    },
    {
      key: 'workItems' as TabKey,
      label: 'Work Items & Rapporteurs',
      icon: BookmarkCheck,
      badge:
        kpis.workItems.wiWithoutRapporteurCount > 0
          ? `${kpis.workItems.wiWithoutRapporteurCount} risk`
          : null,
      badgeColor: 'rose'
    },
    {
      key: 'officials' as TabKey,
      label: 'Officials & Mandates',
      icon: UserCheck,
      badge:
        kpis.officials.urgentCandidatureNeededCount > 0
          ? `${kpis.officials.urgentCandidatureNeededCount} alerts`
          : null,
      badgeColor: 'rose'
    },
    {
      key: 'externalRelations' as TabKey,
      label: 'External Relations (LS)',
      icon: Share2,
      badge: kpis.externalRelations.totalLS > 0 ? kpis.externalRelations.totalLS : null
    }
  ];

  return (
    <nav className="bg-[#003764] sticky top-[60px] z-20 shadow-[0_2px_4px_rgba(0,0,0,0.08)]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center space-x-1 overflow-x-auto py-0 scrollbar-none">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => onTabChange(tab.key)}
                className={`relative flex items-center space-x-2 px-3.5 py-2.5 text-[0.79rem] font-semibold uppercase tracking-[0.02em] whitespace-nowrap transition-all duration-150 ${
                  isActive
                    ? 'text-white bg-[#0066b2]'
                    : 'text-[#c7d8ed] hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#38bdf8]' : 'text-[#94a3b8]'}`} />
                <span>{tab.label}</span>
                {tab.badge !== null && (
                  <span
                    className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ml-1 ${
                      tab.badgeColor === 'rose'
                        ? 'bg-[#dc2626] text-white'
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
