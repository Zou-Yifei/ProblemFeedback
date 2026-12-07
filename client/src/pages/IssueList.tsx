import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Table, Select, Tag, Space, Input, Button, Row, Col, Card, message } from 'antd';
import { SearchOutlined, ReloadOutlined, DownloadOutlined, AppstoreOutlined, ClockCircleOutlined, AuditOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { Column } from '@ant-design/plots';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { issueApi, inMemoryToken, storage } from '@/api/request';
import { authApi } from '@/api/auth';
import StatusTag from '@/components/StatusTag';
import LastProgress from '@/components/LastProgress';
import { useAuth } from '@/context/AuthContext';
import type { Issue, IssueCategory, IssueStatus, IssueQueryParams } from '@/types/issue';
import type { User } from '@/types/user';

const categoryOptions: IssueCategory[] = ['research', 'equipment', 'tooling', 'safety', 'quality', 'personnel', 'other'];
const statusOptions: IssueStatus[] = ['pending', 'reviewing', 'confirmed'];

const IssueList: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [allIssues, setAllIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [filters, setFilters] = useState<IssueQueryParams>({});
  const [searchText, setSearchText] = useState('');
  const [exporting, setExporting] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const { user } = useAuth();
  const isLeader = user?.role === 'leader';

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    authApi.getUsers().then(setUsers).catch(() => {});
  }, []);

  const fetchIssues = useCallback(async () => {
    setLoading(true);
    try {
      const params: IssueQueryParams = {
        ...filters,
        search: searchText || undefined,
        page: pagination.current,
        pageSize: pagination.pageSize,
      };
      if (params.status === 'unassigned') {
        params.status = 'pending';
        (params as any).assigneeIsNull = 'true';
      }
      const res = await issueApi.getList(params);
      setIssues(res.data);
      setPagination((prev) => ({ ...prev, total: res.pagination.total }));
    } catch {
      message.error('Failed to load issues');
    } finally {
      setLoading(false);
    }
  }, [filters, searchText, pagination.current, pagination.pageSize]);

  const fetchAllIssues = useCallback(async () => {
    try {
      const res = await issueApi.getList({ pageSize: 1000 });
      setAllIssues(res.data);
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    fetchIssues();
  }, [fetchIssues]);

  useEffect(() => {
    fetchAllIssues();
  }, [fetchAllIssues]);

  const handleFilterChange = (key: string, value: string | undefined) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPagination((prev) => ({ ...prev, current: 1 }));
  };

  const handleReset = () => {
    setFilters({});
    setSearchText('');
    setPagination((prev) => ({ ...prev, current: 1 }));
  };

  const handleExportCSV = async () => {
    setExporting(true);
    try {
      const token = inMemoryToken || storage.get('token');
      const params = new URLSearchParams();
      if (filters.status === 'unassigned') {
        params.append('status', 'pending');
        params.append('assigneeIsNull', 'true');
      } else if (filters.status) {
        params.append('status', filters.status);
      }
      if (filters.category) params.append('category', filters.category);
      if (searchText) params.append('search', searchText);
      params.append('token', token || '');
      params.append('lang', i18n.language);

      const a = document.createElement('a');
      a.href = `/pf/api/issues/export/csv?${params.toString()}`;
      a.target = '_blank';
      a.click();
      message.success(t('filter.exportSuccess'));
    } catch {
      message.error(t('filter.exportError'));
    } finally {
      setExporting(false);
    }
  };

  const stats = useMemo(() => {
    const pending = allIssues.filter((i) => i.status === 'pending').length;
    const reviewing = allIssues.filter((i) => i.status === 'reviewing').length;
    const confirmed = allIssues.filter((i) => i.status === 'confirmed').length;
    return { total: allIssues.length, pending, reviewing, confirmed };
  }, [allIssues]);

  const statusChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    statusOptions.forEach((s) => { counts[s] = 0; });
    allIssues.forEach((issue) => {
      if (counts[issue.status] !== undefined) counts[issue.status]++;
    });
    return statusOptions.map((s) => ({ label: t(`status.${s}`), value: counts[s], type: t('filter.status') }));
  }, [allIssues, t]);

  const categoryChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    categoryOptions.forEach((c) => { counts[c] = 0; });
    allIssues.forEach((issue) => {
      if (counts[issue.category] !== undefined) counts[issue.category]++;
    });
    return categoryOptions.map((c) => ({ label: t(`category.${c}`), value: counts[c], type: t('filter.category') }));
  }, [allIssues, t]);

  const nameMap = useMemo(() => {
    const map: Record<string, string> = {};
    users.forEach((u) => { map[u.username] = u.displayName || u.username; });
    return map;
  }, [users]);

  const getShortName = (v: string) => {
    const name = nameMap[v] || v;
    const parts = name.split(/[\\/]/);
    return parts.length >= 2 ? parts[1] : name;
  };

  const desktopColumns = [
    { title: t('table.id'), key: 'index', width: 50, render: (_: unknown, __: unknown, index: number) => (pagination.current - 1) * pagination.pageSize + index + 1 },
    { title: t('table.title'), dataIndex: 'title', key: 'title', width: 120, ellipsis: true, render: (text: string) => <span style={{ fontWeight: 600 }}>{text}</span> },
    {
      title: t('table.category'),
      dataIndex: 'category',
      key: 'category',
      width: 80,
      render: (cat: IssueCategory) => <Tag>{t(`category.${cat}`)}</Tag>,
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
  ];

  const mobileColumns = [
    { title: t('table.id'), key: 'index', width: 40, render: (_: unknown, __: unknown, index: number) => (pagination.current - 1) * pagination.pageSize + index + 1 },
    { title: t('table.title'), dataIndex: 'title', key: 'title', width: 100, ellipsis: true, render: (text: string) => <span style={{ fontWeight: 600, fontSize: 12 }}>{text}</span> },
    {
      title: t('table.category'),
      dataIndex: 'category',
      key: 'category',
      width: 58,
      render: (cat: IssueCategory) => <Tag style={{ fontSize: 11, lineHeight: '18px', padding: '0 4px' }}>{t(`category.${cat}`)}</Tag>,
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

  const maxStatusValue = Math.max(...statusChartData.map((d) => d.value), 1);
  const maxCategoryValue = Math.max(...categoryChartData.map((d) => d.value), 1);

  const statusColors = ['#fa8c16', '#1677ff', '#52c41a'];
  const categoryColors = ['#1677ff', '#f5222d', '#eb2f96', '#722ed1', '#52c41a', '#fa8c16', '#13c2c2'];

  const integerTickMethod = (min: number, max: number, _tickCount: number) => {
    const ticks: number[] = [];
    const start = Math.max(Math.ceil(min), 0);
    const end = Math.floor(max);
    if (start === 0) ticks.push(0);
    for (let i = Math.max(start, 1); i <= end; i++) ticks.push(i);
    return ticks;
  };

  const makeChartConfig = (maxValue: number, colors: string[]) => ({
    xField: 'label',
    yField: 'value',
    colorField: 'label',
    height: 220,
    label: { text: (d: { value: number }) => d.value === 0 ? '' : String(d.value), position: 'top' as const, style: { fontSize: 13, fontWeight: 600, fill: '#333' } },
    style: { maxWidth: 48, radiusTopLeft: 4, radiusTopRight: 4 },
    scale: { color: { range: colors }, y: { nice: false } },
    axis: {
      x: {
        labelAutoRotate: true,
        style: { labelFontSize: 12, tickLength: 0 },
      },
      y: {
        tickMethod: integerTickMethod,
        style: { labelFontSize: 12 },
        grid: true,
      },
    },
    interaction: { tooltip: { marker: false } },
    animate: { enter: { type: 'fadeIn' } },
  });

  const kpiCards = [
    { label: t('filter.all'), value: stats.total, icon: <AppstoreOutlined />, color: '#18181b' },
    { label: t('tasks.pendingCount'), value: stats.pending, icon: <ClockCircleOutlined />, color: '#ea580c' },
    { label: t('tasks.reviewingCount'), value: stats.reviewing, icon: <AuditOutlined />, color: '#2563eb' },
    { label: t('tasks.confirmedCount'), value: stats.confirmed, icon: <CheckCircleOutlined />, color: '#16a34a' },
  ];

  return (
    <div>
      <h2 style={{ marginBottom: 20 }}>{t('nav.list')}</h2>

      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        {kpiCards.map((k) => (
          <Col key={k.label} xs={12} sm={12} md={6}>
            <Card style={{ boxShadow: 'none' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 13, color: '#71717a' }}>{k.label}</div>
                  <div style={{ fontSize: 28, fontWeight: 700, lineHeight: 1.2, marginTop: 4 }}>{k.value}</div>
                </div>
                <div style={{ width: 40, height: 40, borderRadius: 8, background: `${k.color}1a`, color: k.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>
                  {k.icon}
                </div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      <Card style={{ marginBottom: 16 }}>
      <Space wrap size="small">
        <Input
          prefix={<SearchOutlined />}
          placeholder={t('filter.searchPlaceholder')}
          style={{ width: 200 }}
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          onPressEnter={() => fetchIssues()}
          allowClear
        />
        <Select
          allowClear
          placeholder={t('filter.status')}
          style={{ width: 140 }}
          value={filters.status}
          onChange={(v) => handleFilterChange('status', v)}
        >
          <Select.Option key="unassigned" value="unassigned">{t('status.unassigned')}</Select.Option>
          {statusOptions.map((s) => (
            <Select.Option key={s} value={s}>{t(`status.${s}`)}</Select.Option>
          ))}
        </Select>
        <Select
          allowClear
          placeholder={t('filter.category')}
          style={{ width: 140 }}
          value={filters.category}
          onChange={(v) => handleFilterChange('category', v)}
        >
          {categoryOptions.map((c) => (
            <Select.Option key={c} value={c}>{t(`category.${c}`)}</Select.Option>
          ))}
        </Select>
        <Button icon={<ReloadOutlined />} onClick={handleReset}>
          {t('filter.reset')}
        </Button>
        <Button icon={<DownloadOutlined />} onClick={handleExportCSV} loading={exporting}>
          {t('filter.export')}
        </Button>
      </Space>
      </Card>

      <Card style={{ boxShadow: 'none' }}>
      <Table
        rowKey="id"
        columns={isMobile ? mobileColumns : desktopColumns}
        dataSource={issues}
        loading={loading}
        scroll={{ x: isMobile ? mobileScrollX : 900, y: 'calc(100vh - 420px)' }}
        onRow={(record, index) => ({
          // 把列表里显示的行序号一并带过去，详情页面包屑要显示同一个数字。
          // 这个序号是「排序 + 分页」算出来的，光凭 URL 里的 id 还原不了。
          onClick: () => navigate(`/issue/${record.id}`, {
            state: { seq: (pagination.current - 1) * pagination.pageSize + (index ?? 0) + 1 },
          }),
          style: { cursor: 'pointer' },
        })}
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: pagination.total,
          showSizeChanger: !isMobile,
          onChange: (page, pageSize) => setPagination({ current: page, pageSize, total: pagination.total }),
        }}
        size={isMobile ? 'small' : undefined}
      />
      </Card>

      {allIssues.length > 0 && (
        <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
          <Col xs={24} sm={24} md={12}>
            <Card size="small" title={t('filter.status')}>
              <Column data={statusChartData} {...makeChartConfig(maxStatusValue, statusColors)} />
            </Card>
          </Col>
          <Col xs={24} sm={24} md={12}>
            <Card size="small" title={t('filter.category')}>
              <Column data={categoryChartData} {...makeChartConfig(maxCategoryValue, categoryColors)} />
            </Card>
          </Col>
        </Row>
      )}
    </div>
  );
};

export default IssueList;