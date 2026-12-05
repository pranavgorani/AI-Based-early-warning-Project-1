import React from 'react';
import { LucideIcon } from 'lucide-react';

interface KPICardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  change?: string;
  changeType?: 'positive' | 'negative' | 'neutral' | 'warning';
  accentColor?: 'red' | 'orange' | 'amber' | 'blue' | 'emerald' | 'cyan';
  onClick?: () => void;
}

export const KPICard: React.FC<KPICardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  change,
  changeType = 'neutral',
  accentColor = 'blue',
  onClick
}) => {
  const colorMap = {
    red: {
      border: 'hover:border-[#FCA5A5]',
      iconBg: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]'
    },
    orange: {
      border: 'hover:border-[#FDBA74]',
      iconBg: 'bg-[#FFF7ED] text-[#EA580C] border-[#FED7AA]'
    },
    amber: {
      border: 'hover:border-[#FCD34D]',
      iconBg: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]'
    },
    blue: {
      border: 'hover:border-[#93C5FD]',
      iconBg: 'bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]'
    },
    emerald: {
      border: 'hover:border-[#86EFAC]',
      iconBg: 'bg-[#F0FDF4] text-[#16A34A] border-[#BBF7D0]'
    },
    cyan: {
      border: 'hover:border-[#67E8F9]',
      iconBg: 'bg-[#ECFEFF] text-[#089DAD] border-[#A5F3FC]'
    }
  }[accentColor];

  const badgeTone =
    changeType === 'negative'
      ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
      : changeType === 'warning'
      ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
      : changeType === 'positive'
      ? 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]'
      : 'bg-[#EEF4FA] text-[#475569] border-[#DCE5EF]';

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full text-left tv-card rounded-xl p-4 sm:p-5 transition-all duration-200 ${colorMap.border} ${
        onClick ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] truncate">{title}</p>
          <p className="text-2xl sm:text-3xl font-bold text-[#14243A] tracking-tight font-mono-num mt-1">
            {value}
          </p>
        </div>
        <div className={`p-2.5 rounded-xl border ${colorMap.iconBg} shrink-0`}>
          <Icon className="w-5 h-5" aria-hidden="true" />
        </div>
      </div>

      {(subtitle || change) && (
        <div className="mt-3 pt-2.5 border-t border-[#EEF4FA] flex items-center justify-between gap-2 text-xs">
          {subtitle && <span className="text-[#64748B] truncate">{subtitle}</span>}
          {change && (
            <span className={`font-semibold text-[11px] px-2 py-0.5 rounded-full border shrink-0 ${badgeTone}`}>
              {change}
            </span>
          )}
        </div>
      )}
    </Tag>
  );
};
