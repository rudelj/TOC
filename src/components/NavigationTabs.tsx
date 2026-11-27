import React from 'react';
import {
  LayoutDashboard,
  CalendarCheck,
  Users,
  FileText,
  BookmarkCheck,
  UserCheck,
  Share2,
  Database
} from 'lucide-react';
import { CompleteDashboardKPIs } from '../utils/kpiEngine';

export type TabKey =
  | 'overview'
  | 'meetings'
  | 'members'
  | 'contributions'
  | 'workItems'
  | 'officials'
  | 'externalRelations'
  | 'data';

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
    },
    {
      key: 'data' as TabKey,
      label: 'Data & Import',
      icon: Database,
      badge: null
    }
  ];

  return (
    <div className="bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav className="flex space-x-1 sm:space-x-4 overflow-x-auto py-2 scrollbar-none">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => onTabChange(tab.key)}
                className={`flex items-center space-x-2 px-3 py-2 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-blue-50 text-blue-800 font-semibold border-b-2 border-blue-600'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-blue-700' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
                {tab.badge !== null && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                      tab.badgeColor === 'rose'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
