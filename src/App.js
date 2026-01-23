import React, { useState, useEffect } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';
import { Layout, Menu, Button, Drawer, Modal, message, ConfigProvider } from 'antd';
import {  
  DashboardOutlined,  
  ShoppingCartOutlined,  
  SettingOutlined,  
  BarChartOutlined,  
  UserOutlined,  
  FileTextOutlined,  
  MenuOutlined,
  StockOutlined,
  DatabaseOutlined
} from '@ant-design/icons';
import { AppProvider } from './contexts/AppContext';
import { updateOrderTastes } from './utils/updateOrderTastes';
import './App.css';

import Dashboard from './pages/Dashboard';
import OrderEntry from './pages/OrderEntry';
import Settings from './pages/Settings';
import Analytics from './pages/Analytics';
import CustomerHistory from './pages/CustomerHistory';
import ProductionPlan from './pages/ProductionPlan';
import MaterialInventory from './pages/MaterialInventory';
import OrderManagement from './pages/OrderManagement';
import RecipeManagement from './pages/RecipeManagement';
import NotificationComponent from './components/NotificationComponent';

import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import 'dayjs/locale/zh-cn';
import relativeTime from 'dayjs/plugin/relativeTime';
import duration from 'dayjs/plugin/duration';

// 配置dayjs插件
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(relativeTime);
dayjs.extend(duration);

// 设置dayjs默认语言
dayjs.locale('zh-cn');

const { Header, Content, Sider } = Layout;

