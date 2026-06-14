import { CommuteStatus } from '../types';
import { statusText, statusColor, statusIcon } from '../utils/status';

interface StatusBadgeProps {
  status: CommuteStatus;
  size?: 'sm' | 'md';
}

export default function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const sizeClass = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-medium ${sizeClass} ${statusColor[status]}`}
    >
      <span>{statusIcon[status]}</span>
      <span>{statusText[status]}</span>
    </span>
  );
}
