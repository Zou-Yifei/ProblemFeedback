import React, { useState } from 'react';
import { Form, Input, Upload, Button, message } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import type { ActivityAction } from '@/types/activity';
import { activityApi } from '@/api/activity';

const { TextArea } = Input;

interface Props {
  issueId: number;
  action: ActivityAction;
  assignee?: string;
  onSuccess: () => void;
}

const ProcessForm: React.FC<Props> = ({ issueId, action, assignee, onSuccess }) => {
  const { t } = useTranslation();
  const [comment, setComment] = useState('');
  const [fileList, setFileList] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await activityApi.create(
        issueId,
        { action, comment: comment || undefined, assignee },
        fileList.length > 0 ? fileList : undefined
      );
      message.success(t('common.updateSuccess'));
      setComment('');
      setFileList([]);
      onSuccess();
    } catch {
      message.error(t('common.updateError'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ padding: 16, background: '#fafafa', borderRadius: 8, marginTop: 16 }}>
      <Form layout="vertical">
        <Form.Item label={t(action === 'rejected' ? 'activity.rejectCommentLabel' : 'activity.commentLabel')}>
          <TextArea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={t(action === 'rejected' ? 'activity.rejectCommentPlaceholder' : 'activity.commentPlaceholder')}
          />
        </Form.Item>
        <Form.Item label={t('activity.attachmentsLabel')}>
          <Upload
            beforeUpload={(file) => {
              setFileList((prev) => [...prev, file]);
              return false;
            }}
            onRemove={(file) => {
              const idx = parseInt(file.uid, 10);
              setFileList((prev) => prev.filter((_, i) => i !== idx));
            }}
            fileList={fileList.map((f, i) => ({ uid: String(i), name: f.name, status: 'done' as const }))}
          >
            <Button icon={<UploadOutlined />}>{t('form.attachments')}</Button>
          </Upload>
        </Form.Item>
        <Form.Item>
          <Button type="primary" loading={submitting} onClick={handleSubmit}>
            {t('activity.submitBtn')}
          </Button>
        </Form.Item>
      </Form>
    </div>
  );
};

export default ProcessForm;