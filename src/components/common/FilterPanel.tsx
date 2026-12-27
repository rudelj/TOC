import React from 'react';
import { Committee, FilterState, GroupCategoryFilter, Official } from '../../types';
import { SearchableCommitteeSelect } from './SearchableCommitteeSelect';
import { FollowGroupButton } from './FollowGroupButton';
import { RotateCcw, UserCheck, Bookmark } from 'lucide-react';

interface FilterPanelProps {
  committees: Committee[];
  officials?: Official[];
  filter: FilterState;
  onFilterChange: (newFilter: FilterState) => void;
  isLiveDb?: boolean;
  isLoadingLiveDb?: boolean;
  followedIds?: Set<string>;
  totalFollowedCount?: number;
  onToggleFollow?: (committee: Committee) => void;
}

export const FilterPanel: React.FC<FilterPanelProps> = ({
  committees,
  officials = [],
  filter,
  onFilterChange,
  isLiveDb = false,
  isLoadingLiveDb = false,
  followedIds,
  totalFollowedCount,
  onToggleFollow
}) => {
  const currentCategory: GroupCategoryFilter = filter.groupCategory || 'ALL';
  const tcs = committees.filter((c) => c.type === 'TC');
  const isgs = committees.filter((c) => c.type === 'ISG');
  const sdgs = committees.filter((c) => c.type === 'SDG');
  const others = committees.filter((c) => c.type === 'SC' || c.type === 'TB');

  const selectedComm = committees.find((c) => c.id === filter.committeeId);

  const selectedOfficials = React.useMemo(() => {
    if (!selectedComm || !officials.length) return [];
    const seen = new Set<string>();
    const mainBody = officials.filter((o) => o.committeeId === selectedComm.id);
    // Prefer top-level TB officials; keep unique person+role pairs
    const topLevel = mainBody.filter((o) =>
      ['TC', 'ISG', 'SDG', 'SC', 'TB'].includes((o.bodyType || '').toUpperCase())
    );
    const pool = topLevel.length > 0 ? topLevel : mainBody;
    return pool.filter((o) => {
      const key = `${o.personId || o.cleanName || o.name}::${o.role}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [selectedComm, officials]);

  const handleOpenPerson = (off: Official) => {
    const cleanName = off.cleanName || off.name;
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(
        {
          type: 'toc:openPerson',
          personId: off.personId || null,
          name: cleanName
        },
        '*'
      );
    } else if (off.personId) {
      window.open(`/ds/#open-person-${off.personId}`, '_blank', 'noopener');
    } else {
      window.open('/ds/#persons', '_blank', 'noopener');
    }
  };

  const handleCategoryChange = (category: GroupCategoryFilter) => {
    let newCommitteeId = filter.committeeId;
    if (newCommitteeId !== 'ALL' && selectedComm) {
      if (category === 'TC' && selectedComm.type !== 'TC') newCommitteeId = 'ALL';
      else if (category === 'ISG' && selectedComm.type !== 'ISG') newCommitteeId = 'ALL';
      else if (category === 'SDG' && selectedComm.type !== 'SDG') newCommitteeId = 'ALL';
      else if (category === 'OTHER' && selectedComm.type !== 'SC' && selectedComm.type !== 'TB') {
        newCommitteeId = 'ALL';
      }
    }

    onFilterChange({
      ...filter,
      groupCategory: category,
      committeeId: newCommitteeId
    });
  };

  const handleResetFilters = () => {
    onFilterChange({
      groupCategory: 'ALL',
      committeeId: 'ALL',
      year: 2026,
      month: 0,
      viewMode: 'yearly'
    });
  };

  const pillClass = (active: boolean) =>
    active
      ? 'border border-[#003764] bg-[#003764] text-white px-3 py-1 rounded-full text-[0.8rem] font-semibold cursor-pointer transition-all inline-flex items-center gap-1.5 shadow-[0_1px_3px_rgba(0,71,133,0.25)]'
      : 'border border-[#dbe2ea] bg-white text-[#475569] hover:border-[#0066b2] hover:text-[#0066b2] hover:bg-[#f0f7ff] px-3 py-1 rounded-full text-[0.8rem] font-semibold cursor-pointer transition-all inline-flex items-center gap-1.5';

  const pillCountClass = (active: boolean) =>
    active
      ? 'text-[0.7rem] bg-white/25 text-white px-1.5 py-0.2 rounded-[10px] font-bold'
      : 'text-[0.7rem] bg-[#e2e8f0] text-[#64748b] px-1.5 py-0.2 rounded-[10px] font-bold';

  return (
    <div className="bg-white rounded-[8px] border border-[#dbe2ea] px-5 py-4 mb-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      {/* DS Filter Mode Tabs Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#f1f5f9] mb-3.5 pb-1.5">
        <div className="flex items-center gap-5">
          <span className="relative pb-1.5 text-[0.84rem] font-bold uppercase tracking-[0.04em] text-[#0066b2]">
            SCOPE &amp; FILTERS
            <span className="absolute -bottom-[8px] left-0 right-0 h-[2px] bg-[#0066b2]" />
          </span>
        </div>
      </div>

      {/* Filter Controls Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-3.5 items-end">
        {/* Technical Body / Committee Switcher */}
        <div className="xl:col-span-4 flex flex-col gap-1">
          <label className="text-[0.78rem] font-semibold text-[#1f2937]">
            Technical Body (TC / ISG / SDG)
          </label>
          <SearchableCommitteeSelect
            committees={committees}
            selectedId={filter.committeeId}
            groupCategory={currentCategory}
            onSelect={(committeeId) => onFilterChange({ ...filter, committeeId })}
            followedIds={followedIds}
            onToggleFollow={onToggleFollow}
          />
        </div>

        {/* Year + Month + Segmented View Toggle */}
        <div className="xl:col-span-4 flex flex-col gap-1">
          <label className="text-[0.78rem] font-semibold text-[#1f2937]">
            Monitoring Period
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <select
              className="ds-input !w-auto min-w-[82px] font-semibold text-[0.82rem] cursor-pointer"
              value={filter.year}
              onChange={(e) =>
                onFilterChange({ ...filter, year: parseInt(e.target.value, 10) })
              }
            >
              <option value={2024}>2024</option>
              <option value={2025}>2025</option>
              <option value={2026}>2026</option>
            </select>

            <select
              className="ds-input !w-auto flex-1 min-w-[125px] text-[0.82rem] cursor-pointer"
              value={filter.month}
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

            <div className="ds-segmented-control">
              <button
                type="button"
                onClick={() => onFilterChange({ ...filter, viewMode: 'yearly', month: 0 })}
                className={`ds-segmented-btn ${
                  filter.viewMode === 'yearly' && filter.month === 0 ? 'active' : ''
                }`}
              >
                Yearly
              </button>
              <button
                type="button"
                onClick={() =>
                  onFilterChange({
                    ...filter,
                    viewMode: 'monthly',
                    month: filter.month === 0 ? 1 : filter.month
                  })
                }
                className={`ds-segmented-btn ${
                  filter.viewMode === 'monthly' && filter.month > 0 ? 'active' : ''
                }`}
              >
                Monthly
              </button>
            </div>
          </div>
        </div>

        {/* Group Family Pills matching DS GROUPS view */}
        <div className="xl:col-span-4 flex flex-col gap-1">
          <label className="text-[0.78rem] font-semibold text-[#1f2937]">
            Group Family
          </label>
          <div className="flex flex-wrap gap-1.5 items-center">
            <button
              type="button"
              onClick={() => handleCategoryChange('ALL')}
              className={pillClass(currentCategory === 'ALL')}
            >
              <span>All Bodies</span>
              <span className={pillCountClass(currentCategory === 'ALL')}>{committees.length}</span>
            </button>

            <button
              type="button"
              onClick={() => handleCategoryChange('TC')}
              className={pillClass(currentCategory === 'TC')}
            >
              <span>TC</span>
              <span className={pillCountClass(currentCategory === 'TC')}>{tcs.length}</span>
            </button>

            <button
              type="button"
              onClick={() => handleCategoryChange('ISG')}
              className={pillClass(currentCategory === 'ISG')}
            >
              <span>ISG</span>
              <span className={pillCountClass(currentCategory === 'ISG')}>{isgs.length}</span>
            </button>

            <button
              type="button"
              onClick={() => handleCategoryChange('SDG')}
              className={pillClass(currentCategory === 'SDG')}
            >
              <span>SDG</span>
              <span className={pillCountClass(currentCategory === 'SDG')}>{sdgs.length}</span>
            </button>

            <button
              type="button"
              onClick={() => handleCategoryChange('OTHER')}
              className={pillClass(currentCategory === 'OTHER')}
            >
              <span>SC &amp; TB</span>
              <span className={pillCountClass(currentCategory === 'OTHER')}>{others.length}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter Card Footer matching DS .filter-actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2.5 border-t border-[#f1f5f9]">
        <button
          type="button"
          onClick={handleResetFilters}
          className="text-[#0066b2] text-[0.8rem] font-semibold hover:underline inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset Filters</span>
        </button>

        <div className="flex flex-wrap items-center gap-2 text-[0.78rem] text-[#64748b]">
          <span>Active Scope:</span>
          <span className="bg-[#eff6ff] text-[#003764] border border-[#bfdbfe] px-2.5 py-0.5 rounded-full font-semibold">
            {selectedComm
              ? `${selectedComm.code} — ${selectedComm.name}`
              : currentCategory === 'ALL'
              ? `All ${committees.length} Technical Bodies`
              : `All ${currentCategory} Groups`}
          </span>
          {selectedComm ? (
            <>
              <span className="inline-flex items-center gap-1 bg-[#f8fafc] border border-[#dbe2ea] text-[#1f2937] px-2.5 py-0.5 rounded-full font-medium">
                <UserCheck className="w-3 h-3 text-[#0066b2]" />
                <span>
                  Lead TO: <strong className="text-[#003764]">{selectedComm.leadTechnicalOfficer}</strong>
                </span>
              </span>
              {selectedOfficials.map((off) => (
                <button
                  key={`${off.id}-${off.role}`}
                  type="button"
                  onClick={() => handleOpenPerson(off)}
                  title={`${off.rawRole || off.role}${off.organization ? ` — ${off.organization}` : ''} (Open person profile)`}
                  className="inline-flex items-center gap-1 bg-white hover:bg-[#eff6ff] border border-[#cbd5e1] hover:border-[#0066b2] text-[#1f2937] px-2 py-0.5 rounded-full font-medium whitespace-nowrap cursor-pointer transition-colors"
                >
                  <span className="text-[0.68rem] uppercase tracking-wide text-[#64748b] font-semibold">
                    {off.role}:
                  </span>
                  <span className="text-[#0066b2] hover:underline font-semibold">
                    {off.cleanName || off.name}
                  </span>
                </button>
              ))}
              {onToggleFollow && (
                <FollowGroupButton
                  isFollowing={Boolean(followedIds?.has(selectedComm.id))}
                  onClick={() => onToggleFollow(selectedComm)}
                  label={`Follow ${selectedComm.code}`}
                  followingLabel={`Following ${selectedComm.code}`}
                  variant="compact"
                />
              )}
            </>
          ) : (
            (totalFollowedCount ?? followedIds?.size ?? 0) > 0 && (
              <span className="inline-flex items-center gap-1 bg-[#eff6ff] border border-[#bfdbfe] text-[#1d4ed8] px-2.5 py-0.5 rounded-full font-semibold">
                <Bookmark className="w-3 h-3 fill-[#2563eb]" />
                <span>
                  Following {totalFollowedCount ?? followedIds?.size} {(totalFollowedCount ?? followedIds?.size ?? 0) > 1 ? 'items' : 'item'}
                </span>
              </span>
            )
          )}
        </div>
      </div>
    </div>
  );
};
