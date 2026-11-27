import React from 'react';
import { Committee, FilterState } from '../types';
import { CompleteDashboardKPIs } from '../utils/kpiEngine';
import {
  Calendar,
  AlertTriangle,
  FileSpreadsheet,
  Building2
} from 'lucide-react';

interface HeaderProps {
  committees: Committee[];
  filter: FilterState;
  onFilterChange: (newFilter: FilterState) => void;
  kpis: CompleteDashboardKPIs;
  onExportReport: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  committees,
  filter,
  onFilterChange,
  kpis,
  onExportReport
}) => {
  const currentYear = filter.year;
  const currentMonth = filter.month;

  const urgentAlertsCount =
    kpis.officials.urgentCandidatureNeededCount +
    kpis.workItems.wiWithoutRapporteurCount;

  return (
    <header className="bg-white border-b border-[#dbe2ea] sticky top-0 z-30 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
      {/* DSBI Top Progress/Accent Line */}
      <div className="h-[3px] w-full bg-gradient-to-r from-[#0072ce] to-[#38bdf8]"></div>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="py-2.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          {/* Brand Section matching DSBI */}
          <div className="flex items-center space-x-3.5">
            <img
              src="/etsi_logo.png"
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
                  TC / ISG / SDG
                </span>
              </div>
              <p className="text-[11px] text-[#64748b]">
                Standardization Governance, Contributions, Work Items & Rapporteur Health
              </p>
            </div>
          </div>

          {/* Controls: Committee, Year, Month, Export */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Committee Switcher */}
            <div className="flex items-center space-x-1.5 bg-[#f8fafc] rounded-md px-2 py-1 border border-[#dbe2ea] hover:border-[#0066b2] transition-colors">
              <Building2 className="w-3.5 h-3.5 text-[#64748b]" />
              <select
                className="bg-transparent text-xs font-semibold text-[#1f2937] focus:outline-none pr-2 py-0.5 cursor-pointer"
                value={filter.committeeId}
                onChange={(e) =>
                  onFilterChange({ ...filter, committeeId: e.target.value })
                }
              >
                <option value="ALL">All Technical Bodies (Consolidated)</option>
                {committees.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} ({c.type}) - {c.leadTechnicalOfficer}
                  </option>
                ))}
              </select>
            </div>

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
                <span>{urgentAlertsCount} Action Required</span>
              </div>
            )}

            {/* Export Report Button (DSBI button style) */}
            <button
              onClick={onExportReport}
              className="flex items-center space-x-1.5 bg-[#0066b2] hover:bg-[#005a9c] text-white px-3 py-1.5 rounded-md text-xs font-semibold shadow-sm transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export Dossier</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
