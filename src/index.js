import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import 'antd/dist/antd.css';
import './App.css'; // 确保在antd.css之后加载，以覆盖默认样式
import './theme/antd-v4-overrides.css'; // 主题覆盖文件 - 修改主题只需编辑这个文件
import './theme/mobile-responsive.css'; // 移动端响应式优化

// 配置dayjs，确保所有必要的插件都已加载
import './utils/dayjsConfig';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);