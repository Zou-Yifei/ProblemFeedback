import React from 'react';
import { useTranslation } from 'react-i18next';
import type { IssueStatus } from '@/types/issue';

interface StatusTagProps {
  status: IssueStatus;
  assignee?: string | null;
}

const statusStyles: Record<string, { background: string; color: string }> = {
  pending: { background: '#fff7ed', color: '#c2410c' },
  unassigned: { background: '#faf5ff', color: '#7e22ce' },
  reviewing: { background: '#eff6ff', color: '#1d4ed8' },
  confirmed: { background: '#f0fdf4', color: '#15803d' },
};

const StatusTag: React.FC<StatusTagProps> = ({ status, assignee }) => {
  const { t } = useTranslation();

  const effective = status === 'pending' && !assignee ? 'unassigned' : status;
  const style = statusStyles[effective] || statusStyles.pending;

  return (
    <span
      style={{
        display: 'inline-block',
        fontSize: 12,
        fontWeight: 500,
        lineHeight: 1,
        padding: '5px 10px',
        borderRadius: 9999,
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      {t(`status.${effective}`)}
    </span>
  );
};

export default StatusTag;
