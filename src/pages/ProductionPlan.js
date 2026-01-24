import React, { useState, useEffect, useCallback } from 'react';
import { Card, Table, DatePicker, Space, Row, Col, message, Tag, Button, Checkbox } from 'antd';
import { CalendarOutlined, FileTextOutlined, BarChartOutlined, DownloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';

import { exportProductionPlanToExcel } from '../utils/excelExport';
import DataService from '../utils/dataService';
import useDataLoader from '../hooks/useDataLoader';

const { RangePicker } = DatePicker;

// 数据类型常量，确保引用稳定性
const DATA_TYPES = ['orders', 'customers'];

const ProductionPlan = () => {
  const { data: { orders: allOrders = [] } } = useDataLoader({ dataTypes: DATA_TYPES });
  const [selectedDateRange, setSelectedDateRange] = useState([]);
  const [showCustomerFilter, setShowCustomerFilter] = useState(false);
  const [selectedCustomers, setSelectedCustomers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [tasteSelections, setTasteSelections] = useState({}); // 跟踪每个订单的每个口味的选择状态
  const [expandedRowKeys, setExpandedRowKeys] = useState([]); // 跟踪展开的行
  const [productionData, setProductionData] = useState({
    bySpec: [],
    totalByTaste: [],
    summary: {}
  });

  // 日期筛选
  const handleDateRangeChange = (dates) => {
    setSelectedDateRange(dates);
  };

  // 快速设置日期范围
  const setQuickDateRange = (rangeType) => {
    let startDate, endDate;

    switch (rangeType) {
      case 'today':
        startDate = dayjs().startOf('day');
        endDate = dayjs().endOf('day');
        break;
      case 'yesterday':
        startDate = dayjs().subtract(1, 'day').startOf('day');
        endDate = dayjs().subtract(1, 'day').endOf('day');
        break;
      case 'all':
        startDate = null;
        endDate = null;
        break;
      default:
        return;
    }

    setSelectedDateRange(startDate && endDate ? [startDate, endDate] : []);
  };

  // 确认日期筛选
  const confirmDateFilter = () => {
    console.log('确认日期筛选，当前allOrders数量:', allOrders.length);
    console.log('确认日期筛选，当前orders数量:', orders.length);
    filterOrders();
    selectAllCustomers();
  };

  // 全选客户
  const selectAllCustomers = () => {
    let filteredOrders = allOrders.filter(order => !order.isShipping && !order.shipped);
    if (selectedDateRange && selectedDateRange.length === 2) {
      const start = dayjs(selectedDateRange[0]).startOf('day');
      const end = dayjs(selectedDateRange[1]).endOf('day');
      filteredOrders = filteredOrders.filter(order => {
        // 优先使用orderDate，回退到createdAt
        let orderDate;
        if (order.orderDate) {
          orderDate = dayjs(order.orderDate);
        } else if (order.createdAt) {
          orderDate = dayjs(order.createdAt);
        } else {
          return false;
        }
        return (orderDate.isAfter(start) || orderDate.isSame(start)) && (orderDate.isBefore(end) || orderDate.isSame(end));
      });
    }
    const allCustomerNames = [...new Set(filteredOrders.map(order => order.customerName))];
    setSelectedCustomers(allCustomerNames);
    
    // 自动勾选所有口味
    const newTasteSelections = {};
    filteredOrders.forEach(order => {
      if (order.customerName && allCustomerNames.includes(order.customerName)) {
        if (!newTasteSelections[order.id]) {
          newTasteSelections[order.id] = {};
        }
        if (order.isFamilyBox) {
          // 全家福订单，自动勾选所有口味（排除中奖口味）
          const allTastes = DataService.tastes.getAll();
          allTastes.forEach(taste => {
            if (taste.name !== '中奖') {
              newTasteSelections[order.id][taste.name] = true;
            }
          });
        } else if (order.selectedTastes) {
          // 非全家福订单，自动勾选所有选中的口味
          order.selectedTastes.forEach(taste => {
            newTasteSelections[order.id][taste.name] = true;
          });
        }
      }
    });
    setTasteSelections(newTasteSelections);
  };

  // 取消全选客户
  const selectNoCustomers = () => {
    setSelectedCustomers([]);
    setTasteSelections({});
  };

  // 处理口味选择
  const handleTasteSelection = (orderId, tasteName, checked) => {
    // 中奖口味不允许在全家福订单中被选择
    if (tasteName === '中奖') {
      return;
    }
    setTasteSelections(prev => {
      const newSelections = { ...prev };
      if (!newSelections[orderId]) {
        newSelections[orderId] = {};
      }
      newSelections[orderId][tasteName] = checked;
      return newSelections;
    });
  };

  // 切换客户选择（同时处理口味的默认选择）
  const toggleCustomerSelection = (customerName, checked) => {
    setSelectedCustomers(prev => {
      if (checked) {
        return [...prev, customerName];
      } else {
        return prev.filter(name => name !== customerName);
      }
    });
    
    // 处理口味选择
    if (checked) {
      // 勾选客户时，自动勾选该客户所有订单的所有口味
      let filteredOrders = allOrders.filter(order => 
        !order.isShipping && !order.shipped && order.customerName === customerName
      );
      if (selectedDateRange && selectedDateRange.length === 2) {
        const start = dayjs(selectedDateRange[0]).startOf('day');
        const end = dayjs(selectedDateRange[1]).endOf('day');
        filteredOrders = filteredOrders.filter(order => {
          // 必须使用下单日期
          if (!order.orderDate) return false;
          const orderDate = dayjs(order.orderDate);
          return (orderDate.isAfter(start) || orderDate.isSame(start)) && (orderDate.isBefore(end) || orderDate.isSame(end));
        });
      }
      
      setTasteSelections(prev => {
        const newSelections = { ...prev };
        filteredOrders.forEach(order => {
          if (!newSelections[order.id]) {
            newSelections[order.id] = {};
          }
          if (order.isFamilyBox) {
            // 全家福订单，自动勾选所有口味（排除中奖口味）
            const allTastes = DataService.tastes.getAll();
            allTastes.forEach(taste => {
              if (taste.name !== '中奖') {
                newSelections[order.id][taste.name] = true;
              }
            });
          } else if (order.selectedTastes) {
            // 非全家福订单，自动勾选所有选中的口味
            order.selectedTastes.forEach(taste => {
              newSelections[order.id][taste.name] = true;
            });
          }
        });
        return newSelections;
      });
    } else {
      // 取消勾选客户时，移除该客户所有订单的口味选择
      const filteredOrders = allOrders.filter(order => 
        !order.isShipping && !order.shipped && order.customerName === customerName
      );
      setTasteSelections(prev => {
        const newSelections = { ...prev };
        filteredOrders.forEach(order => {
          delete newSelections[order.id];
        });
        return newSelections;
      });
    }
  };

  // 切换客户筛选显示
  const toggleCustomerFilter = () => {
    setShowCustomerFilter(!showCustomerFilter);
  };

  // 过滤订单
  const filterOrders = useCallback(() => {
    // 从原始订单数据开始过滤，确保每次都是全新的过滤
    let filtered = [...allOrders];

    // 1. 过滤掉已标记发货的订单
    filtered = filtered.filter(order => !order.isShipping && !order.shipped);

    // 2. 日期筛选
    if (selectedDateRange && selectedDateRange.length === 2) {
      let [startDate, endDate] = selectedDateRange;
      
      // 创建新的 dayjs 对象，避免修改原始值
      const start = dayjs(startDate).startOf('day');
      const end = dayjs(endDate).endOf('day');
      
      filtered = filtered.filter(order => {
        // 优先使用orderDate，回退到createdAt
        let orderDate;
        if (order.orderDate) {
          orderDate = dayjs(order.orderDate);
        } else if (order.createdAt) {
          orderDate = dayjs(order.createdAt);
        } else {
          return false;
        }
        // 使用核心方法实现日期范围检查，避免依赖isBetween插件
        return (orderDate.isAfter(start) || orderDate.isSame(start)) && (orderDate.isBefore(end) || orderDate.isSame(end));
      });
    }

    // 3. 客户筛选
    if (selectedCustomers.length > 0) {
      filtered = filtered.filter(order => selectedCustomers.includes(order.customerName));
    }

    // 4. 确保订单唯一，避免重复
    const uniqueOrders = filtered.filter((order, index, self) => 
      index === self.findIndex(o => o.id === order.id)
    );

    // 直接更新orders状态
    setOrders(uniqueOrders);
  }, [allOrders, selectedDateRange, selectedCustomers]);







  const calculateProductionPlan = useCallback(() => {
    if (orders.length === 0) {
      setProductionData(prev => {
        // 只有当当前状态不是空对象时才更新
        if (prev.bySpec.length === 0 && prev.totalByTaste.length === 0 && Object.keys(prev.summary).length === 0) {
          return prev;
        }
        return { bySpec: [], totalByTaste: [], summary: {} };
      });
      return;
    }

    // 获取所有口味信息
    const allTastes = DataService.tastes.getAll();
    const tasteNames = allTastes.map(taste => taste.name);

    // 按规格分组统计各口味重量
    const specStats = {};
    // 按口味统计详细数据
    const tasteStats = {};
    // 汇总信息
    let summary = {
      totalOrders: 0,
      totalWeight: 0,
      totalRevenue: 0,
      totalProfit: 0,
      familyBoxOrders: 0
    };

    orders.forEach(order => {
      // 检查订单是否被选中
      const customerName = order.customerName;
      if (!selectedCustomers.includes(customerName)) {
        return;
      }

      // 检查是否有口味被选中
      const orderTasteSelections = tasteSelections[order.id];
      if (!orderTasteSelections) {
        return;
      }

      // 获取规格名称，处理对象格式的规格
      const specName = typeof order.specification === 'object' ? order.specification.name : order.specification;
      
      // 使用规格名称作为键
      if (!specStats[specName]) {
        specStats[specName] = {};
      }
      
      // 处理全家福订单
      if (order.isFamilyBox) {
        // 全家福订单：平均分配到所有选中的口味
        const totalWeight = order.totalWeight || order.selectedTastes.reduce((sum, taste) => sum + (taste.weight || 0), 0);
        
        // 计算选中的口味数量
        const selectedTasteCount = Object.keys(orderTasteSelections).filter(tasteName => orderTasteSelections[tasteName]).length;
        if (selectedTasteCount === 0) {
          return; // 没有口味被选中，跳过
        }
        
        const weightPerTaste = totalWeight / selectedTasteCount;
        
        // 为每个选中的口味分配重量
        Object.keys(orderTasteSelections).forEach(tasteName => {
          if (orderTasteSelections[tasteName]) {
            if (!specStats[specName][tasteName]) {
              specStats[specName][tasteName] = 0;
            }
            specStats[specName][tasteName] += weightPerTaste;

            // 更新口味统计
            if (!tasteStats[tasteName]) {
              tasteStats[tasteName] = {
                totalWeight: 0,
                count: 0
              };
            }
            tasteStats[tasteName].totalWeight += weightPerTaste;
            tasteStats[tasteName].count += 1;
          }
        });

        // 更新汇总信息
        summary.totalOrders += 1;
        summary.totalWeight += totalWeight;
        summary.totalRevenue += (order.actualPrice || order.price || 0);
        summary.totalProfit += (order.profit || 0);
        summary.familyBoxOrders += 1;
      } else {
        // 非全家福订单：只处理选中的口味
        if (order.selectedTastes) {
          // 计算选中口味的总重量
          const selectedTastes = order.selectedTastes.filter(taste => orderTasteSelections[taste.name]);
          const selectedTotalWeight = selectedTastes.reduce((sum, taste) => sum + (taste.weight || 0), 0);
          
          // 计算订单总重量
          const orderTotalWeight = order.totalWeight || order.selectedTastes.reduce((sum, taste) => sum + (taste.weight || 0), 0);
          
          // 计算选中口味的重量比例（用于分配收入和利润）
          const weightRatio = orderTotalWeight > 0 ? selectedTotalWeight / orderTotalWeight : 0;
          
          selectedTastes.forEach(taste => {
            if (!specStats[specName][taste.name]) {
              specStats[specName][taste.name] = 0;
            }
            specStats[specName][taste.name] += taste.weight;

            // 更新口味统计
            if (!tasteStats[taste.name]) {
              tasteStats[taste.name] = {
                totalWeight: 0,
                count: 0
              };
            }
            tasteStats[taste.name].totalWeight += taste.weight;
            tasteStats[taste.name].count += 1;
          });

          // 更新汇总信息
          if (selectedTotalWeight > 0) {
            summary.totalOrders += 1;
            summary.totalWeight += selectedTotalWeight;
            summary.totalRevenue += (order.actualPrice || order.price || 0) * weightRatio;
            summary.totalProfit += (order.profit || 0) * weightRatio;
          }
        }
      }
    });

    // 转换为表格数据格式
    const bySpec = Object.keys(specStats).map(specName => {
      const tasteData = specStats[specName];
      return {
        key: specName,
        specification: specName,
        ...tasteData
      };
    });

    // 从本地存储获取口味库存数据
    let tasteStock = {};
    try {
      tasteStock = JSON.parse(localStorage.getItem('tasteStock') || '{}');
    } catch (error) {
      console.error('获取口味库存失败:', error);
      tasteStock = {};
    }

    // 转换为按口味统计的数组
    const totalByTasteArray = Object.keys(tasteStats).map(tasteName => {
      const stats = tasteStats[tasteName];
      const tasteData = allTastes.find(taste => taste.name === tasteName);
      const cost = tasteData && tasteData.cost ? (stats.totalWeight * tasteData.cost).toFixed(2) : '0.00';
      
      // 获取该口味的现有库存
      const existingWeight = tasteStock[tasteName] || 0;
      // 计算实际制作重量 = 总重量 - 现有成品克数
      const actualWeight = Math.max(0, stats.totalWeight - existingWeight);
      
      return {
        taste: tasteName,
        totalWeight: stats.totalWeight,
        existingWeight: existingWeight, // 现有成品克数，从本地存储获取
        actualWeight: actualWeight, // 实际制作重量 = 总重量 - 现有成品克数
        count: stats.count,
        expectedCost: cost
      };
    }).sort((a, b) => b.totalWeight - a.totalWeight);

    // 构建新的生产计划数据
    const newProductionData = {
      bySpec,
      totalByTaste: totalByTasteArray,
      summary
    };

    // 直接更新状态
    setProductionData(newProductionData);
  }, [orders, selectedCustomers, tasteSelections]);

  // 监听过滤条件变化，重新过滤订单
  useEffect(() => {
    filterOrders();
  }, [filterOrders, selectedDateRange, selectedCustomers]);

  // 当过滤后的订单、选中的客户或口味选择变化时重新计算生产计划
  useEffect(() => {
    calculateProductionPlan();
  }, [orders, selectedCustomers, tasteSelections, calculateProductionPlan]);

  const handleExportProductionPlan = () => {
    const tastes = DataService.tastes.getAll();
    
    // 准备生产计划数据格式
    const productionPlanData = (productionData.totalByTaste || []).map(item => {
      const tasteData = tastes.find(taste => taste.name === item.taste);
      
      // 计算包含该口味的订单数（包括全家福订单）
      let orderCount = 0;
      orders.forEach(order => {
        if (order.isFamilyBox) {
          // 全家福订单：每个口味都算一个订单
          orderCount += 1;
        } else {
          // 非全家福订单：正常计算
          if (order.selectedTastes.some(taste => taste.name === item.taste)) {
            orderCount += 1;
          }
        }
      });
      
      return {
        tasteId: tasteData?.id,
        tasteName: item.taste,
        totalWeight: item.totalWeight,
        orderCount: orderCount
      };
    });

    exportProductionPlanToExcel(productionPlanData, tastes);
    message.success('生产计划导出成功');
  };



  return (
    <div className="page-container">
      <h1><FileTextOutlined /> 制作清单</h1>

      <div className="section-card">
        <Card>
          <Space direction="vertical" style={{ width: '100%' }}>
            {/* 日期筛选 */}
            <Space>
              <CalendarOutlined />
              <RangePicker 
                id="date-range"
                name="date-range"
                value={selectedDateRange}
                onChange={handleDateRangeChange}
                format="YYYY-MM-DD"
              />
              <Button id="quick-today" name="quick-today" onClick={() => setQuickDateRange('today')}>今天</Button>
              <Button id="quick-yesterday" name="quick-yesterday" onClick={() => setQuickDateRange('yesterday')}>昨天</Button>
              <Button id="quick-all" name="quick-all" onClick={() => setQuickDateRange('all')}>全部</Button>
              <Button id="confirm-date" name="confirm-date" type="primary" onClick={confirmDateFilter}>确认日期</Button>
            </Space>

            {/* 客户筛选 */}
            <Space>
              <Button onClick={toggleCustomerFilter} type="default">
                客户筛选
              </Button>
              <Button type="primary" onClick={calculateProductionPlan}>
                生成生产计划
              </Button>
              <Button 
                type="primary" 
                icon={<DownloadOutlined />}
                onClick={handleExportProductionPlan}
                disabled={orders.length === 0}
              >
                导出Excel
              </Button>
            </Space>

            {/* 客户筛选区域 */}
            {showCustomerFilter && (
              <div style={{ marginTop: 16, padding: 16, background: '#f5f5f5', borderRadius: 8 }}>
                <div style={{ marginBottom: 16 }}>
                  <h4>客户筛选</h4>
                  <p style={{ color: '#666', fontSize: 14, marginBottom: 10 }}>
                    选择要计入生产计划的客户（取消选择将被排除）
                  </p>
                  <Space>
                    <Button onClick={selectAllCustomers}>全选</Button>
                    <Button onClick={selectNoCustomers}>全不选</Button>
                    <Button onClick={toggleCustomerFilter}>隐藏</Button>
                  </Space>
                </div>
                <div style={{ maxHeight: 400, overflowY: 'auto' }}>
                  {/* 过滤出符合日期范围的订单 */}
                  {(() => {
                    let filteredOrders = allOrders.filter(order => !order.isShipping && !order.shipped);
                    if (selectedDateRange && selectedDateRange.length === 2) {
                      const start = dayjs(selectedDateRange[0]).startOf('day');
                      const end = dayjs(selectedDateRange[1]).endOf('day');
                      filteredOrders = filteredOrders.filter(order => {
                        // 优先使用orderDate，回退到createdAt
                        let orderDate;
                        if (order.orderDate) {
                          orderDate = dayjs(order.orderDate);
                        } else if (order.createdAt) {
                          orderDate = dayjs(order.createdAt);
                        } else {
                          return false;
                        }
                        return (orderDate.isAfter(start) || orderDate.isSame(start)) && (orderDate.isBefore(end) || orderDate.isSame(end));
                      });
                    }
                    
                    // 按客户分组
                    const ordersByCustomer = {};
                    filteredOrders.forEach(order => {
                      const customerName = order.customerName || '未知客户';
                      if (!ordersByCustomer[customerName]) {
                        ordersByCustomer[customerName] = [];
                      }
                      ordersByCustomer[customerName].push(order);
                    });
                    
                    return Object.keys(ordersByCustomer).map(customerName => (
                      <div key={customerName} style={{ marginBottom: 20 }}>
                        <div style={{ marginBottom: 8, display: 'flex', alignItems: 'center' }}>
                          <Checkbox
                            checked={selectedCustomers.includes(customerName)}
                            onChange={(e) => toggleCustomerSelection(customerName, e.target.checked)}
                            style={{ marginRight: 8 }}
                          />
                          <span style={{ fontWeight: 'bold', fontSize: 14 }}>{customerName}</span>
                        </div>
                        
                        <div style={{ marginLeft: 24 }}>
                          {ordersByCustomer[customerName].map(order => {
                            // 检查订单是否被选中
                            const isOrderSelected = selectedCustomers.includes(customerName);
                            
                            return (
                              <div key={order.id} style={{ marginBottom: 12, padding: 8, background: '#fff', borderRadius: 4, border: '1px solid #e8e8e8' }}>
                                <div style={{ fontSize: 12, color: '#666', marginBottom: 8 }}>
                                  订单号: {order.id} | 日期: {(order.orderDate || order.createdAt) ? dayjs(order.orderDate || order.createdAt).format('YYYY/MM/DD') : '未知'}
                                </div>
                                
                                <div>
                                  {order.isFamilyBox ? (
                                    // 全家福订单，显示所有口味（排除中奖口味）
                                    <div>
                                      <span style={{ fontSize: 12, color: '#999', marginRight: 8 }}>全家福:</span>
                                      {(() => {
                                        const allTastes = DataService.tastes.getAll();
                                        return allTastes.filter(taste => taste.name !== '中奖').map(taste => {
                                          const isSelected = isOrderSelected && tasteSelections[order.id]?.[taste.name] !== false;
                                          return (
                                            <Checkbox
                                              key={taste.name}
                                              checked={isSelected}
                                              onChange={(e) => handleTasteSelection(order.id, taste.name, e.target.checked)}
                                              disabled={!isOrderSelected}
                                              style={{ marginRight: 8, marginBottom: 4 }}
                                            >
                                              <span style={{ fontSize: 12 }}>{taste.name}</span>
                                            </Checkbox>
                                          );
                                        });
                                      })()}
                                    </div>
                                  ) : order.selectedTastes ? (
                                    // 非全家福订单，显示选中的口味
                                    <div>
                                      <span style={{ fontSize: 12, color: '#999', marginRight: 8 }}>口味:</span>
                                      {order.selectedTastes.map(taste => {
                                        const isSelected = isOrderSelected && tasteSelections[order.id]?.[taste.name] !== false;
                                        return (
                                          <Checkbox
                                            key={taste.name}
                                            checked={isSelected}
                                            onChange={(e) => handleTasteSelection(order.id, taste.name, e.target.checked)}
                                            disabled={!isOrderSelected}
                                            style={{ marginRight: 8, marginBottom: 4 }}
                                          >
                                            <span style={{ fontSize: 12 }}>{taste.name}</span>
                                          </Checkbox>
                                        );
                                      })}
                                    </div>
                                  ) : (
                                    <div style={{ fontSize: 12, color: '#999' }}>无口味信息</div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ));
                  })()}
                </div>
              </div>
            )}
          </Space>
        </Card>
      </div>



      {orders.length === 0 ? (
        <Card>
          <div style={{ textAlign: 'center', padding: '60px 0', color: '#999' }}>
            <CalendarOutlined style={{ fontSize: '48px', marginBottom: '16px' }} />
            <p>该日期暂无订单</p>
          </div>
        </Card>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-number">{productionData.summary.totalOrders || 0}</div>
              <div className="stat-label">今日订单数</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">{(productionData.summary.totalWeight || 0).toFixed(0)}</div>
              <div className="stat-label">总制作量（克）</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">¥{(productionData.summary.totalRevenue || 0).toFixed(2)}</div>
              <div className="stat-label">总销售额</div>
            </div>
            <div className="stat-card">
              <div className="stat-number" style={{ color: '#52c41a' }}>
                ¥{(productionData.summary.totalProfit || 0).toFixed(2)}
              </div>
              <div className="stat-label">总利润</div>
            </div>
          </div>
          
          {/* 成本统计卡片 */}
          <div className="stats-grid" style={{ marginTop: 16 }}>
            <div className="stat-card">
              <div className="stat-number" style={{ color: '#1890ff' }}>
                ¥{(productionData.summary.totalMaterialCost || 0).toFixed(2)}
              </div>
              <div className="stat-label">总材料成本</div>
            </div>
            <div className="stat-card">
              <div className="stat-number" style={{ color: '#1890ff' }}>
                ¥{(productionData.summary.totalPackagingCost || 0).toFixed(2)}
              </div>
              <div className="stat-label">总包装成本</div>
            </div>
            <div className="stat-card">
              <div className="stat-number" style={{ color: '#1890ff' }}>
                ¥{(productionData.summary.totalLaborCost || 0).toFixed(2)}
              </div>
              <div className="stat-label">总人工成本</div>
            </div>
            <div className="stat-card">
              <div className="stat-number" style={{ color: '#ff7875' }}>
                ¥{(productionData.summary.totalProductionCost || 0).toFixed(2)}
              </div>
              <div className="stat-label">总生产成本</div>
            </div>
          </div>

          <div className="section-card">
            <Card 
              title={<span><BarChartOutlined /> 按口味统计制作需求</span>} 
              size="small"
              extra={
                <Button 
                  type="primary" 
                  icon={<DownloadOutlined />}
                  onClick={handleExportProductionPlan}
                  disabled={orders.length === 0}
                >
                  导出Excel
                </Button>
              }
            >
              <Table
                columns={[
                  {
                    title: '口味',
                    dataIndex: 'taste',
                    key: 'taste',
                    fixed: 'left',
                    width: 150,
                    render: (text) => <Tag color="blue">{text}</Tag>
                  },
                  {
                    title: '总重量(g)',
                    dataIndex: 'totalWeight',
                    key: 'totalWeight',
                    align: 'right',
                    render: (weight) => weight ? weight.toFixed(2) : '0.00'
                  },
                  {
                    title: '现有成品克数(g)',
                    dataIndex: 'existingWeight',
                    key: 'existingWeight',
                    align: 'right',
                    render: (weight) => weight ? weight.toFixed(2) : '0.00'
                  },
                  {
                    title: '实际制作重量(g)',
                    dataIndex: 'actualWeight',
                    key: 'actualWeight',
                    align: 'right',
                    render: (weight) => weight ? weight.toFixed(2) : '0.00'
                  },
                  {
                    title: '数量',
                    dataIndex: 'count',
                    key: 'count',
                    align: 'right',
                    render: (count) => count || 0
                  },
                  {
                    title: '预计成本(元)',
                    dataIndex: 'expectedCost',
                    key: 'expectedCost',
                    align: 'right',
                    render: (cost) => `¥${cost}`
                  }
                ]}
                dataSource={productionData.totalByTaste || []}
                pagination={false}
                scroll={{ x: 'max-content' }}
                size="small"
                rowKey="taste"
                expandable={{
                  expandedRowKeys,
                  onExpand: (expanded, record) => {
                    if (expanded) {
                      setExpandedRowKeys(prev => [...prev, record.taste]);
                    } else {
                      setExpandedRowKeys(prev => prev.filter(key => key !== record.taste));
                    }
                  },
                  expandedRowRender: (record) => {
                    // 过滤出包含该口味的订单
                    const tasteOrders = orders.filter(order => {
                      if (order.isFamilyBox) {
                        // 全家福订单：检查是否选择了该口味
                        return selectedCustomers.includes(order.customerName) && 
                               tasteSelections[order.id]?.[record.taste];
                      } else if (order.selectedTastes) {
                        // 非全家福订单：检查是否包含该口味
                        return order.selectedTastes.some(taste => taste.name === record.taste);
                      }
                      return false;
                    });
                    
                    // 渲染客户信息表格
                    return (
                      <div style={{ margin: '16px 0' }}>
                        <h4 style={{ marginBottom: '8px', color: '#666', fontWeight: 'bold' }}>
                          购买「{record.taste}」口味的客户信息
                        </h4>
                        <Table
                          columns={[
                            {
                              title: '客户姓名',
                              dataIndex: 'customerName',
                              key: 'customerName'
                            },
                            {
                              title: '下单日期',
                              key: 'orderDate',
                              render: (_, order) => {
                                return order.orderDate || (order.createdAt ? dayjs(order.createdAt).format('YYYY/MM/DD HH:mm') : '未知');
                              }
                            },
                            {
                              title: '购买口味',
                              key: 'tastes',
                              render: (_, order) => {
                                if (order.isFamilyBox) {
                                  return '全家福';
                                } else if (order.selectedTastes) {
                                  return order.selectedTastes.map(taste => (
                                    <span key={taste.name} style={{ 
                                      marginRight: '8px',
                                      color: taste.name === record.taste ? '#1890ff' : '#666',
                                      fontWeight: taste.name === record.taste ? 'bold' : 'normal'
                                    }}>
                                      {taste.name}
                                    </span>
                                  ));
                                }
                                return '未知';
                              }
                            },
                            {
                              title: '该口味克数',
                              key: 'tasteWeight',
                              render: (_, order) => {
                                if (order.isFamilyBox) {
                                  // 全家福订单：平均分配重量
                                  const totalWeight = order.totalWeight || 0;
                                  const selectedTasteCount = Object.keys(tasteSelections[order.id] || {}).filter(
                                    tasteName => tasteSelections[order.id][tasteName]
                                  ).length;
                                  const perTasteWeight = selectedTasteCount > 0 ? totalWeight / selectedTasteCount : 0;
                                  return perTasteWeight.toFixed(2);
                                } else if (order.selectedTastes) {
                                  // 非全家福订单：查找该口味的重量
                                  const taste = order.selectedTastes.find(t => t.name === record.taste);
                                  return taste ? taste.weight.toFixed(2) : '0.00';
                                }
                                return '0.00';
                              }
                            },
                            {
                              title: '规格',
                              dataIndex: 'packageSize',
                              key: 'packageSize',
                              render: (size) => size ? `${size}g` : '未知'
                            }
                          ]}
                          dataSource={tasteOrders}
                          rowKey="id"
                          pagination={false}
                          size="small"
                        />
                      </div>
                    );
                  }
                }}
              />
            </Card>
          </div>

          <div className="section-card">
            <Card title="口味制作优先级" size="small">
              <Row gutter={[16, 16]}>
                {(productionData.totalByTaste || []).map((item, index) => (
                  <Col xs={24} sm={12} md={8} lg={6} key={item.taste}>
                    <Card size="small">
                      <Space direction="vertical" style={{ width: '100%' }}>
                        <div style={{ textAlign: 'center' }}>
                          <Tag 
                            color={index === 0 ? 'red' : index === 1 ? 'orange' : index === 2 ? 'gold' : 'blue'}
                            style={{ fontSize: '12px' }}
                          >
                            #{index + 1}
                          </Tag>
                        </div>
                        <div style={{ textAlign: 'center', fontWeight: 'bold' }}>
                          {item.taste}
                        </div>
                        <div style={{ textAlign: 'center', color: '#666' }}>
                          <div>总重量: {item.totalWeight.toFixed(0)} 克</div>
                          <div>数量: {item.count || 0} 个</div>
                        </div>
                      </Space>
                    </Card>
                  </Col>
                ))}
              </Row>
            </Card>
          </div>

          <div className="section-card">
            <Card title="制作提醒" size="small">
              <Space direction="vertical" style={{ width: '100%' }}>
                <div>
                  <strong>今日制作总量：</strong>{(productionData.summary.totalWeight || 0).toFixed(0)} 克
                </div>
                <div>
                  <strong>全家福订单：</strong>{productionData.summary.familyBoxOrders || 0} 个
                </div>
                <div style={{ color: '#666', fontSize: '12px' }}>
                  建议按制作量优先级顺序进行，优先制作需求量大的口味
                </div>
              </Space>
            </Card>
          </div>
        </>
      )}
    </div>
  );
};

export default ProductionPlan;