import React, { useState } from 'react';
import { Input, Button, Card, Typography } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { setAuthToken, storage } from '@/api/request';
import api from '@/api/request';

const LOCAL_ACCOUNTS = [
  { label: '管理员', username: 'admin', password: 'z111a=z111a' },
  { label: '部门领导', username: 'leader', password: 'leader123' },
  { label: '员工', username: 'user', password: 'user123' },
];

const LocalLogin: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (loading) return;
    if (!username || !password) {
      setError('请输入用户名和密码');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/local/auth/login', { username, password });
      setAuthToken(res.data.token);
      storage.set('user', JSON.stringify(res.data.user));
      window.location.href = '/pf/';
    } catch {
      setError('登录失败，请检查用户名和密码');
    } finally {
      setLoading(false);
    }
  };

  const fill = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    setError('');
  };

  return (
    <div style={{ maxWidth: 400, margin: '80px auto', padding: '0 16px' }}>
      <Card>
        <h2 style={{ textAlign: 'center', marginBottom: 24 }}>用户登录</h2>
        <div style={{ marginBottom: 16 }}>
          <Input
            prefix={<UserOutlined />}
            placeholder="用户名"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            size="large"
          />
        </div>
        <div style={{ marginBottom: 16 }}>
          <Input.Password
            prefix={<LockOutlined />}
            placeholder="密码"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onPressEnter={handleLogin}
            autoComplete="current-password"
            size="large"
          />
        </div>
        {error && (
          <div style={{ color: '#ff4d4f', fontSize: 13, marginBottom: 12 }}>
            {error}
          </div>
        )}
        <Button
          type="primary"
          onClick={handleLogin}
          loading={loading}
          block
          style={{ height: 44, fontSize: 16 }}
        >
          登录
        </Button>
        <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid #f0f0f0' }}>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            本地预览账号（点击自动填充）：
          </Typography.Text>
          <div style={{ marginTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {LOCAL_ACCOUNTS.map((a) => (
              <Button key={a.username} size="small" onClick={() => fill(a.username, a.password)}>
                {a.label}
              </Button>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
};

export default LocalLogin;