function AppContent() {
  const [mobileDrawerVisible, setMobileDrawerVisible] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const navigate = useNavigate();



  // 批量更新历史订单中的口味名称
  useEffect(() => {
    // 检查是否已经执行过批量更新
    const hasUpdatedTastes = localStorage.getItem('hasUpdatedOrderTastes');
    if (!hasUpdatedTastes) {
      try {
        console.log('开始批量更新历史订单中的口味名称...');
        const updatedCount = updateOrderTastes();
        console.log(`成功更新了 ${updatedCount} 个订单的口味名称`);
        
        // 标记已经执行过批量更新，避免重复更新
        localStorage.setItem('hasUpdatedOrderTastes', 'true');
      } catch (error) {
        console.error('批量更新历史订单中的口味名称时出错:', error);
      }
    }
  }, []);

  // 页面初始加载时，确保默认路由正确
  useEffect(() => {
    // 如果当前路径为空或无效，跳转到根路径
    if (window.location.pathname === '' || window.location.pathname === '/') {
      // 保持在根路径
    }
  }, [navigate]);



  const menuItems = [
    {
      key: 'dashboard',
      icon: <DashboardOutlined />,
      label: '仪表板',
      path: '/'
    },
    {
      key: 'order-entry',
      icon: <ShoppingCartOutlined />,
      label: '订单录入',
      path: '/order-entry'
    },
    {
      key: 'order-management',
      icon: <DatabaseOutlined />,
      label: '订单管理',
      path: '/order-management'
    },
    {
      key: 'production-plan',
      icon: <FileTextOutlined />,
      label: '制作清单',
      path: '/production-plan'
    },
    {
      key: 'material-inventory',
      icon: <StockOutlined />,
      label: '原材料库存',
      path: '/material-inventory'
    },
    {
      key: 'recipe-management',
      icon: <DatabaseOutlined />,
      label: '配方管理',
      path: '/recipe-management'
    },
    {
      key: 'customer-history',
      icon: <UserOutlined />,
      label: '客户历史',
      path: '/customer-history'
    },

    {
      key: 'analytics',
      icon: <BarChartOutlined />,
      label: '销售分析',
      path: '/analytics'
    },
    {
      key: 'settings',
      icon: <SettingOutlined />,
      label: '基础设置',
      path: '/settings'
    }
  ];

  const handleMenuClick = ({ key }) => {
    const item = menuItems.find(item => item.key === key);
    if (item) {
      navigate(item.path);
      setMobileDrawerVisible(false);
    }
  };

  const isMobile = window.innerWidth <= 768;

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {/* 桌面端侧边栏 */}
      {!isMobile && (
        <Sider
          breakpoint="lg"
          collapsedWidth="0"
          collapsible
          collapsed={collapsed}
          onCollapse={(collapsed) => setCollapsed(collapsed)}
          style={{
            overflow: 'auto',
            height: '100vh',
            position: 'fixed',
            left: 0,
            top: 0,
            bottom: 0,
          }}
        >
          <div className="logo">
            <h2 style={{ color: 'white', textAlign: 'center', margin: '16px 0' }}>
              {collapsed ? '雪' : '雪花酥管理系统'}
            </h2>
          </div>
          <Menu
            theme="dark"
            mode="inline"
            defaultSelectedKeys={['dashboard']}
            items={menuItems}
            onClick={handleMenuClick}
          />
        </Sider>
      )}

      {/* 移动端顶部导航 */}
      {isMobile && (
        <Header style={{ 
          padding: '0 16px', 
          background: '#001529', 
          display: 'flex', 
          alignItems: 'center',
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 1000
        }}>
          <Button
            type="text"
            icon={<MenuOutlined />}
            onClick={() => setMobileDrawerVisible(true)}
            style={{ color: 'white', fontSize: '16px' }}
          />
          <h1 style={{ 
            color: 'white', 
            margin: '0 0 0 16px', 
            fontSize: '18px',
            flex: 1
          }}>
            雪花酥管理系统
          </h1>
          <NotificationComponent style={{ color: '#fff', fontSize: '16px' }} badgeProps={{ color: '#ff4d4f' }} />
        </Header>
      )}

      {/* 移动端抽屉导航 */}
      {isMobile && (
        <Drawer
          title="导航菜单"
          placement="left"
          onClose={() => setMobileDrawerVisible(false)}
          open={mobileDrawerVisible}
          bodyStyle={{ padding: 0 }}
          width={250}
        >
          <Menu
            mode="inline"
            defaultSelectedKeys={['dashboard']}
            items={menuItems}
            onClick={handleMenuClick}
          />
        </Drawer>
      )}

      <Layout style={{ 
        marginLeft: isMobile ? 0 : (collapsed ? 80 : 200),
        marginTop: isMobile ? 64 : 0 
      }}>
        {!isMobile && (
          <Header style={{ 
            padding: '0 24px', 
            background: '#fff', 
            boxShadow: '0 1px 4px rgba(0,21,41,.08)',
            display: 'flex',
            alignItems: 'center'
          }}>
            <h1 style={{ margin: 0, fontSize: '20px', flex: 1 }}>雪花酥订单管理系统</h1>
            <Button 
              type="text" 
              onClick={() => setCollapsed(!collapsed)}
              icon={collapsed ? <MenuOutlined /> : <MenuOutlined />}
            />
            {/* 通知组件 */}
            <NotificationComponent style={{ marginLeft: '16px', fontSize: '16px' }} />
            {/* 窗口控制按钮 */}
            <div style={{ display: 'flex', marginLeft: '20px' }}>
              <Button 
                type="text" 
                onClick={() => window.electron?.window?.minimize?.()}
                style={{ marginRight: '8px' }}
              >
                _
              </Button>
              <Button 
                type="text" 
                onClick={() => window.electron?.window?.maximize?.()}
                style={{ marginRight: '8px' }}
              >
                □
              </Button>
              <Button 
                type="text" 
                onClick={() => window.electron?.window?.close?.()}
              >
                ×
              </Button>
            </div>
          </Header>
        )}
        
        <Content style={{ margin: isMobile ? '16px 8px 0' : '24px 16px 0', overflow: 'initial' }}>
          <div style={{ 
            padding: isMobile ? 16 : 24, 
            background: '#fff', 
            minHeight: isMobile ? 'calc(100vh - 80px)' : 360,
            borderRadius: isMobile ? 0 : 8
          }}>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/order-entry" element={<OrderEntry />} />
              <Route path="/order-management" element={<OrderManagement />} />
              <Route path="/production-plan" element={<ProductionPlan />} />
              <Route path="/material-inventory" element={<MaterialInventory />} />
              <Route path="/recipe-management" element={<RecipeManagement />} />
              <Route path="/customer-history" element={<CustomerHistory />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/settings" element={<Settings />} />
            </Routes>
          </div>
        </Content>
      </Layout>



    </Layout>
  );
}

// 错误边界回退组件
const ErrorFallback = ({ error, resetErrorBoundary }) => {
  return (
    <div role="alert" style={{ padding: '2rem', textAlign: 'center' }}>
      <h2>出错了！</h2>
      <pre style={{ whiteSpace: 'pre-wrap', textAlign: 'left', maxWidth: '600px', margin: '1rem auto' }}>
        {error.message}
      </pre>
      <Button type="primary" onClick={resetErrorBoundary}>
        重新加载
      </Button>
    </div>
  );
};

function App() {
  return (
    <ErrorBoundary
      FallbackComponent={ErrorFallback}
      onError={(error, errorInfo) => {
        // 可以在这里记录错误日志
        console.error('全局错误捕获:', error, errorInfo);
      }}
    >
      <Router>
        <AppProvider>
          <AppContent />
        </AppProvider>
      </Router>
    </ErrorBoundary>
  );
}

export default App;