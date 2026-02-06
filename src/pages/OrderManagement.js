import React, { useState, useEffect, useCallback } from 'react';
import { Card, Table, Button, Modal, Form, Select, Input, DatePicker, Space, message, Tag, Popconfirm, Spin, InputNumber, Divider, Checkbox, Tooltip } from 'antd';
import { EditOutlined, DeleteOutlined, SearchOutlined, ReloadOutlined, FilterOutlined, CheckCircleOutlined, DownOutlined, UpOutlined } from '@ant-design/icons';
import { useAppContext } from '../contexts/AppContext';
import DataService from '../utils/dataService';
import dayjs from '../utils/dayjsConfig';

const { RangePicker } = DatePicker;

const OrderManagement = () => {
  const { orders, tastes, recipes, materials, packaging, updateOrder, deleteOrder } = useAppContext();
  const [loading] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [form] = Form.useForm();
  // 用于跟踪展开的行
  const [expandedRows, setExpandedRows] = useState(new Set());
  // 用于批量选择
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  // 运费设置
  const [shippingCost, setShippingCost] = useState(3);
  const [remoteShippingCost, setRemoteShippingCost] = useState(13);

  // 加载运费设置
  useEffect(() => {
    const defaultCost = DataService.shipping.getDefaultCost();
    const remoteCost = DataService.shipping.getRemoteCost();
    setShippingCost(defaultCost);
    setRemoteShippingCost(remoteCost);
  }, []);
  
  const [filters, setFilters] = useState({
    customerName: '',
    dateRange: null,
    status: 'all'
  });

  const [filteredOrders, setFilteredOrders] = useState([]);

  // 计算每个客户的订单数量和最近下单日期
  const getCustomerOrderStats = useCallback(() => {
    const customerStats = new Map();
    
    // 使用当前的filteredOrders状态
    const currentFilteredOrders = filteredOrders;
    
    currentFilteredOrders.forEach(order => {
      // 使用客户姓名和电话号码的组合作为唯一标识
      const customerKey = `${order.customerName}_${order.phoneNumber || ''}`;
      if (!customerStats.has(customerKey)) {
        customerStats.set(customerKey, {
          customerName: order.customerName,
          phoneNumber: order.phoneNumber,
          orderCount: 0,
          lastOrderDate: null
        });
      }
      
      const stats = customerStats.get(customerKey);
      stats.orderCount += 1;
      
      // 更新最近下单日期
      let orderDate;
      if (order.orderDate) {
        orderDate = new Date(order.orderDate);
      } else if (order.createdAt) {
        orderDate = new Date(order.createdAt);
      }
      
      if (orderDate && (!stats.lastOrderDate || orderDate > stats.lastOrderDate)) {
        stats.lastOrderDate = orderDate;
      }
      
      customerStats.set(customerKey, stats);
    });
    
    return customerStats;
  }, [filteredOrders]);

  // 切换展开/折叠状态
  const toggleExpand = (orderId) => {
    const newExpandedRows = new Set(expandedRows);
    if (newExpandedRows.has(orderId)) {
      newExpandedRows.delete(orderId);
    } else {
      newExpandedRows.add(orderId);
    }
    setExpandedRows(newExpandedRows);
  };

  const applyFilters = useCallback(() => {
    let filtered = [...orders];

    // 按客户名称筛选
    if (filters.customerName) {
      filtered = filtered.filter(order => 
        order.customerName.toLowerCase().includes(filters.customerName.toLowerCase())
      );
    }

    // 按日期范围筛选
    if (filters.dateRange && filters.dateRange.length === 2) {
      let [start, end] = filters.dateRange;
      
      // 确保start和end是Date对象
      if (!(start instanceof Date)) {
        start = new Date(start);
      }
      if (!(end instanceof Date)) {
        end = new Date(end);
      }
      
      // 检查日期是否有效
      if (isNaN(start) || isNaN(end)) {
        return;
      }
      
      // 将开始和结束日期转换为UTC时间的开始和结束
      // 这样可以确保与ISO格式的createdAt字段在同一时区比较
      const startUTC = new Date(start.getFullYear(), start.getMonth(), start.getDate());
      const endUTC = new Date(end.getFullYear(), end.getMonth(), end.getDate() + 1);
      
      filtered = filtered.filter(order => {
        // 首先尝试使用orderDate字段进行筛选
        let orderDate;
        
        if (order.orderDate) {
          try {
            // 将订单日期转换为UTC时间的Date对象
            const [year, month, day] = order.orderDate.split('-').map(Number);
            orderDate = new Date(Date.UTC(year, month - 1, day));
          } catch (error) {
            console.error('订单日期格式错误:', order.orderDate, error);
            // 如果orderDate格式错误，尝试使用createdAt字段
            if (order.createdAt) {
              orderDate = new Date(order.createdAt);
            }
          }
        } else if (order.createdAt) {
          // 如果没有orderDate字段，使用createdAt字段作为备选
          orderDate = new Date(order.createdAt);
        } else {
          // 既没有orderDate也没有createdAt字段，跳过该订单
          return false;
        }
        
        // 确保orderDate是有效的Date对象
        if (!(orderDate instanceof Date) || isNaN(orderDate)) {
          return false;
        }
        
        // 使用UTC时间进行比较，避免时区问题
        return orderDate >= startUTC && orderDate < endUTC;
      });
    }

    // 按状态筛选
    if (filters.status !== 'all') {
      filtered = filtered.filter(order => {
        if (filters.status === 'shipping') {
          return order.isShipping;
        } else if (filters.status === 'family') {
          return order.isFamilyBox;
        }
        return true;
      });
    }

    // 按创建时间从新到旧排序
    filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    setFilteredOrders(filtered);
  }, [orders, filters]);

  useEffect(() => {
    applyFilters();
  }, [applyFilters]);

  const handleEdit = (order) => {
    setEditingOrder(order);
    form.setFieldsValue({
      customerName: order.customerName,
      phoneNumber: order.phoneNumber,
      orderDate: order.orderDate,
      packageSize: order.packageSize,
      price: order.price || order.actualPrice || 0,
      shippingType: order.shippingType || 'default',
      isFamilyBox: order.isFamilyBox || false,
      tastes: order.selectedTastes?.map(taste => taste.id) || [],
      // 包装信息
      independentPackagingCount: order.independentPackagingCount || 0,
      outerPackagingCount: order.outerPackagingCount || 0,
      cartonCount: order.cartonCount || 0,
      outerPackagingType: order.outerPackagingType || '外包装',
      cartonPackagingType: order.cartonPackagingType || '纸皮箱'
    });
  };

  const handleSave = () => {
    try {
      form.validateFields().then(values => {
        if (!editingOrder) {
          message.error('没有找到要编辑的订单！');
          return;
        }
        
        // 不再需要specification，因为表单中没有这个字段
        const missingTastes = [];
        const tasteDetails = (values.tastes || []).map(tasteId => {
          // 从Context中的tastes状态查找口味信息
          const taste = tastes.find(t => t?.id === tasteId);
          if (taste) {
            return {
              id: taste.id,
              name: taste.name
            };
          }
          // 如果找不到，从所有订单中查找口味信息作为后备
          for (const order of orders) {
            if (order?.selectedTastes) {
              const orderTaste = order.selectedTastes.find(t => t?.id === tasteId);
              if (orderTaste) return orderTaste;
            }
          }
          // 如果找不到，记录缺失的口味并返回默认值
          missingTastes.push(tasteId);
          return { id: tasteId, name: '未知口味' };
        });
        
        // 如果有缺失的口味，提醒用户
        if (missingTastes.length > 0) {
          message.warning(`订单 ${editingOrder.customerName} 中存在 ${missingTastes.length} 个未找到的口味ID，已标记为"未知口味"。`);
          console.warn(`Missing tastes for order ${editingOrder.id}:`, missingTastes);
        }
        
        // 确保selectedTastes包含weight属性
        const updatedTasteDetails = tasteDetails.map(taste => {
          // 从原始订单中获取对应的weight
          const originalTaste = editingOrder.selectedTastes?.find(t => t.id === taste.id);
          return {
            ...taste,
            weight: originalTaste?.weight || 0
          };
        });

        const updatedOrder = {
          ...editingOrder,
          customerName: values.customerName,
          phoneNumber: values.phoneNumber,
          orderDate: values.orderDate,
          packageSize: values.packageSize,
          price: parseFloat(values.price),
          actualPrice: parseFloat(values.price), // 同时更新actualPrice
          shippingType: values.shippingType || 'default',
          isFamilyBox: values.isFamilyBox || false,
          selectedTastes: updatedTasteDetails,
          // 包装信息
          independentPackagingCount: parseInt(values.independentPackagingCount) || 0,
          outerPackagingCount: parseInt(values.outerPackagingCount) || 0,
          cartonCount: parseInt(values.cartonCount) || 0,
          outerPackagingType: values.outerPackagingType || '外包装',
          cartonPackagingType: values.cartonPackagingType || '纸皮箱',
          // 确保包含验证所需的字段
          totalWeight: editingOrder.totalWeight || 0,
          totalCost: editingOrder.totalCost || 0,
          profit: editingOrder.profit || 0
        };

        const success = updateOrder(editingOrder.id, updatedOrder);
        if (success) {
          message.success('订单更新成功！');
          setEditingOrder(null);
          form.resetFields();
        } else {
          message.error('订单更新失败！');
        }
      }).catch(errorInfo => {
        console.log('表单验证失败:', errorInfo);
      });
    } catch (error) {
      message.error('保存失败：' + error.message);
    }
  };

  const handleDelete = (orderId) => {
    const success = deleteOrder(orderId);
    if (success) {
      message.success('订单删除成功！');
    } else {
      message.error('订单删除失败！');
    }
  };

  const handleMarkAsShipped = (orderId) => {
    const success = DataService.orders.markAsShipped(orderId);
    if (success) {
      message.success('订单已标记为发货！');
    } else {
      message.error('标记发货失败！');
    }
  };

  const handleUnmarkAsShipped = (orderId) => {
    const success = DataService.orders.unmarkAsShipped(orderId);
    if (success) {
      message.success('订单已取消标记发货！');
    } else {
      message.error('取消标记发货失败！');
    }
  };

  // 批量标记发货
  const handleBatchMarkAsShipped = () => {
    if (selectedRowKeys.length === 0) {
      message.warning('请至少选择一个订单！');
      return;
    }

    let successCount = 0;
    let failCount = 0;

    selectedRowKeys.forEach(orderId => {
      const success = DataService.orders.markAsShipped(orderId);
      if (success) {
        successCount++;
      } else {
        failCount++;
      }
    });

    if (successCount > 0) {
      message.success(`成功标记 ${successCount} 个订单为发货状态！`);
    }
    if (failCount > 0) {
      message.error(`有 ${failCount} 个订单标记发货失败！`);
    }

    // 清空选择
    setSelectedRowKeys([]);
  };

  // 批量取消标记发货
  const handleBatchUnmarkAsShipped = () => {
    if (selectedRowKeys.length === 0) {
      message.warning('请至少选择一个订单！');
      return;
    }

    let successCount = 0;
    let failCount = 0;

    selectedRowKeys.forEach(orderId => {
      const success = DataService.orders.unmarkAsShipped(orderId);
      if (success) {
        successCount++;
      } else {
        failCount++;
      }
    });

    if (successCount > 0) {
      message.success(`成功取消标记 ${successCount} 个订单的发货状态！`);
    }
    if (failCount > 0) {
      message.error(`有 ${failCount} 个订单取消标记发货失败！`);
    }

    // 清空选择
    setSelectedRowKeys([]);
  };

  // 获取材料单价映射
  const getMaterialPrices = () => {
    const prices = {};
    materials.forEach(material => {
      prices[material.name] = material.unitPrice || material.cost || 0;
    });
    return prices;
  };

  // 根据味道名称获取对应的配方
  const getRecipeByTasteName = (tasteName) => {
    return recipes.find(recipe => recipe.name === tasteName);
  };

  // 计算味道的原材料成本详情
  const calculateTasteCostDetails = (tasteName, actualWeight) => {
    const recipe = getRecipeByTasteName(tasteName);
    const materialPrices = getMaterialPrices();
    
    if (!recipe || !recipe.ingredients) {
      return [];
    }
    
    // 计算换算比例：实际购买重量 / 配方总重量
    const ratio = recipe.totalWeight > 0 ? actualWeight / recipe.totalWeight : 0;
    
    return recipe.ingredients.map(ingredient => {
      const unitPrice = materialPrices[ingredient.material] || 0;
      const actualAmount = ingredient.amount * ratio;
      const cost = unitPrice * actualAmount;
      return {
        ...ingredient,
        actualAmount,
        unitPrice,
        cost
      };
    });
  };

  // 获取包装材料单价
  const getPackagingUnitPrice = (packagingName) => {
    const packagingItem = packaging.find(p => p.name === packagingName);
    return packagingItem?.unitPrice || 0;
  };

  // 根据订单中的包装数量和类型计算实际包装成本
  const calculateActualPackagingCost = (record) => {
    const packagingCosts = [];
    
    // 计算独立包装成本
    if (record.independentPackagingCount > 0) {
      const unitPrice = getPackagingUnitPrice('独立包装') || record.packagingCost || 0;
      const totalCost = unitPrice * record.independentPackagingCount;
      packagingCosts.push({
        type: '独立包装',
        count: record.independentPackagingCount,
        unitPrice,
        totalCost
      });
    }
    
    // 计算外包装成本
    if (record.outerPackagingCount > 0) {
      const outerPackagingType = record.outerPackagingType || '外包装';
      const unitPrice = getPackagingUnitPrice(outerPackagingType) || getPackagingUnitPrice('外包装') || getPackagingUnitPrice('100G包装') || record.packagingCost || 0;
      const totalCost = unitPrice * record.outerPackagingCount;
      packagingCosts.push({
        type: outerPackagingType,
        count: record.outerPackagingCount,
        unitPrice,
        totalCost
      });
    }
    
    // 计算纸皮箱成本
    if (record.cartonCount > 0) {
      const cartonPackagingType = record.cartonPackagingType || '纸皮箱';
      const unitPrice = getPackagingUnitPrice(cartonPackagingType) || getPackagingUnitPrice('纸皮箱') || getPackagingUnitPrice('100G纸箱') || record.packagingCost || 0;
      const totalCost = unitPrice * record.cartonCount;
      packagingCosts.push({
        type: cartonPackagingType,
        count: record.cartonCount,
        unitPrice,
        totalCost
      });
    }
    
    return packagingCosts;
  };

  const columns = [
    {
      title: <span style={{ color: '#ffd89b' }}>客户姓名</span>,
      dataIndex: 'customerName',
      key: 'customerName',
      sorter: (a, b) => a.customerName.localeCompare(b.customerName),
      render: (customerName, record) => {
        // 使用客户姓名和电话号码的组合作为唯一标识
        const customerKey = `${customerName}_${record.phoneNumber || ''}`;
        const customerStats = getCustomerOrderStats();
        // 找到对应的客户统计信息
        let stats = null;
        for (const [key, value] of customerStats.entries()) {
          if (key === customerKey) {
            stats = value;
            break;
          }
        }
        const orderCount = stats?.orderCount || 0;
        const isExpanded = expandedRows.has(customerKey);
        
        return (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ color: '#ffd89b' }}>{customerName}</div>
                {record.phoneNumber && (
                  <div style={{ fontSize: '12px', color: '#3b82f6', marginTop: 2 }}>
                    {record.phoneNumber}
                  </div>
                )}
              </div>
              {orderCount >= 2 && (
                <Tooltip 
                  title={isExpanded ? '收起' : `查看全部 ${orderCount} 个订单`} 
                  color="rgba(15, 20, 37, 0.9)"
                  overlayStyle={{ border: '1px solid rgba(255, 216, 155, 0.3)' }}
                >
                  <Button
                  type="default"
                  size="small"
                  onClick={(e) => {
                    e.preventDefault();
                    const newExpandedRows = new Set(expandedRows);
                    if (newExpandedRows.has(customerKey)) {
                      newExpandedRows.delete(customerKey);
                    } else {
                      newExpandedRows.add(customerKey);
                    }
                    setExpandedRows(newExpandedRows);
                  }}
                  style={{ 
                    background: 'rgba(42, 53, 85, 0.8)', 
                    border: '1px solid rgba(255, 216, 155, 0.3)', 
                    color: '#ffd89b',
                    borderRadius: '8px',
                    padding: '2px 8px',
                    fontSize: '12px'
                  }}
                >
                  {isExpanded ? (
                    <><UpOutlined style={{ color: '#ffd89b' }} /></>
                  ) : (
                    <><DownOutlined style={{ color: '#ffd89b' }} /></>
                  )}
                </Button>
                </Tooltip>
              )}
            </div>
            <div style={{ fontSize: '12px', color: '#d1d5db' }}>
              订单数: {orderCount} | 最近: {record.orderDate || (record.createdAt ? dayjs(record.createdAt).format('YYYY/MM/DD') : '未知')}
            </div>
            {isExpanded && (
              <div style={{ 
                marginTop: 8, 
                padding: 12, 
                backgroundColor: 'rgba(15, 20, 37, 0.8)', 
                borderRadius: 8, 
                fontSize: '12px',
                border: '1px solid rgba(255, 216, 155, 0.1)'
              }}>
                <p style={{ marginBottom: 8, fontWeight: '500', color: '#ffd89b' }}>全部订单:</p>
                {filteredOrders.filter(order => 
                  order.customerName === customerName && 
                  order.phoneNumber === record.phoneNumber
                ).map((order, index) => (
                  <div key={order.id} style={{ 
                    marginBottom: 6, 
                    paddingLeft: 12, 
                    borderLeft: '2px solid #3b82f6',
                    padding: '8px',
                    background: 'rgba(42, 53, 85, 0.6)',
                    borderRadius: '4px'
                  }}>
                    <div style={{ color: '#f8f9fa' }}>
                      <span>订单 {index + 1}: </span>
                      <span>{order.orderDate || dayjs(order.createdAt).format('YYYY/MM/DD')}</span>
                      <span style={{ marginLeft: 12 }}>{order.packageSize}g</span>
                      <span style={{ marginLeft: 12, color: '#ffd89b' }}>¥{order.actualPrice?.toFixed(2) || '0.00'}</span>
                    </div>
                    <div style={{ marginTop: 4, color: '#d1d5db' }}>
                      {order.isFamilyBox ? '全家福' : order.selectedTastes?.map(taste => taste.name).join('、') || '无口味信息'}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      }
    },
    {
      title: <span style={{ color: '#ffd89b' }}>最近下单日期</span>,
      dataIndex: 'lastOrderDate',
      key: 'lastOrderDate',
      render: (_, record) => {
        const customerKey = `${record.customerName}_${record.phoneNumber || ''}`;
        const customerStats = getCustomerOrderStats();
        let stats = null;
        for (const [key, value] of customerStats.entries()) {
          if (key === customerKey) {
            stats = value;
            break;
          }
        }
        if (stats?.lastOrderDate) {
          return <span style={{ color: '#f8f9fa' }}>{stats.lastOrderDate.toLocaleDateString('zh-CN')}</span>;
        }
        return <span style={{ color: '#9ca3af' }}>-</span>;
      },
      sorter: (a, b) => {
        const customerKeyA = `${a.customerName}_${a.phoneNumber || ''}`;
        const customerKeyB = `${b.customerName}_${b.phoneNumber || ''}`;
        const customerStats = getCustomerOrderStats();
        let statsA = null;
        let statsB = null;
        for (const [key, value] of customerStats.entries()) {
          if (key === customerKeyA) {
            statsA = value;
          }
          if (key === customerKeyB) {
            statsB = value;
          }
          if (statsA && statsB) {
            break;
          }
        }
        const dateA = statsA?.lastOrderDate || new Date(0);
        const dateB = statsB?.lastOrderDate || new Date(0);
        return dateA - dateB;
      }
    },
    {
      title: <span style={{ color: '#ffd89b' }}>规格</span>,
      dataIndex: 'packageSize',
      key: 'packageSize',
      render: (size) => <span style={{ color: '#f8f9fa' }}>{size}g</span>,
      sorter: (a, b) => a.packageSize - b.packageSize
    },
    {
      title: <span style={{ color: '#ffd89b' }}>口味</span>,
      key: 'tastes',
      render: (order) => {
        // 如果是全家福订单，只显示"全家福"标签
        if (order.isFamilyBox) {
          return (
            <Space size="small">
              <Tag 
                color="#9333ea" 
                style={{ 
                  borderRadius: '8px',
                  padding: '2px 8px',
                  fontSize: '12px',
                  color: '#ffffff'
                }}
              >
                全家福
              </Tag>
            </Space>
          );
        }
        
        // 非全家福订单，显示正常的口味列表
        const tastes = order.selectedTastes || [];
        const isExpanded = expandedRows.has(order.id);
        const showTastes = isExpanded ? tastes : tastes.slice(0, 1);
        
        return (
          <Space size="small">
            {showTastes.map(taste => (
              <Tag 
                key={taste?.id || Math.random()} 
                color="#3b82f6"
                style={{ 
                  borderRadius: '8px',
                  padding: '2px 8px',
                  fontSize: '12px'
                }}
              >
                <span style={{ color: '#ffffff' }}>{taste?.name || '未知口味'}</span>
                {taste?.weight > 0 && (
                  <span style={{ marginLeft: '4px', color: '#ffffff' }}>{taste.weight}g</span>
                )}
              </Tag>
            ))}
            {tastes.length > 1 && (
              <Tooltip 
                title={isExpanded ? '收起' : `查看全部 ${tastes.length} 种口味`} 
                color="rgba(15, 20, 37, 0.9)"
                overlayStyle={{ border: '1px solid rgba(255, 216, 155, 0.3)' }}
              >
                <Button
                    type="default"
                    size="small"
                    onClick={(e) => {
                      e.preventDefault();
                      toggleExpand(order.id);
                    }}
                    style={{ 
                      background: 'rgba(42, 53, 85, 0.8)', 
                      border: '1px solid rgba(255, 216, 155, 0.3)', 
                      color: '#ffd89b',
                      borderRadius: '8px',
                      padding: '2px 8px',
                      fontSize: '12px'
                    }}
                  >
                    {isExpanded ? (
                      <><UpOutlined style={{ color: '#ffd89b' }} />收起</>
                    ) : (
                      <><DownOutlined style={{ color: '#ffd89b' }} />+{tastes.length - 1}</>
                    )}
                  </Button>
              </Tooltip>
            )}
          </Space>
        );
      }
    },
    {
      title: <span style={{ color: '#ffd89b' }}>价格</span>,
      dataIndex: 'actualPrice',
      key: 'actualPrice',
      render: (price, record) => {
        const isExpanded = expandedRows.has(`price_${record.id}`);
        return (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ color: '#ffd89b', fontSize: '16px', fontWeight: '500' }}>{price ? `¥${price.toFixed(2)}` : '¥0.00'}</span>
              <Tooltip 
                title={isExpanded ? '收起' : '查看详细成本'} 
                color="rgba(15, 20, 37, 0.9)"
                overlayStyle={{ border: '1px solid rgba(255, 216, 155, 0.3)' }}
              >
                <Button
                  type="default"
                  size="small"
                  onClick={(e) => {
                    e.preventDefault();
                    const newExpandedRows = new Set(expandedRows);
                    if (newExpandedRows.has(`price_${record.id}`)) {
                      newExpandedRows.delete(`price_${record.id}`);
                    } else {
                      newExpandedRows.add(`price_${record.id}`);
                    }
                    setExpandedRows(newExpandedRows);
                  }}
                  style={{ 
                    background: 'rgba(42, 53, 85, 0.8)', 
                    border: '1px solid rgba(255, 216, 155, 0.3)', 
                    color: '#ffd89b',
                    borderRadius: '8px',
                    padding: '2px 8px',
                    fontSize: '12px'
                  }}
                >
                  {isExpanded ? (
                    <><UpOutlined style={{ color: '#ffd89b' }} /></>
                  ) : (
                    <><DownOutlined style={{ color: '#ffd89b' }} /></>
                  )}
                </Button>
              </Tooltip>
            </div>
            {isExpanded && (
              <div style={{ 
                marginTop: 12, 
                padding: 16, 
                backgroundColor: 'rgba(15, 20, 37, 0.8)', 
                borderRadius: 8, 
                fontSize: '12px',
                border: '1px solid rgba(255, 216, 155, 0.1)'
              }}>
                <div style={{ marginBottom: 12 }}>
                  <h5 style={{ marginBottom: 8, fontWeight: '500', color: '#ffd89b' }}>详细成本信息</h5>
                  {record.selectedTastes && record.selectedTastes.map(taste => (
                    <div key={taste?.id || Math.random()} style={{ marginBottom: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ color: '#f8f9fa' }}>{taste?.name || '未知口味'}</span>
                        <Button
                          type="default"
                          size="small"
                          onClick={(e) => {
                            e.preventDefault();
                            const newExpandedRows = new Set(expandedRows);
                            if (newExpandedRows.has(`taste_${record.id}_${taste?.id || Math.random()}`)) {
                              newExpandedRows.delete(`taste_${record.id}_${taste?.id || Math.random()}`);
                            } else {
                              newExpandedRows.add(`taste_${record.id}_${taste?.id || Math.random()}`);
                            }
                            setExpandedRows(newExpandedRows);
                          }}
                          style={{ 
                            background: 'rgba(42, 53, 85, 0.8)', 
                            border: '1px solid rgba(255, 216, 155, 0.3)', 
                            color: '#ffd89b',
                            borderRadius: '8px',
                            padding: '2px 8px',
                            fontSize: '10px'
                          }}
                        >
                          {expandedRows.has(`taste_${record.id}_${taste?.id || Math.random()}`) ? '收起' : '展开'}
                        </Button>
                      </div>
                      {expandedRows.has(`taste_${record.id}_${taste?.id || Math.random()}`) && (
                        <div style={{ marginLeft: 16, marginTop: 8, padding: 8, background: 'rgba(42, 53, 85, 0.6)', borderRadius: '4px' }}>
                          {(() => {
                            const actualWeight = taste?.weight || 0;
                            const costDetails = calculateTasteCostDetails(taste?.name || '', actualWeight);
                            if (costDetails.length === 0) {
                              return <div style={{ color: '#9ca3af' }}>暂无原材料信息</div>;
                            }
                            return costDetails.map((ingredient, index) => (
                              <div key={index} style={{ color: '#f8f9fa', marginBottom: 4 }}>
                                {ingredient.material} {(ingredient.actualAmount || 0).toFixed(1)}g 成本：<span style={{ color: '#ffd89b' }}>¥{(ingredient.cost || 0).toFixed(2)}</span>
                              </div>
                            ));
                          })()}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                <div style={{ marginTop: 12 }}>
                  <h5 style={{ marginBottom: 8, fontWeight: '500', color: '#ffd89b' }}>包装成本</h5>
                  {(() => {
                    const packagingCosts = calculateActualPackagingCost(record);
                    if (packagingCosts.length === 0) {
                      return <div style={{ color: '#9ca3af' }}>暂无包装成本信息</div>;
                    }
                    return packagingCosts.map((item, index) => (
                      <div key={index} style={{ color: '#f8f9fa', marginBottom: 4 }}>
                        {item.type}（{item.count}个） 单价：<span style={{ color: '#ffd89b' }}>¥{(item.unitPrice || 0).toFixed(2)}</span> 总成本：<span style={{ color: '#ffd89b' }}>¥{(item.totalCost || 0).toFixed(2)}</span>
                      </div>
                    ));
                  })()}
                </div>
              </div>
            )}
          </div>
        );
      },
      sorter: (a, b) => (a.actualPrice || 0) - (b.actualPrice || 0)
    },
    {
      title: <span style={{ color: '#ffd89b' }}>重量</span>,
      dataIndex: 'totalWeight',
      key: 'totalWeight',
      render: (weight) => <span style={{ color: '#f8f9fa' }}>{weight || 0}g</span>,
      sorter: (a, b) => (a.totalWeight || 0) - (b.totalWeight || 0)
    },
    {   title: <span style={{ color: '#ffd89b' }}>状态</span>,
        key: 'status',
        render: (order) => (
          <Space size="small">
            {order.isShipping && (
              <Tag 
                color="#10b981" 
                style={{ 
                  borderRadius: '8px',
                  padding: '2px 8px',
                  fontSize: '12px'
                }}
              >
                包邮
              </Tag>
            )}
            {order.isFamilyBox && (
              <Tag 
                color="#9333ea" 
                style={{ 
                  borderRadius: '8px',
                  padding: '2px 8px',
                  fontSize: '12px'
                }}
              >
                全家福
              </Tag>
            )}
            {order.shipped && (
              <span 
                style={{ 
                  display: 'inline-block',
                  borderRadius: '8px',
                  padding: '4px 12px',
                  fontSize: '14px',
                  fontWeight: '600',
                  backgroundColor: '#047857',
                  color: '#ffffff',
                  border: 'none'
                }}
              >
                已发货
              </span>
            )}
            {!order.shipped && (
              <span 
                style={{ 
                  display: 'inline-block',
                  borderRadius: '8px',
                  padding: '4px 12px',
                  fontSize: '14px',
                  fontWeight: '600',
                  backgroundColor: '#2563eb',
                  color: '#ffffff',
                  border: 'none'
                }}
              >
                未发货
              </span>
            )}
          </Space>
        )
      },
    {
      title: <span style={{ color: '#ffd89b' }}>创建时间</span>,
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date) => <span style={{ color: '#d1d5db' }}>{new Date(date).toLocaleString()}</span>,
      sorter: (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
    },
    {   title: <span style={{ color: '#ffd89b' }}>操作</span>,
        key: 'actions',
        render: (text, record) => (
          <Space size="small" style={{ display: 'flex', alignItems: 'center' }}>
            <Button 
              type="default" 
              icon={<EditOutlined />}
              onClick={() => handleEdit(record)}
              style={{ 
                background: 'rgba(42, 53, 85, 0.9)', 
                border: '1px solid rgba(59, 130, 246, 0.5)', 
                color: '#93c5fd',
                borderRadius: '8px',
                padding: '6px 16px',
                fontSize: '13px',
                minWidth: '90px',
                textAlign: 'center',
                height: '32px'
              }}
            >
              编辑
            </Button>
            {record.id && (
              record.shipped ? (
                <span
                  onClick={() => handleUnmarkAsShipped(record.id)}
                  style={{ 
                    display: 'inline-block',
                    background: '#dc2626', 
                    border: '1px solid #dc2626', 
                    color: '#ffffff',
                    borderRadius: '8px',
                    padding: '6px 16px',
                    fontSize: '13px',
                    cursor: 'pointer',
                    minWidth: '90px',
                    textAlign: 'center',
                    height: '32px',
                    lineHeight: '20px'
                  }}
                >
                  取消发货
                </span>
              ) : (
                <span
                  onClick={() => handleMarkAsShipped(record.id)}
                  style={{ 
                    display: 'inline-block',
                    background: '#047857', 
                    border: '1px solid #047857', 
                    color: '#ffffff',
                    borderRadius: '8px',
                    padding: '6px 16px',
                    fontSize: '13px',
                    cursor: 'pointer',
                    minWidth: '90px',
                    textAlign: 'center',
                    height: '32px',
                    lineHeight: '20px'
                  }}
                >
                  标记发货
                </span>
              )
            )}
            <Popconfirm
              title={<span style={{ color: '#ffd89b' }}>确定要删除这个订单吗？</span>}
              onConfirm={() => record.id && handleDelete(record.id)}
              okText="确定"
              cancelText="取消"
              okButtonProps={{ style: { background: '#ef4444', borderColor: '#ef4444' } }}
              cancelButtonProps={{ style: { background: 'rgba(255, 216, 155, 0.1)', border: '1px solid rgba(255, 216, 155, 0.3)', color: '#ffd89b' } }}
              overlayStyle={{ background: 'rgba(15, 20, 37, 0.95)', border: '1px solid rgba(255, 216, 155, 0.3)' }}
            >
              <Button 
                type="default" 
                icon={<DeleteOutlined />}
                onClick={() => record.id && handleDelete(record.id)}
                style={{ 
                  background: 'rgba(42, 53, 85, 0.8)', 
                  border: '1px solid rgba(239, 68, 68, 0.3)', 
                  color: '#ef4444',
                  borderRadius: '8px',
                  padding: '6px 16px',
                  fontSize: '13px',
                  minWidth: '90px',
                  textAlign: 'center',
                  height: '32px'
                }}
              >
                删除
              </Button>
            </Popconfirm>
          </Space>
        )
      }
  ];

  return (
    <div className="page-container" style={{ 
      minHeight: '100vh', 
      padding: '24px', 
      background: 'linear-gradient(180deg, #0f1425 0%, #1a1f3a 50%, #2a3555 100%)',
      animation: 'pageSlideIn 0.5s cubic-bezier(0.4, 0, 0.2, 1)'
    }}>
      <h1 style={{ 
        color: '#ffd89b', 
        marginBottom: '24px', 
        fontSize: '28px', 
        textAlign: 'center',
        textShadow: '0 2px 8px rgba(255, 216, 155, 0.3)'
      }}>订单管理</h1>
      
      <Card style={{ 
        background: 'rgba(42, 53, 85, 0.6)', 
        borderRadius: '8px',
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4), 0 4px 12px rgba(0, 0, 0, 0.3)',
        border: '1px solid rgba(255, 216, 155, 0.2)'
      }}>
        <Spin spinning={loading} tip="加载中..." tipStyle={{ color: '#ffd89b' }}>
          <div className="filter-section" style={{ 
            marginBottom: '24px', 
            padding: '16px',
            background: 'rgba(15, 20, 37, 0.8)',
            borderRadius: '8px',
            border: '1px solid rgba(255, 216, 155, 0.1)'
          }}>
            <h3 style={{ 
              color: '#ffd89b', 
              marginBottom: '16px',
              fontSize: '18px'
            }}>筛选条件</h3>
            <Form layout="inline" onFinish={(values) => setFilters(values)}>
              <Space size="middle">
                <Form.Item name="customerName">
                  <Input 
                    id="customer-name" 
                    name="customer-name"
                    placeholder="客户姓名" 
                    prefix={<SearchOutlined style={{ color: '#ffd89b' }} />}
                    style={{ 
                      width: 200,
                      background: 'rgba(42, 53, 85, 0.6)',
                      border: '1px solid rgba(255, 216, 155, 0.3)',
                      color: '#f8f9fa'
                    }}
                    placeholderStyle={{ color: '#9ca3af' }}
                  />
                </Form.Item>
                
                <Form.Item name="dateRange">
                  <RangePicker 
                    id="date-range" 
                    name="date-range" 
                    style={{ 
                      background: 'rgba(42, 53, 85, 0.6)',
                      border: '1px solid rgba(255, 216, 155, 0.3)',
                      color: '#f8f9fa'
                    }}
                  />
                </Form.Item>
                
                <Form.Item name="status">
                  <Select 
                    id="status" 
                    name="status" 
                    style={{ 
                      width: 120,
                      background: 'rgba(42, 53, 85, 0.6)',
                      border: '1px solid rgba(255, 216, 155, 0.3)',
                      color: '#f8f9fa'
                    }}
                    placeholder="所有状态"
                  >
                    <Select.Option value="all">所有状态</Select.Option>
                    <Select.Option value="shipping">包邮</Select.Option>
                    <Select.Option value="family">家庭装</Select.Option>
                  </Select>
                </Form.Item>
                
                <Form.Item>
                  <Button 
                    type="primary" 
                    htmlType="submit" 
                    icon={<FilterOutlined />}
                    style={{ 
                      background: '#ffd89b',
                      borderColor: '#ffd89b',
                      color: '#000000',
                      boxShadow: '0 4px 20px rgba(255, 216, 155, 0.3), 0 0 40px rgba(255, 216, 155, 0.1)'
                    }}
                  >
                    筛选
                  </Button>
                  <Button 
                    style={{ 
                      marginLeft: 8, 
                      background: 'rgba(255, 216, 155, 0.1)',
                      border: '1px solid rgba(255, 216, 155, 0.3)',
                      color: '#ffd89b'
                    }} 
                    icon={<ReloadOutlined />}
                    onClick={() => {
                      setFilters({ customerName: '', dateRange: null, status: 'all' });
                    }}
                  >
                    重置
                  </Button>
                </Form.Item>
              </Space>
            </Form>
          </div>

          <Divider style={{ 
            background: 'rgba(255, 216, 155, 0.2)',
            margin: '24px 0'
          }} />

          {/* 批量操作按钮 */}
          <div className="batch-operations" style={{ 
            marginBottom: 16, 
            display: 'flex', 
            justifyContent: 'flex-start', 
            gap: 12,
            padding: '16px',
            background: 'rgba(15, 20, 37, 0.8)',
            borderRadius: '8px',
            border: '1px solid rgba(255, 216, 155, 0.1)'
          }}>
            <Button 
              type="primary" 
              onClick={handleBatchMarkAsShipped}
              disabled={selectedRowKeys.length === 0}
              style={{ 
                background: '#ffd89b',
                borderColor: '#ffd89b',
                color: '#000000',
                boxShadow: '0 4px 20px rgba(255, 216, 155, 0.3), 0 0 40px rgba(255, 216, 155, 0.1)'
              }}
            >
              批量标记发货
            </Button>
            <Button 
              type="default" 
              onClick={handleBatchUnmarkAsShipped}
              disabled={selectedRowKeys.length === 0}
              style={{ 
                background: 'rgba(255, 216, 155, 0.1)',
                border: '1px solid rgba(255, 216, 155, 0.3)',
                color: '#ffd89b'
              }}
            >
              批量取消标记发货
            </Button>
            {selectedRowKeys.length > 0 && (
              <span style={{ 
                lineHeight: '32px', 
                color: '#ffd89b',
                fontSize: '14px'
              }}>
                已选择 {selectedRowKeys.length} 个订单
              </span>
            )}
          </div>

          <div className="table-section">
            <h3 style={{ 
              color: '#ffd89b', 
              marginBottom: '16px',
              fontSize: '18px'
            }}>订单列表</h3>
            <Table
              columns={columns}
              dataSource={filteredOrders}
              rowKey="id"
              rowSelection={{
                selectedRowKeys,
                onChange: (keys) => setSelectedRowKeys(keys),
                type: 'checkbox',
                selections: [
                  Table.SELECTION_ALL,
                  Table.SELECTION_INVERT
                ],
                className: 'custom-table-selection'
              }}
              pagination={{
                showSizeChanger: true,
                showQuickJumper: true,
                showTotal: (total) => `共 ${total} 条记录`,
                style: { color: '#ffd89b' },
                itemStyle: { color: '#ffd89b' },
                prevIcon: <UpOutlined style={{ color: '#ffd89b' }} />,
                nextIcon: <DownOutlined style={{ color: '#ffd89b' }} />
              }}
              scroll={{ x: 'max-content' }}
              style={{ 
                background: 'rgba(15, 20, 37, 0.8)',
                borderRadius: '8px',
                border: '1px solid rgba(255, 216, 155, 0.2)'
              }}
              className="custom-order-table"
            />
          </div>
        </Spin>
      </Card>

      <Modal
        title={<span style={{ 
          color: '#ffd89b', 
          fontSize: '18px',
          textShadow: '0 2px 8px rgba(255, 216, 155, 0.3)'
        }}>编辑订单</span>}
        open={!!editingOrder}
        onCancel={() => {
          setEditingOrder(null);
          form.resetFields();
        }}
        footer={[
          <Button 
            key="cancel" 
            onClick={() => {
              setEditingOrder(null);
              form.resetFields();
            }}
            style={{
              background: 'rgba(255, 216, 155, 0.1)',
              border: '1px solid rgba(255, 216, 155, 0.3)',
              color: '#ffd89b'
            }}
          >
            取消
          </Button>,
          <Button 
            key="save" 
            type="primary" 
            onClick={handleSave}
            style={{
              background: '#ffd89b',
              borderColor: '#ffd89b',
              color: '#000000',
              boxShadow: '0 4px 20px rgba(255, 216, 155, 0.3), 0 0 40px rgba(255, 216, 155, 0.1)'
            }}
          >
            保存
          </Button>
        ]}
        width={600}
        style={{
          borderRadius: '8px'
        }}
        bodyStyle={{
          background: 'rgba(15, 20, 37, 0.95)',
          color: '#f8f9fa',
          border: '1px solid rgba(255, 216, 155, 0.2)'
        }}
        headerStyle={{
          background: 'rgba(42, 53, 85, 0.8)',
          borderBottom: '1px solid rgba(255, 216, 155, 0.2)',
          borderRadius: '8px 8px 0 0'
        }}
        footerStyle={{
          background: 'rgba(42, 53, 85, 0.8)',
          borderTop: '1px solid rgba(255, 216, 155, 0.2)',
          borderRadius: '0 0 8px 8px'
        }}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            label={<span style={{ color: '#ffd89b' }}>客户姓名</span>}
            name="customerName"
            rules={[{ required: true, message: '请输入客户姓名' }]}
          >
            <Input 
              id="edit-customer-name" 
              name="edit-customer-name" 
              style={{ 
                background: 'rgba(42, 53, 85, 0.6)',
                border: '1px solid rgba(255, 216, 155, 0.3)',
                color: '#f8f9fa'
              }}
              placeholderStyle={{ color: '#9ca3af' }}
            />
          </Form.Item>

          <Form.Item
            label={<span style={{ color: '#ffd89b' }}>电话号码</span>}
            name="phoneNumber"
            rules={[{ pattern: /^1[3-9]\d{9}$/, message: '请输入有效的电话号码' }]}
          >
            <Input 
              id="edit-phone-number" 
              name="edit-phone-number" 
              type="tel" 
              placeholder="请输入客户电话号码" 
              style={{ 
                background: 'rgba(42, 53, 85, 0.6)',
                border: '1px solid rgba(255, 216, 155, 0.3)',
                color: '#f8f9fa'
              }}
              placeholderStyle={{ color: '#9ca3af' }}
            />
          </Form.Item>

          <Form.Item
            label={<span style={{ color: '#ffd89b' }}>订单日期</span>}
            name="orderDate"
            rules={[{ required: true, message: '请选择订单日期' }]}
          >
            <Input 
              id="edit-order-date" 
              name="edit-order-date" 
              type="date" 
              style={{ 
                background: 'rgba(42, 53, 85, 0.6)',
                border: '1px solid rgba(255, 216, 155, 0.3)',
                color: '#f8f9fa'
              }}
              placeholderStyle={{ color: '#9ca3af' }}
            />
          </Form.Item>

          <Form.Item
            label={<span style={{ color: '#ffd89b' }}>包装规格（克）</span>}
            name="packageSize"
            rules={[{ required: true, message: '请输入包装规格' }]}
          >
            <Input 
              id="edit-package-size" 
              name="edit-package-size" 
              type="number" 
              step="1" 
              style={{ 
                background: 'rgba(42, 53, 85, 0.6)',
                border: '1px solid rgba(255, 216, 155, 0.3)',
                color: '#f8f9fa'
              }}
              placeholderStyle={{ color: '#9ca3af' }}
            />
          </Form.Item>

          <Form.Item
            label={<span style={{ color: '#ffd89b' }}>售价（元）</span>}
            name="price"
            rules={[{ required: true, message: '请输入售价' }]}
          >
            <InputNumber 
              id="edit-price" 
              name="edit-price" 
              min={0} 
              step={0.01} 
              style={{ 
                width: '100%',
                background: 'rgba(42, 53, 85, 0.6)',
                border: '1px solid rgba(255, 216, 155, 0.3)',
                color: '#f8f9fa'
              }}
            />
          </Form.Item>

          <Form.Item
            label={<span style={{ color: '#ffd89b' }}>运费类型</span>}
            name="shippingType"
            rules={[{ required: true, message: '请选择运费类型' }]}
          >
            <Select 
              id="edit-shipping-type" 
              name="edit-shipping-type" 
              style={{ 
                width: '100%',
                background: 'rgba(42, 53, 85, 0.6)',
                border: '1px solid rgba(255, 216, 155, 0.3)',
                color: '#f8f9fa'
              }}
            >
              <Select.Option value="free">包邮</Select.Option>
              <Select.Option value="default">默认运费 (¥{shippingCost.toFixed(2)})</Select.Option>
              <Select.Option value="remote">偏远地区运费 (¥{remoteShippingCost.toFixed(2)})</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="isFamilyBox"
            valuePropName="checked"
          >
            <Checkbox 
              id="edit-is-family-box" 
              name="edit-is-family-box"
              style={{ color: '#ffd89b' }}
            >
              家庭装
            </Checkbox>
          </Form.Item>

          <Form.Item
            label={<span style={{ color: '#ffd89b' }}>选择的口味</span>}
            name="tastes"
            rules={[{ required: true, message: '请至少选择一个口味' }]}
          >
            <Select 
              id="edit-tastes" 
              name="edit-tastes" 
              mode="multiple" 
              style={{ 
                width: '100%',
                background: 'rgba(42, 53, 85, 0.6)',
                border: '1px solid rgba(255, 216, 155, 0.3)',
                color: '#f8f9fa'
              }}
            >
              {orders.map(order => (
                (order.selectedTastes || []).map(taste => (
                  <Select.Option key={taste?.id || Math.random()} value={taste?.id || ''}>
                    {taste?.name || '未知口味'}
                  </Select.Option>
                ))
              ))}
            </Select>
          </Form.Item>

          <Divider style={{ 
            background: 'rgba(255, 216, 155, 0.2)',
            margin: '24px 0'
          }} />

          <div className="form-section">
            <h3 style={{ color: '#ffd89b', marginBottom: '16px' }}>包装信息</h3>
            <div className="grid-container" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
              <Form.Item
                label={<span style={{ color: '#ffd89b' }}>独立包装数量</span>}
                name="independentPackagingCount"
              >
                <Input 
                  id="edit-independent-packaging-count" 
                  name="edit-independent-packaging-count" 
                  type="number" 
                  step="1" 
                  min="0" 
                  style={{ 
                    background: 'rgba(42, 53, 85, 0.6)',
                    border: '1px solid rgba(255, 216, 155, 0.3)',
                    color: '#f8f9fa'
                  }}
                  placeholderStyle={{ color: '#9ca3af' }}
                />
              </Form.Item>

              <Form.Item
                label={<span style={{ color: '#ffd89b' }}>外包装数量</span>}
                name="outerPackagingCount"
              >
                <Input 
                  id="edit-outer-packaging-count" 
                  name="edit-outer-packaging-count" 
                  type="number" 
                  step="1" 
                  min="0" 
                  style={{ 
                    background: 'rgba(42, 53, 85, 0.6)',
                    border: '1px solid rgba(255, 216, 155, 0.3)',
                    color: '#f8f9fa'
                  }}
                  placeholderStyle={{ color: '#9ca3af' }}
                />
              </Form.Item>

              <Form.Item
                label={<span style={{ color: '#ffd89b' }}>纸箱数量</span>}
                name="cartonCount"
              >
                <Input 
                  id="edit-carton-count" 
                  name="edit-carton-count" 
                  type="number" 
                  step="1" 
                  min="0" 
                  style={{ 
                    background: 'rgba(42, 53, 85, 0.6)',
                    border: '1px solid rgba(255, 216, 155, 0.3)',
                    color: '#f8f9fa'
                  }}
                  placeholderStyle={{ color: '#9ca3af' }}
                />
              </Form.Item>
            </div>

            <Form.Item
              label={<span style={{ color: '#ffd89b' }}>外包装类型</span>}
              name="outerPackagingType"
            >
              <Select 
                id="edit-outer-packaging-type" 
                name="edit-outer-packaging-type" 
                style={{ 
                  width: '100%',
                  background: 'rgba(42, 53, 85, 0.6)',
                  border: '1px solid rgba(255, 216, 155, 0.3)',
                  color: '#f8f9fa'
                }}
              >
                <Select.Option value="外包装">外包装</Select.Option>
                <Select.Option value="100G包装">100G包装</Select.Option>
              </Select>
            </Form.Item>

            <Form.Item
              label={<span style={{ color: '#ffd89b' }}>纸箱包装类型</span>}
              name="cartonPackagingType"
            >
              <Select 
                id="edit-carton-packaging-type" 
                name="edit-carton-packaging-type" 
                style={{ 
                  width: '100%',
                  background: 'rgba(42, 53, 85, 0.6)',
                  border: '1px solid rgba(255, 216, 155, 0.3)',
                  color: '#f8f9fa'
                }}
              >
                <Select.Option value="纸皮箱">纸皮箱</Select.Option>
                <Select.Option value="100G纸箱">100G纸箱</Select.Option>
              </Select>
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </div>
  );
};

export default OrderManagement;