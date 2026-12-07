import React, { useState, useEffect } from 'react';
import { Layout as AntLayout, Menu, Button, Dropdown, Avatar, Space, Breadcrumb } from 'antd';
import { useTranslation } from 'react-i18next';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  GlobalOutlined,
  LogoutOutlined,
  UserOutlined,
  PlusCircleOutlined,
  UnorderedListOutlined,
  CheckSquareOutlined,
  TeamOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
} from '@ant-design/icons';
import { useAuth } from '@/context/AuthContext';

const { Header, Content, Sider } = AntLayout;

const Layout: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const isAdmin = user?.role === 'admin';
  const isLeader = user?.role === 'leader';
  const isEmployee = user?.role === 'employee';

  const menuItems = [
    ...(isAdmin ? [{ key: '/users', icon: <TeamOutlined />, label: t('nav.users') }] : []),
    ...(!isAdmin ? [{ key: '/submit', icon: <PlusCircleOutlined />, label: t('nav.submit') }] : []),
    ...(!isAdmin ? [{ key: '/list', icon: <UnorderedListOutlined />, label: t('nav.list') }] : []),
    ...(!isAdmin ? [{ key: '/tasks', icon: <CheckSquareOutlined />, label: t('nav.tasks') }] : []),
  ];

  const langMenuItems = [
    { key: 'zh', label: '中文' },
    { key: 'en', label: 'English' },
  ];

  const handleLogout = () => {
    logout();
    navigate('/local-login');
  };

  const roleLabel = isAdmin ? t('role.admin') : isLeader ? t('role.leader') : t('role.employee');

  const breadcrumbMap: Record<string, string> = {
    '/submit': t('nav.submit'),
    '/list': t('nav.list'),
    '/tasks': t('nav.tasks'),
    '/users': t('nav.users'),
  };

  const breadcrumbItems: Array<{ title: React.ReactNode }> = [
    { title: <span onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>{t('app.title')}</span> },
  ];

  if (location.pathname.startsWith('/issue/')) {
    breadcrumbItems.push({ title: <span>{t('nav.list')}</span> });
    const seq = (location.state as { seq?: number } | null)?.seq;
    if (seq) breadcrumbItems.push({ title: <span>{seq}</span> });
  } else if (breadcrumbMap[location.pathname]) {
    breadcrumbItems.push({ title: <span>{breadcrumbMap[location.pathname]}</span> });
  }

  if (isMobile) {
    return (
      <AntLayout style={{ minHeight: '100vh' }}>
        <Header style={{ background: '#fff', padding: '0 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: 48, lineHeight: '48px', borderBottom: '1px solid #e4e4e7' }}>
          <span style={{ fontSize: 14, fontWeight: 'bold' }}>{t('app.title')}</span>
          <Space size={4}>
            <Dropdown
              menu={{
                items: langMenuItems,
                onClick: ({ key }) => {
                  i18n.changeLanguage(key);
                  localStorage.setItem('language', key);
                },
              }}
            >
              <Button icon={<GlobalOutlined />} size="small" type="text" />
            </Dropdown>
            <Dropdown
              menu={{
                items: [
                  { key: 'profile', label: `${user?.username} (${roleLabel})`, disabled: true },
                  { key: 'logout', label: t('login.logout'), icon: <LogoutOutlined /> },
                ],
                onClick: ({ key }) => {
                  if (key === 'logout') handleLogout();
                },
              }}
            >
              <Avatar size="small" icon={<UserOutlined />} style={{ cursor: 'pointer' }} />
            </Dropdown>
          </Space>
        </Header>
        <Content style={{ margin: 8, padding: 12, background: '#fff', borderRadius: 8, minHeight: 280, paddingBottom: 60, overflowY: 'auto', WebkitOverflowScrolling: 'touch', height: 'calc(100vh - 48px - 56px)' }}>
          <Outlet />
        </Content>
        <Menu
          mode="horizontal"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          style={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0,
            zIndex: 1000,
            display: 'flex',
            justifyContent: 'space-around',
            borderTop: '1px solid #e4e4e7',
            background: '#fff',
            padding: '4px 0',
          }}
        />
      </AntLayout>
    );
  }

  return (
    <AntLayout style={{ minHeight: '100vh' }}>
      <Sider width={240} theme="light" collapsible collapsed={collapsed} trigger={null} style={{ borderRight: '1px solid #e4e4e7', background: '#fff' }}>
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 20px', height: 64, borderBottom: '1px solid #f4f4f5', flexShrink: 0, justifyContent: collapsed ? 'center' : 'flex-start' }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: '#18181b', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 16, flexShrink: 0 }}>回</div>
            {!collapsed && <span style={{ fontSize: 15, fontWeight: 600, whiteSpace: 'nowrap' }}>{t('app.title')}</span>}
          </div>

          <Menu
            theme="light"
            mode="inline"
            selectedKeys={[location.pathname]}
            items={menuItems}
            onClick={({ key }) => navigate(key)}
            style={{ flex: 1, borderRight: 'none', padding: '8px' }}
          />

          <div style={{ padding: '12px 16px', borderTop: '1px solid #f4f4f5', display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0, justifyContent: collapsed ? 'center' : 'flex-start' }}>
            <Avatar size={32} icon={<UserOutlined />} style={{ flexShrink: 0, background: '#f4f4f5', color: '#18181b' }} />
            {!collapsed && (
              <>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.username}</div>
                  <div style={{ fontSize: 11, color: '#a1a1aa' }}>{roleLabel}</div>
                </div>
                <Button type="text" size="small" icon={<LogoutOutlined />} onClick={handleLogout} />
              </>
            )}
          </div>
        </div>
      </Sider>
      <AntLayout>
        <Header style={{ background: '#fff', padding: '0 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e4e4e7' }}>
          <Space>
            <Button
              type="text"
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed(!collapsed)}
            />
            <Breadcrumb items={breadcrumbItems} />
          </Space>
          <Space size="middle">
            <Dropdown
              menu={{
                items: langMenuItems,
                onClick: ({ key }) => {
                  i18n.changeLanguage(key);
                  localStorage.setItem('language', key);
                },
              }}
            >
              <Button icon={<GlobalOutlined />} size="small">
                {i18n.language === 'zh' ? '中文' : 'English'}
              </Button>
            </Dropdown>
            <Button icon={<LogoutOutlined />} size="small" onClick={handleLogout}>
              {t('login.logout')}
            </Button>
          </Space>
        </Header>
        <Content style={{ margin: 24, padding: 24, background: '#fff', borderRadius: 8, minHeight: 280 }}>
          <Outlet />
        </Content>
      </AntLayout>
    </AntLayout>
  );
};

export default Layout;
