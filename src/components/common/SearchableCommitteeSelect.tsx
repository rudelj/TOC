import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Committee, GroupCategoryFilter } from '../../types';
import { Building2, Search, X, Check, ChevronDown, Bookmark } from 'lucide-react';

interface SearchableCommitteeSelectProps {
  committees: Committee[];
  selectedId: string;
  groupCategory: GroupCategoryFilter;
  onSelect: (committeeId: string) => void;
  followedIds?: Set<string>;
  onToggleFollow?: (committee: Committee) => void;
}

export const SearchableCommitteeSelect: React.FC<SearchableCommitteeSelectProps> = ({
  committees,
  selectedId,
  groupCategory,
  onSelect,
  followedIds,
  onToggleFollow
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Filter committees by current category first
  const scopedCommittees = useMemo(() => {
    return committees.filter((c) => {
      if (groupCategory === 'ALL') return true;
      if (groupCategory === 'OTHER') return c.type === 'SC' || c.type === 'TB';
      return c.type === groupCategory;
    });
  }, [committees, groupCategory]);

  // Then filter by user typed search query (matching code, name, acronym, lead TO)
  const filteredOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return scopedCommittees;

    return scopedCommittees.filter((c) => {
      const codeMatch = c.code.toLowerCase().includes(q);
      const nameMatch = c.name.toLowerCase().includes(q);
      const typeMatch = c.type.toLowerCase().includes(q);
      const toMatch = c.leadTechnicalOfficer.toLowerCase().includes(q);
      // Also match initials / acronym letters
      const initials = c.name
        .split(/[\s-]+/)
        .map((w) => w[0])
        .join('')
        .toLowerCase();
      const initialsMatch = initials.includes(q);

      return codeMatch || nameMatch || typeMatch || toMatch || initialsMatch;
    });
  }, [scopedCommittees, searchQuery]);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus search input when opened
  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setHighlightedIndex(0);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  // Keep highlighted item visible
  useEffect(() => {
    if (isOpen && listRef.current) {
      const activeEl = listRef.current.querySelector('[data-highlighted="true"]');
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [highlightedIndex, isOpen]);

  const selectedCommittee = committees.find((c) => c.id === selectedId);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    // Total selectable items: "ALL" option (index 0) + filtered options (indexes 1..n)
    const totalItems = filteredOptions.length + 1;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % totalItems);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev - 1 + totalItems) % totalItems);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (highlightedIndex === 0) {
        onSelect('ALL');
      } else if (filteredOptions[highlightedIndex - 1]) {
        onSelect(filteredOptions[highlightedIndex - 1].id);
      }
      setIsOpen(false);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
    }
  };

  const getCategoryBadgeColor = (type: string) => {
    switch (type) {
      case 'TC':
        return 'bg-blue-50 text-[#0066b2] border-blue-200';
      case 'ISG':
        return 'bg-sky-50 text-[#0284c7] border-sky-200';
      case 'SDG':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      default:
        return 'bg-purple-50 text-purple-700 border-purple-200';
    }
  };

  const getScopeLabel = () => {
    if (selectedId === 'ALL') {
      if (groupCategory === 'ALL') return `All Technical Bodies (${committees.length})`;
      if (groupCategory === 'TC') return `All TCs (${scopedCommittees.length})`;
      if (groupCategory === 'ISG') return `All ISGs (${scopedCommittees.length})`;
      if (groupCategory === 'SDG') return `All SDGs (${scopedCommittees.length})`;
      return `All SC & Other TBs (${scopedCommittees.length})`;
    }
    return selectedCommittee ? `${selectedCommittee.code} (${selectedCommittee.type})` : 'Select Body';
  };

  return (
    <div className="relative" ref={containerRef} onKeyDown={handleKeyDown}>
      {/* Trigger Button matching DS .input-text */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between gap-2 bg-white rounded-[4px] px-3 py-[6px] border border-[#dbe2ea] hover:border-[#0066b2] transition-colors focus:outline-none focus:border-[#0066b2] focus:shadow-[0_0_0_3px_rgba(0,102,178,0.12)] text-left cursor-pointer"
        title="Click or press Enter to search by initials or name"
      >
        <div className="flex items-center space-x-2 min-w-0">
          <Building2 className="w-3.5 h-3.5 text-[#0066b2] shrink-0" />
          <span className="text-[0.82rem] font-semibold text-[#1f2937] truncate">
            {getScopeLabel()}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {selectedCommittee && (
            <span
              className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${getCategoryBadgeColor(
                selectedCommittee.type
              )} shrink-0`}
            >
              {selectedCommittee.type}
            </span>
          )}
          <ChevronDown
            className={`w-3.5 h-3.5 text-[#64748b] transition-transform duration-150 shrink-0 ${
              isOpen ? 'rotate-180 text-[#0066b2]' : ''
            }`}
          />
        </div>
      </button>

      {/* Dropdown Popup */}
      {isOpen && (
        <div className="absolute left-0 mt-1.5 w-[340px] sm:w-[380px] bg-white rounded-lg shadow-xl border border-[#cbd5e1] z-50 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150">
          {/* Search Box Header */}
          <div className="p-2 border-b border-[#e2e8f0] bg-[#f8fafc] flex items-center space-x-2">
            <Search className="w-4 h-4 text-[#0066b2] shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setHighlightedIndex(0);
              }}
              placeholder="Type acronym or name (e.g. CYB, F5G, MTS, CAP)..."
              className="w-full text-xs bg-transparent focus:outline-none text-[#1e293b] placeholder:text-[#94a3b8] font-medium"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-[#94a3b8] hover:text-[#475569] p-0.5 rounded"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Quick instructions / count banner */}
          <div className="px-3 py-1 bg-[#f1f5f9] text-[10px] text-[#64748b] flex items-center justify-between border-b border-[#e2e8f0]">
            <span>
              {searchQuery
                ? `${filteredOptions.length} matching result${filteredOptions.length > 1 ? 's' : ''}`
                : `Showing all ${scopedCommittees.length} groups in scope`}
            </span>
            <span className="font-medium text-[#0066b2]">Use ↑↓ to navigate, Enter to select</span>
          </div>

          {/* List Options */}
          <div ref={listRef} className="max-h-[300px] overflow-y-auto divide-y divide-[#f1f5f9] py-1">
            {/* "All Committees" Option */}
            <div
              data-highlighted={highlightedIndex === 0}
              onClick={() => {
                onSelect('ALL');
                setIsOpen(false);
              }}
              className={`px-3 py-2 flex items-center justify-between cursor-pointer transition-colors text-xs ${
                highlightedIndex === 0 ? 'bg-[#e0f2fe] text-[#003764]' : 'hover:bg-[#f8fafc]'
              }`}
            >
              <div className="flex items-center space-x-2">
                <Building2 className="w-3.5 h-3.5 text-[#0066b2]" />
                <span className="font-bold text-[#003764]">
                  {groupCategory === 'ALL'
                    ? `All Technical Bodies (${committees.length} Consolidated)`
                    : `All ${groupCategory}s (${scopedCommittees.length} Consolidated)`}
                </span>
              </div>
              {selectedId === 'ALL' && <Check className="w-4 h-4 text-[#0066b2] font-bold" />}
            </div>

            {/* Filtered Committee Items */}
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs text-[#64748b]">
                No committee found matching "<span className="font-semibold text-[#1e293b]">{searchQuery}</span>"
              </div>
            ) : (
              filteredOptions.map((c, idx) => {
                const itemIndex = idx + 1;
                const isSelected = selectedId === c.id;
                const isHighlighted = highlightedIndex === itemIndex;

                return (
                  <div
                    key={c.id}
                    data-highlighted={isHighlighted}
                    onClick={() => {
                      onSelect(c.id);
                      setIsOpen(false);
                    }}
                    onMouseEnter={() => setHighlightedIndex(itemIndex)}
                    className={`px-3 py-2 cursor-pointer transition-colors text-xs flex items-center justify-between ${
                      isHighlighted
                        ? 'bg-[#e0f2fe] text-[#003764]'
                        : isSelected
                        ? 'bg-[#f0f9ff]'
                        : 'hover:bg-[#f8fafc]'
                    }`}
                  >
                    <div className="min-w-0 pr-2 flex-1">
                      <div className="flex items-center space-x-1.5">
                        <span className="font-bold text-[#003764]">{c.code}</span>
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${getCategoryBadgeColor(
                            c.type
                          )}`}
                        >
                          {c.type}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#475569] truncate mt-0.5">{c.name}</div>
                      <div className="text-[10px] text-[#94a3b8] mt-0.5">
                        TO: <span className="text-[#64748b] font-medium">{c.leadTechnicalOfficer}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {onToggleFollow && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFollow(c);
                          }}
                          title={followedIds?.has(c.id) ? `Unfollow ${c.code}` : `Follow notifications for ${c.code}`}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] text-[10px] border transition-colors cursor-pointer ${
                            followedIds?.has(c.id)
                              ? 'bg-[#eff6ff] border-[#3b82f6] text-[#1d4ed8] font-semibold'
                              : 'bg-white border-[#dbe2ea] text-[#64748b] hover:border-[#0066b2] hover:text-[#0066b2]'
                          }`}
                        >
                          <Bookmark className={`w-2.5 h-2.5 ${followedIds?.has(c.id) ? 'fill-[#2563eb]' : ''}`} />
                          <span>{followedIds?.has(c.id) ? 'Following' : 'Follow'}</span>
                        </button>
                      )}
                      {isSelected && <Check className="w-4 h-4 text-[#0066b2] font-bold shrink-0" />}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
