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
}

export const KpiCard: React.FC<KpiCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  color = 'blue',
  badge
}) => {
  const iconColorMap = {
    blue: 'bg-[#e0f2fe] text-[#0066b2] border-[#bae6fd]',
    green: 'bg-[#dcfce7] text-[#16a34a] border-[#bbf7d0]',
    amber: 'bg-[#fef3c7] text-[#d97706] border-[#fde68a]',
    red: 'bg-[#fee2e2] text-[#dc2626] border-[#fca5a5]',
    purple: 'bg-[#f3e8ff] text-[#9333ea] border-[#e9d5ff]',
    slate: 'bg-[#f1f5f9] text-[#475569] border-[#cbd5e1]'
  };

  const badgeStyles = {
    success: 'bg-[#dcfce7] text-[#15803d]',
    warning: 'bg-[#fef3c7] text-[#b45309]',
    danger: 'bg-[#fee2e2] text-[#b91c1c]',
    info: 'bg-[#e0f2fe] text-[#0369a1]'
  };

  return (
    <div className="bg-white rounded-xl border border-[#dbe2ea] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#64748b]">{title}</p>
          <div className="flex items-baseline space-x-2">
            <span className="text-2xl font-extrabold text-[#003764] tracking-tight">{value}</span>
            {badge && (
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${badgeStyles[badge.variant]}`}>
                {badge.text}
              </span>
            )}
          </div>
          {subtitle && <p className="text-[11px] text-[#64748b]">{subtitle}</p>}
        </div>
        <div className={`p-2 rounded-lg border ${iconColorMap[color]}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
    </div>
  );
};
