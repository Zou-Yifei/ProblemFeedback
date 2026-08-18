import React, { useState } from 'react';
import { Input, Button, Card, message } from 'antd';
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
    <div style={{ maxWidth: 400, margin: '80px auto', padding: '0 16px' }}>
      <Card>
        <h2 style={{ textAlign: 'center', marginBottom: 24 }}>{t('login.title')}</h2>
        <div style={{ marginBottom: 16 }}>
          <Input
            prefix={<UserOutlined />}
            placeholder={t('login.username')}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            size="large"
          />
        </div>
        <div style={{ marginBottom: 16 }}>
          <Input.Password
            prefix={<LockOutlined />}
            placeholder={t('login.password')}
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
          {t('login.submit')}
        </Button>
      </Card>
    </div>
  );
};

export default Login;