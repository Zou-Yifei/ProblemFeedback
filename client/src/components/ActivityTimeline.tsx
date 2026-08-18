import React from 'react';
import { Steps } from 'antd';
import { useTranslation } from 'react-i18next';
import type { Activity } from '@/types/activity';

const STEP_ORDER: Array<Activity['action']> = ['created', 'assigned', 'processed', 'confirmed'];

const STEP_MAP: Record<string, Activity['action']> = {
  created: 'created',
  assigned: 'assigned',
  processed: 'processed',
  confirmed: 'confirmed',
};

interface Props {
  activities: Activity[];
}

const ActivityTimeline: React.FC<Props> = ({ activities }) => {
  const { t } = useTranslation();

  const completedActions = new Set(activities.map((a) => STEP_MAP[a.action] || a.action));
  const hasReject = activities.some((a) => a.action === 'rejected');

  const currentStep = STEP_ORDER.findIndex((s) => !completedActions.has(s));
  const displayStep = hasReject ? Math.max(currentStep, 0) : currentStep;

  return (
    <Steps
      current={displayStep < 0 ? STEP_ORDER.length : displayStep}
      status={hasReject ? 'error' : 'process'}
      style={{ padding: '20px 0' }}
      items={STEP_ORDER.map((step) => ({
        title: t(`activity.step.${step}`),
        status: completedActions.has(step) ? 'finish' : 'wait',
      }))}
    />
  );
};

export default ActivityTimeline;