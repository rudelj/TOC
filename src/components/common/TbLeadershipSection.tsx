import React, { useState } from 'react';
import { Official } from '../../types';
import { Shield, Mail, Users, Layers } from 'lucide-react';

interface TbLeadershipSectionProps {
  officials: Official[];
  committeeName?: string;
  className?: string;
}

export const TbLeadershipSection: React.FC<TbLeadershipSectionProps> = ({
  officials,
  committeeName,
  className = ''
}) => {
  if (!officials || officials.length === 0) {
    return null;
  }

  // Partition plenary vs working groups
  const plenaryOfficials = officials.filter(
    (o) => !o.bodyType || o.bodyType === 'TC' || o.bodyType === 'ISG' || o.bodyType === 'SDG' || o.bodyType === 'SC' || o.bodyType === 'TB'
  );
  const wgOfficials = officials.filter((o) => o.bodyType === 'WG');

  const hasSubgroups = plenaryOfficials.length > 0 && wgOfficials.length > 0;
  const [activeScope, setActiveScope] = useState<'plenary' | 'wg' | 'all'>('plenary');

  const displayedOfficials = !hasSubgroups
    ? officials
    : activeScope === 'plenary'
    ? plenaryOfficials
    : activeScope === 'wg'
    ? wgOfficials
    : officials;

  // Get initials for round badge (ignoring title like Mr./Mrs./Dr.)
  const getInitials = (official: Official) => {
    const raw = official.cleanName || official.name;
    const parts = raw
      .replace(/^(Mr\.|Mrs\.|Ms\.|Dr\.|Prof\.|Ing\.)\s+/i, '')
      .trim()
      .split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return (parts[0]?.substring(0, 2) || 'TB').toUpperCase();
  };

  // Badge styling depending on role
  const getRoleBadgeStyle = (rawRole: string = '', role: string = '') => {
    const r = (rawRole || role).toLowerCase();
    if (r.includes('chair') && !r.includes('vice')) {
      return 'bg-[#e0f2fe] text-[#0066b2] border-[#bae6fd]';
    }
    if (r.includes('vice')) {
      return 'bg-[#ede9fe] text-[#6d28d9] border-[#ddd6fe]';
    }
    if (r.includes('secretary')) {
      return 'bg-[#f1f5f9] text-[#334155] border-[#cbd5e1]';
    }
    if (r.includes('techn') || r.includes('officer')) {
      return 'bg-[#dbeafe] text-[#1d4ed8] border-[#bfdbfe]';
    }
    if (r.includes('supp') || r.includes('coord') || r.includes('assist')) {
      return 'bg-[#e0e7ff] text-[#4338ca] border-[#c7d2fe]';
    }
    return 'bg-[#f8fafc] text-[#475569] border-[#e2e8f0]';
  };

  return (
    <div className={`bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden ${className}`}>
      {/* Header bar matching user screenshot */}
      <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-2.5">
          <div className="p-1.5 rounded-lg bg-[#e0f2fe] text-[#0066b2]">
            <Shield className="w-5 h-5 text-[#0066b2]" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight flex items-center space-x-2">
              <span>Technical Body Active Officials (TB Leadership)</span>
              {committeeName && (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  {committeeName}
                </span>
              )}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Active Chairmen, Vice-Chairmen, and assigned ETSI Technical Support Officers.
            </p>
          </div>
        </div>

        {/* Scope Pill Toggle when committee has working groups */}
        <div className="flex items-center space-x-2">
          {hasSubgroups && (
            <div className="flex items-center bg-[#f1f5f9] p-0.5 rounded-lg border border-[#e2e8f0] text-xs">
              <button
                onClick={() => setActiveScope('plenary')}
                className={`px-2.5 py-1 rounded-md transition-all font-semibold ${
                  activeScope === 'plenary'
                    ? 'bg-white text-[#0066b2] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Plenary ({plenaryOfficials.length})
              </button>
              <button
                onClick={() => setActiveScope('wg')}
                className={`px-2.5 py-1 rounded-md transition-all font-semibold ${
                  activeScope === 'wg'
                    ? 'bg-white text-[#0066b2] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Working Groups ({wgOfficials.length})
              </button>
              <button
                onClick={() => setActiveScope('all')}
                className={`px-2.5 py-1 rounded-md transition-all font-semibold ${
                  activeScope === 'all'
                    ? 'bg-white text-[#0066b2] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All ({officials.length})
              </button>
            </div>
          )}

          {!hasSubgroups && (
            <span className="hidden sm:inline-flex items-center space-x-1.5 text-xs text-slate-600 bg-slate-50 border border-slate-200/80 px-2.5 py-1 rounded-full font-medium">
              <Users className="w-3.5 h-3.5 text-slate-500" />
              <span>{officials.length} active official{officials.length > 1 ? 's' : ''}</span>
            </span>
          )}
        </div>
      </div>

      {/* Leadership Cards Grid matching user screenshot */}
      <div className="p-5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayedOfficials.map((official) => {
            const initials = getInitials(official);
            const displayRole = official.rawRole || official.role;
            const badgeClasses = getRoleBadgeStyle(official.rawRole, official.role);

            return (
              <div
                key={official.id}
                className="flex items-start space-x-3.5 p-3.5 rounded-xl border border-slate-200/80 bg-white hover:border-[#0066b2]/40 hover:shadow-xs transition-all"
              >
                {/* Initials Circle */}
                <div className="w-10 h-10 rounded-full bg-[#e0f2fe] text-[#0066b2] font-bold text-xs flex items-center justify-center shrink-0 border border-[#bae6fd]">
                  {initials}
                </div>

                {/* Details */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${badgeClasses}`}>
                      {displayRole}
                    </span>
                    {official.bodyType === 'WG' && official.subgroupTitle && (
                      <span className="text-[9px] font-semibold px-1.5 py-0.2 rounded bg-amber-50 text-amber-800 border border-amber-200 truncate max-w-[140px]" title={official.subgroupTitle}>
                        WG
                      </span>
                    )}
                  </div>

                  <h4 className="text-sm font-bold text-slate-900 mt-1 truncate" title={official.name}>
                    {official.name}
                  </h4>

                  <p className="text-xs text-slate-600 truncate mt-0.5" title={official.organization}>
                    {official.organization}
                  </p>

                  {official.email && (
                    <a
                      href={`mailto:${official.email}`}
                      className="text-[11px] text-[#64748b] hover:text-[#0066b2] transition-colors mt-1.5 flex items-center space-x-1.5 truncate group"
                      title={official.email}
                    >
                      <Mail className="w-3.5 h-3.5 shrink-0 text-slate-400 group-hover:text-[#0066b2]" />
                      <span className="truncate">{official.email}</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
