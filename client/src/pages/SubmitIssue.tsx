import React, { useState } from 'react';
import { Form, Input, Select, DatePicker, Upload, Button, message, Card } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { issueApi } from '@/api/request';
import { useAuth } from '@/context/AuthContext';
import type { IssueCategory } from '@/types/issue';
import dayjs from 'dayjs';

const { TextArea } = Input;

const categoryOptions: IssueCategory[] = ['research', 'equipment', 'tooling', 'safety', 'quality', 'personnel', 'other'];

const SubmitIssue: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [form] = Form.useForm();
  const [fileList, setFileList] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (values: Record<string, unknown>) => {
    setSubmitting(true);
    try {
      const data = {
        title: values.title as string,
        description: values.description as string,
        category: values.category as IssueCategory,
        applicant: user?.username || '',
        foundAt: values.foundAt ? dayjs(values.foundAt as string).format('YYYY-MM-DD') : undefined,
        location: (values.location as string) || undefined,
      };
      await issueApi.create(data, fileList.length > 0 ? fileList : undefined);
      message.success(t('form.submitSuccess'));
      form.resetFields();
      setFileList([]);
      navigate('/list');
    } catch {
      message.error(t('form.submitError'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: 720, margin: '0 auto' }}>
      <h2 style={{ marginBottom: 20 }}>{t('nav.submit')}</h2>
      <Card style={{ boxShadow: 'none' }}>
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        initialValues={{ applicant: user?.username }}
        size="middle"
      >
        <Form.Item name="title" label={t('form.title')} rules={[{ required: true }]}>
          <Input placeholder={t('form.titlePlaceholder')} />
        </Form.Item>

        <Form.Item name="category" label={t('form.category')} rules={[{ required: true }]}>
          <Select placeholder={t('form.categoryPlaceholder')}>
            {categoryOptions.map((cat) => (
              <Select.Option key={cat} value={cat}>
                {t(`categoryFull.${cat}`)}
              </Select.Option>
            ))}
          </Select>
        </Form.Item>

        <Form.Item name="description" label={t('form.description')} rules={[{ required: true }]}>
          <TextArea rows={4} placeholder={t('form.descriptionPlaceholder')} />
        </Form.Item>

        <Form.Item name="applicant" label={t('form.applicant')}>
          <Input placeholder={t('form.applicantPlaceholder')} disabled value={user?.username} />
        </Form.Item>

        <Form.Item name="foundAt" label={t('form.foundAt')}>
          <DatePicker style={{ width: '100%' }} />
        </Form.Item>

        <Form.Item name="location" label={t('form.location')}>
          <Input placeholder={t('form.locationPlaceholder')} />
        </Form.Item>

        <Form.Item label={t('form.attachments')}>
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
          <Button type="primary" htmlType="submit" loading={submitting} block>
            {t('form.submit')}
          </Button>
        </Form.Item>
      </Form>
      </Card>
    </div>
  );
};

export default SubmitIssue;