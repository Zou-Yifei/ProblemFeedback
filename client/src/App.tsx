import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import Layout from '@/components/Layout';
import Login from '@/pages/Login';
import LocalLogin from '@/pages/LocalLogin';
import SubmitIssue from '@/pages/SubmitIssue';
import IssueList from '@/pages/IssueList';
import IssueDetail from '@/pages/IssueDetail';
import MyTasks from '@/pages/MyTasks';
import UserManagement from '@/pages/UserManagement';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/local-login" replace />;
  return <>{children}</>;
};

const AppRoutes: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/local-login" element={<LocalLogin />} />
      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        {isAdmin ? (
          <>
            <Route path="/" element={<UserManagement />} />
            <Route path="/users" element={<UserManagement />} />
          </>
        ) : (
          <>
            <Route path="/" element={<IssueList />} />
            <Route path="/submit" element={<SubmitIssue />} />
            <Route path="/list" element={<IssueList />} />
            <Route path="/issue/:id" element={<IssueDetail />} />
            <Route path="/tasks" element={<MyTasks />} />
          </>
        )}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
};

const App: React.FC = () => (
  <ConfigProvider
    theme={{
      token: {
        colorPrimary: '#18181b',
        colorInfo: '#18181b',
        colorTextBase: '#18181b',
        colorText: '#18181b',
        colorTextSecondary: '#71717a',
        colorTextTertiary: '#a1a1aa',
        colorBgBase: '#ffffff',
        colorBgContainer: '#ffffff',
        colorBgLayout: '#fafafa',
        colorBorder: '#e4e4e7',
        colorBorderSecondary: '#f4f4f5',
        borderRadius: 8,
        controlHeight: 36,
        fontSize: 14,
        colorLink: '#18181b',
        lineWidth: 1,
        boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
        boxShadowSecondary: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
      },
      components: {
        Layout: {
          bodyBg: '#fafafa',
          headerBg: '#ffffff',
          siderBg: '#ffffff',
        },
        Menu: {
          itemBg: 'transparent',
          itemSelectedBg: '#f4f4f5',
          itemSelectedColor: '#18181b',
          itemBorderRadius: 6,
          activeBarBorderWidth: 0,
        },
        Card: {
          boxShadow: 'none',
        },
        Button: {
          defaultShadow: 'none',
          primaryShadow: 'none',
        },
        Modal: {
          boxShadow: 'none',
        },
        Table: {
          headerBg: '#fafafa',
          headerColor: '#71717a',
          headerSplitColor: 'transparent',
          borderColor: '#e4e4e7',
        },
        Input: {
          activeShadow: 'none',
        },
        Select: {
          activeBorderColor: '#18181b',
        },
      },
    }}
  >
    <BrowserRouter basename="/pf">
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  </ConfigProvider>
);

export default App;