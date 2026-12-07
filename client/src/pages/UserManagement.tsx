import React, { useEffect, useState, useCallback } from 'react';
import { Table, Select, Button, Modal, Form, Input, message, Popconfirm, Space, Card } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { authApi } from '@/api/auth';
import { useAuth } from '@/context/AuthContext';
import type { User, UserRole } from '@/types/user';

const UserManagement: React.FC = () => {
  const { t } = useTranslation();
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [createForm] = Form.useForm();
  const [creating, setCreating] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authApi.getUsers();
      setUsers(res);
    } catch {
      message.error(t('common.updateError'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleRoleChange = async (userId: number, newRole: string) => {
    if (userId === currentUser?.id) {
      message.warning(t('userManagement.cannotChangeSelf'));
      return;
    }
    try {
      await authApi.updateRole(userId, newRole);
      message.success(t('userManagement.roleChangeSuccess'));
      fetchUsers();
    } catch {
      message.error(t('userManagement.roleChangeError'));
    }
  };

  const handleDelete = async (userId: number) => {
    try {
      await authApi.deleteUser(userId);
      message.success(t('userManagement.deleteSuccess'));
      fetchUsers();
    } catch {
      message.error(t('userManagement.deleteError'));
    }
  };

  const handleCreate = async (values: { username: string; password: string; role: string }) => {
    setCreating(true);
    try {
      await authApi.createUser(values);
      message.success(t('userManagement.createSuccess'));
      setModalOpen(false);
      createForm.resetFields();
      fetchUsers();
    } catch {
      message.error(t('userManagement.createError'));
    } finally {
      setCreating(false);
    }
  };

  const roleBadgeStyle: Record<string, { background: string; color: string }> = {
    admin: { background: '#fef2f2', color: '#dc2626' },
    leader: { background: '#eff6ff', color: '#2563eb' },
    employee: { background: '#f0fdf4', color: '#16a34a' },
  };

  const roleBadge = (role: string) => {
    const s = roleBadgeStyle[role] || roleBadgeStyle.employee;
    return (
      <span style={{ display: 'inline-block', fontSize: 12, fontWeight: 500, lineHeight: 1, padding: '5px 10px', borderRadius: 9999, whiteSpace: 'nowrap', ...s }}>
        {t(`role.${role}`)}
      </span>
    );
  };

  const columns = [
    { title: t('table.id'), dataIndex: 'id', key: 'id', width: 60 },
    { title: t('table.username'), dataIndex: 'username', key: 'username', width: 150 },
    {
      title: t('table.role'),
      dataIndex: 'role',
      key: 'role',
      width: 200,
      render: (role: UserRole, record: User) => (
        record.id === currentUser?.id || role === 'admin' ? (
          roleBadge(role)
        ) : (
          <Select
            value={role}
            style={{ width: 130 }}
            onChange={(v) => handleRoleChange(record.id, v)}
          >
            <Select.Option value="leader">{t('role.leader')}</Select.Option>
            <Select.Option value="employee">{t('role.employee')}</Select.Option>
          </Select>
        )
      ),
    },
    {
      title: t('table.createdAt'),
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (v: string) => v ? new Date(v).toLocaleString() : '-',
    },
    {
      title: t('table.actions'),
      key: 'actions',
      width: 80,
      render: (_: unknown, record: User) => (
        record.id !== currentUser?.id && record.role !== 'admin' ? (
          <Popconfirm
            title={t('userManagement.deleteConfirm')}
            onConfirm={() => handleDelete(record.id)}
            okText={t('common.confirm')}
            cancelText={t('common.cancel')}
          >
            <Button danger size="small" icon={<DeleteOutlined />} />
          </Popconfirm>
        ) : null
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>{t('userManagement.title')}</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>
          {t('userManagement.createUser')}
        </Button>
      </div>

      <Card style={{ boxShadow: 'none' }}>
      <Table
        rowKey="id"
        columns={columns}
        dataSource={users}
        loading={loading}
        pagination={false}
        scroll={{ x: 600 }}
      />
      </Card>

      <Modal
        title={t('userManagement.createUser')}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        footer={null}
      >
        <Form
          form={createForm}
          layout="vertical"
          onFinish={handleCreate}
          initialValues={{ role: 'employee' }}
        >
          <Form.Item name="username" label={t('userManagement.newUsername')} rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="password" label={t('userManagement.newPassword')} rules={[{ required: true }]}>
            <Input.Password />
          </Form.Item>
          <Form.Item name="role" label={t('userManagement.newRole')}>
            <Select>
              <Select.Option value="leader">{t('role.leader')}</Select.Option>
              <Select.Option value="employee">{t('role.employee')}</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" loading={creating}>
                {t('common.confirm')}
              </Button>
              <Button onClick={() => setModalOpen(false)}>
                {t('common.cancel')}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default UserManagement;