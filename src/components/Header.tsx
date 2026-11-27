import React from 'react';
import { Committee, FilterState } from '../types';
import { CompleteDashboardKPIs } from '../utils/kpiEngine';
import {
  Calendar,
  Layers,
  AlertTriangle,
  FileSpreadsheet,
  Building2,
  Users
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
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          {/* Logo & Title */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-700 to-sky-600 flex items-center justify-center text-white font-extrabold shadow-md shadow-blue-500/20">
              <span className="text-sm tracking-tight">ETSI</span>
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                  Technical Officer Cockpit
                </h1>
                <span className="bg-blue-100 text-blue-800 text-xs font-semibold px-2.5 py-0.5 rounded-full">
                  TC / ISG / SDG Monitor
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Governance, Contributions, Work Items, Meetings & Milestone Delays
              </p>
            </div>
          </div>

          {/* Controls: Committee, Year, Month, Export */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Committee Switcher */}
            <div className="flex items-center space-x-1.5 bg-slate-100 rounded-lg p-1 border border-slate-200">
              <Building2 className="w-4 h-4 text-slate-500 ml-2" />
              <select
                className="bg-transparent text-sm font-medium text-slate-700 focus:outline-none pr-3 py-1 cursor-pointer"
                value={filter.committeeId}
                onChange={(e) =>
                  onFilterChange({ ...filter, committeeId: e.target.value })
                }
              >
                <option value="ALL">All Technical Bodies (TC + ISG + SDG)</option>
                {committees.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} ({c.type}) - {c.leadTechnicalOfficer}
                  </option>
                ))}
              </select>
            </div>

            {/* Year Selector */}
            <div className="flex items-center space-x-1.5 bg-slate-100 rounded-lg p-1 border border-slate-200">
              <Calendar className="w-4 h-4 text-slate-500 ml-2" />
              <select
                className="bg-transparent text-sm font-medium text-slate-700 focus:outline-none pr-2 py-1 cursor-pointer"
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
            <div className="flex items-center space-x-1.5 bg-slate-100 rounded-lg p-1 border border-slate-200">
              <select
                className="bg-transparent text-sm font-medium text-slate-700 focus:outline-none px-2 py-1 cursor-pointer"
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
            <div className="hidden sm:flex items-center bg-slate-100 rounded-lg p-1 border border-slate-200 text-xs font-medium">
              <button
                onClick={() => onFilterChange({ ...filter, viewMode: 'yearly', month: 0 })}
                className={`px-3 py-1 rounded-md transition-all ${
                  filter.viewMode === 'yearly' && filter.month === 0
                    ? 'bg-white text-blue-700 font-semibold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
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
                className={`px-3 py-1 rounded-md transition-all ${
                  filter.viewMode === 'monthly' && filter.month > 0
                    ? 'bg-white text-blue-700 font-semibold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Monthly Focus
              </button>
            </div>

            {/* Urgent Alerts Pill */}
            {urgentAlertsCount > 0 && (
              <div
                title={`${kpis.officials.urgentCandidatureNeededCount} candidature alerts, ${kpis.workItems.wiWithoutRapporteurCount} WIs without rapporteur`}
                className="flex items-center space-x-1.5 bg-rose-50 text-rose-700 border border-rose-200 px-2.5 py-1 rounded-lg text-xs font-semibold animate-pulse"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{urgentAlertsCount} Action Required</span>
              </div>
            )}

            {/* Export Report Button */}
            <button
              onClick={onExportReport}
              className="flex items-center space-x-1.5 bg-blue-700 hover:bg-blue-800 text-white px-3 py-1.5 rounded-lg text-xs font-medium shadow-sm transition-colors"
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
