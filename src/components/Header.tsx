import React, { useState, useEffect, useRef } from 'react';
import { Bell, Share2, Check, AlertTriangle, Clock, UserX, X, ExternalLink } from 'lucide-react';
import { CompleteDashboardKPIs } from '../utils/kpiEngine';
import { TabKey } from './NavigationTabs';

interface HeaderProps {
  kpis: CompleteDashboardKPIs;
  isLoadingLiveDb?: boolean;
  onLogoClick: () => void;
  onNavigateTab: (tab: TabKey) => void;
  onShareLink: () => void;
  copiedLink?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  kpis,
  isLoadingLiveDb = false,
  onLogoClick,
  onNavigateTab,
  onShareLink,
  copiedLink = false
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifTab, setNotifTab] = useState<'mandates' | 'wpm'>('mandates');
  const panelRef = useRef<HTMLDivElement>(null);

  const urgentMandates = kpis.officials.alerts.filter(
    (a) => a.alertLevel === 'expired' || a.alertLevel === 'critical'
  );
  const missingRapporteurs = kpis.workItems.wiWithoutRapporteurList;
  const totalAlerts = urgentMandates.length + missingRapporteurs.length;

  // Close notification popover on outside click or Esc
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

            {/* DS Notification Center Bell */}
            <div className="relative" ref={panelRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                title="Governance Alert Center (Mandates & Work Programme)"
                className="relative bg-[#f1f5f9] hover:bg-[#e2e8f0] border border-[#dbe2ea] w-[36px] h-[36px] rounded-full flex items-center justify-center cursor-pointer text-[#475569] hover:text-[#003764] transition-colors"
              >
                <Bell className="w-[17px] h-[17px]" />
                {totalAlerts > 0 && (
                  <span className="absolute -top-[3px] -right-[3px] bg-[#ef4444] text-white text-[0.65rem] font-bold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center border-2 border-white">
                    {totalAlerts > 99 ? '99+' : totalAlerts}
                  </span>
                )}
              </button>

              {/* Notification Panel Dropdown */}
              {notifOpen && (
                <div className="fixed sm:absolute top-[56px] sm:top-[44px] right-2 sm:right-0 w-[calc(100vw-16px)] sm:w-[440px] bg-white border border-[#dbe2ea] rounded-[8px] shadow-[0_16px_36px_-4px_rgba(15,23,42,0.16),0_6px_16px_-4px_rgba(15,23,42,0.08)] z-[1000] overflow-hidden">
                  <div className="px-4 py-3 bg-[#003764] text-white flex items-center justify-between">
                    <div className="flex items-center gap-2 font-semibold text-sm">
                      <Bell className="w-4 h-4 text-[#38bdf8]" />
                      <span>Governance Alert Center</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-white/75 hover:text-white p-0.5 cursor-pointer"
                      title="Close (Esc)"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Notification Sub-tabs */}
                  <div className="flex border-b border-[#dbe2ea] bg-[#fafbfc] text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setNotifTab('mandates')}
                      className={`flex-1 py-2.5 px-3 flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                        notifTab === 'mandates'
                          ? 'border-[#0066b2] text-[#0066b2] bg-white'
                          : 'border-transparent text-[#64748b] hover:text-[#1f2937]'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>Mandates</span>
                      <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-[#fee2e2] text-[#dc2626] font-bold">
                        {urgentMandates.length}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setNotifTab('wpm')}
                      className={`flex-1 py-2.5 px-3 flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                        notifTab === 'wpm'
                          ? 'border-[#0066b2] text-[#0066b2] bg-white'
                          : 'border-transparent text-[#64748b] hover:text-[#1f2937]'
                      }`}
                    >
                      <UserX className="w-3.5 h-3.5" />
                      <span>No Rapporteur (WPM)</span>
                      <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-[#fef3c7] text-[#d97706] font-bold">
                        {missingRapporteurs.length}
                      </span>
                    </button>
                  </div>

                  {/* Notification Body */}
                  <div className="max-h-[340px] overflow-y-auto divide-y divide-[#f1f5f9]">
                    {notifTab === 'mandates' ? (
                      urgentMandates.length === 0 ? (
                        <div className="p-6 text-center text-xs text-[#64748b]">
                          No expired or expiring mandates in the current scope.
                        </div>
                      ) : (
                        urgentMandates.slice(0, 20).map((item) => (
                          <div
                            key={item.official.id}
                            onClick={() => {
                              onNavigateTab('officials');
                              setNotifOpen(false);
                            }}
                            className="p-3 hover:bg-[#f1f7fc] transition-colors cursor-pointer flex items-start justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`px-1.5 py-0.2 rounded text-[10px] font-bold uppercase ${
                                    item.alertLevel === 'expired'
                                      ? 'bg-[#fee2e2] text-[#dc2626]'
                                      : 'bg-[#fef3c7] text-[#d97706]'
                                  }`}
                                >
                                  {item.alertLevel === 'expired' ? 'Expired' : `${item.daysRemaining}d left`}
                                </span>
                                <span className="text-xs font-bold text-[#003764] truncate">
                                  {item.official.name}
                                </span>
                              </div>
                              <div className="text-[11px] text-[#64748b] mt-0.5 truncate">
                                {item.committeeName} • {item.official.role} (End: {item.official.termEndDate})
                              </div>
                            </div>
                            <ExternalLink className="w-3.5 h-3.5 text-[#94a3b8] shrink-0 mt-0.5" />
                          </div>
                        ))
                      )
                    ) : missingRapporteurs.length === 0 ? (
                      <div className="p-6 text-center text-xs text-[#64748b]">
                        All active deliverables in this scope have an assigned Rapporteur.
                      </div>
                    ) : (
                      missingRapporteurs.slice(0, 20).map((wi) => (
                        <div
                          key={wi.id}
                          onClick={() => {
                            onNavigateTab('workItems');
                            setNotifOpen(false);
                          }}
                          className="p-3 hover:bg-[#f1f7fc] transition-colors cursor-pointer flex items-start justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5 text-[#d97706] shrink-0" />
                              <span className="text-xs font-bold font-mono text-[#0066b2]">
                                {wi.reference}
                              </span>
                              <span className="text-[10px] text-[#64748b]">({wi.committeeId})</span>
                            </div>
                            <div className="text-[11px] text-[#1f2937] mt-0.5 line-clamp-1">
                              {wi.title}
                            </div>
                          </div>
                          <ExternalLink className="w-3.5 h-3.5 text-[#94a3b8] shrink-0 mt-0.5" />
                        </div>
                      ))
                    )}
                  </div>

                  {/* Footer action */}
                  <div className="px-4 py-2.5 bg-[#fafbfc] border-t border-[#dbe2ea] flex items-center justify-between text-xs">
                    <span className="text-[#64748b]">
                      {notifTab === 'mandates'
                        ? `${urgentMandates.length} mandate alert(s)`
                        : `${missingRapporteurs.length} deliverable(s) without rapporteur`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigateTab(notifTab === 'mandates' ? 'officials' : 'workItems');
                        setNotifOpen(false);
                      }}
                      className="text-[#0066b2] font-semibold hover:underline cursor-pointer"
                    >
                      Open View →
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>
    </>
  );
};
