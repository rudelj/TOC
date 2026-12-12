import React from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalItems,
  pageSize = 50,
  onPageChange
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;

  const startIdx = (currentPage - 1) * pageSize + 1;
  const endIdx = Math.min(totalItems, currentPage * pageSize);

  // Compute compact page window (up to 5 pages around currentPage)
  const pages: (number | 'ellipsis-left' | 'ellipsis-right')[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (currentPage > 3) pages.push('ellipsis-left');
    const winStart = Math.max(2, currentPage - 1);
    const winEnd = Math.min(totalPages - 1, currentPage + 1);
    for (let i = winStart; i <= winEnd; i++) pages.push(i);
    if (currentPage < totalPages - 2) pages.push('ellipsis-right');
    pages.push(totalPages);
  }

  const btnBase =
    'min-w-[32px] h-[32px] px-2 inline-flex items-center justify-center border border-[#dbe2ea] bg-white text-[#1f2937] text-[0.82rem] rounded-[4px] cursor-pointer transition-all hover:border-[#0066b2] hover:text-[#0066b2] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-[#dbe2ea] disabled:hover:text-[#1f2937]';

  return (
    <div className="px-[18px] py-[12px] bg-[#fafbfc] border-t border-[#dbe2ea] flex flex-col sm:flex-row items-center justify-between gap-3">
      <div className="text-[0.82rem] text-[#64748b] font-medium">
        <span className="font-semibold text-[#1f2937]">{startIdx}</span> to{' '}
        <span className="font-semibold text-[#1f2937]">{endIdx}</span> of{' '}
        <span className="font-semibold text-[#1f2937]">{totalItems}</span> results
      </div>

      <div className="flex items-center justify-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={currentPage <= 1}
          className={btnBase}
          title="First page"
        >
          <ChevronsLeft className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage <= 1}
          className={btnBase}
          title="Previous page (←)"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        {pages.map((p, i) =>
          typeof p === 'string' ? (
            <span key={p + i} className="px-1.5 text-xs text-[#64748b]">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              className={
                p === currentPage
                  ? 'min-w-[32px] h-[32px] px-2 inline-flex items-center justify-center border border-[#003764] bg-[#003764] text-white text-[0.82rem] font-semibold rounded-[4px] cursor-pointer'
                  : btnBase
              }
            >
              {p}
            </button>
          )
        )}

        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage >= totalPages}
          className={btnBase}
          title="Next page (→)"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(totalPages)}
          disabled={currentPage >= totalPages}
          className={btnBase}
          title="Last page"
        >
          <ChevronsRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
