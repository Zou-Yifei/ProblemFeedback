import React from 'react';
import ReactDOM from 'react-dom/client';
import { ConfigProvider } from 'antd';
import { StyleProvider } from '@ant-design/cssinjs';
import zhCN from 'antd/locale/zh_CN';
import enUS from 'antd/locale/en_US';
import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';
import './i18n';
import './index.css';
import App from './App';

const savedLang = localStorage.getItem('language') || 'zh';

if (savedLang === 'zh') {
  dayjs.locale('zh-cn');
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <StyleProvider hashPriority="high">
      <ConfigProvider locale={savedLang === 'zh' ? zhCN : enUS}>
        <App />
      </ConfigProvider>
    </StyleProvider>
  </React.StrictMode>,
);