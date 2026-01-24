import React, { useState, useEffect, useCallback } from 'react';
import { Card, DatePicker, Row, Col, Statistic, Table, Select, Space, Tag, Progress, Typography, Button, Tooltip } from 'antd';
import { BarChartOutlined, DollarOutlined, ShoppingCartOutlined, UserOutlined, DownloadOutlined, UpOutlined, DownOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { exportAnalyticsToExcel } from '../utils/excelExport';
import DataService from '../utils/dataService';
import { useAppContext } from '../contexts/AppContext';

const { RangePicker } = DatePicker;
const { Title, Text } = Typography;

const Analytics = () => {
  const { tastes, recipes } = useAppContext();
  const [dateRange, setDateRange] = useState([
    dayjs().startOf('month'),
    dayjs().endOf('month')
  ]);
  const [selectedPeriod, setSelectedPeriod] = useState('month');
  const [orders, setOrders] = useState([]);
  const [analyticsData, setAnalyticsData] = useState({
    summary: {},
    dailyStats: [],
    tasteStats: [],
    specStats: [],
    customerStats: []
  });
  const [expandedRowKeys, setExpandedRowKeys] = useState([]);

  const loadOrders = () => {
    console.log('开始加载订单数据');
    try {
      const allOrders = DataService.orders.getAll();
      console.log('加载到的订单数量:', allOrders.length);
      console.log('订单数据示例:', allOrders.slice(0, 3));
      setOrders(allOrders);
    } catch (error) {
      console.error('加载订单数据失败:', error);
    }
  };

  const calculateAnalytics = useCallback(() => {
    console.log('开始计算分析数据，订单数量:', orders.length);
    console.log('Orders data:', orders);
    if (orders.length === 0) {
      setAnalyticsData({
        summary: {},
        dailyStats: [],
        tasteStats: [],
        specStats: [],
        customerStats: []
      });
      return;
    }

    const [startDate, endDate] = dateRange;
    const filteredOrders = orders.filter(order => {
      // 使用orderDate字段进行过滤，而不是createdAt
      const orderDate = dayjs(order.orderDate || order.createdAt);
      return orderDate.isAfter(startDate.startOf('day')) && orderDate.isBefore(endDate.endOf('day'));
    });

    // 汇总统计
    const totalRevenue = filteredOrders.reduce((sum, order) => sum + (order.actualPrice || order.price || 0), 0);
    const totalProfit = filteredOrders.reduce((sum, order) => {
      const { profit } = calculateOrderCostAndProfit(order);
      return sum + profit;
    }, 0);
    
    const summary = {
      totalOrders: filteredOrders.length,
      totalRevenue,
      totalProfit,
      totalWeight: filteredOrders.reduce((sum, order) => sum + order.totalWeight, 0),
      avgOrderValue: filteredOrders.length > 0 ? totalRevenue / filteredOrders.length : 0,
      profitRate: filteredOrders.length > 0 ? (totalProfit / totalRevenue * 100) : 0,
      uniqueCustomers: new Set(filteredOrders.map(order => order.customerName)).size,
      familyBoxCount: filteredOrders.filter(order => order.isFamilyBox).length
    };

    // 日度统计
    const dailyStats = {};
    filteredOrders.forEach(order => {
      // 使用orderDate字段作为统计日期，而不是createdAt
      const date = order.orderDate || dayjs(order.createdAt).format('YYYY-MM-DD');
      if (!dailyStats[date]) {
        dailyStats[date] = {
          date,
          orders: 0,
          revenue: 0,
          profit: 0,
          weight: 0
        };
      }
      dailyStats[date].orders += 1;
      dailyStats[date].revenue += (order.actualPrice || order.price || 0);
      const { profit } = calculateOrderCostAndProfit(order);
      dailyStats[date].profit += profit;
      dailyStats[date].weight += order.totalWeight;
    });

    const dailyStatsArray = Object.values(dailyStats).sort((a, b) => a.date.localeCompare(b.date));

    // 口味统计
    const tasteStats = {};
    filteredOrders.forEach(order => {
      if (order.selectedTastes && order.selectedTastes.length > 0) {
        order.selectedTastes.forEach(taste => {
          if (!tasteStats[taste.name]) {
            tasteStats[taste.name] = {
              name: taste.name,
              totalWeight: 0,
              orderCount: 0,
              totalRevenue: 0
            };
          }
          tasteStats[taste.name].totalWeight += taste.weight || 0;
          tasteStats[taste.name].orderCount += 1;
          tasteStats[taste.name].totalRevenue += (order.actualPrice || order.price || 0) / order.selectedTastes.length;
        });
      }
    });

    const tasteStatsArray = Object.values(tasteStats)
      .sort((a, b) => b.totalWeight - a.totalWeight);

    // 规格统计
    const specStats = {};
    filteredOrders.forEach(order => {
      // 获取规格名称，处理对象格式的规格
      const specName = typeof order.specification === 'object' ? order.specification.name : order.specification;
      
      if (!specStats[specName]) {
        specStats[specName] = {
          specification: specName,
          orders: 0,
          revenue: 0,
          weight: 0
        };
      }
      specStats[specName].orders += 1;
      specStats[specName].revenue += (order.actualPrice || order.price || 0);
      specStats[specName].weight += order.totalWeight;
    });

    const specStatsArray = Object.values(specStats);

    // 客户统计
    const customerStats = {};
    filteredOrders.forEach(order => {
      if (!customerStats[order.customerName]) {
        customerStats[order.customerName] = {
          name: order.customerName,
          orders: 0,
          revenue: 0,
          weight: 0
        };
      }
      customerStats[order.customerName].orders += 1;
      customerStats[order.customerName].revenue += (order.actualPrice || order.price || 0);
      customerStats[order.customerName].weight += order.totalWeight;
    });

    const customerStatsArray = Object.values(customerStats)
      .sort((a, b) => b.revenue - a.revenue);

    setAnalyticsData({
      summary,
      dailyStats: dailyStatsArray,
      tasteStats: tasteStatsArray,
      specStats: specStatsArray,
      customerStats: customerStatsArray
    });
  }, [orders, dateRange]);

  useEffect(() => {
    console.log('组件初始化，调用loadOrders');
    loadOrders();
  }, []);

  useEffect(() => {
    console.log('orders或日期范围或周期变化，调用calculateAnalytics');
    calculateAnalytics();
  }, [orders, dateRange, selectedPeriod, calculateAnalytics]);

  useEffect(() => {
    console.log('expandedRowKeys变化:', expandedRowKeys);
  }, [expandedRowKeys]);

  const handleExportAnalytics = () => {
    const analyticsDataForExport = {
      summary: analyticsData.summary,
      dailyStats: analyticsData.dailyStats,
      tasteStats: analyticsData.tasteStats,
      specStats: analyticsData.specStats
    };
    
    const dateRangeForExport = [
      dateRange[0].format('YYYY-MM-DD'),
      dateRange[1].format('YYYY-MM-DD')
    ];
    
    exportAnalyticsToExcel(analyticsDataForExport, dateRangeForExport);
  };





  // 口味展开状态
  const [expandedTasteRows, setExpandedTasteRows] = useState(new Set());
  
  // 订单详情展开状态
  const [expandedOrderRows, setExpandedOrderRows] = useState(new Set());
  
  // 包装数据
  const [packagingData, setPackagingData] = useState([]);
  
  // 加载包装数据
  useEffect(() => {
    try {
      const packaging = DataService.packaging.getAll();
      setPackagingData(packaging);
    } catch (error) {
      console.error('加载包装数据失败:', error);
    }
  }, []);

  // 处理口味展开/收起
  const handleTasteExpand = (orderId) => {
    const newExpandedTasteRows = new Set(expandedTasteRows);
    if (newExpandedTasteRows.has(orderId)) {
      newExpandedTasteRows.delete(orderId);
    } else {
      newExpandedTasteRows.add(orderId);
    }
    setExpandedTasteRows(newExpandedTasteRows);
  };
  
  // 处理订单详情展开/收起
  const handleOrderExpand = (orderId) => {
    const newExpandedOrderRows = new Set(expandedOrderRows);
    if (newExpandedOrderRows.has(orderId)) {
      newExpandedOrderRows.delete(orderId);
    } else {
      newExpandedOrderRows.add(orderId);
    }
    setExpandedOrderRows(newExpandedOrderRows);
  };
  
  // 获取包装单价（根据原材料库存中的包装购买记录平均价计算）
  const getPackagingUnitPrice = (type) => {
    if (!type || type === '运费') return 0;
    
    // 从DataService中获取所有包装采购记录
    const allPurchases = DataService.packaging.getAllPurchases();
    
    // 筛选出当前包装类型的采购记录
    const typePurchases = allPurchases.filter(purchase => purchase.packagingType === type);
    
    if (typePurchases.length === 0) {
      // 如果没有采购记录，尝试从packagingData中获取单价
      const packaging = packagingData.find(pkg => pkg.name === type);
      return packaging ? packaging.unitPrice : 0;
    }
    
    // 计算总金额和总数量
    const totalAmount = typePurchases.reduce((sum, purchase) => sum + purchase.price, 0);
    const totalQuantity = typePurchases.reduce((sum, purchase) => sum + purchase.quantity, 0);
    
    // 计算平均单价
    return totalQuantity > 0 ? totalAmount / totalQuantity : 0;
  };

  // 计算订单的实时成本和利润
  const calculateOrderCostAndProfit = (order) => {
    // 计算原材料成本
    let materialCost = 0;
    if (order.selectedTastes && order.selectedTastes.length > 0) {
      // 检查是否包含中奖口味
      const hasWinningTaste = order.selectedTastes.some(taste => taste.name === '中奖');
      
      if (hasWinningTaste) {
        // 如果包含中奖口味，按照全家福的成本计算
        // 获取所有非中奖口味
        const nonWinningTastes = tastes.filter(taste => taste.name !== '中奖');
        if (nonWinningTastes.length > 0) {
          // 计算全家福的平均成本
          const totalPackageWeight = order.totalWeight || 0;
          const weightPerTaste = totalPackageWeight / nonWinningTastes.length;
          nonWinningTastes.forEach(taste => {
            // 从配方管理中获取对应口味的成本信息
            const recipe = recipes.find(r => r.name === taste.name);
            const tasteCost = recipe?.costPerGram || taste.unitPrice || taste.cost || 0;
            materialCost += weightPerTaste * tasteCost;
          });
        }
      } else {
        // 正常计算各口味成本
        order.selectedTastes.forEach(taste => {
          // 从配方管理中获取对应口味的成本信息
          const recipe = recipes.find(r => r.name === taste.name);
          // 从全局tastes数据中获取口味的成本信息作为备选
          const globalTaste = tastes.find(t => t.id === taste.id);
          const tasteCost = recipe?.costPerGram || globalTaste?.unitPrice || globalTaste?.cost || 0;
          materialCost += (taste.weight || 0) * tasteCost;
        });
      }
    }
    
    // 计算包装成本
    let packagingCost = 0;
    if (order.independentPackagingCount > 0) {
      packagingCost += getPackagingUnitPrice('独立包装') * order.independentPackagingCount;
    }
    if (order.outerPackagingCount > 0) {
      const outerPackagingType = order.outerPackagingType || '外包装';
      packagingCost += getPackagingUnitPrice(outerPackagingType) * order.outerPackagingCount;
    }
    if (order.cartonCount > 0) {
      const cartonPackagingType = order.cartonPackagingType || '纸皮箱';
      packagingCost += getPackagingUnitPrice(cartonPackagingType) * order.cartonCount;
    }
    
    // 计算总成本
    const totalCost = materialCost + packagingCost + (order.actualShippingCost || 0);
    
    // 计算利润
    const profit = (order.actualPrice || order.price || 0) - totalCost;
    
    // 计算利润率
    const profitRate = (order.actualPrice || order.price || 0) > 0 ? (profit / (order.actualPrice || order.price || 0)) * 100 : 0;
    
    return {
      materialCost,
      packagingCost,
      totalCost,
      profit,
      profitRate
    };
  };

  // 订单详情展开行渲染
  const renderOrderDetail = (record) => {
    const isExpanded = expandedOrderRows.has(record.id);
    
    if (!isExpanded) return null;
    
    // 计算包装成本
    const packagingCosts = [];
    
    // 独立包装成本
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
    
    // 外包装成本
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
    
    // 纸箱成本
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
    
    return (
      <div style={{ padding: '16px', backgroundColor: '#f0f2f5', borderTop: '1px solid #e8e8e8' }}>
        <div style={{ marginBottom: '16px' }}>
          <h4 style={{ marginBottom: '8px' }}>购买详情</h4>
          {record.selectedTastes && record.selectedTastes.length > 0 ? (
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {record.selectedTastes.map((taste, index) => {
                let tasteCost = 0;
                let totalCost = 0;
                
                // 检查是否是中奖口味
                if (taste.name === '中奖') {
                  // 中奖口味按照全家福的成本计算
                  const nonWinningTastes = tastes.filter(t => t.name !== '中奖');
                  if (nonWinningTastes.length > 0) {
                    // 计算全家福的平均成本
                    const totalPackageWeight = record.totalWeight || 0;
                    const weightPerTaste = totalPackageWeight / nonWinningTastes.length;
                    // 计算每个非中奖口味的成本，然后平均
                    let totalFamilyCost = 0;
                    nonWinningTastes.forEach(t => {
                      const recipe = recipes.find(r => r.name === t.name);
                      const tCost = recipe?.costPerGram || t.unitPrice || t.cost || 0;
                      totalFamilyCost += weightPerTaste * tCost;
                    });
                    // 中奖口味的成本等于全家福的总成本
                    totalCost = totalFamilyCost;
                    tasteCost = totalFamilyCost / (taste.weight || weightPerTaste || 0);
                  }
                } else {
                  // 正常口味的成本计算
                  const recipe = recipes.find(r => r.name === taste.name);
                  const globalTaste = tastes.find(t => t.id === taste.id);
                  tasteCost = recipe?.costPerGram || globalTaste?.unitPrice || globalTaste?.cost || 0;
                  totalCost = (taste.weight || 0) * tasteCost;
                }
                
                return (
                  <li key={index} style={{ marginBottom: '4px' }}>
                    {taste.name} {taste.weight || 0}g 成本：¥{totalCost.toFixed(2)}
                  </li>
                );
              })}
            </ul>
          ) : (
            <div>暂无口味信息</div>
          )}
        </div>
        
        <div>
          <h4 style={{ marginBottom: '8px' }}>包装详情</h4>
          {packagingCosts.length > 0 ? (
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {packagingCosts.map((item, index) => (
                <li key={index} style={{ marginBottom: '4px' }}>
                  {item.type}（{item.count}个） 单价：¥{item.unitPrice.toFixed(2)} 总成本：¥{item.totalCost.toFixed(2)}
                </li>
              ))}
            </ul>
          ) : (
            <div>暂无包装信息</div>
          )}
        </div>
      </div>
    );
  };

  const orderColumns = [
    {
      title: '订单号',
      dataIndex: 'id',
      key: 'id',
      width: 120,
      render: (id) => id || '-'
    },
    {
      title: '客户',
      dataIndex: 'customerName',
      key: 'customerName',
      width: 100,
      render: (customerName) => customerName || '-'
    },
    {
      title: '金额',
      dataIndex: 'price',
      key: 'price',
      width: 100,
      render: (price, record) => `¥${((record.actualPrice || record.price || 0)).toFixed(2)}`
    },
    {
      title: '运费成本',
      dataIndex: 'shippingCost',
      key: 'shippingCost',
      width: 100,
      render: (_, record) => `¥${(record.actualShippingCost || 0).toFixed(2)}`
    },
    {
      title: '原材料成本',
      dataIndex: 'materialCost',
      key: 'materialCost',
      width: 120,
      render: (_, record) => {
        const { materialCost } = calculateOrderCostAndProfit(record);
        return `¥${materialCost.toFixed(2)}`;
      }
    },
    {
      title: '包装成本',
      dataIndex: 'packagingCost',
      key: 'packagingCost',
      width: 100,
      render: (_, record) => {
        const { packagingCost } = calculateOrderCostAndProfit(record);
        return `¥${packagingCost.toFixed(2)}`;
      }
    },
    {
      title: '利润',
      dataIndex: 'profit',
      key: 'profit',
      width: 100,
      render: (_, record) => {
        const { profit } = calculateOrderCostAndProfit(record);
        return (
          <Text style={{ color: profit >= 0 ? '#52c41a' : '#ff4d4f' }}>
            ¥{profit.toFixed(2)}
          </Text>
        );
      }
    },
    {
      title: '时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 120,
      render: (createdAt) => dayjs(createdAt).format('HH:mm')
    },
    {
      title: '规格',
      dataIndex: 'specification',
      key: 'specification',
      width: 80,
      render: (specification) => {
        const specName = typeof specification === 'object' ? specification.name : specification;
        return <Tag color="blue">{specName}</Tag>;
      }
    },
    {
      title: '口味',
      dataIndex: 'selectedTastes',
      key: 'selectedTastes',
      render: (selectedTastes, record) => {
        if (!selectedTastes || selectedTastes.length === 0) {
          return '-';
        }
        
        const isExpanded = expandedTasteRows.has(record.id);
        const showTastes = isExpanded ? selectedTastes : selectedTastes.slice(0, 3);
        
        return (
          <div>
            <Space size="small">
              {showTastes.map((taste) => (
                <Tag key={taste.id || taste.name} color="green">{taste.name}</Tag>
              ))}
              {selectedTastes.length > 3 && (
                <Tooltip title={isExpanded ? '收起' : `查看全部 ${selectedTastes.length} 种口味`}>
                  <Button
                    type="text"
                    onClick={() => handleTasteExpand(record.id)}
                    style={{ padding: 0, color: '#1890ff' }}
                  >
                    {isExpanded ? (
                      <><UpOutlined />收起</>
                    ) : (
                      <><DownOutlined />+{selectedTastes.length - 3}</>
                    )}
                  </Button>
                </Tooltip>
              )}
            </Space>
          </div>
        );
      }
    }
  ];

  const dailyColumns = [
    {
      title: '日期',
      dataIndex: 'date',
      key: 'date',
      width: 100,
      render: (date) => dayjs(date).format('MM-DD')
    },
    {
      title: '订单数',
      dataIndex: 'orders',
      key: 'orders',
      width: 80
    },
    {
      title: '销售额',
      dataIndex: 'revenue',
      key: 'revenue',
      width: 100,
      render: (revenue) => `¥${(revenue || 0).toFixed(2)}`
    },
    {
      title: '利润',
      dataIndex: 'profit',
      key: 'profit',
      width: 100,
      render: (profit) => {
        const actualProfit = profit || 0;
        return (
          <Text style={{ color: actualProfit >= 0 ? '#52c41a' : '#ff4d4f' }}>
            ¥{actualProfit.toFixed(2)}
          </Text>
        );
      },
    },
    {
      title: '重量',
      dataIndex: 'weight',
      key: 'weight',
      width: 80,
      render: (weight) => `${(weight || 0).toFixed(0)}g`
    }
  ];

  const tasteColumns = [
    {
      title: '排名',
      key: 'rank',
      width: 60,
      render: (_, __, index) => (
        <Tag color={index < 3 ? 'red' : 'blue'}>#{index + 1}</Tag>
      )
    },
    {
      title: '口味',
      dataIndex: 'name',
      key: 'name',
      width: 200
    },
    {
      title: '总重量',
      dataIndex: 'totalWeight',
      key: 'totalWeight',
      width: 100,
      render: (weight) => `${(weight || 0).toFixed(0)}g`
    },
    {
      title: '订单数',
      dataIndex: 'orderCount',
      key: 'orderCount',
      width: 80
    },
    {
      title: '收入',
      dataIndex: 'totalRevenue',
      key: 'totalRevenue',
      width: 100,
      render: (revenue) => `¥${(revenue || 0).toFixed(2)}`
    },
    {
      title: '占比',
      key: 'percentage',
      width: 100,
      render: (_, record) => {
        const totalWeight = analyticsData.tasteStats.reduce((sum, taste) => sum + taste.totalWeight, 0);
        const percentage = totalWeight > 0 ? (record.totalWeight / totalWeight * 100) : 0;
        return (
          <Progress 
            percent={percentage} 
            size="small" 
            format={() => `${(percentage || 0).toFixed(1)}%`}
          />
        );
      }
    }
  ];

  const specColumns = [
    {
      title: '规格',
      dataIndex: 'specification',
      key: 'specification',
      render: (spec) => <Tag color="blue">{spec}</Tag>,
      width: 100
    },
    {
      title: '订单数',
      dataIndex: 'orders',
      key: 'orders',
      width: 80
    },
    {
      title: '销售额',
      dataIndex: 'revenue',
      key: 'revenue',
      width: 120,
      render: (revenue) => `¥${(revenue || 0).toFixed(2)}`
    },
    {
      title: '重量',
      dataIndex: 'weight',
      key: 'weight',
      width: 100,
      render: (weight) => `${(weight || 0).toFixed(0)}g`
    },
    {
      title: '平均单价',
      key: 'avgPrice',
      width: 100,
      render: (_, record) => {
        const avgPrice = record.orders > 0 ? record.revenue / record.orders : 0;
        return `¥${avgPrice.toFixed(2)}`;
      }
    }
  ];

  const customerColumns = [
    {
      title: '排名',
      key: 'rank',
      width: 60,
      render: (_, __, index) => (
        <Tag color={index < 3 ? 'gold' : 'blue'}>#{index + 1}</Tag>
      )
    },
    {
      title: '客户',
      dataIndex: 'name',
      key: 'name',
      width: 150
    },
    {
      title: '订单数',
      dataIndex: 'orders',
      key: 'orders',
      width: 80
    },
    {
      title: '消费金额',
      dataIndex: 'revenue',
      key: 'revenue',
      width: 120,
      render: (revenue) => `¥${(revenue || 0).toFixed(2)}`
    },
    {
      title: '重量',
      dataIndex: 'weight',
      key: 'weight',
      width: 100,
      render: (weight) => `${(weight || 0).toFixed(0)}g`
    },
    {
      title: '平均消费',
      key: 'avgRevenue',
      width: 100,
      render: (_, record) => {
        const avgRevenue = record.orders > 0 ? record.revenue / record.orders : 0;
        return `¥${avgRevenue.toFixed(2)}`;
      }
    }
  ];

  return (
    <div className="page-container">
      <h1><BarChartOutlined /> 销售分析</h1>

      <div className="section-card">
        <Card>
          <Space style={{ marginBottom: 16 }}>
            <RangePicker
              id="analytics-date-range"
              name="analytics-date-range"
              value={dateRange}
              onChange={setDateRange}
              format="YYYY-MM-DD"
            />
            <Select
              id="analytics-period"
              name="analytics-period"
              value={selectedPeriod}
              onChange={setSelectedPeriod}
              style={{ width: 120 }}
            >
              <Select.Option value="week">本周</Select.Option>
              <Select.Option value="month">本月</Select.Option>
              <Select.Option value="quarter">本季度</Select.Option>
              <Select.Option value="year">本年</Select.Option>
            </Select>
            <Button 
              id="export-analytics"
              name="export-analytics"
              type="primary" 
              icon={<DownloadOutlined />}
              onClick={handleExportAnalytics}
              disabled={analyticsData.summary.totalOrders === 0}
            >
              导出分析数据
            </Button>
          </Space>
        </Card>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <Statistic
            title="总订单数"
            value={analyticsData.summary.totalOrders}
            prefix={<ShoppingCartOutlined />}
            valueStyle={{ color: '#1890ff' }}
          />
        </div>
        <div className="stat-card">
          <Statistic
            title="总销售额"
            value={analyticsData.summary.totalRevenue}
            precision={2}
            prefix={<DollarOutlined />}
            valueStyle={{ color: '#52c41a' }}
            suffix="元"
          />
        </div>
        <div className="stat-card">
          <Statistic
            title="总利润"
            value={analyticsData.summary.totalProfit}
            precision={2}
            prefix={<DollarOutlined />}
            valueStyle={{ color: analyticsData.summary.totalProfit >= 0 ? '#52c41a' : '#ff4d4f' }}
            suffix="元"
          />
        </div>
        <div className="stat-card">
          <Statistic
            title="利润率"
            value={analyticsData.summary.profitRate}
            precision={1}
            suffix="%"
            valueStyle={{ color: analyticsData.summary.profitRate >= 0 ? '#52c41a' : '#ff4d4f' }}
          />
        </div>
        <div className="stat-card">
          <Statistic
            title="平均订单金额"
            value={analyticsData.summary.avgOrderValue}
            precision={2}
            suffix="元"
            valueStyle={{ color: '#722ed1' }}
          />
        </div>
        <div className="stat-card">
          <Statistic
            title="独立客户数"
            value={analyticsData.summary.uniqueCustomers}
            prefix={<UserOutlined />}
            valueStyle={{ color: '#fa8c16' }}
          />
        </div>
      </div>

      <div className="section-card">
        <Card title="日度销售趋势">
          <div style={{ marginBottom: '16px' }}>
            <Text>已加载订单数量: {orders.length}</Text>
          </div>
          <Table
            columns={dailyColumns}
            dataSource={analyticsData.dailyStats}
            pagination={false}
            size="small"
            scroll={{ x: 'max-content' }}
            rowKey={(record) => record.date}
            expandable={{
              expandedRowKeys,
              onExpand: (expanded, record) => {
                if (expanded) {
                  setExpandedRowKeys([...expandedRowKeys, record.date]);
                } else {
                  setExpandedRowKeys(expandedRowKeys.filter(key => key !== record.date));
                }
              },
              expandedRowRender: (record) => {
                const dateOrders = orders.filter(order => {
                  // 使用orderDate字段进行匹配，而不是createdAt
                  const orderDate = order.orderDate || dayjs(order.createdAt).format('YYYY-MM-DD');
                  return orderDate === record.date;
                });
                return (
                  <div style={{ padding: '16px', backgroundColor: '#f9f9f9', border: '1px solid #e8e8e8' }}>
                    <div style={{ marginBottom: '8px', fontWeight: 'bold' }}>
                      该日期订单详情（共 {dateOrders.length} 个订单）
                    </div>
                    {dateOrders.length > 0 ? (
                      <Table
                        columns={orderColumns}
                        dataSource={dateOrders}
                        pagination={false}
                        size="small"
                        rowKey={(order) => order.id}
                        expandable={{
                          expandedRowRender: (record) => renderOrderDetail(record),
                          expandedRowKeys: Array.from(expandedOrderRows),
                          onExpand: (expanded, record) => handleOrderExpand(record.id)
                        }}
                      />
                    ) : (
                      <div style={{ padding: '16px', textAlign: 'center', color: '#999' }}>
                        暂无订单数据
                      </div>
                    )}
                  </div>
                );
              }
            }}
          />
        </Card>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <div className="section-card">
            <Card title="口味销量排行">
              <Table
                columns={tasteColumns}
                dataSource={analyticsData.tasteStats}
                pagination={false}
                size="small"
                scroll={{ x: 'max-content' }}
              />
            </Card>
          </div>
        </Col>
        <Col xs={24} lg={12}>
          <div className="section-card">
            <Card title="规格销售统计">
              <Table
                columns={specColumns}
                dataSource={analyticsData.specStats}
                pagination={false}
                size="small"
                scroll={{ x: 'max-content' }}
              />
            </Card>
          </div>
        </Col>
      </Row>

      <div className="section-card">
        <Card title="客户消费排行">
          <Table
            columns={customerColumns}
            dataSource={analyticsData.customerStats}
            pagination={{
              pageSize: 10,
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total) => `共 ${total} 位客户`
            }}
            scroll={{ x: 'max-content' }}
          />
        </Card>
      </div>

      <div className="section-card">
        <Card title="业务洞察">
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={8}>
              <div style={{ textAlign: 'center', padding: '20px' }}>
                <Title level={3} style={{ color: '#1890ff' }}>
                  {analyticsData.summary.familyBoxCount}
                </Title>
                <Text>全家福订单数</Text>
              </div>
            </Col>
            <Col xs={24} sm={8}>
              <div style={{ textAlign: 'center', padding: '20px' }}>
                <Title level={3} style={{ color: '#52c41a' }}>
                  {(analyticsData.summary.totalWeight || 0).toFixed(0)}g
                </Title>
                <Text>总制作重量</Text>
              </div>
            </Col>
            <Col xs={24} sm={8}>
              <div style={{ textAlign: 'center', padding: '20px' }}>
                <Title level={3} style={{ color: '#722ed1' }}>
                  {analyticsData.tasteStats.length > 0 ? analyticsData.tasteStats[0].name : '-'}
                </Title>
                <Text>最受欢迎口味</Text>
              </div>
            </Col>
          </Row>
        </Card>
      </div>
    </div>
  );
};

export default Analytics;