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
import { OfficialsView } from './components/views/OfficialsView';
import { ExternalRelationsView } from './components/views/ExternalRelationsView';
import { DataManagementView } from './components/views/DataManagementView';

export function App() {
  // Master data states
  const [committees, setCommittees] = useState(COMMITTEES);
  const [meetings, setMeetings] = useState(MEETINGS);
  const [members, setMembers] = useState(MEMBERS);
  const [contributions, setContributions] = useState(CONTRIBUTIONS);
  const [workItems, setWorkItems] = useState(WORK_ITEMS);
  const [officials, setOfficials] = useState(OFFICIALS);
  const [liaisons, setLiaisons] = useState(LIAISONS);

  // Filter state
  const [filter, setFilter] = useState<FilterState>({
    committeeId: 'ALL',
    year: 2025,
    month: 0, // 0 = all year
    viewMode: 'yearly'
  });

  // Active navigation tab
  const [activeTab, setActiveTab] = useState<TabKey>('overview');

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

  // Handler for custom data import
  const handleImportData = (incoming: any) => {
    if (incoming.committees) setCommittees(incoming.committees);
    if (incoming.meetings) setMeetings(incoming.meetings);
    if (incoming.members) setMembers(incoming.members);
    if (incoming.contributions) setContributions(incoming.contributions);
    if (incoming.workItems) setWorkItems(incoming.workItems);
    if (incoming.officials) setOfficials(incoming.officials);
    if (incoming.liaisons) setLiaisons(incoming.liaisons);
  };

  // Handler for resetting data to initial demo state
  const handleResetData = () => {
    setCommittees(COMMITTEES);
    setMeetings(MEETINGS);
    setMembers(MEMBERS);
    setContributions(CONTRIBUTIONS);
    setWorkItems(WORK_ITEMS);
    setOfficials(OFFICIALS);
    setLiaisons(LIAISONS);
  };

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
    a.download = `ETSI-TO-Report-${filter.committeeId}-${filter.year}${filter.month > 0 ? `-M${filter.month}` : ''}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Header with committee, period, and alert controls */}
      <Header
        committees={committees}
        filter={filter}
        onFilterChange={setFilter}
        kpis={kpis}
        onExportReport={handleExportReport}
      />

      {/* Navigation tabs */}
      <NavigationTabs activeTab={activeTab} onTabChange={setActiveTab} kpis={kpis} />

      {/* Main View Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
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

        {activeTab === 'workItems' && <WorkItemsView kpis={kpis} filter={filter} />}

        {activeTab === 'officials' && <OfficialsView kpis={kpis} filter={filter} />}

        {activeTab === 'externalRelations' && (
          <ExternalRelationsView kpis={kpis} filter={filter} />
        )}

        {activeTab === 'data' && (
          <DataManagementView
            committees={committees}
            meetings={meetings}
            members={members}
            contributions={contributions}
            workItems={workItems}
            officials={officials}
            liaisons={liaisons}
            onImportData={handleImportData}
            onResetData={handleResetData}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
          <div className="flex items-center space-x-2">
            <span className="font-bold text-blue-900">ETSI Technical Officer Cockpit</span>
            <span>•</span>
            <span>European Telecommunications Standards Institute</span>
          </div>
          <div>
            <span>Directives & Procedures Compliant • TC / ISG / SDG Monitoring</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
