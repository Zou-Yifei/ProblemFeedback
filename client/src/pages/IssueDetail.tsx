import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Descriptions, Card, Button, Space, Select, Input, Upload, message, Spin, Popconfirm } from 'antd';
import { ArrowLeftOutlined, DeleteOutlined, CheckOutlined, CloseOutlined, UploadOutlined, MessageOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { issueApi } from '@/api/request';
import { activityApi } from '@/api/activity';
import { authApi } from '@/api/auth';
import { useAuth } from '@/context/AuthContext';
import StatusTag from '@/components/StatusTag';
import ActivityTimeline from '@/components/ActivityTimeline';
import type { TextAreaRef } from 'antd/es/input/TextArea';
import type { Issue, IssueStatus } from '@/types/issue';
import type { Activity } from '@/types/activity';
import type { User } from '@/types/user';

const { TextArea } = Input;

const IssueDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user } = useAuth();

  const [issue, setIssue] = useState<Issue | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [assigneeValue, setAssigneeValue] = useState<string | undefined>(undefined);
  const [assignComment, setAssignComment] = useState('');
  const [processComment, setProcessComment] = useState('');
  const [processFiles, setProcessFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  // 进展反馈：一次完整文档，不断追加日期分段
  const [progressDraft, setProgressDraft] = useState('');
  const [feedbackFiles, setFeedbackFiles] = useState<File[]>([]);
  const [feedbackAction, setFeedbackAction] = useState<'remark' | null>(null);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [remarkFiles, setRemarkFiles] = useState<File[]>([]);
  const [auditComment, setAuditComment] = useState('');

  const isLeader = user?.role === 'leader';
  const isAssignee = user?.username === issue?.assignee;
  const isApplicant = user?.username === issue?.applicant;

  const nameMap = useMemo(() => {
    const map: Record<string, string> = {};
    users.forEach((u) => { map[u.username] = u.displayName || u.username; });
    return map;
  }, [users]);

  const fetchData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [issueRes, actRes] = await Promise.all([
        issueApi.getById(parseInt(id, 10)),
        activityApi.getList(parseInt(id, 10)),
      ]);
      setIssue(issueRes);
      setActivities(actRes);
    } catch {
      message.error(t('common.updateError'));
    } finally {
      setLoading(false);
    }
  }, [id, t]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    authApi.getUsers().then(setUsers).catch(() => {});
  }, []);

  // 进展全文以服务端为准：加载完成、以及每次提交后都重新灌入编辑框。
  // 但用户已经在框里编辑（含自动带出的日期）时不能覆盖 —— 否则刚带出的
  // 日期会被随后返回的接口数据冲掉，表现就是「日期时灵时不灵」。
  const progressDirtyRef = useRef(false);
  useEffect(() => {
    if (progressDirtyRef.current) return;
    const p = activities.find((a) => a.action === 'progress');
    setProgressDraft(p?.comment || '');
  }, [activities]);

  const handleActionSuccess = () => {
    setAssigneeValue(undefined);
    setAssignComment('');
    setProcessComment('');
    setProcessFiles([]);
    setFeedbackAction(null);
    setFeedbackComment('');
    setFeedbackFiles([]);
    setRemarkFiles([]);
    setAuditComment('');
    progressDirtyRef.current = false;
    fetchData();
  };

  // 光标进入进展输入框时，在末尾自动起一行并带出今天日期，人只需接着写内容。
  // 已经存在以今天日期开头的末行时不重复添加，只把光标移到末尾。
  // 注意：antd 的 TextArea ref 不是原生 textarea，真正的 DOM 节点在
  // ref.current.resizableTextArea.textArea 上。
  const progressRef = useRef<TextAreaRef>(null);
  const getProgressEl = (): HTMLTextAreaElement | undefined =>
    progressRef.current?.resizableTextArea?.textArea;

  const moveCaretToEnd = () => {
    const el = getProgressEl();
    if (!el) return;
    const end = el.value.length;
    el.setSelectionRange(end, end);
  };

  const handleProgressFocus = () => {
    const val = getProgressEl()?.value ?? progressDraft;
    const today = new Date().toLocaleDateString('sv-SE');
    const lines = val.split('\n');
    const last = lines[lines.length - 1] ?? '';
    if (last.startsWith(today)) {
      moveCaretToEnd();
      return;
    }
    const next = val.trim() === '' ? `${today} ` : `${val.replace(/\s+$/, '')}\n${today} `;
    progressDirtyRef.current = true;
    setProgressDraft(next);
    // 等 React 把新值刷到 DOM 之后再定位光标
    requestAnimationFrame(moveCaretToEnd);
  };

  const handleProgressSubmit = async () => {
    if (!id) return;
    const text = progressDraft.trim();
    if (!text) {
      message.warning(t('activity.progressCommentRequired'));
      return;
    }
    setSubmitting(true);
    try {
      await activityApi.create(
        parseInt(id, 10),
        { action: 'progress', comment: text },
        feedbackFiles.length > 0 ? feedbackFiles : undefined
      );
      message.success(t('common.updateSuccess'));
      handleActionSuccess();
    } catch {
      message.error(t('common.updateError'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemarkSubmit = async () => {
    if (!id) return;
    const text = feedbackComment.trim();
    if (!text) {
      message.warning(t('activity.remarkCommentRequired'));
      return;
    }
    setSubmitting(true);
    try {
      await activityApi.create(
        parseInt(id, 10),
        { action: 'remark', comment: text },
        remarkFiles.length > 0 ? remarkFiles : undefined
      );
      message.success(t('common.updateSuccess'));
      handleActionSuccess();
    } catch {
      message.error(t('common.updateError'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssign = async () => {
    if (!id || !assigneeValue) return;
    if (!assignComment.trim()) {
      message.warning(t('activity.assignCommentRequired'));
      return;
    }
    setSubmitting(true);
    try {
      await activityApi.create(parseInt(id, 10), {
        action: 'assigned',
        assignee: assigneeValue,
        comment: assignComment.trim(),
      });
      message.success(t('common.updateSuccess'));
      handleActionSuccess();
    } catch {
      message.error(t('common.updateError'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleProcessSubmit = async () => {
    if (!id) return;
    if (!processComment.trim()) {
      message.warning(t('activity.commentPlaceholder'));
      return;
    }
    setSubmitting(true);
    try {
      await activityApi.create(
        parseInt(id, 10),
        { action: 'processed', comment: processComment.trim() },
        processFiles.length > 0 ? processFiles : undefined
      );
      message.success(t('common.updateSuccess'));
      handleActionSuccess();
    } catch {
      message.error(t('common.updateError'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    try {
      await issueApi.delete(parseInt(id, 10));
      message.success(t('common.deleteSuccess'));
      navigate('/list');
    } catch {
      message.error(t('common.deleteError'));
    }
  };

  // 审核意见：通过时可不填，驳回时必须写明理由。
  const submitAudit = async (action: 'confirmed' | 'rejected') => {
    if (!id || submitting) return;
    const text = auditComment.trim();
    if (action === 'rejected' && !text) {
      message.warning(t('activity.auditCommentRequired'));
      return;
    }
    setSubmitting(true);
    try {
      await activityApi.create(parseInt(id, 10), { action, comment: text || undefined });
      message.success(t('common.updateSuccess'));
      handleActionSuccess();
    } catch {
      message.error(t('common.updateError'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirm = () => submitAudit('confirmed');
  const handleReject = () => submitAudit('rejected');

  if (loading) return <Spin size="large" style={{ display: 'block', margin: '100px auto' }} />;
  if (!issue) return <div>Not found</div>;

  const canAssign = isLeader && issue.status === 'pending' && !issue.assignee;
  const canSubmit = isAssignee && issue.status === 'pending' && !!issue.assignee;
  const canConfirm = isLeader && issue.status === 'reviewing';
  const canReject = isLeader && issue.status === 'reviewing';
  const canDelete = isApplicant || isLeader;
  const hasAction = canAssign || canSubmit || canConfirm || canReject;

  // 进展反馈：已指派、尚未办结的问题，责任人可随时反馈，领导可随时补充意见
  const canProgress = isAssignee && !!issue.assignee && issue.status === 'pending';
  const canRemark = isLeader && !!issue.assignee && issue.status !== 'confirmed';

  // 过程进展反馈是一份不断生长的文档，全系统只有一条记录
  const progressActivity = activities.find((a) => a.action === 'progress') || null;
  const progressText = progressActivity?.comment || '';
  // 已指派的问题就该显示这块，哪怕还没人写过 —— 空着本身也是信息
  const showProgressCard = !!issue.assignee && (canProgress || canRemark || !!progressText);

  const processedActivities = activities.filter((a) => a.action === 'processed');
  const latestProcess = processedActivities.length > 0 ? processedActivities[processedActivities.length - 1] : null;

  const getProcessCardTitle = () => {
    if (canAssign) return t('activity.assignTitle');
    if (canSubmit) return t('activity.issueProcess');
    if (canConfirm || canReject) return t('activity.reviewTitle');
    return t('activity.issueProcess');
  };

  const renderProcessContent = () => {
    if (latestProcess) {
      return (
        <div>
          {latestProcess.comment && <div style={{ whiteSpace: 'pre-wrap', marginBottom: 8 }}>{latestProcess.comment}</div>}
          {latestProcess.attachments && latestProcess.attachments.length > 0 && (
            <Space>
              {latestProcess.attachments.map((name) => (
                <a key={name} href={`/pf/api/uploads/${name}`} download={name} target="_blank" rel="noopener noreferrer">📎 {name}</a>
              ))}
            </Space>
          )}
        </div>
      );
    }
    return '-';
  };

  return (
    <div>
      <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)} style={{ marginBottom: 16 }}>
        {t('common.back')}
      </Button>

      <Card>
        <Descriptions column={{ xs: 1, sm: 2 }} bordered size="small" labelStyle={{ padding: '8px 12px' }} contentStyle={{ padding: '8px 12px' }}>
          <Descriptions.Item label={t('table.title')} span={{ xs: 1, sm: 2 }}><span style={{ fontSize: 15, fontWeight: 600 }}>{issue.title}</span></Descriptions.Item>
          <Descriptions.Item label={t('table.category')}>{t(`category.${issue.category}`)}</Descriptions.Item>
          {isLeader && <Descriptions.Item label={t('table.applicant')}>{nameMap[issue.applicant] || issue.applicant}</Descriptions.Item>}
          <Descriptions.Item label={t('table.status')}><StatusTag status={issue.status as IssueStatus} assignee={issue.assignee} /></Descriptions.Item>
          <Descriptions.Item label={t('table.foundAt')}>{issue.foundAt || '-'}</Descriptions.Item>
          <Descriptions.Item label={t('table.location')}>{issue.location || '-'}</Descriptions.Item>
          <Descriptions.Item label={t('table.assignee')}>{issue.assignee ? (nameMap[issue.assignee] || issue.assignee) : '-'}</Descriptions.Item>
          <Descriptions.Item label={t('table.createdAt')}>{new Date(issue.createdAt).toLocaleString()}</Descriptions.Item>
          <Descriptions.Item label={t('detail.description')} span={{ xs: 1, sm: 2 }}>
            <div style={{ whiteSpace: 'pre-wrap' }}>{issue.description}</div>
            {issue.attachments.length > 0 && (
              <div style={{ marginTop: 8 }}>
                <strong>{t('detail.attachments')}：</strong>
                <Space style={{ marginLeft: 8 }}>
{issue.attachments.map((name) => (
                    <a key={name} href={`/pf/api/uploads/${name}`} download={name} target="_blank" rel="noopener noreferrer">📎 {name}</a>
                  ))}
                </Space>
              </div>
            )}
          </Descriptions.Item>
          <Descriptions.Item label={t('table.progressUpdates')} span={{ xs: 1, sm: 2 }}>
            {progressText ? (
              <div style={{ whiteSpace: 'pre-wrap', maxHeight: 180, overflowY: 'auto', lineHeight: 1.9 }}>
                {progressText}
              </div>
            ) : (
              <span style={{ color: '#bfbfbf' }}>{t('activity.progressEmpty')}</span>
            )}
          </Descriptions.Item>
          <Descriptions.Item label={t('activity.commentLabel')} span={{ xs: 1, sm: 2 }}>
            {renderProcessContent()}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      {showProgressCard && (
        <Card title={t('activity.progressTitle')} style={{ marginTop: 16 }}>
          {canProgress ? (
            <div>
              <div style={{ marginBottom: 4, color: '#666', fontSize: 13 }}>
                <span style={{ color: '#ff4d4f', marginRight: 4 }}>*</span>
                {t('activity.progressCommentLabel')}
              </div>
              <div style={{ marginBottom: 6, padding: '8px 10px', background: '#f5f5f5', border: '1px solid #e8e8e8', borderRadius: 4, fontSize: 12, color: '#999', whiteSpace: 'pre-wrap', fontFamily: '"Courier New", monospace' }}>
                {t('activity.progressCommentExample')}
              </div>
              <TextArea
                ref={progressRef}
                rows={6}
                value={progressDraft}
                onChange={(e) => {
                  progressDirtyRef.current = true;
                  setProgressDraft(e.target.value);
                }}
                onFocus={handleProgressFocus}
                placeholder={t('activity.progressCommentPlaceholder')}
                maxLength={4000}
                showCount
                style={{ backgroundColor: '#fafafa' }}
              />
              <div style={{ marginTop: 8 }}>
                <Upload
                  beforeUpload={(file) => { setFeedbackFiles((prev) => [...prev, file]); return false; }}
                  onRemove={(file) => { const idx = parseInt(file.uid, 10); setFeedbackFiles((prev) => prev.filter((_, i) => i !== idx)); }}
                  fileList={feedbackFiles.map((f, i) => ({ uid: String(i), name: f.name, status: 'done' as const }))}
                >
                  <Button size="small" icon={<UploadOutlined />}>{t('form.attachments')}</Button>
                </Upload>
              </div>
              <Button
                type="primary"
                style={{ marginTop: 12 }}
                loading={submitting}
                disabled={!progressDraft.trim() || progressDraft.trim() === progressText.trim()}
                onClick={handleProgressSubmit}
              >
                {t('activity.submitBtn')}
              </Button>
            </div>
          ) : (
            <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.9, color: progressText ? undefined : '#bfbfbf' }}>
              {progressText || t('activity.progressEmpty')}
            </div>
          )}

          {canRemark && (
            <div style={{ marginTop: canProgress ? 20 : 16, paddingTop: 16, borderTop: '1px solid #f0f0f0' }}>
              {feedbackAction !== 'remark' ? (
                <Button icon={<MessageOutlined />} onClick={() => setFeedbackAction('remark')}>
                  {t('activity.remarkBtn')}
                </Button>
              ) : (
                <div>
                  <div style={{ marginBottom: 4, color: '#666', fontSize: 13 }}>
                    <span style={{ color: '#ff4d4f', marginRight: 4 }}>*</span>
                    {t('activity.remarkCommentLabel')}
                  </div>
                  <TextArea
                    rows={3}
                    value={feedbackComment}
                    onChange={(e) => setFeedbackComment(e.target.value)}
                    placeholder={t('activity.remarkCommentPlaceholder')}
                    maxLength={500}
                    showCount
                  />
                  <div style={{ marginTop: 8 }}>
                    <Upload
                      beforeUpload={(file) => { setRemarkFiles((prev) => [...prev, file]); return false; }}
                      onRemove={(file) => { const idx = parseInt(file.uid, 10); setRemarkFiles((prev) => prev.filter((_, i) => i !== idx)); }}
                      fileList={remarkFiles.map((f, i) => ({ uid: String(i), name: f.name, status: 'done' as const }))}
                    >
                      <Button size="small" icon={<UploadOutlined />}>{t('form.attachments')}</Button>
                    </Upload>
                  </div>
                  <Space style={{ marginTop: 12 }}>
                    <Button type="primary" loading={submitting} disabled={!feedbackComment.trim()} onClick={handleRemarkSubmit}>
                      {t('activity.submitBtn')}
                    </Button>
                    <Button onClick={() => { setFeedbackAction(null); setFeedbackComment(''); setRemarkFiles([]); }}>
                      {t('common.cancel')}
                    </Button>
                  </Space>
                </div>
              )}
            </div>
          )}
        </Card>
      )}

      {hasAction && (
        <Card title={getProcessCardTitle()} style={{ marginTop: 16 }}>
          {canAssign && (
            <div>
              <Select
                showSearch
                style={{ width: 260, maxWidth: '100%' }}
                placeholder={t('form.assigneePlaceholder')}
                value={assigneeValue}
                onChange={setAssigneeValue}
                filterOption={(input, option) => {
                  const label = String(option?.label || option?.value || '');
                  return label.toLowerCase().includes(input.toLowerCase());
                }}
              >
                {users.filter((u) => u.role === 'employee' || u.role === 'leader').map((u) => {
                  const label = u.displayName
                    ? (u.department ? `${u.displayName} - ${u.department}` : u.displayName)
                    : u.username;
                  return (
                    <Select.Option key={u.id} value={u.username} label={label}>
                      {label}
                    </Select.Option>
                  );
                })}
              </Select>
              <div style={{ marginTop: 12, marginBottom: 4, color: '#666', fontSize: 13 }}>
                <span style={{ color: '#ff4d4f', marginRight: 4 }}>*</span>
                {t('activity.assignCommentLabel')}
              </div>
              <TextArea
                rows={3}
                value={assignComment}
                onChange={(e) => setAssignComment(e.target.value)}
                placeholder={t('activity.assignCommentPlaceholder')}
                maxLength={500}
                showCount
              />
              <Button
                type="primary"
                style={{ marginTop: 12 }}
                loading={submitting}
                disabled={!assigneeValue || !assignComment.trim()}
                onClick={handleAssign}
              >
                {t('activity.assignedBtn')}
              </Button>
            </div>
          )}

          {canSubmit && (
            <div>
              <div style={{ marginBottom: 4, color: '#666', fontSize: 13 }}>
                <span style={{ color: '#ff4d4f', marginRight: 4 }}>*</span>
                {t('activity.commentLabel')}
              </div>
              <TextArea
                rows={3}
                value={processComment}
                onChange={(e) => setProcessComment(e.target.value)}
                placeholder={t('activity.commentPlaceholder')}
                maxLength={500}
                showCount
                style={{ marginBottom: 8 }}
              />
              <Upload
                beforeUpload={(file) => { setProcessFiles((prev) => [...prev, file]); return false; }}
                onRemove={(file) => { const idx = parseInt(file.uid, 10); setProcessFiles((prev) => prev.filter((_, i) => i !== idx)); }}
                fileList={processFiles.map((f, i) => ({ uid: String(i), name: f.name, status: 'done' as const }))}
              >
                <Button size="small" icon={<UploadOutlined />}>{t('form.attachments')}</Button>
              </Upload>
              <Button type="primary" loading={submitting} disabled={!processComment.trim()} onClick={handleProcessSubmit} style={{ marginTop: 8 }}>
                {t('activity.submitBtn')}
              </Button>
            </div>
          )}

          {canConfirm && (
            <div>
              <div style={{ marginBottom: 4, color: '#666', fontSize: 13 }}>
                {t('activity.auditCommentLabel')}
                <span style={{ color: '#999', marginLeft: 6, fontSize: 12 }}>{t('activity.auditCommentHint')}</span>
              </div>
              <TextArea
                rows={3}
                value={auditComment}
                onChange={(e) => setAuditComment(e.target.value)}
                placeholder={t('activity.auditCommentPlaceholder')}
                maxLength={500}
                showCount
              />
              <Space style={{ marginTop: 12 }}>
                <Button type="primary" icon={<CheckOutlined />} style={{ background: '#52c41a', borderColor: '#52c41a' }} loading={submitting} onClick={handleConfirm}>
                  {t('activity.confirmedBtn')}
                </Button>
                <Button danger icon={<CloseOutlined />} loading={submitting} disabled={!auditComment.trim()} onClick={handleReject}>
                  {t('activity.rejectedBtn')}
                </Button>
              </Space>
            </div>
          )}
        </Card>
      )}

      <Card title={t('activity.timeline')} style={{ marginTop: 16 }}>
        <ActivityTimeline activities={activities} />
        {activities.length > 0 && (
          <div style={{ marginTop: 16 }}>
            {activities.map((act) => (
              <div key={act.id} style={{ padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
                <Space>
                  <span style={{ color: '#999', fontSize: 12 }}>{new Date(act.createdAt).toLocaleString()}</span>
                  <span>{act.action === 'created' && !isLeader ? t('activity.created_anonymous') : t(`activity.${act.action}`, { operator: nameMap[act.operator] || act.operator })}</span>
                </Space>
                {act.comment && <div style={{ marginLeft: 24, color: '#666', fontSize: 13 }}>{act.comment}</div>}
                {act.attachments && act.attachments.length > 0 && (
                  <div style={{ marginLeft: 24, marginTop: 4 }}>
                    <Space size={4}>
                      {act.attachments.map((name) => (
                        <a key={name} href={`/pf/api/uploads/${name}`} download={name} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>📎 {name}</a>
                      ))}
                    </Space>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {canDelete && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
          <Popconfirm
            title={t('common.deleteConfirm')}
            onConfirm={handleDelete}
            okText={t('common.confirm')}
            cancelText={t('common.cancel')}
          >
            <Button danger icon={<DeleteOutlined />}>
              {t('common.delete')}
            </Button>
          </Popconfirm>
        </div>
      )}
    </div>
  );
};

export default IssueDetail;