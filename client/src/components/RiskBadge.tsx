import React from 'react';
import { RiskLevel } from '../types';
import { AlertOctagon, AlertTriangle, Info, CheckCircle2 } from 'lucide-react';

interface RiskBadgeProps {
  level: RiskLevel | string;
  size?: 'sm' | 'md' | 'lg';
  showPulse?: boolean;
}

export const RiskBadge: React.FC<RiskBadgeProps> = ({ level, size = 'md', showPulse = false }) => {
  const getStyle = () => {
    switch (level) {
      case 'Critical Risk':
      case 'Critical':
      case 'CRITICAL':
      case 'Emergency':
        return {
          bg: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
          dot: 'bg-[#DC2626]',
          Icon: AlertOctagon
        };
      case 'High Risk':
      case 'High':
      case 'HIGH':
      case 'Warning':
        return {
          bg: 'bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]',
          dot: 'bg-[#EA580C]',
          Icon: AlertTriangle
        };
      case 'Moderate Risk':
      case 'Moderate':
      case 'MODERATE':
      case 'Advisory':
        return {
          bg: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
          dot: 'bg-[#F59E0B]',
          Icon: Info
        };
      default:
        return {
          bg: 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]',
          dot: 'bg-[#16A34A]',
          Icon: CheckCircle2
        };
    }
  };

  const { bg, Icon } = getStyle();

  const sizeClasses = {
    sm: 'text-[11px] px-2 py-0.5 gap-1 font-semibold',
    md: 'text-xs px-2.5 py-1 gap-1.5 font-semibold',
    lg: 'text-sm px-3.5 py-1.5 gap-2 font-bold'
  }[size];

  return (
    <span className={`inline-flex items-center rounded-full border ${bg} ${sizeClasses} whitespace-nowrap`}>
      <Icon className={`w-3.5 h-3.5 shrink-0 ${showPulse ? 'animate-pulse' : ''}`} aria-hidden="true" />
      <span>{level}</span>
    </span>
  );
};
