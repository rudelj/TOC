import React from 'react';
import { LucideIcon } from 'lucide-react';

interface KpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  color?: 'blue' | 'green' | 'amber' | 'red' | 'purple' | 'slate';
  badge?: {
    text: string;
    variant: 'success' | 'warning' | 'danger' | 'info';
  };
  onClick?: () => void;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  color = 'blue',
  badge,
  onClick
}) => {
  const leftBorderMap = {
    blue: 'border-l-[#0066b2]',
    green: 'border-l-[#16a34a]',
    amber: 'border-l-[#d97706]',
    red: 'border-l-[#dc2626]',
    purple: 'border-l-[#8b5cf6]',
    slate: 'border-l-[#0ea5e9]'
  };

  const progressFillMap = {
    blue: 'bg-[#0066b2]',
    green: 'bg-[#16a34a]',
    amber: 'bg-[#d97706]',
    red: 'bg-[#dc2626]',
    purple: 'bg-[#8b5cf6]',
    slate: 'bg-[#0ea5e9]'
  };

  const iconColorMap = {
    blue: 'bg-[#e0f2fe] text-[#0066b2]',
    green: 'bg-[#dcfce7] text-[#16a34a]',
    amber: 'bg-[#fef3c7] text-[#d97706]',
    red: 'bg-[#fee2e2] text-[#dc2626]',
    purple: 'bg-[#f3e8ff] text-[#8b5cf6]',
    slate: 'bg-[#e0f2fe] text-[#0ea5e9]'
  };

  const badgeStyles = {
    success: 'bg-[#dcfce7] text-[#15803d]',
    warning: 'bg-[#fef3c7] text-[#b45309]',
    danger: 'bg-[#fee2e2] text-[#b91c1c]',
    info: 'bg-[#eef4fc] text-[#0369a1]'
  };

  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-[8px] border border-[#dbe2ea] border-l-4 ${leftBorderMap[color]} p-[16px_18px] shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:-translate-y-0.5 hover:shadow-[0_4px_6px_-1px_rgba(0,0,0,0.06),0_2px_4px_-1px_rgba(0,0,0,0.03)] transition-all duration-150 flex flex-col justify-between ${
        onClick ? 'cursor-pointer' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[0.72rem] font-semibold uppercase tracking-[0.03em] text-[#64748b] leading-snug">
            {title}
          </p>
          <div className="text-[1.7rem] leading-tight font-extrabold text-[#1f2937] my-1 tracking-tight">
            {value}
          </div>
        </div>
        <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${iconColorMap[color]}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>

      <div className="mt-1 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          {subtitle && <p className="text-[0.76rem] text-[#64748b] truncate">{subtitle}</p>}
          {badge && (
            <span className={`text-[10px] px-2 py-0.5 rounded-[4px] font-semibold uppercase tracking-[0.02em] ${badgeStyles[badge.variant]}`}>
              {badge.text}
            </span>
          )}
        </div>
        <div className="h-[3px] w-full bg-[#f1f5f9] rounded-full overflow-hidden">
          <div className={`h-full w-2/3 rounded-full opacity-80 ${progressFillMap[color]}`}></div>
        </div>
      </div>
    </div>
  );
};
