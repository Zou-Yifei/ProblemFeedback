import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Table, Card, Col, Row, Tabs, Space, Tooltip, message } from 'antd';
import { ClockCircleOutlined, AuditOutlined, CheckCircleOutlined, PaperClipOutlined, TeamOutlined, UserOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { issueApi } from '@/api/request';
import { activityApi } from '@/api/activity';
import { authApi } from '@/api/auth';
import { useAuth } from '@/context/AuthContext';
import StatusTag from '@/components/StatusTag';
import LastProgress from '@/components/LastProgress';
import type { Issue, IssueStatus } from '@/types/issue';
import type { Activity } from '@/types/activity';
import type { User } from '@/types/user';

interface ActivityMap {
  [issueId: number]: Activity[];
}

type StatusFilterKey = 'unassigned' | 'pending' | 'reviewing' | 'confirmed' | null;

const MyTasks: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [allIssues, setAllIssues] = useState<Issue[]>([]);
  const [assignedIssues, setAssignedIssues] = useState<Issue[]>([]);
  const [activityMap, setActivityMap] = useState<ActivityMap>({});
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({ unassigned: 0, pending: 0, reviewing: 0, confirmed: 0 });
  const [users, setUsers] = useState<User[]>([]);
  const [activeTab, setActiveTab] = useState(user?.role === 'leader' ? 'all' : 'submitted');
  const [statusFilter, setStatusFilter] = useState<StatusFilterKey>(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const isLeader = user?.role === 'leader';

  useEffect(() => {
    authApi.getUsers().then(setUsers).catch(() => {});
  }, []);

  const nameMap = useMemo(() => {
    const map: Record<string, string> = {};
    users.forEach((u) => { map[u.username] = u.displayName || u.username; });
    return map;
  }, [users]);

  const fetchTasks = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      let displayIssues: Issue[];

      if (isLeader) {
        if (activeTab === 'submitted') {
          displayIssues = (await issueApi.getList({ applicant: user.username, pageSize: 100 })).data;
        } else if (activeTab === 'assigned') {
          displayIssues = (await issueApi.getList({ assignee: user.username, pageSize: 100 })).data;
        } else {
          displayIssues = (await issueApi.getList({ pageSize: 100 })).data;
        }
        const counts = { unassigned: 0, pending: 0, reviewing: 0, confirmed: 0 };
        displayIssues.forEach((issue: Issue) => {
          if (issue.status === 'pending' && !issue.assignee) {
            counts.unassigned++;
          } else if (issue.status in counts) {
            counts[issue.status as keyof typeof counts]++;
          }
        });
        setAllIssues(displayIssues);
        setStats(counts);
        applyStatusFilter(displayIssues, null);
      } else {
        const [submittedRes, assignedRes] = await Promise.all([
          issueApi.getList({ applicant: user.username, pageSize: 100 }),
          issueApi.getList({ assignee: user.username, pageSize: 100 }),
        ]);
        displayIssues = activeTab === 'assigned' ? assignedRes.data : submittedRes.data;
        const counts = { unassigned: 0, pending: 0, reviewing: 0, confirmed: 0 };
        displayIssues.forEach((issue: Issue) => {
          if (issue.status === 'pending') {
            counts.pending++;
          }
        });
        setAllIssues(displayIssues);
        setAssignedIssues(assignedRes.data);
        setStats(counts);
        applyStatusFilter(displayIssues, null);
      }

      const actPromises = displayIssues.map((issue: Issue) =>
        activityApi.getList(issue.id).catch(() => [] as Activity[])
      );
      const actResults = await Promise.all(actPromises);
      const map: ActivityMap = {};
      displayIssues.forEach((issue: Issue, idx: number) => {
        map[issue.id] = actResults[idx];
      });
      setActivityMap(map);
    } catch {
      message.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, [user, isLeader, activeTab]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const applyStatusFilter = useCallback((source: Issue[], filter: StatusFilterKey) => {
    if (filter === 'unassigned') {
      setIssues(source.filter((i) => i.status === 'pending' && !i.assignee));
    } else if (filter === 'pending') {
      if (isLeader) {
        setIssues(source.filter((i) => i.status === 'pending' && i.assignee));
      } else {
        setIssues(source.filter((i) => i.status === 'pending'));
      }
    } else if (filter) {
      setIssues(source.filter((i) => i.status === filter));
    } else {
      setIssues(source);
    }
  }, [isLeader]);

  useEffect(() => {
    const source = (statusFilter === 'pending' && !isLeader && activeTab === 'assigned') ? assignedIssues : allIssues;
    applyStatusFilter(source, statusFilter);
  }, [statusFilter, allIssues, assignedIssues, isLeader, activeTab, applyStatusFilter]);

  const handleStatusClick = (status: StatusFilterKey) => {
    setStatusFilter((prev) => (prev === status ? null : status));
  };

  const getLatestProcess = (issueId: number): { comment: string | null; attachments: string[] } => {
    const acts = activityMap[issueId] || [];
    const processed = acts.filter((a) => a.action === 'processed');
    if (processed.length === 0) return { comment: null, attachments: [] };
    const latest = processed[processed.length - 1];
    return { comment: latest.comment, attachments: latest.attachments || [] };
  };

  const getShortName = (v: string) => {
    const name = nameMap[v] || v;
    const parts = name.split(/[\\/]/);
    return parts.length >= 2 ? parts[1] : name;
  };

  const desktopColumns = [
    { title: t('table.id'), key: 'index', width: 50, render: (_: unknown, __: unknown, index: number) => index + 1 },
    { title: t('table.title'), dataIndex: 'title', key: 'title', width: 120, ellipsis: true, render: (text: string) => <span style={{ fontWeight: 600 }}>{text}</span> },
    {
      title: t('table.category'),
      dataIndex: 'category',
      key: 'category',
      width: 80,
      render: (cat: string) => t(`category.${cat}`),
    },
    ...(isLeader ? [{ title: t('table.applicant'), dataIndex: 'applicant', key: 'applicant', width: 70, render: (v: string) => nameMap[v] || v }] : []),
    { title: t('table.foundAt'), dataIndex: 'foundAt', key: 'foundAt', width: 100, ellipsis: true },
    { title: t('table.location'), dataIndex: 'location', key: 'location', width: 80, ellipsis: true },
    {
      title: t('table.status'),
      dataIndex: 'status',
      key: 'status',
      width: 70,
      render: (status: IssueStatus, record: Issue) => <StatusTag status={status} assignee={record.assignee} />,
    },
    {
      title: t('table.lastProgress'),
      dataIndex: 'lastProgressAt',
      key: 'lastProgressAt',
      width: 100,
      render: (v: string | null, r: Issue) => <LastProgress value={v} status={r.status} />,
    },
    { title: t('table.assignee'), dataIndex: 'assignee', key: 'assignee', width: 70, render: (v: string | null) => v ? (nameMap[v] || v) : '-' },
    {
      title: t('table.processComment'),
      key: 'processComment',
      width: 120,
      ellipsis: { showTitle: false },
      render: (_: unknown, record: Issue) => {
        const { comment } = getLatestProcess(record.id);
        if (!comment) return <span style={{ color: '#ccc' }}>-</span>;
        return (
          <Tooltip placement="topLeft" title={comment}>
            <span>{comment}</span>
          </Tooltip>
        );
      },
    },
    {
      title: t('table.processAttachments'),
      key: 'processAttachments',
      width: 80,
      render: (_: unknown, record: Issue) => {
        const { attachments } = getLatestProcess(record.id);
        if (!attachments || attachments.length === 0) return <span style={{ color: '#ccc' }}>-</span>;
        return (
          <Space size={4}>
            {attachments.map((name) => (
              <a key={name} href={`/pf/api/uploads/${name}`} download={name} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
                <PaperClipOutlined /> {name.length > 8 ? name.slice(0, 8) + '...' : name}
              </a>
            ))}
          </Space>
        );
      },
    },
  ];

  const mobileColumns = [
    { title: t('table.id'), key: 'index', width: 40, render: (_: unknown, __: unknown, index: number) => index + 1 },
    { title: t('table.title'), dataIndex: 'title', key: 'title', width: 100, ellipsis: true, render: (text: string) => <span style={{ fontWeight: 600, fontSize: 12 }}>{text}</span> },
    {
      title: t('table.category'),
      dataIndex: 'category',
      key: 'category',
      width: 58,
      render: (cat: string) => t(`category.${cat}`),
    },
    ...(isLeader ? [{ title: t('table.applicant'), dataIndex: 'applicant', key: 'applicant', width: 58, render: (v: string) => getShortName(v) }] : []),
    {
      title: t('table.status'),
      dataIndex: 'status',
      key: 'status',
      width: 64,
      render: (status: IssueStatus, record: Issue) => <StatusTag status={status} assignee={record.assignee} />,
    },
    // 进展日期排在负责人之前：手机屏幕窄，越靠后越要多划几下才看得到
    { title: t('table.lastProgress'), dataIndex: 'lastProgressAt', key: 'lastProgressAt', width: 90, render: (v: string | null, r: Issue) => <LastProgress value={v} compact status={r.status} /> },
    { title: t('table.assignee'), dataIndex: 'assignee', key: 'assignee', width: 58, render: (v: string | null) => v ? getShortName(v) : '-' },
  ];

  // 手机端必须显式给 scroll.x，否则 antd 只认 scroll.y，把表体设成
  // overflow-x: hidden，超出屏宽的末尾列（进展日期）直接被裁掉、划都划不出来。
  // 给足总列宽后表格可以左右滑动，边缘还会出现 antd 自带的滚动阴影提示。
  const mobileScrollX = isLeader ? 468 : 410;

  const cardStyle = (status: StatusFilterKey): React.CSSProperties => ({
    cursor: 'pointer',
    border: statusFilter === status ? '2px solid #1677ff' : '1px solid #f0f0f0',
    transition: 'all 0.3s',
  });

  const renderLeaderCards = () => (
    <Row gutter={[8, 8]} style={{ marginBottom: 24 }}>
      <Col xs={8} sm={8}>
        <Card hoverable style={cardStyle('unassigned')} bodyStyle={{ padding: '12px 8px' }} onClick={() => handleStatusClick('unassigned')}>
          <div style={{ textAlign: 'center' }}>
            <TeamOutlined style={{ fontSize: 20, color: '#722ed1', marginBottom: 4 }} />
            <div style={{ fontSize: 24, fontWeight: 'bold', color: '#722ed1' }}>{stats.unassigned}</div>
            <div style={{ fontSize: 12 }}>{t('tasks.unassignedCount')}</div>
          </div>
        </Card>
      </Col>
      <Col xs={8} sm={8}>
        <Card hoverable style={cardStyle('pending')} bodyStyle={{ padding: '12px 8px' }} onClick={() => handleStatusClick('pending')}>
          <div style={{ textAlign: 'center' }}>
            <ClockCircleOutlined style={{ fontSize: 20, color: '#fa8c16', marginBottom: 4 }} />
            <div style={{ fontSize: 24, fontWeight: 'bold', color: '#fa8c16' }}>{stats.pending}</div>
            <div style={{ fontSize: 12 }}>{t('tasks.pendingCount')}</div>
          </div>
        </Card>
      </Col>
      <Col xs={8} sm={8}>
        <Card hoverable style={cardStyle('reviewing')} bodyStyle={{ padding: '12px 8px' }} onClick={() => handleStatusClick('reviewing')}>
          <div style={{ textAlign: 'center' }}>
            <AuditOutlined style={{ fontSize: 20, color: '#1677ff', marginBottom: 4 }} />
            <div style={{ fontSize: 24, fontWeight: 'bold', color: '#1677ff' }}>{stats.reviewing}</div>
            <div style={{ fontSize: 12 }}>{t('tasks.reviewingCount')}</div>
          </div>
        </Card>
      </Col>
    </Row>
  );

  const renderEmployeeCards = () => (
    <Row justify="center" style={{ marginBottom: 24 }}>
      <Col xs={24} sm={8}>
        <Card hoverable style={{ ...cardStyle('pending'), minWidth: 200 }} bodyStyle={{ padding: '10px 8px' }} onClick={() => handleStatusClick('pending')}>
          <div style={{ textAlign: 'center' }}>
            <ClockCircleOutlined style={{ fontSize: 22, color: '#fa8c16', marginBottom: 4 }} />
            <div style={{ fontSize: 26, fontWeight: 'bold', color: '#fa8c16' }}>{stats.pending}</div>
            <div style={{ fontSize: 13 }}>{t('tasks.pendingCount')}</div>
          </div>
        </Card>
      </Col>
    </Row>
  );

  const renderTabs = () => {
    if (isLeader) {
      return (
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            { key: 'all', label: t('tasks.all'), icon: <TeamOutlined /> },
            { key: 'submitted', label: t('tasks.mySubmitted'), icon: <UserOutlined /> },
            { key: 'assigned', label: t('tasks.myAssigned'), icon: <ClockCircleOutlined /> },
          ]}
          style={{ marginBottom: 16 }}
        />
      );
    }
    return (
      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          { key: 'submitted', label: t('tasks.mySubmitted') },
          { key: 'assigned', label: t('tasks.myAssigned') },
        ]}
        style={{ marginBottom: 16 }}
      />
    );
  };

  return (
    <div>
      <h2>{t('nav.tasks')}</h2>
      {isLeader ? renderLeaderCards() : renderEmployeeCards()}
      {renderTabs()}
      <Table
        rowKey="id"
        columns={isMobile ? mobileColumns : desktopColumns}
        dataSource={issues}
        loading={loading}
        onRow={(record, index) => ({
          // 同 IssueList：带上列表里显示的行序号，供详情页面包屑使用
          onClick: () => navigate(`/issue/${record.id}`, { state: { seq: (index ?? 0) + 1 } }),
          style: { cursor: 'pointer' },
        })}
        pagination={{ pageSize: 10, showSizeChanger: !isMobile }}
        scroll={{ x: isMobile ? mobileScrollX : 1200, y: 'calc(100vh - 420px)' }}
        size={isMobile ? 'small' : undefined}
      />
    </div>
  );
};

export default MyTasks;