import React, { useState, useEffect } from 'react';
import { CompleteDashboardKPIs } from '../../utils/kpiEngine';
import { FilterState, Official, Committee } from '../../types';
import { KpiCard } from '../common/KpiCard';
import { Pagination } from '../common/Pagination';
import { TbLeadershipSection } from '../common/TbLeadershipSection';
import {
  UserCheck,
  AlertTriangle,
  Clock,
  ShieldCheck,
  Mail,
  Send,
  Copy,
  CheckCircle2,
  ExternalLink,
  X,
  Search
} from 'lucide-react';

interface OfficialsViewProps {
  kpis: CompleteDashboardKPIs;
  filter: FilterState;
  committees?: Committee[];
}

export const OfficialsView: React.FC<OfficialsViewProps> = ({ kpis, filter, committees }) => {
  const { officials } = kpis;

  const warningCount = officials.alerts.filter((a) => a.alertLevel === 'warning').length;
  const normalCount = officials.alerts.filter((a) => a.alertLevel === 'normal').length;

  const [activeDraftModal, setActiveDraftModal] = useState<{
    official: Official;
    committeeName: string;
    subject: string;
    body: string;
    to: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 50;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filter.committeeId, filter.groupCategory, filter.year, filter.month]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveDraftModal(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filteredOfficialsList = officials.officialsList.filter((off) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      off.name.toLowerCase().includes(q) ||
      off.committeeId.toLowerCase().includes(q) ||
      off.role.toLowerCase().includes(q) ||
      off.organization.toLowerCase().includes(q) ||
      (off.email && off.email.toLowerCase().includes(q))
    );
  });

  const handleDraftCallEmail = (official: Official, committeeName: string) => {
    const roleLabel = official.role.replace('_', ' ');
    const commObj = committees?.find((c) => c.id === official.committeeId || c.code === committeeName || c.name === committeeName);
    const toName = commObj?.leadTechnicalOfficer || 'ETSI Technical Officer';
    const toEmail = commObj?.leadTechnicalOfficerEmail || '';
    // Use the real verified mailing list from LISTSERV_DB (never fabricate *_membership@list.etsi.org)
    const committeeMailingList = commObj?.mailingList || toEmail || '';
    const subject = `[ETSI ${committeeName}] CALL FOR CANDIDATURES: Election of ${roleLabel}`;

    const body = `Dear ${committeeName} Members,

In accordance with the ETSI Directives and Technical Working Procedures (TWP), please be informed that the mandate of the current ${roleLabel} of ${committeeName}:

  • Official: ${official.name}
  • Organization: ${official.organization}
  • Current Term End Date: ${official.termEndDate}

is reaching its conclusion.

Therefore, a Call for Candidatures is hereby formally opened for the position of ${roleLabel} of ${committeeName}.

ELECTION DETAILS & NOMINATION REQUIREMENTS:
- Eligible candidates must be designated by an ETSI Full or Associate Member.
- Submissions must include:
  1. A formal letter of support signed by the Member's Official Voting Contact.
  2. A brief Curriculum Vitae (CV) and candidate motivation statement.
- Deadline for nominations: At least 30 days prior to the forthcoming Plenary meeting.

Please submit all candidature packages directly to the ETSI Technical Officer, ${toName}${toEmail ? ` (${toEmail})` : ''}, with copy to the ETSI Secretariat.

Best regards,

${toName}
ETSI Technical Officer
European Telecommunications Standards Institute (ETSI)
06921 Sophia Antipolis CEDEX, France
`;

    // Trigger local Outlook via mailto protocol
    const mailtoUri = `mailto:${encodeURIComponent(committeeMailingList)}?cc=${encodeURIComponent(official.email)}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    const isEmbedded = new URLSearchParams(window.location.search).get('embedded') === '1';
    if (isEmbedded && window.parent && window.parent !== window) {
      window.parent.postMessage(
        {
          type: 'toc:openDraftModal',
          roleLabel,
          committeeName,
          to: committeeMailingList,
          subject,
          body,
          mailtoUrl: mailtoUri
        },
        '*'
      );
      return;
    }

    setActiveDraftModal({
      official,
      committeeName,
      subject,
      body,
      to: committeeMailingList
    });
    setCopied(false);

    // Open Outlook locally
    window.location.href = mailtoUri;
  };

  const handleCopyText = () => {
    if (!activeDraftModal) return;
    const fullText = `To: ${activeDraftModal.to}\nSubject: ${activeDraftModal.subject}\n\n${activeDraftModal.body}`;
    navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const selectedComm = committees?.find((c) => c.id === filter.committeeId);
  const periodLabel = filter.month === 0
    ? `Year ${filter.year} (Full Year)`
    : `${new Date(filter.year, filter.month - 1).toLocaleString('default', { month: 'long' })} ${filter.year}`;

  const committeeTitle = selectedComm
    ? `${selectedComm.code} (${selectedComm.type}) - ${selectedComm.name}`
    : filter.groupCategory === 'TC'
    ? 'All Technical Committees (19 TCs Consolidated)'
    : filter.groupCategory === 'ISG'
    ? 'All Industry Specification Groups (15 ISGs Consolidated)'
    : filter.groupCategory === 'SDG'
    ? 'All Software Development Groups (4 SDGs Consolidated)'
    : filter.groupCategory === 'OTHER'
    ? 'All Special Committees & Other TBs (5 Bodies Consolidated)'
    : `All Technical Bodies (${committees?.length || 0} Committees Consolidated)`;

  return (
    <div className="space-y-6">
      {/* Scope Banner matching tnm.etsi.org/ds Executive Hero Gradient */}
      <div className="bg-gradient-to-br from-[#0f172a] via-[#003764] to-[#005a9c] text-white rounded-[8px] p-5 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.06)] border border-[#1e293b]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-[#38bdf8] text-[0.72rem] font-bold uppercase tracking-[0.06em]">
              <span className="w-2 h-2 rounded-full bg-[#38bdf8] inline-block" />
              <span>Officials &amp; Mandates Governance</span>
              <span>•</span>
              <span>{periodLabel}</span>
            </div>
            <h2 className="text-[1.35rem] font-bold mt-1 tracking-tight text-white">{committeeTitle}</h2>
            {selectedComm ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#cbd5e1] mt-2">
                <span>{selectedComm.description}</span>
                <span className="hidden sm:inline text-white/30">•</span>
                <span className="inline-flex items-center space-x-1.5 bg-white/12 backdrop-blur-xs px-2.5 py-0.5 rounded-full text-white font-medium border border-white/20">
                  <UserCheck className="w-3.5 h-3.5 text-[#38bdf8]" />
                  <span>Lead Technical Officer: <strong className="text-white font-bold">{selectedComm.leadTechnicalOfficer}</strong></span>
                </span>
              </div>
            ) : (
              <p className="text-xs text-[#cbd5e1] mt-1 max-w-3xl">
                Governance, term expiration countdowns, and election succession planning across all active ETSI Technical Bodies.
              </p>
            )}
          </div>
          <div className="flex items-center space-x-3 bg-white/10 backdrop-blur-sm px-4 py-2.5 rounded-[8px] border border-white/15 shrink-0">
            <UserCheck className="w-5 h-5 text-[#38bdf8]" />
            <div className="text-right">
              <div className="text-[11px] text-[#cbd5e1] font-medium">Active Officials</div>
              <div className="text-base font-bold text-white">
                {officials.totalOfficials} in Scope
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Active Officials Leadership Section (TB Leadership / TOP View) */}
      {selectedComm && (
        <TbLeadershipSection
          officials={officials.officialsList}
          committeeName={selectedComm.code}
        />
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Total Officials"
          value={officials.totalOfficials}
          subtitle="Chairs, Vice-Chairs, WG Leaders"
          icon={UserCheck}
          color="blue"
          badge={{
            text: 'Governance Roster',
            variant: 'info'
          }}
        />

        <KpiCard
          title="Urgent Call for Candidatures"
          value={officials.urgentCandidatureNeededCount}
          subtitle="Mandates expiring in <90 days or expired"
          icon={AlertTriangle}
          color={officials.urgentCandidatureNeededCount > 0 ? 'red' : 'green'}
          badge={{
            text: officials.urgentCandidatureNeededCount > 0 ? 'Immediate Action' : 'No Expirations',
            variant: officials.urgentCandidatureNeededCount > 0 ? 'danger' : 'success'
          }}
        />

        <KpiCard
          title="Upcoming Expirations"
          value={warningCount}
          subtitle="Mandates ending within 3 to 6 months"
          icon={Clock}
          color="amber"
          badge={{
            text: 'Succession Planning',
            variant: 'warning'
          }}
        />

        <KpiCard
          title="Safe Mandates"
          value={normalCount}
          subtitle="Term valid for > 6 months"
          icon={ShieldCheck}
          color="green"
          badge={{
            text: 'Secured Leadership',
            variant: 'success'
          }}
        />
      </div>

      {/* Anticipate Calls for Candidatures Alert Cards */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Mandate Countdown & Election Anticipation
            </h3>
            <p className="text-xs text-slate-500">
              Technical Officers must launch calls for candidatures at least 30-60 days before plenary elections.
            </p>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            Timeline benchmarked against reference period
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {officials.alerts.map((itemAlert) => {
            const { official, alertLevel, daysRemaining, recommendation, committeeName } = itemAlert;
            const commObj = committees?.find((c) => c.id === official.committeeId || c.code === committeeName || c.name === committeeName);
            const toName = commObj?.leadTechnicalOfficer;

            const cardBorder =
              alertLevel === 'expired'
                ? 'border-rose-400 bg-rose-50/50'
                : alertLevel === 'critical'
                ? 'border-rose-300 bg-rose-50/30'
                : alertLevel === 'warning'
                ? 'border-amber-300 bg-amber-50/30'
                : 'border-slate-200 bg-white';

            const badgeBg =
              alertLevel === 'expired'
                ? 'bg-rose-600 text-white'
                : alertLevel === 'critical'
                ? 'bg-rose-100 text-rose-800'
                : alertLevel === 'warning'
                ? 'bg-amber-100 text-amber-800'
                : 'bg-emerald-100 text-emerald-800';

            return (
              <div
                key={official.id}
                className={`rounded-[8px] border p-4 shadow-sm flex flex-col justify-between ${cardBorder}`}
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        {committeeName} • {official.role.replace('_', ' ')}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900 mt-0.5">{official.name}</h4>
                      <p className="text-xs text-slate-600">{official.organization}</p>
                    </div>
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${badgeBg}`}>
                      {alertLevel === 'expired'
                        ? 'Expired'
                        : alertLevel === 'critical'
                        ? `${daysRemaining} days left`
                        : alertLevel === 'warning'
                        ? `${Math.round(daysRemaining / 30)} mo left`
                        : 'Active'}
                    </span>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-200/60 space-y-1 text-xs">
                    {toName && (
                      <div className="flex items-center justify-between text-slate-600">
                        <span>Lead TO (ETSI):</span>
                        <span className="font-semibold text-blue-700">{toName}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Term Start:</span>
                      <span className="font-medium text-slate-800">{official.termStartDate}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Term End:</span>
                      <span className="font-bold text-slate-900">{official.termEndDate}</span>
                    </div>
                  </div>

                  <div className="mt-3 p-2.5 rounded-lg bg-white/80 border border-slate-200/60 text-xs">
                    <span className="font-semibold text-slate-800">Recommendation:</span>
                    <p className="text-slate-600 mt-0.5 text-[11px]">{recommendation}</p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <a
                    href={`mailto:${official.email}`}
                    className="text-xs text-slate-600 hover:text-blue-700 flex items-center space-x-1"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Contact Official</span>
                  </a>

                  {(alertLevel === 'critical' || alertLevel === 'expired') && (
                    <button
                      onClick={() => handleDraftCallEmail(official, committeeName)}
                      title="Open Outlook to draft call for candidatures email"
                      className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold flex items-center space-x-1.5 shadow-sm transition-colors hover:scale-105 active:scale-95"
                    >
                      <Send className="w-3 h-3" />
                      <span>Draft Call</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Draft Call Confirmation & Text Modal */}
      {activeDraftModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-[12px] max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-[8px] bg-rose-100 text-rose-700 flex items-center justify-center">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-slate-900">
                    Outlook Launched & Pre-filled Draft
                  </h4>
                  <p className="text-xs text-slate-500">
                    Call for candidatures for the position of{' '}
                    <span className="font-semibold text-slate-700">
                      {activeDraftModal.official.role.replace('_', ' ')}
                    </span>{' '}
                    ({activeDraftModal.committeeName})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveDraftModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-[8px] text-xs text-emerald-800 flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>
                <strong>Outlook was launched on your computer:</strong> your local email client opens
                with the recipient, subject line, and official ETSI template pre-filled.
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>Generated email content:</span>
                <span className="text-slate-400 text-[11px]">Recipient: {activeDraftModal.to}</span>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-[8px] text-xs font-mono text-slate-700 max-h-56 overflow-y-auto whitespace-pre-wrap">
                {activeDraftModal.body}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <button
                onClick={handleCopyText}
                className="px-3 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center space-x-1.5 transition-colors"
              >
                {copied ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span className="text-emerald-700">Text copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-slate-500" />
                    <span>Copy text</span>
                  </>
                )}
              </button>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() =>
                    handleDraftCallEmail(
                      activeDraftModal.official,
                      activeDraftModal.committeeName
                    )
                  }
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center space-x-1.5 shadow-sm transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Reopen in Outlook</span>
                </button>
                <button
                  onClick={() => setActiveDraftModal(null)}
                  className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Official Directory Table matching DS .table-card */}
      <div className="ds-table-card">
        <div className="ds-table-header-bar">
          <div>
            <h3 className="text-[0.95rem] font-bold text-[#1f2937] flex items-center gap-2">
              <span>Officials Governance Directory</span>
              <span className="text-[0.8rem] font-medium text-[#64748b]">
                ({filteredOfficialsList.length} result{filteredOfficialsList.length > 1 ? 's' : ''})
              </span>
            </h3>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#94a3b8] absolute left-2.5 top-2.5" />
            <input
              type="text"
              data-ds-search="true"
              placeholder="Search official, committee, org (/)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="ds-input !pl-8 !py-1.5 !text-xs !w-64"
            />
          </div>
        </div>

        <div className="overflow-x-auto max-h-[calc(100vh-280px)]">
          <table className="ds-etsi-table">
            <thead>
              <tr>
                <th>Official Name</th>
                <th>Committee</th>
                <th>Role</th>
                <th>Organization</th>
                <th>Term Start</th>
                <th>Term End</th>
                <th>Email</th>
                <th className="text-center">Mandate Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredOfficialsList.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((off) => {
                const alertInfo = officials.alerts.find((a) => a.official.id === off.id);
                return (
                  <tr key={off.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900">{off.name}</td>
                    <td className="py-3 px-4 font-medium text-slate-700">{off.committeeId}</td>
                    <td className="py-3 px-4">
                      <span className="font-semibold px-2 py-0.5 rounded text-[11px] bg-blue-100 text-blue-800">
                        {off.role.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{off.organization}</td>
                    <td className="py-3 px-4 text-slate-600">{off.termStartDate}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{off.termEndDate}</td>
                    <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">{off.email}</td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          alertInfo?.alertLevel === 'expired'
                            ? 'bg-rose-100 text-rose-800'
                            : alertInfo?.alertLevel === 'critical'
                            ? 'bg-rose-100 text-rose-800'
                            : alertInfo?.alertLevel === 'warning'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {alertInfo?.alertLevel === 'expired'
                          ? 'Expired'
                          : alertInfo?.alertLevel === 'critical'
                          ? 'Expires Soon'
                          : alertInfo?.alertLevel === 'warning'
                          ? 'Renewal Pending'
                          : 'Valid'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pagination
          currentPage={currentPage}
          totalItems={filteredOfficialsList.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
        />
      </div>
    </div>
  );
};
