import React from 'react';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';

interface Props {
  /** 最近一次进展反馈的时间；尚无反馈时为指派时间，未指派则为 null */
  value?: string | null;
  compact?: boolean;
}

/**
 * 列表中的「最后进展」单元格。
 * 只呈现事实（日期 + 距今天数），不做超期判断、不着色 —— 不同类型的问题
 * 推进节奏差别很大，统一阈值标红会误伤正常的长周期工作。
 */
const LastProgress: React.FC<Props> = ({ value, compact }) => {
  const { t } = useTranslation();

  if (!value) {
    return <span style={{ color: '#bfbfbf' }}>{t('table.noProgress')}</span>;
  }

  const at = dayjs(value);
  if (!at.isValid()) {
    return <span style={{ color: '#bfbfbf' }}>{t('table.noProgress')}</span>;
  }

  const days = dayjs().startOf('day').diff(at.startOf('day'), 'day');

  return (
    <span style={{ fontSize: compact ? 11 : undefined, whiteSpace: 'nowrap' }}>
      {at.format('MM-DD')}
      <span style={{ color: '#999', marginLeft: 4 }}>
        {days <= 0 ? t('table.today') : t('table.daysAgo', { count: days })}
      </span>
    </span>
  );
};

export default LastProgress;
