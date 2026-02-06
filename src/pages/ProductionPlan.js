import React, { useState, useEffect, useCallback } from 'react';
import { Card, Table, DatePicker, Space, Row, Col, message, Tag, Button, Checkbox, Progress, Alert, Divider } from 'antd';
import { CalendarOutlined, FileTextOutlined, BarChartOutlined, DownloadOutlined, CheckCircleOutlined, WarningOutlined, CloseCircleOutlined, FilterOutlined } from '@ant-design/icons';
import dayjs from '../utils/dayjsConfig';
import logger from '../utils/logger';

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
  
  // 智能库存分析状态
  const [inventoryAnalysis, setInventoryAnalysis] = useState({
    canShip: [],      // 可正常发货订单
    partialShip: [],  // 库存部分不足订单
    cannotShip: []    // 库存完全不足订单
  });
  const [analysisFilter, setAnalysisFilter] = useState('all'); // 'all', 'canShip', 'partialShip', 'cannotShip'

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
    logger.log('确认日期筛选，当前allOrders数量:', allOrders.length);
    logger.log('确认日期筛选，当前orders数量:', orders.length);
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
        return { bySpec: [], totalByTaste: [], summary: {}, standardProduction: [], customProduction: [], attentionOrders: [] };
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

    // ========== 定制订单三区域分类 ==========
    const standardProduction = {}; // 标准批量制作
    const customProduction = [];   // 定制单独制作
    const attentionOrders = [];    // 需要注意的订单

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

      // ========== 检查是否有订单备注 → 加入"需要注意"区域 ==========
      if (order.notes && order.notes.trim()) {
        attentionOrders.push({
          orderId: order.id,
          customerName: order.customerName,
          orderNote: order.notes,
          orderDate: order.orderDate,
          selectedTastes: order.selectedTastes || []
        });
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

            // ========== 三区域分类：全家福订单的口味处理 ==========
            // 全家福订单通常不定制，加入标准批量制作
            if (!standardProduction[tasteName]) {
              standardProduction[tasteName] = {
                tasteName: tasteName,
                totalWeight: 0,
                orderCount: 0,
                orders: []
              };
            }
            standardProduction[tasteName].totalWeight += weightPerTaste;
            standardProduction[tasteName].orderCount += 1;
            standardProduction[tasteName].orders.push({
              orderId: order.id,
              customerName: order.customerName,
              weight: weightPerTaste
            });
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
            // 安全检查：确保口味数据完整
            if (!taste || !taste.name) {
              logger.warn('口味数据不完整，已跳过:', taste);
              return;
            }
            
            // 使用空值合并运算符提供默认值
            const isCustomized = taste.isCustomized ?? false;
            const needSeparate = taste.needSeparateProduction ?? false;
            const customNote = taste.customNote ?? '';
            const weight = taste.weight ?? 0;
            
            // ========== 三区域分类：判断是否定制 ==========
            if (isCustomized && needSeparate) {
              // 定制口味 → 加入"定制单独制作"区域，不加入总统计
              customProduction.push({
                orderId: order.id,
                customerName: order.customerName,
                tasteName: taste.name,
                weight: weight,
                customNote: customNote,
                orderDate: order.orderDate
              });
            } else {
              // 标准口味 → 加入规格统计和总统计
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

              // 标准口味 → 加入"标准批量制作"区域（汇总）
              if (!standardProduction[taste.name]) {
                standardProduction[taste.name] = {
                  tasteName: taste.name,
                  totalWeight: 0,
                  orderCount: 0,
                  orders: []
                };
              }
              standardProduction[taste.name].totalWeight += taste.weight;
              standardProduction[taste.name].orderCount += 1;
              standardProduction[taste.name].orders.push({
                orderId: order.id,
                customerName: order.customerName,
                weight: taste.weight
              });
            }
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

    // 转换为按口味统计的数组（过滤掉中奖口味）
    const totalByTasteArray = Object.keys(tasteStats)
      .filter(tasteName => tasteName !== '中奖') // 过滤掉中奖口味
      .map(tasteName => {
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
      summary,
      standardProduction: Object.values(standardProduction),
      customProduction,
      attentionOrders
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
  
  // 智能库存分析函数 - 支持优先级分配
  const analyzeInventory = useCallback(() => {
    if (orders.length === 0) {
      setInventoryAnalysis({
        canShip: [],
        partialShip: [],
        cannotShip: []
      });
      return;
    }

    // 获取口味库存数据
    let originalTasteStock = {};
    try {
      originalTasteStock = JSON.parse(localStorage.getItem('tasteStock') || '{}');
    } catch (error) {
      console.error('获取口味库存失败:', error);
      originalTasteStock = {};
    }

    // 第一步：预分析所有订单，计算每个订单的需求和潜在完成度
    const orderRequirements = [];
    
    orders.forEach(order => {
      // 只分析已选中客户的订单
      if (!selectedCustomers.includes(order.customerName)) {
        return;
      }

      const orderTasteSelections = tasteSelections[order.id];
      if (!orderTasteSelections) {
        return;
      }

      // 获取订单需要的口味
      let requiredTastes = [];
      
      if (order.isFamilyBox) {
        // 全家福订单
        const allTastes = DataService.tastes.getAll();
        const totalWeight = order.totalWeight || 0;
        const selectedTasteCount = Object.keys(orderTasteSelections).filter(
          tasteName => orderTasteSelections[tasteName]
        ).length;
        const weightPerTaste = selectedTasteCount > 0 ? totalWeight / selectedTasteCount : 0;

        allTastes.forEach(taste => {
          if (taste.name !== '中奖' && orderTasteSelections[taste.name]) {
            requiredTastes.push({
              name: taste.name,
              required: weightPerTaste
            });
          }
        });
      } else if (order.selectedTastes) {
        // 非全家福订单
        order.selectedTastes.forEach(taste => {
          if (orderTasteSelections[taste.name]) {
            requiredTastes.push({
              name: taste.name,
              required: taste.weight
            });
          }
        });
      }

      // 计算该订单在不考虑库存竞争时的完成度
      let canCompleteCount = 0;
      let totalTasteCount = requiredTastes.length;
      
      requiredTastes.forEach(taste => {
        const available = originalTasteStock[taste.name] || 0;
        if (available >= taste.required) {
          canCompleteCount++;
        }
      });

      const potentialCompletionRate = totalTasteCount > 0 ? canCompleteCount / totalTasteCount : 0;

      orderRequirements.push({
        order: order,
        requiredTastes: requiredTastes,
        potentialCompletionRate: potentialCompletionRate,
        totalTasteCount: totalTasteCount
      });
    });

    // 第二步：按优先级排序订单
    // 优先级规则：
    // 1. 潜在完成度高的订单优先（接近100%的优先）
    // 2. 需要口味种类少的订单优先（更容易完成）
    orderRequirements.sort((a, b) => {
      if (Math.abs(a.potentialCompletionRate - b.potentialCompletionRate) > 0.01) {
        return b.potentialCompletionRate - a.potentialCompletionRate;
      }
      return a.totalTasteCount - b.totalTasteCount;
    });

    // 第三步：按优先级分配库存
    const remainingStock = { ...originalTasteStock }; // 剩余库存
    const canShip = [];
    const partialShip = [];
    const cannotShip = [];

    orderRequirements.forEach(orderReq => {
      const { order, requiredTastes } = orderReq;

      let orderAnalysis = {
        order: order,
        missingTastes: [],      // 完全缺失的口味
        insufficientTastes: [], // 库存不足的口味
        sufficientTastes: [],   // 库存充足的口味
        totalRequired: 0,       // 总需求量
        totalAvailable: 0,      // 总可用量
        totalAllocated: 0,      // 实际分配量
        fulfillmentRate: 0,     // 满足率
        allocatedTastes: {}     // 记录每个口味的分配量
      };

      // 分析每个口味的库存情况并分配
      requiredTastes.forEach(taste => {
        const available = remainingStock[taste.name] || 0;
        const required = taste.required;
        const allocated = Math.min(available, required); // 实际分配量

        orderAnalysis.totalRequired += required;
        orderAnalysis.totalAllocated += allocated;
        orderAnalysis.allocatedTastes[taste.name] = allocated;

        // 从剩余库存中扣除已分配的量
        remainingStock[taste.name] = Math.max(0, available - allocated);

        if (available === 0) {
          orderAnalysis.missingTastes.push({
            name: taste.name,
            required: required,
            available: 0,
            allocated: 0,
            shortage: required
          });
        } else if (available < required) {
          orderAnalysis.insufficientTastes.push({
            name: taste.name,
            required: required,
            available: available,
            allocated: allocated,
            shortage: required - allocated
          });
        } else {
          orderAnalysis.sufficientTastes.push({
            name: taste.name,
            required: required,
            available: available,
            allocated: allocated
          });
        }
      });

      // 计算满足率（基于实际分配量）
      orderAnalysis.fulfillmentRate = orderAnalysis.totalRequired > 0
        ? (orderAnalysis.totalAllocated / orderAnalysis.totalRequired) * 100
        : 0;

      // 分类订单
      if (orderAnalysis.missingTastes.length === 0 && orderAnalysis.insufficientTastes.length === 0) {
        // 可正常发货
        canShip.push(orderAnalysis);
      } else if (orderAnalysis.missingTastes.length > 0) {
        // 库存完全不足（有口味完全缺失）
        cannotShip.push(orderAnalysis);
      } else {
        // 库存部分不足
        partialShip.push(orderAnalysis);
      }
    });

    // 按满足率排序（保持优先级顺序）
    canShip.sort((a, b) => b.fulfillmentRate - a.fulfillmentRate);
    partialShip.sort((a, b) => b.fulfillmentRate - a.fulfillmentRate);
    cannotShip.sort((a, b) => b.fulfillmentRate - a.fulfillmentRate);

    setInventoryAnalysis({
      canShip,
      partialShip,
      cannotShip
    });
  }, [orders, selectedCustomers, tasteSelections]);

  // 当订单或库存变化时重新分析
  useEffect(() => {
    analyzeInventory();
  }, [analyzeInventory]);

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
      <h1>
        <FileTextOutlined /> 
        制作清单
      </h1>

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
              <div style={{ 
                marginTop: 16, 
                padding: 16, 
                background: 'rgba(42, 53, 85, 0.5)', 
                borderRadius: 8,
                border: '1px solid rgba(255, 216, 155, 0.2)'
              }}>
                <div style={{ marginBottom: 16 }}>
                  <h4 style={{ color: '#ffd89b' }}>客户筛选</h4>
                  <p style={{ color: '#d1d5db', fontSize: 14, marginBottom: 10 }}>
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
                          <span style={{ fontWeight: 'bold', fontSize: 14, color: '#f8f9fa' }}>{customerName}</span>
                        </div>
                        
                        <div style={{ marginLeft: 24 }}>
                          {ordersByCustomer[customerName].map(order => {
                            // 检查订单是否被选中
                            const isOrderSelected = selectedCustomers.includes(customerName);
                            
                            return (
                              <div key={order.id} style={{ 
                                marginBottom: 12, 
                                padding: 8, 
                                background: 'rgba(42, 53, 85, 0.6)', 
                                borderRadius: 4, 
                                border: '1px solid rgba(255, 216, 155, 0.2)' 
                              }}>
                                <div style={{ fontSize: 12, color: '#d1d5db', marginBottom: 8 }}>
                                  订单号: {order.id} | 日期: {(order.orderDate || order.createdAt) ? dayjs(order.orderDate || order.createdAt).format('YYYY/MM/DD') : '未知'}
                                </div>
                                
                                <div>
                                  {order.isFamilyBox ? (
                                    // 全家福订单，显示所有口味（排除中奖口味）
                                    <div>
                                      <span style={{ fontSize: 12, color: '#9ca3af', marginRight: 8 }}>全家福:</span>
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
                                              <span style={{ fontSize: 12, color: '#f8f9fa' }}>{taste.name}</span>
                                            </Checkbox>
                                          );
                                        });
                                      })()}
                                    </div>
                                  ) : order.selectedTastes ? (
                                    // 非全家福订单，显示选中的口味
                                    <div>
                                      <span style={{ fontSize: 12, color: '#9ca3af', marginRight: 8 }}>口味:</span>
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
                                            <span style={{ fontSize: 12, color: '#f8f9fa' }}>{taste.name}</span>
                                          </Checkbox>
                                        );
                                      })}
                                    </div>
                                  ) : (
                                    <div style={{ fontSize: 12, color: '#9ca3af' }}>无口味信息</div>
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
          <div style={{ textAlign: 'center', padding: '60px 0', color: '#9ca3af' }}>
            <CalendarOutlined style={{ fontSize: '48px', marginBottom: '16px', opacity: 0.5 }} />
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
              <div className="stat-number">
                {(() => {
                  // 计算总制作量 = 所有口味的实际制作重量之和
                  const totalActualWeight = (productionData.totalByTaste || []).reduce((sum, item) => sum + (item.actualWeight || 0), 0);
                  return totalActualWeight.toFixed(0);
                })()}
              </div>
              <div className="stat-label">总制作量（克）</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">¥{(productionData.summary.totalRevenue || 0).toFixed(2)}</div>
              <div className="stat-label">总销售额</div>
            </div>
            <div className="stat-card">
              <div className="stat-number" style={{ color: '#10b981' }}>
                ¥{(productionData.summary.totalProfit || 0).toFixed(2)}
              </div>
              <div className="stat-label">总利润</div>
            </div>
          </div>
          
          {/* 成本统计卡片 */}
          <div className="stats-grid" style={{ marginTop: 16 }}>
            <div className="stat-card">
              <div className="stat-number" style={{ color: '#3b82f6' }}>
                ¥{(productionData.summary.totalMaterialCost || 0).toFixed(2)}
              </div>
              <div className="stat-label">总材料成本</div>
            </div>
            <div className="stat-card">
              <div className="stat-number" style={{ color: '#3b82f6' }}>
                ¥{(productionData.summary.totalPackagingCost || 0).toFixed(2)}
              </div>
              <div className="stat-label">总包装成本</div>
            </div>
            <div className="stat-card">
              <div className="stat-number" style={{ color: '#3b82f6' }}>
                ¥{(productionData.summary.totalLaborCost || 0).toFixed(2)}
              </div>
              <div className="stat-label">总人工成本</div>
            </div>
            <div className="stat-card">
              <div className="stat-number" style={{ color: '#ef4444' }}>
                ¥{(productionData.summary.totalProductionCost || 0).toFixed(2)}
              </div>
              <div className="stat-label">总生产成本</div>
            </div>
          </div>

          {/* 智能库存分析模块 */}
          <div className="section-card" style={{ marginTop: 24 }}>
            <Card 
              title={
                <span style={{ color: '#ffd89b', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <BarChartOutlined />
                  智能库存分析
                  <Tag color="gold" style={{ marginLeft: 8, color: '#b8b529ff', fontWeight: '600' }}>AI智能</Tag>
                </span>
              }
              size="small"
              extra={
                <Space>
                  <Button 
                    type={analysisFilter === 'all' ? 'primary' : 'default'}
                    size="small"
                    onClick={() => setAnalysisFilter('all')}
                  >
                    全部 ({inventoryAnalysis.canShip.length + inventoryAnalysis.partialShip.length + inventoryAnalysis.cannotShip.length})
                  </Button>
                  <Button 
                    type={analysisFilter === 'canShip' ? 'primary' : 'default'}
                    size="small"
                    icon={<CheckCircleOutlined />}
                    onClick={() => setAnalysisFilter('canShip')}
                    style={{ 
                      borderColor: analysisFilter === 'canShip' ? '#52c41a' : undefined,
                      color: analysisFilter === 'canShip' ? '#52c41a' : undefined
                    }}
                  >
                    可发货 ({inventoryAnalysis.canShip.length})
                  </Button>
                  <Button 
                    type={analysisFilter === 'partialShip' ? 'primary' : 'default'}
                    size="small"
                    icon={<WarningOutlined />}
                    onClick={() => setAnalysisFilter('partialShip')}
                    style={{ 
                      borderColor: analysisFilter === 'partialShip' ? '#faad14' : undefined,
                      color: analysisFilter === 'partialShip' ? '#faad14' : undefined
                    }}
                  >
                    部分不足 ({inventoryAnalysis.partialShip.length})
                  </Button>
                  <Button 
                    type={analysisFilter === 'cannotShip' ? 'primary' : 'default'}
                    size="small"
                    icon={<CloseCircleOutlined />}
                    onClick={() => setAnalysisFilter('cannotShip')}
                    style={{ 
                      borderColor: analysisFilter === 'cannotShip' ? '#ff4d4f' : undefined,
                      color: analysisFilter === 'cannotShip' ? '#ff4d4f' : undefined
                    }}
                  >
                    完全不足 ({inventoryAnalysis.cannotShip.length})
                  </Button>
                </Space>
              }
            >
              {/* 统计概览 */}
              <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
                <Col xs={24} sm={8}>
                  <div className="inventory-stat-card" style={{
                    background: 'linear-gradient(135deg, rgba(82, 196, 26, 0.1) 0%, rgba(82, 196, 26, 0.05) 100%)',
                    border: '1px solid rgba(82, 196, 26, 0.3)',
                    borderRadius: 8,
                    padding: 16,
                    textAlign: 'center'
                  }}>
                    <CheckCircleOutlined style={{ fontSize: 32, color: '#52c41a', marginBottom: 8 }} />
                    <div style={{ fontSize: 24, fontWeight: 'bold', color: '#52c41a', marginBottom: 4 }}>
                      {inventoryAnalysis.canShip.length}
                    </div>
                    <div style={{ color: '#f8f9fa', fontSize: 14 }}>可正常发货订单</div>
                    <div style={{ color: '#d1d5db', fontSize: 12, marginTop: 4 }}>
                      库存充足，优先处理
                    </div>
                  </div>
                </Col>
                <Col xs={24} sm={8}>
                  <div className="inventory-stat-card" style={{
                    background: 'linear-gradient(135deg, rgba(250, 173, 20, 0.1) 0%, rgba(250, 173, 20, 0.05) 100%)',
                    border: '1px solid rgba(250, 173, 20, 0.3)',
                    borderRadius: 8,
                    padding: 16,
                    textAlign: 'center'
                  }}>
                    <WarningOutlined style={{ fontSize: 32, color: '#faad14', marginBottom: 8 }} />
                    <div style={{ fontSize: 24, fontWeight: 'bold', color: '#faad14', marginBottom: 4 }}>
                      {inventoryAnalysis.partialShip.length}
                    </div>
                    <div style={{ color: '#f57878ff', fontSize: 14 }}>库存部分不足订单</div>
                    <div style={{ color: '#f83d0eff', fontSize: 12, marginTop: 4 }}>
                      部分口味需补充
                    </div>
                  </div>
                </Col>
                <Col xs={24} sm={8}>
                  <div className="inventory-stat-card" style={{
                    background: 'linear-gradient(135deg, rgba(255, 77, 79, 0.1) 0%, rgba(255, 77, 79, 0.05) 100%)',
                    border: '1px solid rgba(255, 77, 79, 0.3)',
                    borderRadius: 8,
                    padding: 16,
                    textAlign: 'center'
                  }}>
                    <CloseCircleOutlined style={{ fontSize: 32, color: '#ff4d4f', marginBottom: 8 }} />
                    <div style={{ fontSize: 24, fontWeight: 'bold', color: '#ff4d4f', marginBottom: 4 }}>
                      {inventoryAnalysis.cannotShip.length}
                    </div>
                    <div style={{ color: 'rgba(241, 10, 10, 1)ff', fontSize: 14 }}>库存完全不足订单</div>
                    <div style={{ color: '#d1d5db', fontSize: 12, marginTop: 4 }}>
                      关键口味缺失
                    </div>
                  </div>
                </Col>
              </Row>

              <Divider style={{ borderColor: 'rgba(255, 216, 155, 0.2)', margin: '16px 0' }} />

              {/* 订单详情列表 */}
              <div style={{ maxHeight: 600, overflowY: 'auto', padding: '8px' }}>
                {(() => {
                  let displayOrders = [];
                  if (analysisFilter === 'all') {
                    displayOrders = [
                      ...inventoryAnalysis.canShip,
                      ...inventoryAnalysis.partialShip,
                      ...inventoryAnalysis.cannotShip
                    ];
                  } else if (analysisFilter === 'canShip') {
                    displayOrders = inventoryAnalysis.canShip;
                  } else if (analysisFilter === 'partialShip') {
                    displayOrders = inventoryAnalysis.partialShip;
                  } else if (analysisFilter === 'cannotShip') {
                    displayOrders = inventoryAnalysis.cannotShip;
                  }

                  if (displayOrders.length === 0) {
                    return (
                      <div style={{ textAlign: 'center', padding: '40px 0', color: '#9ca3af' }}>
                        <FilterOutlined style={{ fontSize: 48, marginBottom: 16, opacity: 0.5 }} />
                        <p style={{ fontSize: '15px' }}>暂无符合条件的订单</p>
                      </div>
                    );
                  }

                  return displayOrders.map((analysis, index) => {
                    const order = analysis.order;
                    let statusColor = '#52c41a';
                    let statusText = '可正常发货';
                    let statusIcon = <CheckCircleOutlined />;

                    if (analysis.missingTastes.length > 0) {
                      statusColor = '#ff4d4f';
                      statusText = '库存完全不足';
                      statusIcon = <CloseCircleOutlined />;
                    } else if (analysis.insufficientTastes.length > 0) {
                      statusColor = '#faad14';
                      statusText = '库存部分不足';
                      statusIcon = <WarningOutlined />;
                    }

                    return (
                      <div 
                        key={order.id}
                        className="inventory-order-card"
                        style={{
                          background: 'rgba(42, 53, 85, 0.8)',
                          border: `1px solid ${statusColor}60`,
                          borderRadius: 8,
                          padding: 20,
                          marginBottom: 16,
                          transition: 'all 0.3s ease',
                          animation: `fadeInUp 0.5s ease ${index * 0.1}s both`,
                          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)'
                        }}
                      >
                        {/* 订单头部 */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                            <Tag 
                              icon={statusIcon} 
                              style={{ 
                                fontSize: '14px', 
                                padding: '6px 14px', 
                                borderRadius: '6px', 
                                color: '#ffffff', 
                                fontWeight: '600',
                                backgroundColor: statusColor === '#faad14' ? '#ea580c' : statusColor,
                                borderColor: statusColor === '#faad14' ? '#ea580c' : statusColor
                              }}
                            >
                              {statusText}
                            </Tag>
                            <span style={{ color: '#ffd89b', fontWeight: 'bold', fontSize: '18px' }}>
                              {order.customerName}
                            </span>
                            <span style={{ color: '#d1d5db', fontSize: '13px' }}>
                              订单号: {order.id}
                            </span>
                          </div>
                          <div style={{ textAlign: 'right', minWidth: '150px' }}>
                            <div style={{ color: '#f8f9fa', fontSize: '16px', marginBottom: 6, fontWeight: '500' }}>
                              满足率: <span style={{ color: statusColor, fontWeight: 'bold', fontSize: '18px' }}>
                                {analysis.fulfillmentRate.toFixed(1)}%
                              </span>
                            </div>
                            <Progress 
                              percent={analysis.fulfillmentRate} 
                              strokeColor={statusColor}
                              size="small"
                              style={{ width: 140 }}
                              showInfo={false}
                            />
                          </div>
                        </div>

                        {/* 订单信息 */}
                        <Row gutter={[20, 10]} style={{ marginBottom: 16 }}>
                          <Col span={8}>
                            <span style={{ color: '#ffd89b', fontSize: '14px', fontWeight: '500', marginRight: '8px' }}>下单日期: </span>
                            <span style={{ color: '#f8f9fa', fontSize: '15px' }}>
                              {order.orderDate || (order.createdAt ? dayjs(order.createdAt).format('YYYY/MM/DD') : '未知')}
                            </span>
                          </Col>
                          <Col span={8}>
                            <span style={{ color: '#d4880dff', fontSize: '14px', fontWeight: '500', marginRight: '8px' }}>总需求: </span>
                            <span style={{ color: '#d7e2eeff', fontSize: '15px', fontWeight: 'bold' }}>
                              {analysis.totalRequired.toFixed(0)}g
                            </span>
                          </Col>
                          <Col span={8}>
                            <span style={{ color: '#ffd89b', fontSize: '14px', fontWeight: '500', marginRight: '8px' }}>实际分配: </span>
                            <span style={{ color: statusColor, fontSize: '15px', fontWeight: 'bold' }}>
                              {analysis.totalAllocated.toFixed(0)}g
                            </span>
                          </Col>
                        </Row>

                        {/* 库存详情 */}
                        <div style={{ 
                          background: 'rgba(15, 20, 37, 0.8)', 
                          borderRadius: 8, 
                          padding: 16,
                          marginTop: 16,
                          border: '1px solid rgba(255, 216, 155, 0.1)'
                        }}>
                          {/* 库存充足的口味 */}
                          {analysis.sufficientTastes.length > 0 && (
                            <div style={{ marginBottom: 12 }}>
                              <div style={{ color: '#52c41a', fontSize: '15px', marginBottom: 8, fontWeight: 'bold' }}>
                                ✓ 库存充足 ({analysis.sufficientTastes.length}个口味)
                              </div>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                                {analysis.sufficientTastes.map(taste => (
                                  <Tag 
                                    key={taste.name}
                                    color="green"
                                    style={{ margin: 0, fontSize: '13px', padding: '6px 10px', borderRadius: '4px' }}
                                  >
                                    {taste.name}: 已分配 {taste.allocated.toFixed(0)}g (需{taste.required.toFixed(0)}g)
                                  </Tag>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* 库存不足的口味 */}
                          {analysis.insufficientTastes.length > 0 && (
                            <div style={{ marginBottom: 12 }}>
                              <div style={{ color: '#faad14', fontSize: '15px', marginBottom: 8, fontWeight: 'bold' }}>
                                ⚠ 库存不足 ({analysis.insufficientTastes.length}个口味)
                              </div>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                                {analysis.insufficientTastes.map(taste => (
                                  <Tag 
                                    key={taste.name}
                                    color="orange"
                                    style={{ margin: 0, fontSize: '13px', padding: '6px 10px', borderRadius: '4px' }}
                                  >
                                    {taste.name}: 已分配 {taste.allocated.toFixed(0)}g，还缺 {taste.shortage.toFixed(0)}g (需{taste.required.toFixed(0)}g)
                                  </Tag>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* 完全缺失的口味 */}
                          {analysis.missingTastes.length > 0 && (
                            <div>
                              <div style={{ color: '#ff4d4f', fontSize: '15px', marginBottom: 8, fontWeight: 'bold' }}>
                                ✗ 库存为零 ({analysis.missingTastes.length}个口味)
                              </div>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                                {analysis.missingTastes.map(taste => (
                                  <Tag 
                                    key={taste.name}
                                    color="red"
                                    style={{ margin: 0, fontSize: '13px', padding: '6px 10px', borderRadius: '4px' }}
                                  >
                                    {taste.name}: 无库存，缺 {taste.shortage.toFixed(0)}g (需{taste.required.toFixed(0)}g)
                                  </Tag>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>

              {/* 底部提示 */}
              {(inventoryAnalysis.canShip.length + inventoryAnalysis.partialShip.length + inventoryAnalysis.cannotShip.length) > 0 && (
                <Alert
                  message={<span style={{ color: '#ffd89b', fontSize: '16px', fontWeight: '600' }}>智能建议</span>}
                  description={
                    <div style={{ fontSize: '15px', lineHeight: '1.6' }}>
                      <p style={{ margin: '8px 0', color: '#f8f9fa' }}>
                        • 优先处理<span style={{ color: '#52c41a', fontWeight: 'bold', fontSize: '16px' }}> {inventoryAnalysis.canShip.length} </span>个可正常发货的订单
                      </p>
                      {inventoryAnalysis.partialShip.length > 0 && (
                        <p style={{ margin: '8px 0', color: '#f8f9fa' }}>
                          • 对于<span style={{ color: '#faad14', fontWeight: 'bold', fontSize: '16px' }}> {inventoryAnalysis.partialShip.length} </span>个部分不足的订单，建议优先补充缺失口味
                        </p>
                      )}
                      {inventoryAnalysis.cannotShip.length > 0 && (
                        <p style={{ margin: '8px 0', color: '#f8f9fa' }}>
                          • <span style={{ color: '#ff4d4f', fontWeight: 'bold', fontSize: '16px' }}>{inventoryAnalysis.cannotShip.length} </span>个订单存在关键口味缺失，需紧急制作
                        </p>
                      )}
                    </div>
                  }
                  type="info"
                  showIcon
                  style={{ 
                    marginTop: 24,
                    background: 'rgba(24, 144, 255, 0.1)',
                    border: '1px solid rgba(24, 144, 255, 0.3)',
                    borderRadius: '8px',
                    padding: '16px'
                  }}
                />
              )}
            </Card>
          </div>

          {/* ========== 定制订单三区域显示 ========== */}
          {(productionData.standardProduction?.length > 0 || productionData.customProduction?.length > 0 || productionData.attentionOrders?.length > 0) && (
            <div className="section-card" style={{ marginTop: 24 }}>
              <Card 
                title={
                  <span style={{ color: '#ffd89b', fontSize: '18px', fontWeight: 'bold' }}>
                    🔧 定制订单分类
                  </span>
                }
                size="small"
              >
                <Row gutter={[16, 16]}>
                  {/* 区域1：📦 标准批量制作 */}
                  {productionData.standardProduction?.length > 0 && (
                    <Col xs={24} lg={8}>
                      <Card
                        title={<span style={{ color: '#52c41a', fontSize: '16px' }}>📦 标准批量制作</span>}
                        size="small"
                        style={{
                          background: 'rgba(82, 196, 26, 0.05)',
                          border: '1px solid rgba(82, 196, 26, 0.3)',
                          height: '100%'
                        }}
                      >
                        <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                          {productionData.standardProduction.map(item => (
                            <div 
                              key={item.tasteName} 
                              style={{ 
                                marginBottom: 16, 
                                padding: 12,
                                background: 'rgba(42, 53, 85, 0.6)',
                                borderRadius: 8,
                                border: '1px solid rgba(82, 196, 26, 0.2)'
                              }}
                            >
                              <h4 style={{ color: '#ffd89b', marginBottom: 8 }}>{item.tasteName}</h4>
                              <p style={{ color: '#f8f9fa', marginBottom: 4 }}>
                                总计：<strong>{item.totalWeight.toFixed(0)}g</strong> ({item.orderCount}个订单)
                              </p>
                              <Button 
                                size="small" 
                                type="link"
                                onClick={() => {
                                  // 显示订单详情
                                  const orderDetails = item.orders.map(o => 
                                    `${o.customerName}: ${o.weight.toFixed(0)}g`
                                  ).join('\n');
                                  message.info({
                                    content: (
                                      <div>
                                        <div style={{ fontWeight: 'bold', marginBottom: 8 }}>
                                          {item.tasteName} - 订单详情
                                        </div>
                                        <div style={{ whiteSpace: 'pre-line' }}>{orderDetails}</div>
                                      </div>
                                    ),
                                    duration: 5
                                  });
                                }}
                                style={{ padding: 0, color: '#52c41a' }}
                              >
                                查看详情
                              </Button>
                            </div>
                          ))}
                        </div>
                      </Card>
                    </Col>
                  )}

                  {/* 区域2：🔧 定制单独制作 */}
                  {productionData.customProduction?.length > 0 && (
                    <Col xs={24} lg={8}>
                      <Card
                        title={<span style={{ color: '#faad14', fontSize: '16px' }}>🔧 定制单独制作</span>}
                        size="small"
                        style={{
                          background: 'rgba(250, 173, 20, 0.05)',
                          border: '1px solid rgba(250, 173, 20, 0.3)',
                          height: '100%'
                        }}
                      >
                        <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                          {productionData.customProduction.map((item, index) => (
                            <div 
                              key={`${item.orderId}_${item.tasteName}_${index}`}
                              style={{ 
                                marginBottom: 16, 
                                padding: 12,
                                background: 'rgba(42, 53, 85, 0.6)',
                                borderRadius: 8,
                                border: '1px solid rgba(250, 173, 20, 0.2)'
                              }}
                            >
                              <h4 style={{ color: '#ffd89b', marginBottom: 8 }}>
                                📌 订单 #{item.orderId} - {item.customerName}
                              </h4>
                              <p style={{ color: '#f8f9fa', marginBottom: 4 }}>
                                {item.tasteName} <strong>{item.weight.toFixed(0)}g</strong>
                              </p>
                              <p style={{ color: '#faad14', marginBottom: 8, fontSize: '13px' }}>
                                💬 {item.customNote}
                              </p>
                              <div style={{ fontSize: '12px', color: '#999' }}>
                                下单日期: {item.orderDate ? dayjs(item.orderDate).format('YYYY/MM/DD') : '未知'}
                              </div>
                            </div>
                          ))}
                        </div>
                      </Card>
                    </Col>
                  )}

                  {/* 区域3：⚠️ 需要注意的订单 */}
                  {productionData.attentionOrders?.length > 0 && (
                    <Col xs={24} lg={8}>
                      <Card
                        title={<span style={{ color: '#ff4d4f', fontSize: '16px' }}>⚠️ 需要注意的订单</span>}
                        size="small"
                        style={{
                          background: 'rgba(255, 77, 79, 0.05)',
                          border: '1px solid rgba(255, 77, 79, 0.3)',
                          height: '100%'
                        }}
                      >
                        <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                          {productionData.attentionOrders.map(order => (
                            <div 
                              key={order.orderId}
                              style={{ 
                                marginBottom: 16, 
                                padding: 12,
                                background: 'rgba(42, 53, 85, 0.6)',
                                borderRadius: 8,
                                border: '1px solid rgba(255, 77, 79, 0.2)'
                              }}
                            >
                              <h4 style={{ color: '#ffd89b', marginBottom: 8 }}>
                                📌 订单 #{order.orderId} - {order.customerName}
                              </h4>
                              <p style={{ color: '#ff4d4f', marginBottom: 8, fontSize: '14px' }}>
                                📝 {order.orderNote}
                              </p>
                              <p style={{ color: '#f8f9fa', fontSize: '13px', marginBottom: 4 }}>
                                口味：{order.selectedTastes.map(t => t.name).join('、')}
                              </p>
                              <div style={{ fontSize: '12px', color: '#999' }}>
                                下单日期: {order.orderDate ? dayjs(order.orderDate).format('YYYY/MM/DD') : '未知'}
                              </div>
                            </div>
                          ))}
                        </div>
                      </Card>
                    </Col>
                  )}
                </Row>
              </Card>
            </div>
          )}

          <div className="section-card">
            <Card 
              title={<span style={{ color: '#ffd89b' }}><BarChartOutlined /> 按口味统计制作需求</span>} 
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
                        <h4 style={{ marginBottom: '8px', color: '#ffd89b', fontWeight: 'bold' }}>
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
                                      color: taste.name === record.taste ? '#77be1aff' : '#6b9ee6ff',
                                      fontWeight: taste.name === record.taste ? '600' : 'normal',
                                      padding: '2px 6px',
                                      borderRadius: '4px',
                                      backgroundColor: taste.name === record.taste ? 'rgba(52, 211, 153, 0.1)' : 'transparent'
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
            <Card title={<span style={{ color: '#ffd89b' }}>口味制作优先级</span>} size="small">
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
                        <div style={{ textAlign: 'center', fontWeight: 'bold', color: '#f8f9fa' }}>
                          {item.taste}
                        </div>
                        <div style={{ textAlign: 'center', color: '#d1d5db' }}>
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
            <Card title={<span style={{ color: '#ffd89b' }}>制作提醒</span>} size="small">
              <Space direction="vertical" style={{ width: '100%' }}>
                <div style={{ color: '#f8f9fa' }}>
                  <strong style={{ color: '#ffd89b' }}>今日制作总量：</strong>
                  {(() => {
                    // 计算总制作量 = 所有口味的实际制作重量之和
                    const totalActualWeight = (productionData.totalByTaste || []).reduce((sum, item) => sum + (item.actualWeight || 0), 0);
                    return totalActualWeight.toFixed(0);
                  })()} 克
                </div>
                <div style={{ color: '#f8f9fa' }}>
                  <strong style={{ color: '#ffd89b' }}>全家福订单：</strong>{productionData.summary.familyBoxOrders || 0} 个
                </div>
                <div style={{ color: '#d1d5db', fontSize: '12px' }}>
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