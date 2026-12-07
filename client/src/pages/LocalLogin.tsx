import React, { useState } from 'react';
import { Input, Button, Typography } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { setAuthToken, storage } from '@/api/request';
import api from '@/api/request';

const LOCAL_ACCOUNTS = [
  { label: '管理员', username: 'admin', password: 'z111a=z111a' },
  { label: '组长-甲', username: 'leader', password: 'leader123' },
  { label: '组长-乙', username: 'leader2', password: 'leader123' },
  { label: '员工-甲', username: 'user', password: 'user123' },
  { label: '员工-乙', username: 'user2', password: 'user123' },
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
    <div className="auth-split">
      <div className="auth-brand">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="auth-logo">回</div>
          <span style={{ fontSize: 20, fontWeight: 600 }}>试验回声台</span>
        </div>
        <h1 style={{ fontSize: 32, fontWeight: 700, margin: '48px 0 16px', lineHeight: 1.3 }}>
          问题反馈与处理平台
        </h1>
        <p style={{ color: '#a1a1aa', fontSize: 15, lineHeight: 1.7, maxWidth: 380 }}>
          提出问题、跟进处理、协同解决，让每一条反馈都有回应。
        </p>
      </div>

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div style={{ width: '100%', maxWidth: 360 }}>
          <h2 style={{ fontSize: 24, fontWeight: 600, margin: '0 0 8px' }}>本地预览登录</h2>
          <p style={{ color: '#71717a', fontSize: 14, margin: '0 0 32px' }}>请输入本地测试账号信息</p>

          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', fontSize: 14, fontWeight: 500, marginBottom: 8 }}>用户名</label>
            <Input
              prefix={<UserOutlined style={{ color: '#a1a1aa' }} />}
              placeholder="用户名"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              size="large"
            />
          </div>

          <div style={{ marginBottom: 24 }}>
            <label style={{ display: 'block', fontSize: 14, fontWeight: 500, marginBottom: 8 }}>密码</label>
            <Input.Password
              prefix={<LockOutlined style={{ color: '#a1a1aa' }} />}
              placeholder="密码"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onPressEnter={handleLogin}
              autoComplete="current-password"
              size="large"
            />
          </div>

          {error && (
            <div style={{ color: '#dc2626', fontSize: 13, marginBottom: 16 }}>{error}</div>
          )}

          <Button
            type="primary"
            onClick={handleLogin}
            loading={loading}
            block
            size="large"
            style={{ height: 44, fontSize: 15 }}
          >
            登录
          </Button>

          <div style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid #e4e4e7' }}>
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>
              本地测试账号（点击自动填充）：
            </Typography.Text>
            <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {LOCAL_ACCOUNTS.map((a) => (
                <Button key={a.username} size="small" onClick={() => fill(a.username, a.password)}>
                  {a.label}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LocalLogin;
