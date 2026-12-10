import React, { useState } from 'react';
import { Committee, FilterState, GroupCategoryFilter } from '../types';
import { CompleteDashboardKPIs } from '../utils/kpiEngine';
import {
  Calendar,
  AlertTriangle,
  FileSpreadsheet,
  Building2,
  Layers,
  ChevronDown,
  Share2,
  Check
} from 'lucide-react';
import { SearchableCommitteeSelect } from './common/SearchableCommitteeSelect';

interface HeaderProps {
  committees: Committee[];
  filter: FilterState;
  onFilterChange: (newFilter: FilterState) => void;
  kpis: CompleteDashboardKPIs;
  onExportReport: () => void;
  isLiveDb?: boolean;
  isLoadingLiveDb?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  committees,
  filter,
  onFilterChange,
  kpis,
  onExportReport,
  isLiveDb = false,
  isLoadingLiveDb = false
}) => {
  const currentYear = filter.year;
  const currentMonth = filter.month;
  const currentCategory: GroupCategoryFilter = filter.groupCategory || 'ALL';

  const tcs = committees.filter((c) => c.type === 'TC');
  const isgs = committees.filter((c) => c.type === 'ISG');
  const sdgs = committees.filter((c) => c.type === 'SDG');
  const others = committees.filter((c) => c.type === 'SC' || c.type === 'TB');

  // Filter committees displayed in the dropdown based on selected group category
  const visibleCommittees = committees.filter((c) => {
    if (currentCategory === 'ALL') return true;
    if (currentCategory === 'OTHER') return c.type === 'SC' || c.type === 'TB';
    return c.type === currentCategory;
  });

  const handleCategoryChange = (category: GroupCategoryFilter) => {
    // If currently selected committee does not belong to the new category, reset to 'ALL'
    let newCommitteeId = filter.committeeId;
    if (newCommitteeId !== 'ALL') {
      const selectedComm = committees.find((c) => c.id === newCommitteeId);
      if (selectedComm) {
        if (category === 'TC' && selectedComm.type !== 'TC') newCommitteeId = 'ALL';
        else if (category === 'ISG' && selectedComm.type !== 'ISG') newCommitteeId = 'ALL';
        else if (category === 'SDG' && selectedComm.type !== 'SDG') newCommitteeId = 'ALL';
        else if (category === 'OTHER' && selectedComm.type !== 'SC' && selectedComm.type !== 'TB') newCommitteeId = 'ALL';
      }
    }

    onFilterChange({
      ...filter,
      groupCategory: category,
      committeeId: newCommitteeId
    });
  };

  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyShareLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const urgentAlertsCount =
    kpis.officials.urgentCandidatureNeededCount +
    kpis.workItems.wiWithoutRapporteurCount;

  return (
    <header className="bg-white border-b border-[#dbe2ea] sticky top-0 z-30 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
      {/* DSBI Top Progress/Accent Line */}
      <div className="h-[3px] w-full bg-gradient-to-r from-[#0072ce] to-[#38bdf8]"></div>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main top header */}
        <div className="py-2.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          {/* Brand Section matching DSBI */}
          <div className="flex items-center space-x-3.5">
            <img
              src="./etsi_logo.png"
              alt="ETSI Logo"
              className="h-9 w-auto cursor-pointer hover:opacity-95 transition-opacity"
            />
            <div className="w-[1px] h-7 bg-[#dbe2ea]"></div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-lg font-bold text-[#003764] tracking-tight">
                  Technical Officer Cockpit (TOC)
                </h1>
                <span className="bg-[#e0f2fe] text-[#0066b2] text-[10px] font-bold px-2 py-0.5 rounded-full border border-[#bae6fd]">
                  {committees.length} Technical Bodies
                </span>
                {isLiveDb ? (
                  <span
                    title="Direct live connection to ETSI SQL Server (etsibase - NGPPDB, DSDB & WPMDB)"
                    className="inline-flex items-center space-x-1 bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-200 shadow-xs"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span>Live SQL: etsibase</span>
                  </span>
                ) : isLoadingLiveDb ? (
                  <span className="inline-flex items-center space-x-1 bg-sky-50 text-sky-700 text-[10px] font-bold px-2 py-0.5 rounded-full border border-sky-200 animate-pulse">
                    <span>Connecting SQL...</span>
                  </span>
                ) : (
                  <span
                    title="Operating on local baseline data. Connect via VPN to etsibase for live queries."
                    className="inline-flex items-center space-x-1 bg-slate-100 text-slate-600 text-[10px] font-medium px-2 py-0.5 rounded-full border border-slate-200"
                  >
                    <span>Baseline Cache</span>
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#64748b]">
                Standardization Governance, Contributions, Work Items & Rapporteur Health
              </p>
            </div>
          </div>

          {/* Controls: Committee, Year, Month, Export */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Searchable Committee Switcher with typeahead / initials search */}
            <SearchableCommitteeSelect
              committees={committees}
              selectedId={filter.committeeId}
              groupCategory={currentCategory}
              onSelect={(committeeId) => onFilterChange({ ...filter, committeeId })}
            />

            {/* Year Selector */}
            <div className="flex items-center space-x-1.5 bg-[#f8fafc] rounded-md px-2 py-1 border border-[#dbe2ea] hover:border-[#0066b2] transition-colors">
              <Calendar className="w-3.5 h-3.5 text-[#64748b]" />
              <select
                className="bg-transparent text-xs font-semibold text-[#1f2937] focus:outline-none pr-1 py-0.5 cursor-pointer"
                value={currentYear}
                onChange={(e) =>
                  onFilterChange({ ...filter, year: parseInt(e.target.value, 10) })
                }
              >
                <option value={2024}>2024</option>
                <option value={2025}>2025</option>
                <option value={2026}>2026</option>
              </select>
            </div>

            {/* Month Selector */}
            <div className="flex items-center space-x-1.5 bg-[#f8fafc] rounded-md px-2 py-1 border border-[#dbe2ea] hover:border-[#0066b2] transition-colors">
              <select
                className="bg-transparent text-xs font-semibold text-[#1f2937] focus:outline-none px-1 py-0.5 cursor-pointer"
                value={currentMonth}
                onChange={(e) => {
                  const m = parseInt(e.target.value, 10);
                  onFilterChange({
                    ...filter,
                    month: m,
                    viewMode: m === 0 ? 'yearly' : 'monthly'
                  });
                }}
              >
                <option value={0}>Whole Year View</option>
                <option value={1}>January</option>
                <option value={2}>February</option>
                <option value={3}>March</option>
                <option value={4}>April</option>
                <option value={5}>May</option>
                <option value={6}>June</option>
                <option value={7}>July</option>
                <option value={8}>August</option>
                <option value={9}>September</option>
                <option value={10}>October</option>
                <option value={11}>November</option>
                <option value={12}>December</option>
              </select>
            </div>

            {/* View Mode Toggle Pill */}
            <div className="hidden sm:flex items-center bg-[#f1f5f9] rounded-md p-0.5 border border-[#dbe2ea] text-xs font-semibold">
              <button
                onClick={() => onFilterChange({ ...filter, viewMode: 'yearly', month: 0 })}
                className={`px-2.5 py-1 rounded transition-all text-[11px] ${
                  filter.viewMode === 'yearly' && filter.month === 0
                    ? 'bg-white text-[#0066b2] font-bold shadow-sm'
                    : 'text-[#64748b] hover:text-[#1f2937]'
                }`}
              >
                Yearly
              </button>
              <button
                onClick={() =>
                  onFilterChange({
                    ...filter,
                    viewMode: 'monthly',
                    month: filter.month === 0 ? 1 : filter.month
                  })
                }
                className={`px-2.5 py-1 rounded transition-all text-[11px] ${
                  filter.viewMode === 'monthly' && filter.month > 0
                    ? 'bg-white text-[#0066b2] font-bold shadow-sm'
                    : 'text-[#64748b] hover:text-[#1f2937]'
                }`}
              >
                Monthly
              </button>
            </div>

            {/* Urgent Alerts Pill */}
            {urgentAlertsCount > 0 && (
              <div
                title={`${kpis.officials.urgentCandidatureNeededCount} candidature alerts, ${kpis.workItems.wiWithoutRapporteurCount} WIs without rapporteur`}
                className="flex items-center space-x-1.5 bg-[#fee2e2] text-[#dc2626] border border-[#fca5a5] px-2 py-1 rounded-md text-[11px] font-bold"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{urgentAlertsCount} Alert{urgentAlertsCount > 1 ? 's' : ''}</span>
              </div>
            )}

            {/* Export Report Button (DSBI button style) */}
            <button
              onClick={onExportReport}
              className="flex items-center space-x-1.5 bg-[#0066b2] hover:bg-[#005a9c] text-white px-3 py-1.5 rounded-md text-xs font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export Dossier</span>
            </button>

            {/* Share / Copy URL Link button for colleagues */}
            <button
              onClick={handleCopyShareLink}
              title="Copier le lien direct de cette page pour vos collègues"
              className="flex items-center space-x-1.5 bg-[#f8fafc] hover:bg-[#f1f5f9] text-[#0066b2] border border-[#cbd5e1] hover:border-[#0066b2] px-3 py-1.5 rounded-md text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700 font-bold">Lien copié !</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5 text-[#0066b2]" />
                  <span>Partager la page</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Group Category Filter Pills Bar */}
        <div className="py-2 border-t border-[#edf2f7] flex items-center justify-between text-xs overflow-x-auto gap-2">
          <div className="flex items-center space-x-1">
            <span className="text-[11px] font-semibold text-[#64748b] uppercase tracking-wider mr-1.5 flex items-center">
              <Layers className="w-3.5 h-3.5 mr-1 text-[#0066b2]" /> Group Filter:
            </span>

            {/* All Groups Pill */}
            <button
              onClick={() => handleCategoryChange('ALL')}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all flex items-center space-x-1.5 ${
                currentCategory === 'ALL'
                  ? 'bg-[#003764] text-white shadow-sm font-semibold'
                  : 'bg-[#f1f5f9] text-[#475569] hover:bg-[#e2e8f0]'
              }`}
            >
              <span>All Groups</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  currentCategory === 'ALL' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {committees.length}
              </span>
            </button>

            {/* Technical Committees (TC) */}
            <button
              onClick={() => handleCategoryChange('TC')}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all flex items-center space-x-1.5 ${
                currentCategory === 'TC'
                  ? 'bg-[#0066b2] text-white shadow-sm font-semibold'
                  : 'bg-[#f1f5f9] text-[#475569] hover:bg-[#e2e8f0]'
              }`}
            >
              <span>TC (Technical Committees)</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  currentCategory === 'TC' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {tcs.length}
              </span>
            </button>

            {/* Industry Specification Groups (ISG) */}
            <button
              onClick={() => handleCategoryChange('ISG')}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all flex items-center space-x-1.5 ${
                currentCategory === 'ISG'
                  ? 'bg-[#0284c7] text-white shadow-sm font-semibold'
                  : 'bg-[#f1f5f9] text-[#475569] hover:bg-[#e2e8f0]'
              }`}
            >
              <span>ISG (Industry Specification Groups)</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  currentCategory === 'ISG' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {isgs.length}
              </span>
            </button>

            {/* Software Development Groups (SDG) */}
            <button
              onClick={() => handleCategoryChange('SDG')}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all flex items-center space-x-1.5 ${
                currentCategory === 'SDG'
                  ? 'bg-[#059669] text-white shadow-sm font-semibold'
                  : 'bg-[#f1f5f9] text-[#475569] hover:bg-[#e2e8f0]'
              }`}
            >
              <span>SDG (Software Dev Groups)</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  currentCategory === 'SDG' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {sdgs.length}
              </span>
            </button>

            {/* Special Committees & Other TBs */}
            <button
              onClick={() => handleCategoryChange('OTHER')}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all flex items-center space-x-1.5 ${
                currentCategory === 'OTHER'
                  ? 'bg-[#7c3aed] text-white shadow-sm font-semibold'
                  : 'bg-[#f1f5f9] text-[#475569] hover:bg-[#e2e8f0]'
              }`}
            >
              <span>SC & Other TBs</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  currentCategory === 'OTHER' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {others.length}
              </span>
            </button>
          </div>

          {/* Quick status indicator */}
          <div className="hidden lg:flex items-center text-[11px] text-[#64748b]">
            <span>Active Scope: </span>
            <span className="font-semibold text-[#003764] ml-1">
              {filter.committeeId === 'ALL'
                ? currentCategory === 'ALL'
                  ? `All ${committees.length} ETSI Bodies`
                  : `All ${visibleCommittees.length} ${currentCategory}s`
                : committees.find((c) => c.id === filter.committeeId)?.name || filter.committeeId}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
