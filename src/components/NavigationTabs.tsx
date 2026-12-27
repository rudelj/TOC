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
  | 'externalRelations'
  | 'governance'
  | 'deliveryRisk'
  | 'health360';

interface NavigationTabsProps {
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
  kpis: CompleteDashboardKPIs;
}

interface TabDefinition {
  key: TabKey;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  badge: number | string | null;
  hasPulseDot?: boolean;
  badgeTitle?: string;
}

export const NavigationTabs: React.FC<NavigationTabsProps> = ({
  activeTab,
  onTabChange,
  kpis
}) => {
  const tabs: TabDefinition[] = [
    {
      key: 'overview',
      label: 'Overview & Trends',
      shortLabel: 'Overview',
      icon: LayoutDashboard,
      badge: null
    },
    {
      key: 'meetings',
      label: 'Meetings',
      shortLabel: 'Meetings',
      icon: CalendarCheck,
      badge: kpis.meetings.totalMeetings > 0 ? kpis.meetings.totalMeetings : null
    },
    {
      key: 'members',
      label: 'Members & Churn',
      shortLabel: 'Members',
      icon: Users,
      badge: kpis.members.newMembersCount > 0 ? `+${kpis.members.newMembersCount}` : null
    },
    {
      key: 'contributions',
      label: 'Contributions',
      shortLabel: 'Contribs',
      icon: FileText,
      badge: kpis.contributions.totalContributions > 0 ? kpis.contributions.totalContributions : null
    },
    {
      key: 'workItems',
      label: 'Work Programme (WPM)',
      shortLabel: 'WPM',
      icon: BookmarkCheck,
      badge:
        kpis.workItems.wiWithoutRapporteurCount > 0
          ? kpis.workItems.wiWithoutRapporteurCount
          : null,
      hasPulseDot: kpis.workItems.wiWithoutRapporteurCount > 0,
      badgeTitle: `${kpis.workItems.wiWithoutRapporteurCount} Deliverables without Rapporteur`
    },
    {
      key: 'officials',
      label: 'Officials & Mandates',
      shortLabel: 'Officials',
      icon: UserCheck,
      badge:
        kpis.officials.urgentCandidatureNeededCount > 0
          ? kpis.officials.urgentCandidatureNeededCount
          : null,
      hasPulseDot: kpis.officials.urgentCandidatureNeededCount > 0,
      badgeTitle: `${kpis.officials.urgentCandidatureNeededCount} Expiring/Critical Mandates`
    },
    {
      key: 'externalRelations',
      label: 'External Relations',
      shortLabel: 'Liaisons',
      icon: Share2,
      badge: kpis.externalRelations.totalLS > 0 ? kpis.externalRelations.totalLS : null
    }
  ];

  return (
    <nav className="bg-[#003764] sticky top-0 z-30 shadow-[0_2px_4px_rgba(0,0,0,0.08)]">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6">
        <div className="flex items-center justify-start gap-0.5 overflow-x-auto overflow-y-hidden etsi-nav-scroll">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onTabChange(tab.key)}
                title={tab.badgeTitle}
                className={`relative flex items-center gap-1.5 px-2 lg:px-2.5 py-[10px] text-[0.72rem] lg:text-[0.75rem] font-semibold uppercase tracking-[0.015em] whitespace-nowrap transition-all duration-150 shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-white bg-[#0066b2]'
                    : 'text-[#c7d8ed] hover:text-white hover:bg-white/10'
                }`}
              >
                {tab.hasPulseDot ? (
                  <span className="at-risk-pulse-dot" />
                ) : (
                  <Icon
                    className={`w-[13px] h-[13px] shrink-0 ${
                      isActive ? 'text-white' : 'text-[#c7d8ed]'
                    }`}
                  />
                )}
                <span className="hidden lg:inline">{tab.label}</span>
                <span className="lg:hidden">{tab.shortLabel}</span>
                {tab.badge !== null && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ml-0.5 ${
                      tab.hasPulseDot
                        ? 'bg-[#dc2626]/90 text-white'
                        : 'bg-white/15 text-white/95'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
                {/* DSBI Active Cyan Bottom Bar */}
                {isActive && (
                  <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#38bdf8]" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
