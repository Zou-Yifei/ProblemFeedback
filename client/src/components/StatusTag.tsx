import React from 'react';
import { Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import type { IssueStatus } from '@/types/issue';

interface StatusTagProps {
  status: IssueStatus;
  assignee?: string | null;
}

const statusColors: Record<string, string> = {
  pending: 'orange',
  unassigned: 'purple',
  reviewing: 'blue',
  confirmed: 'green',
};

const StatusTag: React.FC<StatusTagProps> = ({ status, assignee }) => {
  const { t } = useTranslation();

  if (status === 'pending' && !assignee) {
    return (
      <Tag color={statusColors.unassigned}>
        {t('status.unassigned')}
      </Tag>
    );
  }

  return (
    <Tag color={statusColors[status]}>
      {t(`status.${status}`)}
    </Tag>
  );
};

export default StatusTag;