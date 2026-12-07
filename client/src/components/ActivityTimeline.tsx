import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckOutlined, CloseOutlined, PaperClipOutlined, ArrowDownOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import type { Activity } from '@/types/activity';
import type { IssueStatus } from '@/types/issue';

interface Props {
  activities: Activity[];
  status?: IssueStatus;
  nameMap?: Record<string, string>;
}

const COLORS = {
  done: '#16a34a',
  active: '#18181b',
  pending: '#d4d4d8',
  reject: '#dc2626',
};

const ActivityTimeline: React.FC<Props> = ({ activities, status, nameMap = {} }) => {
  const { t } = useTranslation();

  const has = (action: string) => activities.some((a) => a.action === action);
  const hasReject = activities.some((a) => a.action === 'rejected');
  const getName = (u: string) => nameMap[u] || u;

  const steps = [
    { key: 'created', label: t('activity.step.created') },
    { key: 'assigned', label: t('activity.step.assigned') },
    { key: 'processed', label: t('activity.step.processed') },
    { key: 'confirmed', label: t('activity.step.confirmed') },
  ];

  const stepDone = steps.map((s) => has(s.key));
  const currentIdx = stepDone.indexOf(false);
  const processedRejected = hasReject && !has('confirmed');

  const progressActs = activities
    .filter((a) => a.action === 'progress' || a.action === 'remark')
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  const stepColor = (idx: number): string => {
    if (stepDone[idx]) return COLORS.done;
    if (idx === 2 && processedRejected) return COLORS.reject;
    if (idx === currentIdx) return COLORS.active;
    return COLORS.pending;
  };

  const stepTime = (key: string): string => {
    const act = activities.find((a) => a.action === key);
    return act ? dayjs(act.createdAt).format('MM-DD HH:mm') : '';
  };

  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', overflowX: 'auto' }}>
      {steps.map((step, idx) => {
        const isLast = idx === steps.length - 1;
        const color = stepColor(idx);
        const done = stepDone[idx];
        const isActive = idx === currentIdx;
        const isReject = idx === 2 && processedRejected;
        const colActs = idx === 2 ? progressActs : [];

        return (
          <React.Fragment key={step.key}>
            <div style={{ flex: 1, minWidth: 140, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              {/* 节点 */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  background: color,
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 14,
                }}>
                  {isReject ? (
                    <CloseOutlined />
                  ) : done ? (
                    <CheckOutlined />
                  ) : (
                    <span style={{ fontSize: 12, fontWeight: 600 }}>{idx + 1}</span>
                  )}
                </div>
                <div style={{
                  marginTop: 8,
                  fontSize: 13,
                  fontWeight: isActive ? 600 : 500,
                  color: stepDone[idx] || isActive ? '#18181b' : '#a1a1aa',
                  whiteSpace: 'nowrap',
                }}>
                  {step.label}
                </div>
                {stepTime(step.key) && (
                  <div style={{ marginTop: 2, fontSize: 11, color: '#a1a1aa', whiteSpace: 'nowrap' }}>
                    {stepTime(step.key)}
                  </div>
                )}
              </div>

              {/* 纵向进展卡片（挂在「处理」列下） */}
              {colActs.length > 0 && (
                <div style={{ width: '100%', marginTop: 20, padding: '0 8px' }}>
                  {colActs.map((act, i) => {
                    const isRemark = act.action === 'remark';
                    return (
                      <React.Fragment key={act.id}>
                        {i > 0 && (
                          <div style={{ display: 'flex', justifyContent: 'center', padding: '2px 0' }}>
                            <ArrowDownOutlined style={{ color: '#a1a1aa', fontSize: 12 }} />
                          </div>
                        )}
                        <div style={{
                          border: '1px solid #e4e4e7',
                          borderRadius: 8,
                          padding: '10px 12px',
                          background: '#fff',
                        }}>
                          <div style={{ fontSize: 12, fontWeight: 600, color: isRemark ? '#c2410c' : '#1d4ed8' }}>
                            {isRemark ? t('activity.remarkTitle') : t('activity.progressTitle')}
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
                      </React.Fragment>
                    );
                  })}
                </div>
              )}
            </div>

            {!isLast && (
              <div style={{ width: 24, height: 2, background: stepDone[idx + 1] ? COLORS.done : '#e4e4e7', marginTop: 15, flexShrink: 0 }} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

export default ActivityTimeline;
