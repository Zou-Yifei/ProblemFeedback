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
  if (!isAuthenticated) return <Navigate to="/login" replace />;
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
        colorPrimary: '#1677ff',
        borderRadius: 6,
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