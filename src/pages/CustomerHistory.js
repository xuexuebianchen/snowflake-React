import React, { useState, useEffect, useCallback } from 'react';
import { Card, Input, Table, Space, Tag, Row, Col, List, Typography, message, Button, Modal, Form, InputNumber, DatePicker, Select, Popconfirm } from 'antd';
import { UserOutlined, SearchOutlined, ShoppingCartOutlined, GiftOutlined, DownloadOutlined, PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import dayjs from '../utils/dayjsConfig';
import { exportCustomerHistoryToExcel } from '../utils/excelExport';
import DataService from '../utils/dataService';

const { Title, Text } = Typography;

const CustomerHistory = () => {
  const [searchText, setSearchText] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [customerStats, setCustomerStats] = useState({});
  const [customerModalVisible, setCustomerModalVisible] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [form] = Form.useForm();
  const [customersList, setCustomersList] = useState([]);

  const loadOrders = () => {
    const allOrders = DataService.orders.getAll();
    setOrders(allOrders);
  };

  const loadCustomers = () => {
    const allCustomers = DataService.customers.getAll();
    setCustomersList(allCustomers);
    // 提取客户名称用于显示，保留重复的客户名称以区分不同的人
    const currentOrders = orders;
    // 创建客户名称数组，包含所有订单中的客户名称
    // 注意：这样会保留重复的客户名称，但在后续处理中会通过订单ID来区分
    const customerNames = [...new Set(currentOrders.map(order => order.customerName))];
    setCustomers(customerNames);
  };

  const calculateCustomerStats = useCallback(() => {
    const filteredOrders = searchText 
      ? orders.filter(order => 
          order.customerName.toLowerCase().includes(searchText.toLowerCase())
        )
      : orders;

    const customerMap = {};
    
    filteredOrders.forEach(order => {
      const customerName = order.customerName;
      if (!customerMap[customerName]) {
        customerMap[customerName] = {
          orders: [],
          totalOrders: 0,
          totalAmount: 0,
          totalWeight: 0,
          tastePreferences: {},
          firstOrder: order.createdAt,
          lastOrder: order.createdAt
        };
      }
      
      customerMap[customerName].orders.push(order);
      customerMap[customerName].totalOrders += 1;
      customerMap[customerName].totalAmount += (order.actualPrice || order.price || 0);
      customerMap[customerName].totalWeight += order.totalWeight;

      // 更新首次和最后购买时间
      if (new Date(order.createdAt) < new Date(customerMap[customerName].firstOrder)) {
        customerMap[customerName].firstOrder = order.createdAt;
      }
      if (new Date(order.createdAt) > new Date(customerMap[customerName].lastOrder)) {
        customerMap[customerName].lastOrder = order.createdAt;
      }

      // 统计口味偏好
      order.selectedTastes.forEach(taste => {
        if (!customerMap[customerName].tastePreferences[taste.name]) {
          customerMap[customerName].tastePreferences[taste.name] = 0;
        }
        customerMap[customerName].tastePreferences[taste.name] += 1;
      });
    });

    setCustomers(Object.keys(customerMap).sort());
    setCustomerStats(customerMap);
  }, [searchText, orders]);

  useEffect(() => {
    loadOrders();
    loadCustomers();
  }, []);

  useEffect(() => {
    calculateCustomerStats();
  }, [orders, searchText, calculateCustomerStats]);

  const handleCustomerSelect = (customerName) => {
    setSelectedCustomer(customerName);
  };

  const getCustomerOrders = (customerName) => {
    return orders
      .filter(order => order.customerName === customerName)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  };

  const handleExportCustomerHistory = () => {
    // 构建客户数组
    const customerArray = Object.keys(customerStats).map(name => {
      const stats = customerStats[name];
      return {
        name,
        totalOrders: stats.totalOrders,
        totalAmount: stats.totalAmount,
        totalWeight: stats.totalWeight,
        totalProfit: stats.totalAmount * 0.3, // 假设30%的利润率
        avgOrderValue: stats.totalOrders > 0 ? stats.totalAmount / stats.totalOrders : 0,
        firstOrder: stats.firstOrder || '',
        lastOrder: stats.lastOrder || ''
      };
    });

    exportCustomerHistoryToExcel(customerArray, orders);
    message.success('客户数据导出成功');
  };

  // 客户管理功能
  const handleAddCustomer = () => {
    setEditingCustomer(null);
    form.resetFields();
    setCustomerModalVisible(true);
  };

  const handleEditCustomer = () => {
    if (!selectedCustomer) {
      message.warning('请先选择一个客户');
      return;
    }
    setEditingCustomer(selectedCustomer);
    form.setFieldsValue({
      name: selectedCustomer
    });
    setCustomerModalVisible(true);
  };

  const handleDeleteCustomer = () => {
    if (!selectedCustomer) {
      message.warning('请先选择一个客户');
      return;
    }

    const success = DataService.customers.delete(selectedCustomer);
    if (success) {
      message.success('客户删除成功');
      setSelectedCustomer(null);
      loadCustomers();
    } else {
      message.error('客户删除失败');
    }
  };

  const handleSaveCustomer = () => {
    try {
      form.validateFields().then(values => {
        const customer = {
          id: editingCustomer || `customer_${Date.now()}`,
          name: values.name,
          createdAt: editingCustomer ? customerStats[editingCustomer]?.firstOrder || new Date().toISOString() : new Date().toISOString()
        };

        if (editingCustomer) {
          // 更新现有客户
          const success = DataService.customers.update(editingCustomer, customer);
          if (success) {
            message.success('客户信息更新成功');
          } else {
            message.error('客户信息更新失败');
          }
        } else {
          // 创建新客户
          const success = DataService.customers.create(customer);
          if (success) {
            message.success('客户创建成功');
          } else {
            message.error('客户创建失败');
          }
        }
        
        setCustomerModalVisible(false);
        form.resetFields();
        setEditingCustomer(null);
        loadCustomers();
      }).catch(errorInfo => {
        console.log('表单验证失败:', errorInfo);
      });
    } catch (error) {
      message.error('保存失败：' + error.message);
    }
  };

  const orderColumns = [
    {
      title: '订单日期',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date) => dayjs(date).format('YYYY-MM-DD HH:mm'),
      width: 150
    },
    {
      title: '规格',
      dataIndex: 'specification',
      key: 'specification',
      width: 80,
      render: (spec) => {
        const specName = typeof spec === 'object' && spec ? spec.name : spec;
        return <Tag color="blue">{specName}</Tag>;
      }
    },
    {
      title: '口味',
      dataIndex: 'selectedTastes',
      key: 'selectedTastes',
      render: (tastes) => (
        <Space wrap>
          {tastes.map(taste => (
            <Tag key={taste.id} color="green">{taste.name}</Tag>
          ))}
        </Space>
      ),
      width: 300
    },
    {
      title: '售价',
      dataIndex: 'actualPrice',
      key: 'price',
      render: (_, record) => {
        const price = record.actualPrice || record.price || 0;
        return `¥${price.toFixed(2)}`;
      },
      width: 80
    },
    {
      title: '重量',
      dataIndex: 'totalWeight',
      key: 'totalWeight',
      render: (weight) => `${weight}g`,
      width: 80
    },
    {
      title: '利润',
      dataIndex: 'profit',
      key: 'profit',
      render: (profit) => {
        const value = profit || 0;
        return (
          <Text style={{ color: value >= 0 ? '#52c41a' : '#ff4d4f' }}>
            ¥{value.toFixed(2)}
          </Text>
        );
      },
      width: 80
    },
    {
      title: '类型',
      dataIndex: 'isFamilyBox',
      key: 'isFamilyBox',
      render: (isFamilyBox) => (
        isFamilyBox ? <Tag color="orange" icon={<GiftOutlined />}>全家福</Tag> : <Tag>普通</Tag>
      ),
      width: 80
    }
  ];

  return (
    <>
      <div className="page-container">
        <h1><UserOutlined /> 客户历史</h1>

        {!selectedCustomer ? (
          <>
            <div className="section-card">
              <Card>
                <Space style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
                  <Input
                    id="search-customer"
                    name="search-customer"
                    prefix={<SearchOutlined />}
                    placeholder="搜索客户姓名..."
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    style={{ width: 300 }}
                  />
                  <Space>
                    <Button 
                      type="primary" 
                      icon={<DownloadOutlined />}
                      onClick={handleExportCustomerHistory}
                      disabled={customers.length === 0}
                    >
                      导出客户数据
                    </Button>
                    <Button 
                      type="default" 
                      icon={<PlusOutlined />}
                      onClick={handleAddCustomer}
                    >
                      添加客户
                    </Button>
                    <Button 
                      type="default" 
                      icon={<EditOutlined />}
                      onClick={handleEditCustomer}
                      disabled={!selectedCustomer}
                    >
                      编辑客户
                    </Button>
                    <Popconfirm
                      title="确定要删除选中的客户吗？这将删除该客户的所有订单记录。"
                      onConfirm={handleDeleteCustomer}
                      okText="确定"
                      cancelText="取消"
                      disabled={!selectedCustomer}
                    >
                      <Button 
                        type="default" 
                        danger 
                        icon={<DeleteOutlined />}
                        disabled={!selectedCustomer}
                      >
                        删除客户
                      </Button>
                    </Popconfirm>
                  </Space>
                </Space>
                
                {customers.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '60px 0', color: '#999' }}>
                    <UserOutlined style={{ fontSize: '48px', marginBottom: '16px' }} />
                    <p>暂无客户数据</p>
                  </div>
                ) : (
                  <List
                    dataSource={customers}
                    renderItem={(customerName) => {
                      const stats = customerStats[customerName];
                      return (
                        <List.Item
                          key={customerName}
                          className="customer-item"
                          onClick={() => handleCustomerSelect(customerName)}
                          style={{ cursor: 'pointer' }}
                        >
                          <List.Item.Meta
                            avatar={<UserOutlined style={{ fontSize: '24px', color: '#1890ff' }} />}
                            title={
                              <Space>
                                <strong>{customerName}</strong>
                                <Tag color="blue">{stats.totalOrders} 个订单</Tag>
                                <Tag color="green">最近：{stats.lastOrder ? dayjs(stats.lastOrder).format('YYYY/MM/DD') : '未知'}</Tag>
                              </Space>
                            }
                            description={
                              <Space>
                                <Text type="secondary">累计消费：¥{(stats.totalAmount || 0).toFixed(2)}</Text>
                                <Text type="secondary">总重量：{stats.totalWeight}g</Text>
                                <Text type="secondary">
                                  偏好口味：{Object.keys(stats.tastePreferences).slice(0, 3).join('、')}
                                  {Object.keys(stats.tastePreferences).length > 3 && '等'}
                                </Text>
                              </Space>
                            }
                          />
                        </List.Item>
                      );
                    }}
                  />
                )}
              </Card>
            </div>
          </>
        ) : (
          <>
            <div className="section-card">
              <Card>
                <Space style={{ marginBottom: 16 }}>
                  <UserOutlined />
                  <Title level={3} style={{ margin: 0 }}>{selectedCustomer}</Title>
                  <Button type="link" onClick={() => setSelectedCustomer(null)}>返回客户列表</Button>
                </Space>
              </Card>
            </div>

            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-number">{customerStats[selectedCustomer]?.totalOrders}</div>
                <div className="stat-label">购买次数</div>
              </div>
              <div className="stat-card">
                <div className="stat-number">¥{(customerStats[selectedCustomer]?.totalAmount || 0).toFixed(2)}</div>
                <div className="stat-label">累计消费</div>
              </div>
              <div className="stat-card">
                <div className="stat-number">{(customerStats[selectedCustomer]?.totalWeight || 0).toFixed(0)}</div>
                <div className="stat-label">总购买重量（克）</div>
              </div>
              <div className="stat-card">
                <div className="stat-number" style={{ color: '#52c41a' }}>
                  ¥{((customerStats[selectedCustomer]?.totalAmount || 0) * 0.3).toFixed(2)}
                </div>
                <div className="stat-label">预估总利润</div>
              </div>
            </div>

            <div className="section-card">
              <Card title="口味偏好分析">
                <Row gutter={[16, 16]}>
                  {Object.entries(customerStats[selectedCustomer]?.tastePreferences || {})
                    .sort(([,a], [,b]) => b - a)
                    .map(([taste, count]) => (
                      <Col xs={24} sm={12} md={8} lg={6} key={taste}>
                        <Card size="small">
                          <div style={{ textAlign: 'center' }}>
                            <div style={{ fontWeight: 'bold', marginBottom: '8px' }}>{taste}</div>
                            <div style={{ color: '#666', fontSize: '12px' }}>
                              购买 {count} 次
                            </div>
                          </div>
                        </Card>
                      </Col>
                    ))
                  }
                </Row>
              </Card>
            </div>

            <div className="section-card">
              <Card title={<span><ShoppingCartOutlined /> 订单历史</span>}>
                <Table
                  columns={orderColumns}
                  dataSource={getCustomerOrders(selectedCustomer)}
                  rowKey="id"
                  pagination={{
                    pageSize: 10,
                    showSizeChanger: true,
                    showQuickJumper: true,
                    showTotal: (total) => `共 ${total} 条订单`
                  }}
                  scroll={{ x: 'max-content' }}
                />
              </Card>
            </div>
          </>
        )}
      </div>

      <Modal
      title={editingCustomer ? '编辑客户' : '添加客户'}
      open={customerModalVisible}
      onOk={handleSaveCustomer}
      onCancel={() => setCustomerModalVisible(false)}
      okText="保存"
      cancelText="取消"
    >
      <Form
        form={form}
        layout="vertical"
      >
        <Form.Item
          name="name"
          label="客户姓名"
          rules={[{ required: true, message: '请输入客户姓名' }]}
        >
          <Input id="customer-name" name="customer-name" placeholder="请输入客户姓名" />
        </Form.Item>
      </Form>
    </Modal>
  </>
);
};

export default CustomerHistory;