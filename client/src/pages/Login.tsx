import React, { useState } from 'react';
import { Input, Button } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

const Login: React.FC = () => {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (loading) return;
    if (!username || !password) {
      setError(t('login.usernameRequired'));
      return;
    }
    setError('');
    setLoading(true);
    try {
      await login(username, password);
      navigate('/list');
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      const msg = error.response?.data?.error || t('login.error');
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-split">
      <div className="auth-brand">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="auth-logo">回</div>
          <span style={{ fontSize: 20, fontWeight: 600 }}>{t('app.title')}</span>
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
          <h2 style={{ fontSize: 24, fontWeight: 600, margin: '0 0 8px' }}>{t('login.title')}</h2>
          <p style={{ color: '#71717a', fontSize: 14, margin: '0 0 32px' }}>请输入您的账号信息</p>

          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', fontSize: 14, fontWeight: 500, marginBottom: 8 }}>{t('login.username')}</label>
            <Input
              prefix={<UserOutlined style={{ color: '#a1a1aa' }} />}
              placeholder={t('login.username')}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              size="large"
            />
          </div>

          <div style={{ marginBottom: 24 }}>
            <label style={{ display: 'block', fontSize: 14, fontWeight: 500, marginBottom: 8 }}>{t('login.password')}</label>
            <Input.Password
              prefix={<LockOutlined style={{ color: '#a1a1aa' }} />}
              placeholder={t('login.password')}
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
            {t('login.submit')}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Login;
