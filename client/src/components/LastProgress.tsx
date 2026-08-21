import React from 'react';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import type { IssueStatus } from '@/types/issue';

interface Props {
  /** 最近一次进展反馈的时间；尚无反馈时为指派时间，未指派则为 null */
  value?: string | null;
  compact?: boolean;
  status?: IssueStatus;
}

/**
 * 列表中的「最后进展」单元格。
 * 只呈现日期，不显示「X天前」。
 * 鼠标悬浮时展示完整日期时间。
 */
const LastProgress: React.FC<Props> = ({ value, compact, status }) => {
  const { t } = useTranslation();

  if (!value) {
    return <span style={{ color: '#bfbfbf' }}>{t('table.noProgress')}</span>;
  }

  const at = dayjs(value);
  if (!at.isValid()) {
    return <span style={{ color: '#bfbfbf' }}>{t('table.noProgress')}</span>;
  }

  // 进行中（pending/reviewing）显示灰底，已完成（confirmed）显示绿底
  const isDone = status === 'confirmed';
  const badge = isDone
    ? { background: '#f6ffed', color: '#27ae60' }
    : { background: '#f5f5f5', color: '#8c8c8c' };

  return (
    <span
      style={{
        fontSize: compact ? 11 : 12,
        whiteSpace: 'nowrap',
        padding: '1px 6px',
        borderRadius: 4,
        ...badge,
      }}
      title={at.format('YYYY-MM-DD HH:mm')}
    >
      {at.format('YYYY-MM-DD')}
    </span>
  );
};

export default LastProgress;
