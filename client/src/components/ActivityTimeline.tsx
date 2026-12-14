import React from 'react';
import { useTranslation } from 'react-i18next';
import { CloseOutlined, PaperClipOutlined, ArrowDownOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import type { Activity } from '@/types/activity';
import type { IssueStatus } from '@/types/issue';

interface Props {
  activities: Activity[];
  status?: IssueStatus;
  nameMap?: Record<string, string>;
  applicant?: string | null;
  assignee?: string | null;
}

const COLORS = {
  done: '#16a34a',
  active: '#18181b',
  pending: '#d4d4d8',
  reject: '#dc2626',
};

const ActivityTimeline: React.FC<Props> = ({ activities, status, nameMap = {}, applicant, assignee }) => {
  const { t } = useTranslation();

  const has = (action: string) => activities.some((a) => a.action === action);
  const hasReject = activities.some((a) => a.action === 'rejected');
  const getName = (u: string) => nameMap[u] || u;
  const findAct = (action: string) => activities.find((a) => a.action === action);

  const steps = [
    { key: 'created', label: t('activity.step.created') },
    { key: 'assigned', label: t('activity.step.assigned') },
    { key: 'processed', label: t('activity.step.processed') },
    { key: 'confirmed', label: t('activity.step.confirmed') },
  ];

  const stepDone = steps.map((s) => has(s.key));
  const currentIdx = stepDone.indexOf(false);
  const processedRejected = hasReject && !has('confirmed');

  const stepMeta: Array<{ label: string; name: string } | null> = [
    applicant ? { label: t('activity.applicantLabel'), name: getName(applicant) } : null,
    assignee ? { label: t('activity.assigneeLabel'), name: getName(assignee) } : null,
    findAct('processed') ? { label: t('activity.processorLabel'), name: getName(findAct('processed')!.operator) } : null,
    findAct('confirmed') ? { label: t('activity.confirmerLabel'), name: getName(findAct('confirmed')!.operator) } : null,
  ];

  const progressActs = activities
    .filter((a) => a.action === 'progress' || a.action === 'remark')
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  const processedActs = activities
    .filter((a) => a.action === 'processed')
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  const stepColor = (idx: number): string => {
    if (stepDone[idx]) return COLORS.done;
    if (idx === 2 && processedRejected) return COLORS.reject;
    if (idx === currentIdx) return COLORS.active;
    return COLORS.pending;
  };

  const stepTime = (key: string): string => {
    const act = findAct(key);
    return act ? dayjs(act.createdAt).format('MM-DD HH:mm') : '';
  };

  const renderCard = (act: Activity, kind: 'progress' | 'remark' | 'processed') => {
    const titleMap = {
      progress: { title: t('activity.progressTitle'), color: '#1d4ed8' },
      remark: { title: t('activity.remarkTitle'), color: '#c2410c' },
      processed: { title: t('activity.processSubmit'), color: '#18181b' },
    };
    const { title: cardTitle, color } = titleMap[kind];

    return (
      <div style={{
        border: '1px solid #e4e4e7',
        borderRadius: 8,
        padding: '10px 12px',
        background: '#fff',
      }}>
        <div style={{ fontSize: 12, fontWeight: 600, color }}>
          {cardTitle}
        </div>
        <div style={{ marginTop: 4, fontSize: 12, color: '#a1a1aa' }}>
          {getName(act.operator)} · {dayjs(act.createdAt).format('MM-DD HH:mm')}
        </div>
        {act.comment && (
          <div style={{ marginTop: 6, fontSize: 13, color: '#3f3f46', whiteSpace: 'pre-wrap', lineHeight: 1.6, wordBreak: 'break-word' }}>
            {act.comment}
          </div>
        )}
        {act.attachments && act.attachments.length > 0 && (
          <div style={{ marginTop: 6, paddingTop: 6, borderTop: '1px solid #f4f4f5' }}>
            {act.attachments.map((name) => (
              <div key={name}>
                <a href={`/pf/api/uploads/${name}`} download={name} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: '#2563eb', wordBreak: 'break-all' }}>
                  <PaperClipOutlined /> {name}
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderPersonCard = (label: string, name: string, time: string) => (
    <div style={{
      border: '1px solid #e4e4e7',
      borderRadius: 8,
      padding: '10px 12px',
      background: '#fff',
    }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: '#18181b' }}>
        {label}：{name}
      </div>
      {time && (
        <div style={{ marginTop: 2, fontSize: 11, color: '#a1a1aa' }}>
          {time}
        </div>
      )}
    </div>
  );

  // 每列标题方框下方纵向展示的具体内容
  const buildCards = (idx: number): React.ReactNode[] => {
    const cards: React.ReactNode[] = [];

    if (idx === 2) {
      [...progressActs, ...processedActs].forEach((act) => {
        const kind = act.action === 'remark' ? 'remark' : act.action === 'processed' ? 'processed' : 'progress';
        cards.push(renderCard(act, kind));
      });
    } else {
      const meta = stepMeta[idx];
      const time = stepTime(steps[idx].key);
      if (meta) cards.push(renderPersonCard(meta.label, meta.name, time));
    }

    return cards;
  };

  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', overflowX: 'auto' }}>
      {steps.map((step, idx) => {
        const isLast = idx === steps.length - 1;
        const color = stepColor(idx);
        const isReject = idx === 2 && processedRejected;
        const cards = buildCards(idx);

        return (
          <React.Fragment key={step.key}>
            <div style={{ flex: 1, minWidth: 160, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              {/* 标题方框 */}
              <div style={{
                border: `1px solid ${color}`,
                borderRadius: 8,
                padding: '10px 16px',
                background: '#fff',
                minWidth: 140,
                textAlign: 'center',
              }}>
                <div style={{ fontSize: 13, fontWeight: 600, color, whiteSpace: 'nowrap' }}>
                  {isReject && <CloseOutlined style={{ marginRight: 4 }} />}
                  {step.label}
                </div>
              </div>

              {/* 具体任务流内容 */}
              {cards.length > 0 && (
                <div style={{ width: '100%', marginTop: 16, padding: '0 4px' }}>
                  {cards.map((card, i) => (
                    <React.Fragment key={i}>
                      {i > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'center', padding: '2px 0' }}>
                          <ArrowDownOutlined style={{ color: '#a1a1aa', fontSize: 12 }} />
                        </div>
                      )}
                      {card}
                    </React.Fragment>
                  ))}
                </div>
              )}
            </div>

            {!isLast && (
              <div style={{ width: 24, height: 2, background: stepDone[idx + 1] ? COLORS.done : '#e4e4e7', marginTop: 24, flexShrink: 0 }} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

export default ActivityTimeline;
