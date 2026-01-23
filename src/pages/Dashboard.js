import React, { useState, useEffect, useCallback } from 'react';
import { Card, Row, Col, Statistic, Table, Progress, Button, Space, Tag, Typography } from 'antd';
import {
  ShoppingCartOutlined,
  DollarOutlined,
  GiftOutlined,
  CalendarOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  PlusOutlined,
  BarChartOutlined,
  DownloadOutlined,
  DatabaseOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';
import { exportOrdersToExcel, exportAnalyticsToExcel } from '../utils/excelExport';
import { useAppContext } from '../contexts/AppContext';

const { Text } = Typography;

const Dashboard = () => {
  const navigate = useNavigate();
  const { orders, tastes, specifications, customers } = useAppContext();
  const [summary, setSummary] = useState({
    todayOrders: 0,
    todayRevenue: 0,
    todayProfit: 0,
    totalOrders: 0,
    totalRevenue: 0,
    totalProfit: 0,
    totalCustomers: 0,
    activeActivities: 0,
    monthlyGrowth: 0,
    profitMargin: 0
  });

  const calculateSummary = useCallback(() => {
    // 今日统计
    const today = dayjs().format('YYYY-MM-DD');
    const todayOrders = orders.filter(order => 
      dayjs(order.createdAt).format('YYYY-MM-DD') === today
    );
    
    const todayRevenue = todayOrders.reduce((sum, order) => sum + (order.actualPrice || order.price || 0), 0);
    const todayProfit = todayOrders.reduce((sum, order) => sum + (order.profit || 0), 0);

    // 总计统计
    const totalOrders = orders.length;
    const totalRevenue = orders.reduce((sum, order) => sum + (order.actualPrice || order.price || 0), 0);
    const totalProfit = orders.reduce((sum, order) => sum + (order.profit || 0), 0);
    const totalCustomers = customers.length;

    // 月增长率（假设）
    const monthlyGrowth = 15.6;
    const profitMargin = totalRevenue > 0 ? (totalProfit / totalRevenue * 100) : 0;

    setSummary({
      todayOrders: todayOrders.length,
      todayRevenue,
      todayProfit,
      totalOrders,
      totalRevenue,
      totalProfit,
      totalCustomers,
      monthlyGrowth,
      profitMargin
    });
  }, [orders, customers]);

  useEffect(() => {
    calculateSummary();
  }, [orders, customers, calculateSummary]);

  const getRecentOrders = () => {
    return orders
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5)
      .map(order => ({
        key: order.id,
        customerName: order.customerName,
        specification: typeof order.specification === 'object' ? order.specification.name : order.specification,
        price: (order.actualPrice || order.price || 0),
        profit: order.profit,
        createdAt: order.createdAt,
        selectedTastes: order.selectedTastes.map(taste => taste.name).join(', ')
      }));
  };



  const getPopularTastes = () => {
    const tasteCounts = {};
    orders.forEach(order => {
      order.selectedTastes.forEach(taste => {
        tasteCounts[taste.name] = (tasteCounts[taste.name] || 0) + 1;
      });
    });
    
    return Object.entries(tasteCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  };

  const recentOrdersColumns = [
    {
      title: '客户',
      dataIndex: 'customerName',
      key: 'customerName',
      width: 100
    },
    {
      title: '规格',
      dataIndex: 'specification',
      key: 'specification',
      render: (spec) => <Tag color="blue">{spec}</Tag>,
      width: 80
    },
    {
      title: '金额',
      dataIndex: 'actualPrice',
      key: 'price',
      render: (_, record) => {
        const price = record.actualPrice || record.price || 0;
        return `¥${price.toFixed(2)}`;
      },
      width: 80
    },
    {
      title: '利润',
      dataIndex: 'profit',
      key: 'profit',
      render: (profit) => (
        <span style={{ color: (profit || 0) >= 0 ? '#52c41a' : '#ff4d4f' }}>
          ¥{(profit || 0).toFixed(2)}
        </span>
      ),
      width: 80
    },
    {
      title: '时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date) => dayjs(date).format('HH:mm'),
      width: 80
    }
  ];

  const quickActions = [
    {
      title: '新增订单',
      icon: <PlusOutlined />,
      color: '#1890ff',
      action: () => navigate('/order-entry')
    },
    {
      title: '销售分析',
      icon: <BarChartOutlined />,
      color: '#52c41a',
      action: () => navigate('/analytics')
    },
    {
      title: '制作清单',
      icon: <CalendarOutlined />,
      color: '#fa8c16',
      action: () => navigate('/production-plan')
    },
    {
      title: '原材料库存',
      icon: <GiftOutlined />,
      color: '#eb2f96',
      action: () => navigate('/material-inventory')
    },
    { title: '导出订单',
      icon: <DownloadOutlined />,
      color: '#722ed1',
      action: () => {
        exportOrdersToExcel(orders, tastes, specifications);
      }
    },
    {
      title: '导出分析',
      icon: <DownloadOutlined />,
      color: '#13c2c2',
      action: () => {
        const analyticsData = {
          summary: {
            totalOrders: summary.totalOrders,
            totalRevenue: summary.totalRevenue,
            totalProfit: summary.totalProfit,
            totalWeight: orders.reduce((sum, order) => sum + order.totalWeight, 0),
            avgOrderValue: summary.totalOrders > 0 ? summary.totalRevenue / summary.totalOrders : 0,
            profitRate: summary.totalRevenue > 0 ? (summary.totalProfit / summary.totalRevenue * 100) : 0,
            uniqueCustomers: summary.totalCustomers,
            familyBoxCount: orders.filter(order => order.isFamilyBox).length
          },
          dailyStats: [],
          tasteStats: [],
          specStats: []
        };
        const dateRange = [dayjs().startOf('month').format('YYYY-MM-DD'), dayjs().format('YYYY-MM-DD')];
        exportAnalyticsToExcel(analyticsData, dateRange);
      }
    }
  ];

  return (
    <div className="page-container">
      <h1>雪花酥管理系统 - 仪表板</h1>
      <div style={{ marginBottom: '16px', textAlign: 'right' }}>
        <Button 
          type="primary" 
          icon={<DatabaseOutlined />} 
          onClick={() => window.dispatchEvent(new CustomEvent('manualMigrate'))}
        >
          手动迁移数据
        </Button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <Statistic
            title="今日订单"
            value={summary.todayOrders}
            prefix={<ShoppingCartOutlined />}
            valueStyle={{ color: '#1890ff' }}
          />
          <div className="stat-footer">
            <Text type="secondary">
              较昨日 <Text type={summary.todayOrders >= 10 ? 'success' : 'danger'}>
                {summary.todayOrders >= 10 ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
                {Math.abs(summary.todayOrders - 10)}
              </Text>
            </Text>
          </div>
        </div>
        <div className="stat-card">
          <Statistic
            title="今日收入"
            value={summary.todayRevenue}
            precision={2}
            prefix={<DollarOutlined />}
            valueStyle={{ color: '#52c41a' }}
            suffix="元"
          />
          <div className="stat-footer">
            <Text type="secondary">
              利润率 {summary.profitMargin.toFixed(1)}%
            </Text>
          </div>
        </div>
        <div className="stat-card">
          <Statistic
            title="今日利润"
            value={summary.todayProfit}
            precision={2}
            prefix={<ArrowUpOutlined />}
            valueStyle={{ color: summary.todayProfit >= 0 ? '#52c41a' : '#ff4d4f' }}
            suffix="元"
          />
          <div className="stat-footer">
            <Text type="secondary">
              月增长 {summary.monthlyGrowth}%
            </Text>
          </div>
        </div>
        <div className="stat-card">
          <Statistic
            title="总订单"
            value={summary.totalOrders}
            prefix={<ShoppingCartOutlined />}
            valueStyle={{ color: '#722ed1' }}
          />
          <div className="stat-footer">
            <Text type="secondary">
              客户数 {summary.totalCustomers}
            </Text>
          </div>
        </div>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <div className="section-card">
            <Card 
              title={
                <Space>
                  <ShoppingCartOutlined />
                  最近订单
                  <Button type="link" onClick={() => navigate('/orders')}>
                    查看全部
                  </Button>
                </Space>
              }
              extra={
                <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/order')}>
                  新增订单
                </Button>
              }
            >
              <Table
                columns={recentOrdersColumns}
                dataSource={getRecentOrders()}
                pagination={false}
                size="small"
                rowKey="key"
              />
              {orders.length === 0 && (
                <div style={{ textAlign: 'center', padding: '20px', color: '#999' }}>
                  暂无订单数据
                </div>
              )}
            </Card>
          </div>
        </Col>

      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={8}>
          <div className="section-card">
            <Card title="热门口味排行">
              {getPopularTastes().length > 0 ? (
                getPopularTastes().map(([taste, count], index) => (
                  <div key={taste} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: index < getPopularTastes().length - 1 ? '1px solid #f0f0f0' : 'none' }}>
                    <Space>
                      <Tag color={index < 3 ? 'red' : 'blue'}>#{index + 1}</Tag>
                      <Text>{taste}</Text>
                    </Space>
                    <Text type="secondary">{count}次</Text>
                  </div>
                ))
              ) : (
                <div style={{ textAlign: 'center', padding: '20px', color: '#999' }}>
                  暂无口味数据
                </div>
              )}
            </Card>
          </div>
        </Col>
        <Col xs={24} lg={8}>
          <div className="section-card">
            <Card title="快捷操作">
              <div className="quick-actions">
                {quickActions.map(action => (
                  <Button 
                    key={action.title}
                    type="primary" 
                    icon={action.icon} 
                    style={{ 
                      backgroundColor: action.color,
                      borderColor: action.color,
                      margin: '8px',
                      width: 'calc(50% - 16px)'
                    }}
                    onClick={action.action}
                  >
                    {action.title}
                  </Button>
                ))}
              </div>
            </Card>
          </div>
        </Col>
        <Col xs={24} lg={8}>
          <div className="section-card">
            <Card title="业务概况">
              <div style={{ marginBottom: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <Text>总销售额</Text>
                  <Text strong>¥{summary.totalRevenue.toFixed(2)}</Text>
                </div>
                <Progress percent={100} showInfo={false} strokeColor="#52c41a" />
              </div>
              <div style={{ marginBottom: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <Text>总利润</Text>
                  <Text strong>¥{summary.totalProfit.toFixed(2)}</Text>
                </div>
                <Progress 
                  percent={summary.totalRevenue > 0 ? (summary.totalProfit / summary.totalRevenue * 100) : 0} 
                  showInfo={false} 
                  strokeColor="#1890ff" 
                />
              </div>

            </Card>
          </div>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;