import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Card, DatePicker, Row, Col, Statistic, Table, Select, Space, Tag, Progress, Typography, Button, Tooltip } from 'antd';
import { BarChartOutlined, DollarOutlined, ShoppingCartOutlined, UserOutlined, DownloadOutlined, UpOutlined, DownOutlined } from '@ant-design/icons';
import dayjs from '../utils/dayjsConfig';
import { exportAnalyticsToExcel } from '../utils/excelExport';
import DataService from '../utils/dataService';
import { useAppContext } from '../contexts/AppContext';

const { RangePicker } = DatePicker;
const { Title, Text } = Typography;

const Analytics = () => {
  const { tastes, recipes, materials, packaging } = useAppContext();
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

  // 包装数据（从AppContext中获取）
  const packagingData = packaging || [];

  // 材料单价映射（用于按配方计算成本）
  const materialPrices = useMemo(() => {
    const prices = {};
    (materials || []).forEach(material => {
      const p = material.unitPrice ?? material.cost ?? 0;
      prices[material.name] = typeof p === 'number' && p > 0 ? p : 0;
    });
    return prices;
  }, [materials]);

  // 各配方成本（元/克），按材料单价计算，供成本为 0 时回退
  const recipeCosts = useMemo(() => {
    return (recipes || []).map(recipe => {
      let totalCost = 0;
      const totalWeight = recipe.totalWeight ?? (recipe.ingredients || []).reduce((s, ing) => s + (ing.amount || 0), 0);
      (recipe.ingredients || []).forEach(ing => {
        const price = materialPrices[ing.material] || 0;
        totalCost += (ing.amount || 0) * price;
      });
      const costPerGram = totalWeight > 0 ? totalCost / totalWeight : 0;
      return { ...recipe, totalCost, totalWeight, costPerGram };
    });
  }, [recipes, materialPrices]);

  // 获取包装单价（根据原材料库存中的包装购买记录平均价计算）
  const getPackagingUnitPrice = useCallback((type) => {
    if (!type || type === '运费') return 0;
    
    // 首先尝试从packaging中获取单价（这是根据库存变动记录计算的加权平均单价）
    const packagingItem = packaging?.find(pkg => pkg.name === type);
    if (packagingItem && typeof packagingItem.unitPrice === 'number' && packagingItem.unitPrice > 0) {
      return packagingItem.unitPrice;
    }
    
    // 如果packaging中没有单价，尝试从库存变动记录中计算
    const allStockChanges = DataService.packagingStockChanges?.getAll() || [];
    
    // 筛选出当前包装类型的购买记录
    const typePurchases = allStockChanges.filter(change => {
      // 查找对应的包装材料
      const pkg = packaging?.find(p => p.id === change.packagingId);
      return change.type === 'purchase' && pkg && pkg.name === type;
    });
    
    if (typePurchases.length === 0) {
      return 0;
    }
    
    // 计算总金额和总数量
    const totalAmount = typePurchases.reduce((sum, change) => sum + (change.amount || 0), 0);
    const totalQuantity = typePurchases.reduce((sum, change) => sum + change.quantity, 0);
    
    // 计算平均单价
    return totalQuantity > 0 ? totalAmount / totalQuantity : 0;
  }, [packaging]);

  // 获取口味/配方单位成本（元/克）：优先配方材料成本，再口味设置
  const getTasteCostPerGram = useCallback((tasteName, taste) => {
    const r = recipeCosts.find(x => x.name === tasteName);
    const fromRecipe = r?.costPerGram;
    if (typeof fromRecipe === 'number' && fromRecipe > 0) return fromRecipe;
    const t = tastes.find(x => x.id === taste?.id || x.name === tasteName);
    return t?.unitPrice ?? t?.cost ?? 0;
  }, [recipeCosts, tastes]);

  // 计算订单的实时成本和利润
  const calculateOrderCostAndProfit = useCallback((order) => {
    let materialCost = 0;
    const totalWeight = order.totalWeight || 0;
    const isFamilyBox = !!order.isFamilyBox;
    const hasWinningTaste = order.selectedTastes?.some(t => t.name === '中奖');

    // 全家福订单（isFamilyBox）：统一用全家福成本 × 总重量；若无配方则用非中奖口味平均成本
    if (isFamilyBox && totalWeight > 0) {
      const familyRecipe = recipeCosts.find(r => r.name === '全家福');
      let costPerGram = familyRecipe?.costPerGram;
      if (typeof costPerGram !== 'number' || costPerGram <= 0) {
        const nonWinning = (tastes || []).filter(t => t.name !== '中奖');
        if (nonWinning.length > 0) {
          costPerGram = nonWinning.reduce((s, t) => {
            const c = getTasteCostPerGram(t.name, t);
            return s + (typeof c === 'number' ? c : 0);
          }, 0) / nonWinning.length;
        } else {
          costPerGram = 0;
        }
      }
      materialCost = totalWeight * (costPerGram || 0);
    } else if (order.selectedTastes && order.selectedTastes.length > 0) {
      if (hasWinningTaste) {
        const nonWinningTastes = (tastes || []).filter(t => t.name !== '中奖');
        if (nonWinningTastes.length > 0 && totalWeight > 0) {
          const weightPerTaste = totalWeight / nonWinningTastes.length;
          nonWinningTastes.forEach(taste => {
            materialCost += weightPerTaste * getTasteCostPerGram(taste.name, taste);
          });
        }
      } else {
        order.selectedTastes.forEach(taste => {
          const costPerGram = getTasteCostPerGram(taste.name, taste);
          materialCost += (taste.weight || 0) * (typeof costPerGram === 'number' ? costPerGram : 0);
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
  }, [recipeCosts, tastes, getTasteCostPerGram, getPackagingUnitPrice, packaging]);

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
      // 使用 isSameOrAfter 和 isSameOrBefore 来包含边界日期
      // 或者使用 isBetween 方法并指定包含边界 '[]'
      return orderDate.isBetween(startDate.startOf('day'), endDate.endOf('day'), null, '[]');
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
  }, [orders, dateRange, tastes, recipeCosts, calculateOrderCostAndProfit, packaging]);

  useEffect(() => {
    console.log('组件初始化，调用loadOrders');
    loadOrders();
  }, []);

  useEffect(() => {
    console.log('orders或日期范围或周期变化，调用calculateAnalytics');
    calculateAnalytics();
  }, [orders, dateRange, selectedPeriod, calculateAnalytics, packaging]);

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
      <div style={{ 
        padding: '20px', 
        backgroundColor: 'rgba(26, 31, 58, 0.8)', 
        borderTop: '2px solid rgba(255, 216, 155, 0.3)',
        borderRadius: '8px',
        margin: '8px 0'
      }}>
        <div style={{ marginBottom: '16px' }}>
          <h4 style={{ 
            marginBottom: '12px', 
            color: '#ffd89b',
            fontSize: '15px',
            fontWeight: '600',
            borderBottom: '1px solid rgba(255, 216, 155, 0.2)',
            paddingBottom: '8px'
          }}>购买详情</h4>
          {record.selectedTastes && record.selectedTastes.length > 0 ? (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {record.selectedTastes.map((taste, index) => {
                let totalCost = 0;
                const weight = taste.weight || 0;
                const totalPackageWeight = record.totalWeight || 0;
                if (taste.name === '中奖') {
                  const nonWinningTastes = (tastes || []).filter(t => t.name !== '中奖');
                  if (nonWinningTastes.length > 0 && totalPackageWeight > 0) {
                    const weightPerTaste = totalPackageWeight / nonWinningTastes.length;
                    let totalFamilyCost = 0;
                    nonWinningTastes.forEach(t => {
                      totalFamilyCost += weightPerTaste * getTasteCostPerGram(t.name, t);
                    });
                    totalCost = totalFamilyCost;
                  }
                } else if (record.isFamilyBox || taste.name === '全家福') {
                  const familyRecipe = recipeCosts.find(r => r.name === '全家福');
                  let costPerGram = familyRecipe?.costPerGram;
                  if (typeof costPerGram !== 'number' || costPerGram <= 0) {
                    const nonWinning = (tastes || []).filter(t => t.name !== '中奖');
                    if (nonWinning.length > 0) {
                      costPerGram = nonWinning.reduce((s, t) => s + getTasteCostPerGram(t.name, t), 0) / nonWinning.length;
                    } else {
                      costPerGram = 0;
                    }
                  }
                  totalCost = (weight || totalPackageWeight) * (costPerGram || 0);
                } else {
                  const costPerGram = getTasteCostPerGram(taste.name, taste);
                  totalCost = weight * (typeof costPerGram === 'number' ? costPerGram : 0);
                }
                return (
                  <li key={index} style={{ 
                    marginBottom: '8px',
                    padding: '8px 12px',
                    backgroundColor: 'rgba(42, 53, 85, 0.6)',
                    borderRadius: '6px',
                    borderLeft: '3px solid rgba(255, 216, 155, 0.5)',
                    color: '#f8f9fa',
                    fontSize: '14px'
                  }}>
                    <span style={{ color: '#ffd89b', fontWeight: '600' }}>{taste.name}</span>
                    {' '}
                    <span style={{ color: '#d1d5db' }}>{weight || 0}g</span>
                    {' '}
                    <span style={{ color: '#9ca3af' }}>成本：</span>
                    <span style={{ color: '#52c41a', fontWeight: '600' }}>¥{totalCost.toFixed(4)}</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div style={{ color: '#9ca3af', fontStyle: 'italic' }}>暂无口味信息</div>
          )}
        </div>
        
        <div>
          <h4 style={{ 
            marginBottom: '12px', 
            color: '#ffd89b',
            fontSize: '15px',
            fontWeight: '600',
            borderBottom: '1px solid rgba(255, 216, 155, 0.2)',
            paddingBottom: '8px'
          }}>包装详情</h4>
          {packagingCosts.length > 0 ? (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {packagingCosts.map((item, index) => (
                <li key={index} style={{ 
                  marginBottom: '8px',
                  padding: '8px 12px',
                  backgroundColor: 'rgba(42, 53, 85, 0.6)',
                  borderRadius: '6px',
                  borderLeft: '3px solid rgba(24, 144, 255, 0.5)',
                  color: '#f8f9fa',
                  fontSize: '14px'
                }}>
                  <span style={{ color: '#69c0ff', fontWeight: '600' }}>{item.type}</span>
                  {' '}
                  <span style={{ color: '#d1d5db' }}>（{item.count}个）</span>
                  {' '}
                  <span style={{ color: '#9ca3af' }}>单价：</span>
                  <span style={{ color: '#ffd89b' }}>¥{item.unitPrice.toFixed(4)}</span>
                  {' '}
                  <span style={{ color: '#9ca3af' }}>总成本：</span>
                  <span style={{ color: '#52c41a', fontWeight: '600' }}>¥{item.totalCost.toFixed(4)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div style={{ color: '#9ca3af', fontStyle: 'italic' }}>暂无包装信息</div>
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
        return `¥${materialCost.toFixed(4)}`;
      }
    },
    {
      title: '包装成本',
      dataIndex: 'packagingCost',
      key: 'packagingCost',
      width: 100,
      render: (_, record) => {
        const { packagingCost } = calculateOrderCostAndProfit(record);
        return `¥${packagingCost.toFixed(4)}`;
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
            ¥{profit.toFixed(4)}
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
                  <div style={{ 
                    padding: '20px', 
                    backgroundColor: 'rgba(26, 31, 58, 0.8)', 
                    border: '2px solid rgba(255, 216, 155, 0.3)',
                    borderRadius: '8px',
                    margin: '8px 0'
                  }}>
                    <div style={{ 
                      marginBottom: '16px', 
                      fontWeight: 'bold',
                      color: '#ffd89b',
                      fontSize: '16px',
                      borderBottom: '1px solid rgba(255, 216, 155, 0.2)',
                      paddingBottom: '8px'
                    }}>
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
                      <div style={{ padding: '16px', textAlign: 'center', color: '#9ca3af' }}>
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