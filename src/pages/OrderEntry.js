import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Card, Form, Input, Button, Select, Checkbox, Space, message, Divider, Radio, InputNumber, AutoComplete, Spin, Modal } from 'antd';
import { ShoppingCartOutlined, CalculatorOutlined, CameraOutlined, LoadingOutlined, FileTextOutlined } from '@ant-design/icons';
import DataService from '../utils/dataService';
import logger from '../utils/logger';
// 导入AppContext
import { useAppContext } from '../contexts/AppContext';


const OrderEntry = () => {
  const [form] = Form.useForm();
  const [selectedTastes, setSelectedTastes] = useState([]);
  const [tasteWeights, setTasteWeights] = useState({});
  const [remoteShippingCost, setRemoteShippingCost] = useState(0);
  // 使用AppContext获取全局状态和方法
  const { tastes, specifications, shippingCost, addOrder, recipes, packaging } = useAppContext();
  const [calculation, setCalculation] = useState({
    totalWeight: 0,
    totalCost: 0,
    profit: 0,
    profitRate: 0
  });
  const [useCustomWeights, setUseCustomWeights] = useState(false);
  const [outerBoxCapacity, setOuterBoxCapacity] = useState(6);
  const [cartonCapacity, setCartonCapacity] = useState(10);
  const [hasManuallyEditedPackaging, setHasManuallyEditedPackaging] = useState(false);
  const [customerSuggestions, setCustomerSuggestions] = useState([]);
  const [isExistingCustomer, setIsExistingCustomer] = useState(false);
  const textareaRef = useRef(null);
  
  // 解析预览状态
  const [parsePreview, setParsePreview] = useState(null);
  // 口味输入框的ref
  const tasteInputRef = useRef(null);
  // 缓存机制
  const [parseCache, setParseCache] = useState(new Map());
  // 表单字段变化监听
  const [formValues, setFormValues] = useState({});
  // 插件系统状态
  const [plugins, setPlugins] = useState([]);
  
  // 定制订单相关状态
  const [customModalVisible, setCustomModalVisible] = useState(false);
  const [currentCustomizingTaste, setCurrentCustomizingTaste] = useState(null);
  const [customTags, setCustomTags] = useState([]);
  const [newTagInput, setNewTagInput] = useState('');
  const [tasteCustomizations, setTasteCustomizations] = useState({}); // 存储每个口味的定制信息

  // 页面标题样式
  const pageTitle = (
    <h1 style={{ 
      color: '#ffd89b', 
      marginBottom: '24px',
      display: 'flex',
      alignItems: 'center',
      gap: '12px'
    }}>
      <ShoppingCartOutlined />
      订单录入
    </h1>
  );

  // ========== 定制订单相关函数 ==========
  
  // 打开定制面板
  const handleOpenCustomModal = (taste) => {
    // 获取该口味的定制信息（如果有）
    const customization = tasteCustomizations[taste.id] || {};
    setCurrentCustomizingTaste({
      ...taste,
      customNote: customization.customNote || '',
      needSeparateProduction: customization.needSeparateProduction || false
    });
    setCustomModalVisible(true);
  };

  // 点击快速标签
  const handleQuickTagClick = (tag) => {
    if (!currentCustomizingTaste) return;
    const currentNote = currentCustomizingTaste.customNote || '';
    const newNote = currentNote ? `${currentNote}、${tag}` : tag;
    setCurrentCustomizingTaste({
      ...currentCustomizingTaste,
      customNote: newNote
    });
  };

  // 添加新标签
  const handleAddNewTag = () => {
    if (!newTagInput.trim()) {
      message.warning('请输入标签内容');
      return;
    }
    
    const tags = JSON.parse(localStorage.getItem('customOrderTags') || '{"tags":[]}');
    if (tags.tags.includes(newTagInput.trim())) {
      message.info('该标签已存在');
      setNewTagInput('');
      return;
    }
    
    tags.tags.push(newTagInput.trim());
    tags.updatedAt = new Date().toISOString();
    localStorage.setItem('customOrderTags', JSON.stringify(tags));
    setCustomTags(tags.tags);
    setNewTagInput('');
    message.success('标签添加成功');
  };

  // 删除标签
  const handleDeleteTag = (tag) => {
    const tags = JSON.parse(localStorage.getItem('customOrderTags') || '{"tags":[]}');
    tags.tags = tags.tags.filter(t => t !== tag);
    tags.updatedAt = new Date().toISOString();
    localStorage.setItem('customOrderTags', JSON.stringify(tags));
    setCustomTags(tags.tags);
    message.success('标签删除成功');
  };

  // 确认定制
  const handleConfirmCustom = () => {
    if (!currentCustomizingTaste) return;
    
    // 保存定制信息到 tasteCustomizations
    setTasteCustomizations(prev => ({
      ...prev,
      [currentCustomizingTaste.id]: {
        isCustomized: currentCustomizingTaste.customNote ? true : false,
        customNote: currentCustomizingTaste.customNote || '',
        needSeparateProduction: currentCustomizingTaste.needSeparateProduction || false
      }
    }));
    
    setCustomModalVisible(false);
    setCurrentCustomizingTaste(null);
    
    if (currentCustomizingTaste.customNote) {
      message.success('定制信息已保存');
    }
  };

  // 取消定制
  const handleCancelCustom = () => {
    setCustomModalVisible(false);
    setCurrentCustomizingTaste(null);
  };



  // 计算包装成本（使用原材料库存中的包装购买记录平均价）
  const calculatePackagingCost = useCallback((independentCount, outerCount, cartonCount) => {
    // 获取包装类型
    const outerPackagingType = form.getFieldValue('outerPackagingType') || '外包装';
    const cartonPackagingType = form.getFieldValue('cartonPackagingType') || '纸皮箱';
    
    logger.log('Calculating packaging cost for:', {
      independentCount,
      outerCount,
      cartonCount,
      outerPackagingType,
      cartonPackagingType
    });
    
    // 从DataService中获取所有包装采购记录
    const allPurchases = DataService.packaging.getAllPurchases();
    logger.log('All packaging purchases:', allPurchases);
    
    // 根据包装类型获取平均单价
    const getAverageUnitPrice = (packagingType) => {
      if (!packagingType || packagingType === '运费') return 0;
      
      logger.log('Getting average unit price for:', packagingType);
      
      // 筛选出当前包装类型的采购记录
      const typePurchases = allPurchases.filter(purchase => purchase.packagingType === packagingType);
      logger.log('Type purchases:', typePurchases);
      
      if (typePurchases.length === 0) {
        // 如果没有采购记录，尝试从packaging数据中获取单价
        const packagingItem = packaging.find(p => p.name === packagingType);
        logger.log('Found packaging item:', packagingItem);
        if (packagingItem && packagingItem.unitPrice) {
          logger.log('Using unit price from packaging item:', packagingItem.unitPrice);
          return packagingItem.unitPrice;
        }
        // 如果还是没有，使用默认价格
        const defaultPrices = {
          '独立包装': 0.1,
          '外包装': 0.5,
          '纸皮箱': 1.0,
          '100G包装': 0.3,
          '100G纸箱': 0.8
        };
        const defaultPrice = defaultPrices[packagingType] || 0;
        logger.log('Using default price:', defaultPrice);
        return defaultPrice;
      }
      
      // 计算总金额和总数量
      const totalAmount = typePurchases.reduce((sum, purchase) => sum + purchase.price, 0);
      const totalQuantity = typePurchases.reduce((sum, purchase) => sum + purchase.quantity, 0);
      logger.log('Total amount:', totalAmount, 'Total quantity:', totalQuantity);
      
      // 计算平均单价
      const averageUnitPrice = totalQuantity > 0 ? totalAmount / totalQuantity : 0;
      logger.log('Calculated average unit price:', averageUnitPrice);
      return averageUnitPrice;
    };
    
    // 计算各类型包装的成本
    const independentCost = getAverageUnitPrice('独立包装') * independentCount;
    logger.log('Independent cost:', independentCost);
    const outerCost = getAverageUnitPrice(outerPackagingType) * outerCount;
    logger.log('Outer cost:', outerCost);
    const cartonCost = getAverageUnitPrice(cartonPackagingType) * cartonCount;
    logger.log('Carton cost:', cartonCost);
    
    const totalPackagingCost = independentCost + outerCost + cartonCost;
    logger.log('Total packaging cost:', totalPackagingCost);
    return totalPackagingCost;
  }, [form, packaging]);

  // 处理客户名称输入变化
  const handleCustomerNameChange = (value) => {
    if (!value) {
      setCustomerSuggestions([]);
      setIsExistingCustomer(false);
      return;
    }
    
    // 直接从localStorage获取订单数据，避免DataService可能的转换
    const rawOrders = JSON.parse(localStorage.getItem('orders') || '[]');
    logger.log('Raw orders from localStorage:', rawOrders);
    
    // 从历史订单中查找匹配的客户名称
    const orders = DataService.orders.getAll();
    const customerMap = new Map();
    
    // 检查是否有订单数据
    if (orders.length === 0) {
      // 如果没有订单，返回空建议
      setCustomerSuggestions([]);
      return;
    }
    
    // 调试：输出所有订单的字段名
    logger.log('All orders from DataService:', orders);
    if (orders.length > 0) {
      logger.log('First order keys:', Object.keys(orders[0]));
      logger.log('First order:', JSON.stringify(orders[0], null, 2));
    }
    
    // 遍历订单，收集所有匹配的客户信息
    orders.forEach(order => {
      if (order.customerName && order.customerName.toLowerCase().includes(value.toLowerCase())) {
        // 检查订单的所有可能日期字段
        let orderDate = '未知日期';
        
        // 尝试不同的日期字段名
        if (order.orderDate) {
          orderDate = order.orderDate;
        } else if (order.date) {
          orderDate = order.date;
        } else if (order.createdAt) {
          // 如果有createdAt字段，使用它
          const createdAtDate = new Date(order.createdAt);
          orderDate = createdAtDate.toISOString().split('T')[0]; // 格式化为YYYY-MM-DD
        } else if (order.updatedAt) {
          // 如果有updatedAt字段，使用它
          const updatedAtDate = new Date(order.updatedAt);
          orderDate = updatedAtDate.toISOString().split('T')[0]; // 格式化为YYYY-MM-DD
        }
        
        // 输出订单的所有字段，帮助调试
        logger.log('Order fields:', Object.keys(order));
        logger.log('Order customer:', order.customerName);
        logger.log('Order orderDate:', order.orderDate);
        logger.log('Order date:', order.date);
        logger.log('Order createdAt:', order.createdAt);
        logger.log('Order updatedAt:', order.updatedAt);
        logger.log('Selected date:', orderDate);
        
        // 使用客户名称作为key，存储最近的订单日期
        if (!customerMap.has(order.customerName) || 
            (orderDate !== '未知日期' && customerMap.get(order.customerName).orderDate !== '未知日期' && 
             new Date(orderDate) > new Date(customerMap.get(order.customerName).orderDate))) {
          customerMap.set(order.customerName, {
            name: order.customerName,
            orderDate: orderDate
          });
        } else if (!customerMap.has(order.customerName)) {
          // 如果是新客户，即使日期未知也要添加
          customerMap.set(order.customerName, {
            name: order.customerName,
            orderDate: orderDate
          });
        }
      }
    });
    
    // 转换为AutoComplete组件需要的格式
    const suggestions = Array.from(customerMap.values()).map(customer => ({
      value: customer.name,
      label: (
        <div>
          <div>{customer.name}</div>
          <div style={{ fontSize: '12px', color: '#888' }}>最近下单日期: {customer.orderDate || '无记录'}</div>
        </div>
      )
    }));
    
    setCustomerSuggestions(suggestions);
    
    // 当客户名称变化但未选择下拉选项时，标记为新客户
    // 这里先重置，因为只有在选择下拉选项时才会标记为现有客户
    setIsExistingCustomer(false);
    
    // 更新表单值并同步到解析预览
    updateFormValues({ customerName: value });
  };
  
  // 更新表单值并同步到解析预览
  const updateFormValues = (newValues) => {
    setFormValues(prev => {
      const updatedValues = { ...prev, ...newValues };
      
      // 如果有解析预览，同步更新
      if (parsePreview) {
        const updatedPreview = { ...parsePreview };
        
        // 同步客户名称
        if (newValues.customerName !== undefined) {
          updatedPreview.customerName = newValues.customerName;
        }
        
        // 同步电话号码
        if (newValues.phoneNumber !== undefined) {
          updatedPreview.phoneNumber = newValues.phoneNumber;
        }
        
        // 同步包装规格
        if (newValues.packageSize !== undefined) {
          updatedPreview.packageSize = newValues.packageSize;
        }
        
        // 更新解析预览
        setParsePreview(updatedPreview);
      }
      
      return updatedValues;
    });
  };
  
  // 插件系统相关功能
  const initPlugins = () => {
    // 初始化默认插件
    const defaultPlugins = [
      {
        id: 'default',
        name: '默认解析器',
        preprocess: (text) => {
          // 默认预处理逻辑
          return text;
        },
        postprocess: (result) => {
          // 默认后处理逻辑
          return result;
        }
      }
    ];
    
    setPlugins(defaultPlugins);
  };
  
  // 添加插件
  const addPlugin = (plugin) => {
    setPlugins(prev => [...prev, plugin]);
  };
  
  // 移除插件
  const removePlugin = (pluginId) => {
    setPlugins(prev => prev.filter(plugin => plugin.id !== pluginId));
  };
  
  // 初始化插件系统
  useEffect(() => {
    initPlugins();
  }, []);

  // 加载定制标签
  useEffect(() => {
    const tags = JSON.parse(localStorage.getItem('customOrderTags') || '{"tags":[]}');
    if (tags.tags.length === 0) {
      // 首次使用，初始化默认标签
      const defaultTags = {
        tags: ["少糖", "无糖", "减半糖", "不要奥利奥", "不要坚果", "加倍草莓"],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      localStorage.setItem('customOrderTags', JSON.stringify(defaultTags));
      setCustomTags(defaultTags.tags);
    } else {
      setCustomTags(tags.tags);
    }
  }, []);

  const calculateOrder = useCallback(() => {
    const packageSize = parseInt(form.getFieldValue('packageSize')) || 0;
    const actualPrice = parseFloat(form.getFieldValue('actualPrice')) || 0;
    const shippingType = form.getFieldValue('shippingType') || 'default';
    
    // 自动计算包装数量：12.5克 = 1个独立包装
    const independentPackagingCount = Math.ceil(packageSize / 12.5);
    
    // 始终使用外包装和纸皮箱作为包装类型
    let outerPackagingType = '外包装';
    let cartonPackagingType = '纸皮箱';
    
    // 根据包装重量自动计算外包装数量和纸皮箱数量
    let outerPackagingCount = 1;
    let cartonCount = 1;
    
    if (packageSize > 301) {
      outerPackagingCount = 2;
    }
    
    // 只在用户没有手动编辑过包装数量时才自动设置
    if (!hasManuallyEditedPackaging) {
      form.setFieldsValue({
        independentPackagingCount,
        outerPackagingCount,
        cartonCount,
        outerPackagingType,
        cartonPackagingType
      });
    } else {
      // 用户手动编辑过，只设置包装类型
      form.setFieldsValue({
        outerPackagingType,
        cartonPackagingType
      });
    }

    if (selectedTastes.length === 0 || packageSize === 0) {
      setCalculation({ totalWeight: 0, totalCost: 0, profit: 0, profitRate: 0 });
      return;
    }

    // 计算总重量和原材料成本
    let totalWeight = 0;
    let materialCost = 0;

    // 检查是否包含中奖口味
    const hasWinningTaste = selectedTastes.some(tasteId => {
      const taste = tastes.find(t => t.id === tasteId);
      return taste && taste.name === '中奖';
    });

    if (hasWinningTaste) {
      // 如果包含中奖口味，按照全家福的成本计算
      // 获取所有非中奖口味
      const nonWinningTastes = tastes.filter(taste => taste.name !== '中奖');
      if (nonWinningTastes.length > 0) {
        // 计算全家福的平均成本
        const totalPackageWeight = packageSize;
        totalWeight = totalPackageWeight;
        const weightPerTaste = totalPackageWeight / nonWinningTastes.length;
        nonWinningTastes.forEach(taste => {
          const unitPrice = taste.unitPrice || taste.cost || 0;
          materialCost += weightPerTaste * unitPrice;
        });
      }
    } else if (useCustomWeights) {
      // 使用自定义重量
      totalWeight = selectedTastes.reduce((sum, tasteId) => sum + (tasteWeights[tasteId] || 0), 0);
      selectedTastes.forEach(tasteId => {
        const taste = tastes.find(t => t.id === tasteId);
        if (taste) {
          const weight = tasteWeights[tasteId] || 0;
          const unitPrice = taste.unitPrice || taste.cost || 0;
          materialCost += weight * unitPrice;
        }
      });
    } else {
      // 平均分配重量
      const totalPackageWeight = packageSize;
      totalWeight = totalPackageWeight;
      selectedTastes.forEach(tasteId => {
        const taste = tastes.find(t => t.id === tasteId);
        if (taste) {
          const weightPerTaste = totalPackageWeight / selectedTastes.length;
          const unitPrice = taste.unitPrice || taste.cost || 0;
          materialCost += weightPerTaste * unitPrice;
        }
      });
    }

    // 计算包装成本
    const packagingCost = calculatePackagingCost(independentPackagingCount, outerPackagingCount, cartonCount);

    // 计算运费
    let shippingCostTotal = 0;
    if (shippingType === 'default') {
      shippingCostTotal = shippingCost;
    } else if (shippingType === 'remote') {
      shippingCostTotal = remoteShippingCost;
    }

    // 计算总成本
    const totalCost = materialCost + packagingCost + shippingCostTotal;

    // 计算利润
    let profit = 0;
    let profitRate = 0;
    if (actualPrice > 0) {
      profit = actualPrice - totalCost;
      profitRate = (profit / actualPrice * 100);
    }

    setCalculation({
      totalWeight,
      totalCost,
      profit,
      profitRate
    });
  }, [form, selectedTastes, tastes, shippingCost, remoteShippingCost, useCustomWeights, tasteWeights, calculatePackagingCost, hasManuallyEditedPackaging]);

  useEffect(() => {
    // 加载包装相关设置
    const packagingSettings = DataService.settings.get('packaging') || {};
    const outerBoxCapacity = packagingSettings.outerBoxCapacity || 6;
    const cartonCapacity = packagingSettings.cartonCapacity || 10;

    setOuterBoxCapacity(outerBoxCapacity);
    setCartonCapacity(cartonCapacity);
  }, []);



  useEffect(() => {
    calculateOrder();
  }, [calculateOrder]);

  const handleFamilyBoxSelect = () => {
    // 选择所有口味，但排除中奖口味
    const allTasteIds = tastes
      .filter(taste => taste.name !== '中奖')
      .map(taste => taste.id);
    setSelectedTastes(allTasteIds);
    setUseCustomWeights(false);
    form.setFieldsValue({ isFamilyBox: true });
  };

  const handleNormalSelect = () => {
    setSelectedTastes([]);
    setTasteWeights({});
    setUseCustomWeights(false);
    setTasteCustomizations({}); // 清空定制信息
    form.setFieldsValue({ isFamilyBox: false });
  };





  // 处理输入变化，实时解析预览
  const handleInputChange = async (e) => {
    const inputValue = e.target.value;
    logger.log('输入变化触发:', inputValue);
    const trimmedValue = inputValue.trim();
    logger.log('输入变化(trimmed):', trimmedValue);
    if (!trimmedValue) {
      logger.log('输入为空，清空预览');
      setParsePreview(null);
      return;
    }
    
    // 实时解析预览
    try {
      logger.log('开始解析输入:', trimmedValue);
      const parsedData = await parseCustomerInfo(trimmedValue);
      logger.log('解析结果:', parsedData);
      logger.log('解析结果success:', parsedData.success);
      logger.log('解析结果customerName:', parsedData.customerName);
      logger.log('解析结果packageSize:', parsedData.packageSize);
      logger.log('解析结果selectedTastes:', parsedData.selectedTastes);
      setParsePreview(parsedData);
      logger.log('设置预览结果完成');
    } catch (error) {
      console.error('实时解析失败:', error);
      setParsePreview(null);
    }
  };

  // 专用于文本处理的函数
  const handleTextPaste = async (text) => {
    const parsedData = await parseCustomerInfo(text);
    logger.log('解析结果:', parsedData);
    
    // 设置解析预览状态，确保预览区域显示解析结果
    setParsePreview(parsedData);
    logger.log('设置预览结果完成');
    
    // 自动填写表单
    // 即使部分信息缺失，也尝试填充可用的信息
    if (parsedData.customerName && parsedData.customerName.trim()) {
      logger.log('填充客户姓名:', parsedData.customerName);
      form.setFieldsValue({ customerName: parsedData.customerName.trim() });
    }
    
    if (parsedData.phoneNumber) {
      logger.log('填充电话号码:', parsedData.phoneNumber);
      form.setFieldsValue({ phoneNumber: parsedData.phoneNumber });
    }
    
    if (parsedData.packageSize > 0) {
      logger.log('填充包装规格:', parsedData.packageSize);
      form.setFieldsValue({ packageSize: parsedData.packageSize });
    }
    
    // 即使只识别出部分口味，也进行填充
    if (parsedData.selectedTastes && parsedData.selectedTastes.length > 0) {
      logger.log('填充口味数量:', parsedData.selectedTastes.length);
      setSelectedTastes(parsedData.selectedTastes);
      // 更新口味重量
      if (parsedData.tasteWeights) {
        logger.log('填充口味重量:', parsedData.tasteWeights);
        setTasteWeights(parsedData.tasteWeights);
      }
    }
    
    // 提供详细的实时反馈
    if (parsedData.success) {
      let successMessage = '文本订单解析成功！';
      if (parsedData.parsingDetails.nameExtraction) successMessage += ' 姓名已提取';
      if (parsedData.parsingDetails.weightExtraction) successMessage += ' 重量已提取';
      if (parsedData.parsingDetails.tasteExtraction) successMessage += ' 口味已提取';
      message.success(successMessage);
    } else {
      let infoMessage = '解析结果可能不完整';
      if (!parsedData.parsingDetails.nameExtraction) infoMessage += '，未提取到姓名';
      if (!parsedData.parsingDetails.weightExtraction) infoMessage += '，未提取到重量';
      if (!parsedData.parsingDetails.tasteExtraction) infoMessage += '，未提取到口味';
      infoMessage += '，请检查并手动补充';
      message.info(infoMessage);
    }
  };

  // 处理粘贴事件
  const handlePaste = (e) => {
    const clipboardText = e.clipboardData.getData('text');
    if (!clipboardText) return;
    
    e.preventDefault();
    handleTextPaste(clipboardText); // 专用于文本处理
  };

  // 常见OCR错误纠正词典
  const correctCommonErrors = (text) => {
    const corrections = {
      // 基础错误纠正
      '紫套': '紫薯',
      '酸郊': '酸奶',
      '生挪': '生椰',
      '生帮': '生椰',
      '每苔': '海苔',
      '奶糕': '奶糕',
      '35SOG': '350G',
      '25SOG': '250G',
      '10SOG': '100G',
      '海苔咸黄': '海苔咸蛋黄',
      '咸黄': '咸蛋黄',
      '厚乳草': '厚乳草莓',
      '芒果生': '芒果生椰',
      '香芋紫': '香芋紫薯',
      '奥利奥草': '奥利奥草莓',
      '抹茶奥': '抹茶奥利奥',
      '五十铃抹': '五十铃抹茶',
      '海苔咸': '海苔咸蛋黄',
      '蛋黄肉': '蛋黄肉松',
      '共250': '共250G',
      '共350': '共350G',
      '共100': '共100G',
      '#350G': '350G',
      '#250G': '250G',
      '#100G': '100G',
      '资资': '贺贺' // 临时默认值，后续会根据上下文智能推断
    };
    
    let correctedText = text;
    
    // 应用基础错误纠正
    Object.keys(corrections).forEach(error => {
      correctedText = correctedText.replace(new RegExp(error, 'g'), corrections[error]);
    });
    
    // 上下文智能推断
    correctedText = contextAwareCorrection(correctedText);
    
    return correctedText;
  };

  // 上下文感知纠正
  const contextAwareCorrection = (text) => {
    let correctedText = text;
    
    // 处理"资资"的上下文推断
    if (correctedText.includes('资资')) {
      // 检查是否在手机号附近
      const phonePattern = /资资\s*[\d]{11}/;
      if (phonePattern.test(correctedText)) {
        // 如果在手机号前，可能是姓名"贺贺"
        correctedText = correctedText.replace('资资', '贺贺');
        logger.log('上下文推断: 资资 → 贺贺 (手机号附近)');
      } else {
        // 其他情况，保持默认处理
        logger.log('上下文推断: 资资保持不变');
      }
    }
    
    // 处理"#350G"等格式
    correctedText = correctedText.replace(/#(\d+G)/g, '$1');
    
    // 处理重量格式
    correctedText = correctedText.replace(/(\d+)G\s*$/g, '共$1G');
    
    return correctedText;
  };

  // 计算编辑距离（Levenshtein距离）
  const calculateEditDistance = (str1, str2) => {
    const matrix = [];
    
    // 初始化第一行和第一列
    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }
    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }
    
    // 填充矩阵
    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1, // 替换
            matrix[i][j - 1] + 1,     // 插入
            matrix[i - 1][j] + 1      // 删除
          );
        }
      }
    }
    
    return matrix[str2.length][str1.length];
  };

  // 从学习数据中获取最佳匹配
  const getBestMatchFromLearning = async (tasteName) => {
    try {
      const corrections = await getAllCorrections();
      let bestMatch = null;
      let minDistance = Infinity;
      
      corrections.forEach(correction => {
        if (correction.original && correction.corrected) {
          const distance = calculateEditDistance(tasteName, correction.original);
          if (distance < minDistance && distance <= 2) { // 编辑距离小于等于2视为相似
            minDistance = distance;
            bestMatch = correction.corrected;
          }
        }
      });
      
      return bestMatch;
    } catch (error) {
      console.error('从学习数据获取匹配失败:', error);
      return null;
    }
  };

  // 增强口味匹配
  const enhancedTasteMatching = (tasteName) => {
    const tasteMap = {
      // 常见错误映射
      '紫套酸奶': '紫薯酸奶',
      '香芋紫套': '香芋紫薯',
      '生挪拿铁': '生椰拿铁',
      '生帮拿铁': '生椰拿铁',
      '每苔咸蛋黄': '海苔咸蛋黄',
      '厚乳草': '厚乳草莓',
      '芒果生': '芒果生椰',
      '香芋紫': '香芋紫薯',
      '奥利奥草': '奥利奥草莓',
      '抹茶奥': '抹茶奥利奥',
      '五十铃抹': '五十铃抹茶',
      '海苔咸': '海苔咸蛋黄',
      '蛋黄肉': '蛋黄肉松',
      '生帮': '生椰',
      '每苔': '海苔',
      '资资': '贺贺',
      '五十铃抹茶奥利奥草莓': '五十铃抹茶奥利奥草莓',
      '奥利奥草莓': '奥利奥草莓',
      // 新增用户提供的口味
      '纯奥利奥奶糕': '纯奥利奥奶糕',
      '芒果生椰厚乳': '芒果生椰厚乳',
      '海苔咸蛋黄肉松': '海苔咸蛋黄肉松',
      '五十铃抹茶双响炮': '五十铃抹茶双响炮',
      '生椰拿铁': '生椰拿铁',
      '4倍巧克力布朗尼': '4倍巧克力布朗尼'
    };
    
    // 1. 首先检查精确匹配
    if (tasteMap[tasteName]) {
      return tasteMap[tasteName];
    }
    
    // 2. 检查子串匹配
    for (const [key, value] of Object.entries(tasteMap)) {
      if (key.includes(tasteName) || tasteName.includes(key)) {
        return value;
      }
    }
    
    // 3. 基于编辑距离的模糊匹配
    let bestMatch = null;
    let minDistance = Infinity;
    
    for (const [key, value] of Object.entries(tasteMap)) {
      const distance = calculateEditDistance(tasteName, key);
      if (distance < minDistance && distance <= 2) { // 编辑距离小于等于2视为相似
        minDistance = distance;
        bestMatch = value;
      }
    }
    
    if (bestMatch) {
      logger.log(`模糊匹配: ${tasteName} → ${bestMatch} (编辑距离: ${minDistance})`);
      return bestMatch;
    }
    
    // 4. 基于现有口味的模糊匹配
    for (const taste of tastes) {
      const distance = calculateEditDistance(tasteName, taste.name);
      if (distance < minDistance && distance <= 2) {
        minDistance = distance;
        bestMatch = taste.name;
      }
    }
    
    if (bestMatch) {
      logger.log(`基于现有口味的模糊匹配: ${tasteName} → ${bestMatch} (编辑距离: ${minDistance})`);
      return bestMatch;
    }
    
    // 5. 尝试从学习数据中获取匹配（异步，这里使用同步方式处理）
    // 注意：由于是同步函数，这里无法直接使用await，后续可以考虑重构为异步
    
    return tasteName;
  };

  // IndexedDB本地存储系统
  const initIndexedDB = () => {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('OCRLearningDB', 1);
      
      request.onerror = () => {
        console.error('IndexedDB初始化失败');
        reject('IndexedDB初始化失败');
      };
      
      request.onsuccess = () => {
        logger.log('IndexedDB初始化成功');
        resolve(request.result);
      };
      
      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        
        // 创建修正记录表
        if (!db.objectStoreNames.contains('corrections')) {
          const correctionStore = db.createObjectStore('corrections', { keyPath: 'id', autoIncrement: true });
          correctionStore.createIndex('original', 'original', { unique: false });
          correctionStore.createIndex('corrected', 'corrected', { unique: false });
          correctionStore.createIndex('timestamp', 'timestamp', { unique: false });
        }
        
        // 创建学习效果表
        if (!db.objectStoreNames.contains('learningStats')) {
          const statsStore = db.createObjectStore('learningStats', { keyPath: 'id', autoIncrement: true });
          statsStore.createIndex('date', 'date', { unique: false });
        }
      };
    });
  };

  // 保存用户修正记录
  const saveCorrection = async (original, corrected, context = '') => {
    try {
      const db = await initIndexedDB();
      return new Promise((resolve, reject) => {
        const transaction = db.transaction('corrections', 'readwrite');
        const store = transaction.objectStore('corrections');
        
        const correction = {
          original,
          corrected,
          context,
          timestamp: new Date().toISOString()
        };
        
        const request = store.add(correction);
        
        request.onsuccess = () => {
          logger.log('修正记录保存成功:', correction);
          resolve(correction);
        };
        
        request.onerror = () => {
          console.error('修正记录保存失败');
          reject('修正记录保存失败');
        };
      });
    } catch (error) {
      console.error('保存修正记录失败:', error);
      return null;
    }
  };

  // 获取所有修正记录
  const getAllCorrections = async () => {
    try {
      const db = await initIndexedDB();
      return new Promise((resolve, reject) => {
        const transaction = db.transaction('corrections', 'readonly');
        const store = transaction.objectStore('corrections');
        const request = store.getAll();
        
        request.onsuccess = () => {
          logger.log('获取修正记录成功:', request.result.length);
          resolve(request.result);
        };
        
        request.onerror = () => {
          console.error('获取修正记录失败');
          reject('获取修正记录失败');
        };
      });
    } catch (error) {
      console.error('获取修正记录失败:', error);
      return [];
    }
  };

  // 清除所有修正记录
  const clearCorrections = async () => {
    try {
      const db = await initIndexedDB();
      return new Promise((resolve, reject) => {
        const transaction = db.transaction('corrections', 'readwrite');
        const store = transaction.objectStore('corrections');
        const request = store.clear();
        
        request.onsuccess = () => {
          logger.log('修正记录清除成功');
          resolve(true);
        };
        
        request.onerror = () => {
          console.error('修正记录清除失败');
          reject(false);
        };
      });
    } catch (error) {
      console.error('清除修正记录失败:', error);
      return false;
    }
  };

  // 保存学习效果统计
  const saveLearningStats = async (stats) => {
    try {
      const db = await initIndexedDB();
      return new Promise((resolve, reject) => {
        const transaction = db.transaction('learningStats', 'readwrite');
        const store = transaction.objectStore('learningStats');
        
        const statData = {
          date: new Date().toISOString().split('T')[0],
          ...stats,
          timestamp: new Date().toISOString()
        };
        
        const request = store.add(statData);
        
        request.onsuccess = () => {
          logger.log('学习效果统计保存成功:', statData);
          resolve(statData);
        };
        
        request.onerror = () => {
          console.error('学习效果统计保存失败');
          reject('学习效果统计保存失败');
        };
      });
    } catch (error) {
      console.error('保存学习效果统计失败:', error);
      return null;
    }
  };

  // 获取学习效果统计
  const getLearningStats = async (days = 7) => {
    try {
      const db = await initIndexedDB();
      return new Promise((resolve, reject) => {
        const transaction = db.transaction('learningStats', 'readonly');
        const store = transaction.objectStore('learningStats');
        const request = store.getAll();
        
        request.onsuccess = () => {
          const stats = request.result;
          const recentStats = stats.filter(stat => {
            const statDate = new Date(stat.date);
            const today = new Date();
            const diffTime = Math.abs(today - statDate);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            return diffDays <= days;
          });
          logger.log('获取学习效果统计成功:', recentStats.length);
          resolve(recentStats);
        };
        
        request.onerror = () => {
          console.error('获取学习效果统计失败');
          reject('获取学习效果统计失败');
        };
      });
    } catch (error) {
      console.error('获取学习效果统计失败:', error);
      return [];
    }
  };

  // 从学习数据中获取最佳匹配（增强版）
  const getBestMatchFromLearningEnhanced = async (inputText, context = {}) => {
    try {
      const corrections = await getAllCorrections();
      let bestMatch = null;
      let highestScore = 0;
      
      corrections.forEach(correction => {
        if (correction.original && correction.corrected) {
          // 计算匹配分数
          let score = 0;
          
          // 1. 完全匹配
          if (inputText === correction.original) {
            score = 100;
          }
          // 2. 子串匹配
          else if (inputText.includes(correction.original) || correction.original.includes(inputText)) {
            score = 80;
          }
          // 3. 编辑距离匹配
          else {
            const distance = calculateEditDistance(inputText, correction.original);
            const maxLength = Math.max(inputText.length, correction.original.length);
            const similarity = (maxLength - distance) / maxLength;
            score = similarity * 70; // 编辑距离匹配最高70分
          }
          
          // 4. 上下文匹配加分
          if (context.taste && correction.context.includes(context.taste)) {
            score += 10;
          }
          if (context.weight && correction.context.includes(context.weight)) {
            score += 10;
          }
          
          // 5. 时间因素（最近的修正权重更高）
          const correctionTime = new Date(correction.timestamp);
          const now = new Date();
          const daysDiff = Math.floor((now - correctionTime) / (1000 * 60 * 60 * 24));
          if (daysDiff <= 7) {
            score += (7 - daysDiff) * 2; // 最近7天的修正最高加14分
          }
          
          if (score > highestScore && score >= 50) { // 分数大于等于50视为有效匹配
            highestScore = score;
            bestMatch = correction.corrected;
          }
        }
      });
      
      if (bestMatch) {
        logger.log(`从学习数据中获取匹配: ${inputText} → ${bestMatch} (分数: ${highestScore})`);
      }
      
      return bestMatch;
    } catch (error) {
      console.error('从学习数据获取匹配失败:', error);
      return null;
    }
  };

  // 批量保存用户修正
  const saveBatchCorrections = async (corrections) => {
    try {
      const db = await initIndexedDB();
      return new Promise((resolve, reject) => {
        const transaction = db.transaction('corrections', 'readwrite');
        const store = transaction.objectStore('corrections');
        let successCount = 0;
        
        corrections.forEach(correction => {
          if (correction.original && correction.corrected) {
            const correctionData = {
              original: correction.original,
              corrected: correction.corrected,
              context: correction.context || '',
              timestamp: new Date().toISOString()
            };
            
            const request = store.add(correctionData);
            request.onsuccess = () => {
              successCount++;
              if (successCount === corrections.length) {
                logger.log(`批量修正记录保存成功: ${successCount}条`);
                resolve(successCount);
              }
            };
            request.onerror = () => {
              console.error('批量修正记录保存失败');
              reject('批量修正记录保存失败');
            };
          }
        });
        
        if (corrections.length === 0) {
          resolve(0);
        }
      });
    } catch (error) {
      console.error('批量保存用户修正失败:', error);
      return 0;
    }
  };

  // 文本预处理函数
  const preprocessText = (text) => {
    let processedText = text.replace(/\s+/g, ' ').trim();
    processedText = correctCommonErrors(processedText);
    logger.log('预处理后的文本:', processedText);
    return processedText;
  };

  // 提取姓名函数（优化版）
  const extractCustomerName = (text) => {
    logger.log('开始提取姓名:', text);
    let nameMatch;
    let customerName = '';
    let extractionMethod = '';
    
    // 方法1: 查找带标签的姓名
    nameMatch = text.match(/(收件人|姓名|顾客|客户|收货人)[:：]\s*([^\s,，]+)/);
    logger.log('方法1 - 带标签的姓名匹配:', nameMatch);
    if (nameMatch) {
      customerName = nameMatch[2].trim();
      // 移除称呼（张先生、李女士等）
      customerName = removeHonorifics(customerName);
      extractionMethod = 'labeled';
      logger.log('通过标签提取姓名:', customerName);
      return { customerName, success: true, method: extractionMethod };
    }
    
    // 方法2: 查找手机号前后的姓名
    // 先尝试地址后手机号前提取姓名（支持多种分隔符）
    nameMatch = text.match(/[^\d\s,，.。]+[\s,，.。]+([^\d\s,，.。]+)[\s,，.。]+[\d]{11}/);
    logger.log('方法2 - 地址后手机号前提取姓名匹配:', nameMatch);
    if (nameMatch && nameMatch[1]) {
      customerName = nameMatch[1].trim();
      customerName = removeHonorifics(customerName);
      extractionMethod = 'phone_before';
      logger.log('通过地址后手机号前提取姓名:', customerName);
      return { customerName, success: true, method: extractionMethod };
    }
    
    // 再尝试简单的手机号前姓名（支持多种分隔符）
    nameMatch = text.match(/([^\d\s,，.。]+)[\s,，.。]+[\d]{11}/);
    logger.log('方法2 - 简单手机号前提取姓名匹配:', nameMatch);
    if (nameMatch && nameMatch[1]) {
      customerName = nameMatch[1].trim();
      customerName = removeHonorifics(customerName);
      extractionMethod = 'phone_simple';
      logger.log('通过简单手机号前提取姓名:', customerName);
      return { customerName, success: true, method: extractionMethod };
    }
    
    // 再尝试手机号之后的姓名（支持多种分隔符）
    nameMatch = text.match(/[\d]{11}[\s,，.。]+([^\s,，.。]+)(?:[\s,，.。]+|$)/);
    logger.log('方法2 - 手机号后提取姓名匹配:', nameMatch);
    if (nameMatch && nameMatch[1]) {
      customerName = nameMatch[1].trim();
      customerName = removeHonorifics(customerName);
      extractionMethod = 'phone_after';
      logger.log('通过手机号后提取姓名:', customerName);
      return { customerName, success: true, method: extractionMethod };
    }
    
    // 方法3: 查找开头的姓名（不跟随手机号的情况）
    nameMatch = text.match(/^([^\d\s,，.。]+)(?:[\s,，.。]+|$)/);
    logger.log('方法3 - 开头提取姓名匹配:', nameMatch);
    if (nameMatch && nameMatch[1]) {
      // 验证是否为合理的姓名（长度通常在2-4个字符，英文姓名可更长）
      const potentialName = nameMatch[1].trim();
      logger.log('潜在姓名:', potentialName, '长度:', potentialName.length);
      if (isValidName(potentialName)) {
        customerName = removeHonorifics(potentialName);
        extractionMethod = 'start';
        logger.log('通过开头提取姓名:', customerName);
        return { customerName, success: true, method: extractionMethod };
      }
    }
    
    // 方法4: 专门处理用户提供的格式 - "地址.手机号.姓名"
    nameMatch = text.match(/[\d]{11}[.。]+([^\s,，.。]+)$/);
    logger.log('方法4 - 用户格式提取姓名匹配:', nameMatch);
    if (nameMatch && nameMatch[1]) {
      customerName = nameMatch[1].trim();
      customerName = removeHonorifics(customerName);
      extractionMethod = 'user_format';
      logger.log('通过用户格式提取姓名:', customerName);
      return { customerName, success: true, method: extractionMethod };
    }
    
    // 方法5: 英文姓名提取
    nameMatch = text.match(/([A-Z][a-z]+\s+[A-Z][a-z]+)/);
    logger.log('方法5 - 英文姓名匹配:', nameMatch);
    if (nameMatch) {
      customerName = nameMatch[1].trim();
      extractionMethod = 'english';
      logger.log('通过英文姓名提取:', customerName);
      return { customerName, success: true, method: extractionMethod };
    }
    
    logger.log('未提取到姓名');
    return { customerName: '', success: false, method: '' };
  };
  
  // 移除姓名中的称呼（张先生、李女士等）
  const removeHonorifics = (name) => {
    const honorifics = ['先生', '女士', '小姐', '夫人', '师傅', '老师', '总', '经理'];
    let cleanedName = name;
    honorifics.forEach(honorific => {
      if (cleanedName.endsWith(honorific)) {
        cleanedName = cleanedName.substring(0, cleanedName.length - honorific.length);
      }
    });
    return cleanedName;
  };
  
  // 验证是否为合理的姓名
  const isValidName = (name) => {
    // 中文姓名：2-4个汉字
    if (/^[\u4e00-\u9fa5]{2,4}$/.test(name)) {
      return true;
    }
    // 英文姓名：至少两个单词，每个单词首字母大写
    if (/^[A-Z][a-z]+\s+[A-Z][a-z]+(\s+[A-Z][a-z]+)?$/.test(name)) {
      return true;
    }
    // 中英文混合姓名
    if (name.length >= 2 && name.length <= 20) {
      return true;
    }
    return false;
  };

  // 处理特殊情况函数
  const handleSpecialCases = (text) => {
    // 处理特殊情况：全口味
    if (text.includes('全口味') || text.includes('全部口味') || text.includes('所有口味')) {
      // 选择所有口味（排除中奖口味）
      const allTasteIds = tastes
        .filter(taste => taste.name !== '中奖')
        .map(taste => taste.id);
      logger.log('识别为全口味，选择所有口味');
      
      // 提取重量
      const weightMatch = text.match(/(\d+)\s*[Gg克斤两]/);
      const packageSize = weightMatch ? parseInt(weightMatch[1]) : 0;
      logger.log('提取重量:', packageSize);
      
      return {
        selectedTastes: allTasteIds,
        packageSize,
        success: true,
        type: 'all'
      };
    }
    
    // 处理特殊情况：全家福
    if (text.includes('全家福')) {
      // 选择所有口味（排除中奖口味）
      const allTasteIds = tastes
        .filter(taste => taste.name !== '中奖')
        .map(taste => taste.id);
      logger.log('识别为全家福，选择所有口味');
      
      // 提取重量
      const weightMatch = text.match(/(\d+)\s*[Gg克斤两]/);
      const packageSize = weightMatch ? parseInt(weightMatch[1]) : 0;
      logger.log('提取重量:', packageSize);
      
      return {
        selectedTastes: allTasteIds,
        packageSize,
        success: true,
        type: 'family'
      };
    }
    
    // 处理特殊情况：随机口味（即中奖口味）
    if (text.includes('随机') || text.includes('任意') || text.includes('随便')) {
      const winningTaste = tastes.find(taste => taste.name === '中奖');
      const selectedTastes = winningTaste ? [winningTaste.id] : [];
      logger.log('识别为随机口味，选择中奖口味');
      
      // 提取重量
      const weightMatch = text.match(/(\d+)\s*[Gg克斤两]/);
      const packageSize = weightMatch ? parseInt(weightMatch[1]) : 0;
      logger.log('提取重量:', packageSize);
      
      return {
        selectedTastes,
        packageSize,
        success: true,
        type: 'random'
      };
    }
    
    return { success: false };
  };

  // 提取口味和重量函数
  const extractTasteAndWeight = (text) => {
    let selectedTastes = [];
    let tasteWeights = {};
    let packageSize = 0;
    let tasteExtraction = false;
    let weightExtraction = false;
    
    // 1. 先提取总重量（如"共500G"）
    const totalWeightMatch = text.match(/共\s*(\d+)\s*[Gg克]/);
    if (totalWeightMatch) {
      packageSize = parseInt(totalWeightMatch[1]);
      weightExtraction = true;
      logger.log('提取总重量:', packageSize);
    } else {
      // 2. 如果没有总重量，提取所有重量的总和
      const allWeightMatches = text.match(/(\d+)\s*[Gg克]/g);
      let totalWeight = 0;
      if (allWeightMatches) {
        totalWeight = allWeightMatches.reduce((sum, match) => {
          const weight = parseInt(match);
          return sum + (isNaN(weight) ? 0 : weight);
        }, 0);
        packageSize = totalWeight;
        weightExtraction = true;
        logger.log('计算总重量（所有匹配）:', packageSize);
      }
    }
    
    // 3. 提取单一口味重量（括号外的），但排除总重量部分
    // 使用更精确的正则表达式，确保能匹配完整的口味名称（支持中英文混合）
    logger.log('开始匹配口味重量，输入文本:', text);
    const tasteWeightMatches = text.matchAll(/([\u4e00-\u9fa5a-zA-Z0-9\s]+?)\s*(\d+)\s*[Gg克]/g);
    const matchesArray = Array.from(tasteWeightMatches);
    logger.log('匹配结果:', matchesArray);
    
    for (const match of matchesArray) {
      let tasteName = match[1].trim();
      // 跳过包含"共"的部分，因为这是总重量
      if (tasteName.includes('共')) {
        logger.log('跳过总重量部分:', tasteName);
        continue;
      }
      
      // 应用增强口味匹配
      tasteName = enhancedTasteMatching(tasteName);
      const weight = parseInt(match[2]);
      logger.log('提取口味重量:', tasteName, weight);
      
      // 查找匹配的口味
      const matchingTaste = findMatchingTaste(tasteName);
      if (matchingTaste) {
        if (!selectedTastes.includes(matchingTaste.id)) {
          selectedTastes.push(matchingTaste.id);
          tasteExtraction = true;
        }
        tasteWeights[matchingTaste.id] = weight;
        logger.log('匹配到口味:', matchingTaste.name);
      } else {
        logger.log('未匹配到口味:', tasteName);
      }
    }
    
    logger.log('最终提取的口味:', selectedTastes);
    logger.log('最终提取的重量:', packageSize);
    
    return {
      selectedTastes,
      packageSize,
      tasteWeights,
      tasteExtraction,
      weightExtraction
    };
  };

  // 查找匹配的口味函数
  const findMatchingTaste = (tasteName) => {
    // 方法1: 精确匹配
    let matchingTaste = tastes.find(taste => taste.name.toLowerCase() === tasteName.toLowerCase());
    logger.log('方法1 - 精确匹配:', matchingTaste);
    
    // 方法2: 完整包含匹配（优先匹配长名称）
    if (!matchingTaste) {
      // 按口味名称长度排序，优先匹配长名称
      const sortedTastes = [...tastes].sort((a, b) => b.name.length - a.name.length);
      for (const taste of sortedTastes) {
        const tasteNameLower = taste.name.toLowerCase();
        const inputNameLower = tasteName.toLowerCase();
        if (tasteNameLower.includes(inputNameLower) || inputNameLower.includes(tasteNameLower)) {
          matchingTaste = taste;
          logger.log('方法2 - 完整包含匹配:', matchingTaste.name);
          break;
        }
      }
    }
    
    // 方法3: 改进的部分匹配（处理可能的输入错误）
    if (!matchingTaste) {
      matchingTaste = tastes.find(taste => {
        const tasteNameLower = taste.name.toLowerCase();
        const inputNameLower = tasteName.toLowerCase();
        // 检查是否有50%以上的字符匹配
        const commonChars = tasteNameLower.split('').filter(char => 
          inputNameLower.includes(char)
        ).length;
        return commonChars / tasteNameLower.length > 0.5 || 
               commonChars / inputNameLower.length > 0.5;
      });
      logger.log('方法3 - 部分匹配:', matchingTaste);
    }
    
    return matchingTaste;
  };

  // 重量单位标准化函数
  const normalizeWeight = (weightText) => {
    // 处理 "250G"、"250g"、"250克"、"250" 等格式
    const match = weightText.match(/(\d+)\s*([Gg克]?)/);
    if (match) {
      return parseInt(match[1]); // 总是返回数字
    }
    return 0;
  };

  // 分组重量解析函数
  const parseGroupWeights = (text) => {
    // 处理 "(口味A,口味B,口味C 共250G)" 格式，支持不同类型的括号和空格
    const groupMatches = text.matchAll(/[(（]([^)）]+)[)）]/g);
    const groups = [];
    
    for (const groupMatch of groupMatches) {
      const groupContent = groupMatch[1].trim();
      // 提取重量
      const weightMatch = groupContent.match(/共\s*(\d+)\s*[Gg克]/);
      if (weightMatch) {
        const totalWeight = parseInt(weightMatch[1]);
        // 提取口味
        const flavorPart = groupContent.replace(/共\s*\d+\s*[Gg克]/, '').trim();
        const flavors = flavorPart.split(/[,，]/).map(f => f.trim()).filter(f => f);
        groups.push({ flavors, totalWeight, type: 'group' });
      }
    }
    
    return groups.length > 0 ? groups : null;
  };

  // 重量分配函数
  const distributeWeights = (flavors, totalWeight, specialInstructions = []) => {
    const baseWeight = Math.floor(totalWeight / flavors.length);
    const distribution = {};
    
    // 处理"多一点"等特殊要求
    flavors.forEach(flavor => {
      if (specialInstructions.includes(`${flavor}多一点`)) {
        distribution[flavor] = baseWeight + 10;
      } else {
        distribution[flavor] = baseWeight;
      }
    });
    
    return distribution;
  };

  // 特殊备注处理函数
  const processSpecialInstructions = (text, weightDistribution) => {
    if (text.includes('多一点')) {
      // 提取需要加量的口味
      const mentionedFlavor = Object.keys(weightDistribution).find(flavor => 
        text.includes(flavor) && text.includes('多一点')
      );
      if (mentionedFlavor) {
        // 增加该口味的重量，从其他口味平均扣除
        const increaseAmount = 10;
        weightDistribution[mentionedFlavor] += increaseAmount;
        
        // 从其他口味平均扣除
        const otherFlavors = Object.keys(weightDistribution).filter(f => f !== mentionedFlavor);
        const decreasePerFlavor = Math.floor(increaseAmount / otherFlavors.length);
        
        otherFlavors.forEach(flavor => {
          weightDistribution[flavor] = Math.max(1, weightDistribution[flavor] - decreasePerFlavor);
        });
      }
    }
    return weightDistribution;
  };

  // 智能重量分配函数
  const smartWeightDistribution = (explicitWeights, groupWeights, totalHint) => {
    const result = { ...explicitWeights };
    
    // 处理分组重量
    if (groupWeights) {
      const { flavors, totalWeight } = groupWeights;
      const baseWeight = Math.floor(totalWeight / flavors.length);
      
      flavors.forEach(flavor => {
        if (!result[flavor]) {
          result[flavor] = baseWeight;
        }
      });
    }
    
    // 验证总重量
    const calculatedTotal = Object.values(result).reduce((sum, w) => sum + w, 0);
    if (totalHint && calculatedTotal !== totalHint) {
      // 调整重量使总和匹配提示的总重量
      const adjustment = totalHint - calculatedTotal;
      if (adjustment !== 0) {
        const firstFlavor = Object.keys(result)[0];
        if (firstFlavor) {
          result[firstFlavor] += adjustment;
        }
      }
    }
    
    return result;
  };

  // 智能口味识别函数（利用固定口味名称库作为锚点）
  const smartTasteRecognition = (text) => {
    const recognizedTastes = [];
    const tastePositions = [];
    
    logger.log('开始智能口味识别，文本:', text);
    logger.log('系统中可用的口味:', tastes.map(t => t.name));
    
    // 按口味名称长度排序，优先匹配长名称
    const sortedTastes = [...tastes].sort((a, b) => b.name.length - a.name.length);
    
    // 1. 检查是否包含随机口味或中奖口味
    logger.log('检查是否包含随机口味或中奖口味');
    // 增强的随机口味关键词，包括"100G随机"模式
    const randomKeywords = ['100G随机', '随机一种口味', '随机口味', '中奖口味', '随机'];
    const hasRandomTaste = randomKeywords.some(keyword => text.includes(keyword));
    
    if (hasRandomTaste) {
      logger.log('识别到随机口味/中奖口味');
      // 查找系统中的中奖口味
      const winningTaste = sortedTastes.find(taste => 
        taste.name.includes('中奖') || taste.name.includes('随机')
      );
      
      if (winningTaste) {
        logger.log('匹配到中奖口味:', winningTaste.name);
        recognizedTastes.push(winningTaste);
      } else {
        logger.log('系统中未找到中奖口味，使用默认处理');
      }
    }
    
    // 2. 特殊处理：同时处理"奥利奥草莓"和"五十铃抹茶奥利奥草莓"
    logger.log('特殊处理奥利奥草莓相关口味');
    const oreoStrawberry = sortedTastes.find(t => t.name === '奥利奥草莓');
    const matchaOreoStrawberry = sortedTastes.find(t => t.name === '五十铃抹茶奥利奥草莓');
    
    // 优先匹配长名称的"五十铃抹茶奥利奥草莓"
    if (matchaOreoStrawberry && text.includes('五十铃抹茶奥利奥草莓')) {
      logger.log('匹配到五十铃抹茶奥利奥草莓');
      if (!recognizedTastes.some(t => t.id === matchaOreoStrawberry.id)) {
        recognizedTastes.push(matchaOreoStrawberry);
      }
    } 
    // 只在不包含"五十铃抹茶"时才匹配"奥利奥草莓"
    else if (oreoStrawberry && text.includes('奥利奥草莓') && !text.includes('五十铃抹茶')) {
      logger.log('匹配到单独的奥利奥草莓');
      if (!recognizedTastes.some(t => t.id === oreoStrawberry.id)) {
        recognizedTastes.push(oreoStrawberry);
      }
    }
    
    // 3. 特殊处理其他可能的组合口味
    logger.log('特殊处理其他组合口味');
    const combinationTastes = [
      '五十铃抹茶草莓',
      '加浓巧克力草莓',
      '生耶拿铁',
      '海苔咸蛋黄肉松'
    ];
    
    combinationTastes.forEach(tasteName => {
      const taste = sortedTastes.find(t => t.name === tasteName);
      if (taste && text.includes(tasteName)) {
        logger.log('匹配到组合口味:', tasteName);
        if (!recognizedTastes.some(t => t.id === taste.id)) {
          recognizedTastes.push(taste);
        }
      }
    });
    
    // 3. 特殊处理用户提供的口味
    logger.log('特殊处理用户提供的口味');
    const userTastes = [
      '纯奥利奥奶糕',
      '芒果生椰厚乳',
      '海苔咸蛋黄肉松',
      '五十铃抹茶双响炮',
      '生椰拿铁',
      '4倍巧克力布朗尼'
    ];
    
    userTastes.forEach(tasteName => {
      const taste = sortedTastes.find(t => t.name === tasteName);
      if (taste && text.includes(tasteName)) {
        logger.log('匹配到用户提供的口味:', tasteName);
        if (!recognizedTastes.some(t => t.id === taste.id)) {
          recognizedTastes.push(taste);
        }
      }
    });
    
    // 3. 先尝试使用多种分隔符提取口味
    logger.log('尝试使用多种分隔符提取潜在口味');
    // 使用逗号、空格、换行等多种分隔符
    const allItems = text.split(/[,，\s\n]+/).map(item => item.trim()).filter(item => item.length > 2);
    logger.log('多分隔符提取的项目:', allItems);
    
    // 对每个提取的项目进行处理
    allItems.forEach((item, index) => {
      // 移除重量信息
      const cleanItem = item.replace(/\s*\d+[Gg克]/g, '').trim();
      if (cleanItem.length > 2) {
        logger.log('处理后的项目:', cleanItem);
        
        // 跳过已经处理过的奥利奥草莓相关口味
        if (cleanItem.includes('五十铃抹茶奥利奥草莓')) {
          // 优先匹配长名称的"五十铃抹茶奥利奥草莓"
          if (matchaOreoStrawberry && !recognizedTastes.some(t => t.id === matchaOreoStrawberry.id)) {
            logger.log('匹配到五十铃抹茶奥利奥草莓');
            recognizedTastes.push(matchaOreoStrawberry);
          }
        } else if (cleanItem.includes('奥利奥草莓') && !text.includes('五十铃抹茶')) {
          // 只在不包含"五十铃抹茶"时才匹配"奥利奥草莓"
          if (oreoStrawberry && !recognizedTastes.some(t => t.id === oreoStrawberry.id)) {
            logger.log('匹配到单独的奥利奥草莓');
            recognizedTastes.push(oreoStrawberry);
          }
        } else {
          // 尝试匹配所有可能的口味
          const matchedTastes = [];
          
          // 按口味名称长度排序，优先匹配长名称
          const sortedTastesByLength = [...sortedTastes].sort((a, b) => b.name.length - a.name.length);
          
          // 遍历口味，优先匹配长名称，避免短名称被错误匹配
          for (const taste of sortedTastesByLength) {
            if (cleanItem.includes(taste.name)) {
              // 检查是否已经有更长的口味名称被匹配
              const isSubset = matchedTastes.some(matchedTaste => 
                matchedTaste.name.includes(taste.name) && matchedTaste.name.length > taste.name.length
              );
              
              if (!isSubset) {
                matchedTastes.push(taste);
                logger.log('精确匹配到口味:', taste.name);
              } else {
                logger.log('跳过子集口味:', taste.name, '因为已经匹配到更长的口味');
              }
            }
          }
          
          if (matchedTastes.length > 0) {
            // 添加所有匹配的口味，确保不会遗漏
            matchedTastes.forEach(taste => {
              if (!recognizedTastes.some(t => t.id === taste.id)) {
                recognizedTastes.push(taste);
              }
            });
          } else {
            // 尝试模糊匹配
            let bestMatch = null;
            let highestScore = 0;
            
            sortedTastesByLength.forEach(taste => {
              const distance = calculateEditDistance(cleanItem, taste.name);
              const maxLength = Math.max(cleanItem.length, taste.name.length);
              const similarity = (maxLength - distance) / maxLength;
              const score = similarity * 100;
              
              if (score > highestScore && score >= 70) { // 提高模糊匹配阈值
                highestScore = score;
                bestMatch = taste;
              }
            });
            
            if (bestMatch) {
              logger.log('模糊匹配到口味:', cleanItem, '→', bestMatch.name, '分数:', highestScore);
              if (!recognizedTastes.some(t => t.id === bestMatch.id)) {
                recognizedTastes.push(bestMatch);
              }
            } else {
              logger.log('未匹配到口味:', cleanItem);
            }
          }
        }
      }
    });
    
    // 4. 直接遍历所有口味，尝试在文本中查找匹配
    logger.log('直接遍历所有口味进行匹配');
    sortedTastes.forEach(taste => {
      // 跳过已经处理过的奥利奥草莓相关口味
      if (taste.name === '奥利奥草莓' || taste.name === '五十铃抹茶奥利奥草莓') {
        return;
      }
      
      if (text.includes(taste.name)) {
        logger.log('直接匹配到口味:', taste.name);
        if (!recognizedTastes.some(t => t.id === taste.id)) {
          recognizedTastes.push(taste);
        }
      }
    });
    
    // 5. 处理其他特殊格式
    logger.log('处理其他特殊格式的口味');
    const specialCases = [
      '厚乳草莓巴旦木',
      '芒果生椰厚乳',
      '海苔咸蛋黄肉松',
      '香芋紫薯酸奶'
    ];
    
    specialCases.forEach(caseName => {
      if (text.includes(caseName)) {
        const taste = sortedTastes.find(t => t.name === caseName);
        if (taste && !recognizedTastes.some(t => t.id === taste.id)) {
          logger.log('特殊格式匹配到口味:', caseName);
          recognizedTastes.push(taste);
        }
      }
    });
    
    // 去重
    const uniqueTastes = [...new Map(recognizedTastes.map(t => [t.id, t])).values()];
    logger.log('最终识别到的口味:', uniqueTastes.map(t => t.name));
    return uniqueTastes;
  };
  
  // 智能重量识别函数
  const smartWeightRecognition = (text) => {
    const weights = [];
    // 提取所有重量信息，但排除总重量格式（如"共500G"）
    const weightMatches = text.matchAll(/(?!共\s*)(\d+)\s*[Gg克]/g);
    
    for (const match of weightMatches) {
      const weight = parseInt(match[1]);
      if (weight > 0 && weight < 10000) { // 合理的重量范围
        weights.push(weight);
      }
    }
    
    logger.log('智能识别到的重量:', weights);
    return weights;
  };
  
  // 分组重量识别函数
  const smartGroupRecognition = (text) => {
    const groups = [];
    // 识别括号内的分组
    const groupMatches = text.matchAll(/[(（]([^)）]+)[)）]/g);
    
    for (const match of groupMatches) {
      const groupContent = match[1].trim();
      logger.log('处理分组内容:', groupContent);
      
      // 提取重量 - 更灵活的匹配方式
      let totalWeight = 0;
      const weightMatch = groupContent.match(/(?:共\s*)?(\d+)\s*[Gg克]/);
      if (weightMatch) {
        totalWeight = parseInt(weightMatch[1]);
        logger.log('提取到分组重量:', totalWeight);
      }
      
      // 提取口味（使用智能口味识别）
      const groupTastes = smartTasteRecognition(groupContent);
      logger.log('分组内识别到的口味:', groupTastes.map(t => t.name));
      
      if (groupTastes.length > 0) {
        groups.push({ flavors: groupTastes, totalWeight });
      }
    }
    
    logger.log('智能识别到的分组:', groups);
    return groups;
  };
  
  // 备注识别函数
  const noteRecognition = (text) => {
    const notes = [];
    
    // 识别"多一点"备注
    if (text.includes('多一点')) {
      // 提取相关口味
      const recognizedTastes = smartTasteRecognition(text);
      recognizedTastes.forEach(taste => {
        if (text.includes(taste.name) && text.includes('多一点')) {
          notes.push({ type: 'more', flavor: taste, content: `${taste.name}多一点` });
        }
      });
    }
    
    logger.log('智能识别到的备注:', notes);
    return notes;
  };
  
  // 智能分组重量分配函数
  const smartGroupWeightDistribution = (group, notes) => {
    const { flavors, totalWeight } = group;
    const distribution = {};
    const baseWeight = Math.floor(totalWeight / flavors.length);
    const remainder = totalWeight % flavors.length;
    
    // 基础分配
    flavors.forEach((flavor, index) => {
      distribution[flavor.id] = baseWeight + (index < remainder ? 1 : 0);
    });
    
    // 处理备注调整
    notes.forEach(note => {
      if (note.type === 'more' && flavors.includes(note.flavor)) {
        // 计算可调整的总重量
        const totalAdjustable = totalWeight - flavors.length * 50; // 保留基础50克
        if (totalAdjustable > 0) {
          // 增加目标口味重量
          distribution[note.flavor.id] += totalAdjustable;
          // 从其他口味平均扣除
          const otherFlavors = flavors.filter(f => f.id !== note.flavor.id);
          const decreasePerFlavor = Math.floor(totalAdjustable / otherFlavors.length);
          
          otherFlavors.forEach(flavor => {
            distribution[flavor.id] = Math.max(50, distribution[flavor.id] - decreasePerFlavor);
          });
        }
      }
    });
    
    logger.log('智能分配的重量:', distribution);
    return distribution;
  };
  
  // 解析客户信息的主函数（模块化重构，集成自学习功能）
  const parseCustomerInfo = async (text, smartCorrection = true) => {
    // 预处理文本
    let processedText = preprocessText(text);
    
    // 移除"例如："前缀
    if (processedText.includes('例如：')) {
      processedText = processedText.replace('例如：', '').trim();
    }
    
    // 检查缓存
    const cacheKey = `${processedText}_${smartCorrection}`;
    if (parseCache.has(cacheKey)) {
      logger.log('从缓存中获取解析结果');
      return parseCache.get(cacheKey);
    }
    
    // 初始化结果
    const result = {
      customerName: '',
      phoneNumber: '',
      packageSize: 0,
      selectedTastes: [],
      tasteWeights: {},
      success: false,
      parsingDetails: {
        nameExtraction: false,
        phoneExtraction: false,
        weightExtraction: false,
        tasteExtraction: false,
        extractionMethod: '',
        smartCorrection: smartCorrection,
        learningApplied: false
      },
      originalText: text,
      processedText: processedText,
      // 添加时间戳用于缓存管理
      timestamp: Date.now()
    };
    
    try {
      logger.log('开始解析客户信息:', processedText, '智能修正模式:', smartCorrection);
      
      // 应用插件系统的预处理
      let pluginProcessedText = processedText;
      plugins.forEach(plugin => {
        if (plugin.preprocess) {
          pluginProcessedText = plugin.preprocess(pluginProcessedText);
        }
      });
      
      // 尝试从学习数据中获取最佳匹配
      const learnedMatch = await getBestMatchFromLearningEnhanced(pluginProcessedText);
      if (learnedMatch) {
        logger.log('从学习数据中获取到匹配:', learnedMatch);
        result.parsingDetails.learningApplied = true;
        
        // 检查learnedMatch是否为JSON格式的结构化数据
        try {
          const parsedMatch = JSON.parse(learnedMatch);
          if (parsedMatch.customerName || parsedMatch.selectedTastes) {
            // 直接使用结构化数据作为解析结果
            logger.log('使用结构化学习数据解析');
            result.customerName = parsedMatch.customerName || '';
            result.packageSize = parsedMatch.packageSize || 0;
            result.selectedTastes = [];
            result.tasteWeights = {};
            
            // 转换口味名称为ID
            if (parsedMatch.selectedTastes && Array.isArray(parsedMatch.selectedTastes)) {
              parsedMatch.selectedTastes.forEach(tasteName => {
                const taste = tastes.find(t => t.name === tasteName);
                if (taste) {
                  result.selectedTastes.push(taste.id);
                  result.tasteWeights[taste.id] = parsedMatch.packageSize / parsedMatch.selectedTastes.length;
                }
              });
            }
            
            result.success = true;
            result.parsingDetails.nameExtraction = !!result.customerName;
            result.parsingDetails.weightExtraction = !!result.packageSize;
            result.parsingDetails.tasteExtraction = result.selectedTastes.length > 0;
            result.parsingDetails.extractionMethod = 'learning_structured';
            
            // 即使使用学习数据，也要执行电话号码识别
            const phoneMatch = pluginProcessedText.match(/1[3-9]\d{9}/);
            if (phoneMatch) {
              result.phoneNumber = phoneMatch[0];
              result.parsingDetails.phoneExtraction = true;
              logger.log('提取的电话号码:', result.phoneNumber);
            }
            
            // 缓存结果
            parseCache.set(cacheKey, result);
            // 限制缓存大小
            if (parseCache.size > 100) {
              // 移除最旧的缓存
              const oldestKey = [...parseCache.entries()].sort((a, b) => a[1].timestamp - b[1].timestamp)[0][0];
              parseCache.delete(oldestKey);
            }
            setParseCache(new Map(parseCache));
            
            return result;
          }
        } catch (e) {
          // 不是JSON格式，继续使用文本解析
          logger.log('学习数据不是JSON格式，使用文本解析');
        }
        
        // 使用学习数据进行解析
        const learnedResult = await parseCustomerInfo(learnedMatch, false);
        Object.assign(result, learnedResult);
        
        // 即使使用学习数据，也要执行电话号码识别
        const phoneMatch = pluginProcessedText.match(/1[3-9]\d{9}/);
        if (phoneMatch) {
          result.phoneNumber = phoneMatch[0];
          result.parsingDetails.phoneExtraction = true;
          logger.log('提取的电话号码:', result.phoneNumber);
        }
        
        // 缓存结果
        parseCache.set(cacheKey, result);
        // 限制缓存大小
        if (parseCache.size > 100) {
          // 移除最旧的缓存
          const oldestKey = [...parseCache.entries()].sort((a, b) => a[1].timestamp - b[1].timestamp)[0][0];
          parseCache.delete(oldestKey);
        }
        setParseCache(new Map(parseCache));
        
        return result;
      }
      
      // 1. 姓名识别
      const nameResult = extractCustomerName(pluginProcessedText);
      if (nameResult.success) {
        result.customerName = nameResult.customerName;
        result.parsingDetails.nameExtraction = true;
        result.parsingDetails.extractionMethod = nameResult.method;
      }
      logger.log('最终提取的姓名:', result.customerName);
      
      // 2. 电话号码识别
      const phoneMatch = pluginProcessedText.match(/1[3-9]\d{9}/);
      if (phoneMatch) {
        result.phoneNumber = phoneMatch[0];
        result.parsingDetails.phoneExtraction = true;
        logger.log('提取的电话号码:', result.phoneNumber);
      }
      
      // 2. 口味识别（智能识别，利用固定口味名称库作为锚点）
      let recognizedTastes = [];
      
      // 先检查是否包含全家福
      if (pluginProcessedText.includes('全家福') || pluginProcessedText.includes('全口味')) {
        // 处理全家福情况：选择所有口味（排除中奖口味）
        const allTastes = tastes
          .filter(taste => taste.name !== '中奖')
          .map(taste => taste);
        recognizedTastes = allTastes;
        logger.log('识别为全家福，选择所有口味');
      } else {
        // 正常口味识别
        recognizedTastes = smartTasteRecognition(pluginProcessedText);
      }
      
      const tasteIds = recognizedTastes.map(t => t.id);
      result.selectedTastes = tasteIds;
      result.parsingDetails.tasteExtraction = tasteIds.length > 0;
      
      // 3. 提取每个口味的具体重量
      logger.log('开始提取每个口味的具体重量，输入文本:', pluginProcessedText);
      const tasteWeightResult = extractTasteAndWeight(pluginProcessedText);
      logger.log('extractTasteAndWeight结果:', tasteWeightResult);
      if (tasteWeightResult.tasteWeights) {
        logger.log('提取到的单一口味重量:', tasteWeightResult.tasteWeights);
        // 合并提取到的口味重量
        Object.entries(tasteWeightResult.tasteWeights).forEach(([tasteId, weight]) => {
          result.tasteWeights[tasteId] = weight;
          logger.log('合并口味重量:', tasteId, '→', weight);
        });
      } else {
        logger.log('未提取到任何口味重量');
      }
      
      // 4. 重量识别
      // 提取所有"共XXG"的重量并累加
      const totalWeightMatches = pluginProcessedText.match(/共\s*(\d+)\s*[Gg克]/g);
      let totalWeight = 0;
      if (totalWeightMatches) {
        // 累加所有"共XXG"的重量
        totalWeightMatches.forEach(match => {
          const weightMatch = match.match(/共\s*(\d+)\s*[Gg克]/);
          if (weightMatch) {
            totalWeight += parseInt(weightMatch[1]);
          }
        });
        result.packageSize = totalWeight;
        result.parsingDetails.weightExtraction = true;
        logger.log('提取总重量:', totalWeight, '（匹配到', totalWeightMatches.length, '个共XXG）');
        
        // 只有当没有提取到具体口味重量时，才分配平均重量
        const hasSpecificWeights = Object.keys(result.tasteWeights).length > 0;
        if (recognizedTastes.length > 0 && !hasSpecificWeights) {
          logger.log('有总重量但无具体口味重量，为每个口味分配平均重量');
          const avgWeight = Math.floor(totalWeight / recognizedTastes.length);
          const remainder = totalWeight % recognizedTastes.length;
          
          recognizedTastes.forEach((taste, index) => {
            if (!result.tasteWeights[taste.id]) {
              result.tasteWeights[taste.id] = avgWeight + (index < remainder ? 1 : 0);
              logger.log('为口味分配重量:', taste.name, '→', result.tasteWeights[taste.id]);
            }
          });
        } else if (hasSpecificWeights) {
          logger.log('已提取到具体口味重量，跳过平均分配');
        }
      } else {
        // 如果没有总重量，使用智能重量识别
        const recognizedWeights = smartWeightRecognition(pluginProcessedText);
        totalWeight = recognizedWeights.reduce((sum, weight) => sum + weight, 0);
        result.packageSize = totalWeight;
        result.parsingDetails.weightExtraction = totalWeight > 0;
        logger.log('智能识别到的总重量:', totalWeight);
        
        // 4. 处理单一口味重量（仅当没有总重量时）
        if (recognizedTastes.length > 0 && recognizedWeights.length > 0) {
          logger.log('无总重量，为每个口味分配识别到的重量');
          // 更智能的重量分配
          if (recognizedTastes.length === recognizedWeights.length) {
            // 一一对应分配
            recognizedTastes.forEach((taste, index) => {
              if (!result.tasteWeights[taste.id]) {
                result.tasteWeights[taste.id] = recognizedWeights[index];
                logger.log('为口味分配重量:', taste.name, '→', recognizedWeights[index]);
              }
            });
          } else {
            // 平均分配
            const avgWeight = Math.floor(totalWeight / recognizedTastes.length);
            const remainder = totalWeight % recognizedTastes.length;
            
            recognizedTastes.forEach((taste, index) => {
              if (!result.tasteWeights[taste.id]) {
                result.tasteWeights[taste.id] = avgWeight + (index < remainder ? 1 : 0);
                logger.log('为口味分配平均重量:', taste.name, '→', result.tasteWeights[taste.id]);
              }
            });
          }
        }
      }
      
      // 5. 分组识别和重量分配
      const groups = smartGroupRecognition(pluginProcessedText);
      if (groups.length > 0) {
        logger.log('处理分组重量');
        // 处理分组重量
        let groupTotalWeight = 0;
        groups.forEach(group => {
          groupTotalWeight += group.totalWeight;
          logger.log('分组重量:', group.totalWeight, '分组口味:', group.flavors.map(t => t.name));
          
          // 6. 备注识别
          const notes = noteRecognition(pluginProcessedText);
          
          // 智能分配分组重量
          const groupDistribution = smartGroupWeightDistribution(group, notes);
          logger.log('分组重量分配:', groupDistribution);
          
          // 合并重量分配
          Object.entries(groupDistribution).forEach(([tasteId, weight]) => {
            result.tasteWeights[tasteId] = weight;
            logger.log('为分组口味分配重量:', tasteId, '→', weight);
          });
        });
        
        // 更新总重量
        result.packageSize = totalWeight + groupTotalWeight;
        logger.log('更新总重量:', result.packageSize);
      }
      
      // 智能修正逻辑
      if (smartCorrection) {
        logger.log('启用智能修正模式');
        
        // 1. 尝试更宽松的姓名提取
        if (!result.customerName) {
          logger.log('智能修正：尝试更宽松的姓名提取');
          // 尝试从文本开头提取2-4个连续的中文字符作为姓名
          const looseNameMatch = pluginProcessedText.match(/^([\u4e00-\u9fa5]{2,4})/);
          if (looseNameMatch) {
            result.customerName = looseNameMatch[1];
            result.parsingDetails.nameExtraction = true;
            result.parsingDetails.extractionMethod = 'loose';
            logger.log('智能修正：提取到姓名:', result.customerName);
          }
        }
        
        // 2. 尝试补充未识别的重量
        if (result.packageSize === 0 && result.selectedTastes.length > 0) {
          logger.log('智能修正：尝试补充重量');
          // 假设每个口味250克
          result.packageSize = result.selectedTastes.length * 250;
          result.parsingDetails.weightExtraction = true;
          logger.log('智能修正：补充重量:', result.packageSize);
        }
      }
      
      // 应用插件系统的后处理
      plugins.forEach(plugin => {
        if (plugin.postprocess) {
          plugin.postprocess(result);
        }
      });
      
      // 标记解析成功
      result.success = !!result.customerName || result.selectedTastes.length > 0 || result.packageSize > 0;
      logger.log('解析结果:', result);
      
      // 保存学习数据
      if (result.success) {
        await saveLearningStats({
          parsed: true,
          nameExtracted: result.parsingDetails.nameExtraction,
          weightExtracted: result.parsingDetails.weightExtraction,
          tasteExtracted: result.parsingDetails.tasteExtraction,
          learningApplied: result.parsingDetails.learningApplied
        });
      }
      
    } catch (error) {
      console.error('解析客户信息失败:', error);
      message.error('解析失败，请手动填写');
    }
    
    // 缓存结果
    parseCache.set(cacheKey, result);
    // 限制缓存大小
    if (parseCache.size > 100) {
      // 移除最旧的缓存
      const oldestKey = [...parseCache.entries()].sort((a, b) => a[1].timestamp - b[1].timestamp)[0][0];
      parseCache.delete(oldestKey);
    }
    setParseCache(new Map(parseCache));
    
    return result;
  };
  
  const handleSubmit = async (values) => {
    logger.log('提交表单，values:', values);
    logger.log('选中的口味:', selectedTastes);
    
    if (!values) {
      message.error('表单数据为空，请检查！');
      return;
    }
    
    if (selectedTastes.length === 0) {
      message.error('请至少选择一个口味！');
      // 跳转到口味选择区域
      const tasteSection = document.querySelector('.taste-selection');
      if (tasteSection) {
        tasteSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    // 获取表单值
    const customerName = values.customerName;
    const phoneNumber = values.phoneNumber;
    const orderDateTime = values.orderDate;
    // 将datetime-local格式转换为YYYY-MM-DD格式的日期
    const orderDate = orderDateTime ? orderDateTime.split('T')[0] : '';
    const packageSize = parseInt(values.packageSize) || 0;
    const actualPrice = parseFloat(values.actualPrice) || 0;
    const notes = values.notes || '';
    const shippingType = values.shippingType || 'default';
    const independentPackagingCount = parseInt(values.independentPackagingCount) || 0;
    const outerPackagingCount = parseInt(values.outerPackagingCount) || 0;
    const cartonCount = parseInt(values.cartonCount) || 0;
    const outerPackagingType = values.outerPackagingType || '';
    const cartonPackagingType = values.cartonPackagingType || '';
    const isFamilyBox = values.isFamilyBox || false;

    // 表单数据验证
    if (!customerName) {
      message.error('请输入客户姓名！');
      // 跳转到客户姓名字段
      const nameInput = document.getElementById('customer-name') || document.querySelector('input[name="customerName"]');
      if (nameInput) {
        nameInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
        nameInput.focus();
      }
      return;
    }

    if (!orderDateTime) {
      message.error('请选择订单日期！');
      // 跳转到订单日期字段
      const dateInput = document.getElementById('order-date') || document.querySelector('input[name="orderDate"]');
      if (dateInput) {
        dateInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
        dateInput.focus();
      }
      return;
    }

    if (packageSize <= 0) {
      message.error('请输入有效的包装重量！');
      // 跳转到包装重量字段
      const sizeInput = document.getElementById('package-size') || document.querySelector('input[name="packageSize"]');
      if (sizeInput) {
        sizeInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
        sizeInput.focus();
      }
      return;
    }

    if (actualPrice <= 0) {
      message.error('请输入有效的实际价格！');
      // 跳转到实际价格字段
      const priceInput = document.getElementById('actual-price') || document.querySelector('input[name="actual-price"]');
      if (priceInput) {
        priceInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
        priceInput.focus();
      } else {
        // 如果找不到具体字段，尝试跳转到实际价格所在的Form.Item
        const priceFormItem = document.querySelector('[name="actualPrice"]') || document.querySelector('.actual-price-section');
        if (priceFormItem) {
          priceFormItem.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
      return;
    }

    if (independentPackagingCount < 0 || outerPackagingCount < 0 || cartonCount < 0) {
      message.error('包装数量不能为负数！');
      // 跳转到包装信息区域
      const packagingSection = document.querySelector('.packaging-info');
      if (packagingSection) {
        packagingSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    // 计算实际运费成本
    let actualShippingCost;
    if (shippingType === 'free') {
      actualShippingCost = 0;
    } else {
      actualShippingCost = shippingType === 'default' ? shippingCost : remoteShippingCost;
    }

    // 重新计算成本（确保使用最新值）
    let totalWeight = 0;
    let materialCost = 0;

    // 调试：查看recipes和tastes数据
    logger.log('Recipes:', recipes);
    logger.log('Tastes:', tastes);
    logger.log('Selected tastes:', selectedTastes);

    // 计算材料成本（使用配方管理中的对应口味成本）
    if (useCustomWeights) {
      // 使用自定义重量
      totalWeight = selectedTastes.reduce((sum, tasteId) => sum + (tasteWeights[tasteId] || 0), 0);
      selectedTastes.forEach(tasteId => {
        const taste = tastes.find(t => t.id === tasteId);
        if (taste) {
          const weight = tasteWeights[tasteId] || 0;
          // 从配方中获取对应口味的成本（元/g）
          const recipe = recipes.find(r => r.name === taste.name);
          logger.log('Found recipe for', taste.name, ':', recipe);
          const unitPrice = recipe?.costPerGram || taste.unitPrice || taste.cost || 0;
          logger.log('Unit price for', taste.name, ':', unitPrice);
          materialCost += weight * unitPrice;
          logger.log('Material cost so far:', materialCost);
        }
      });
    } else {
      // 平均分配重量
      const totalPackageWeight = packageSize;
      totalWeight = totalPackageWeight;
      selectedTastes.forEach(tasteId => {
        const taste = tastes.find(t => t.id === tasteId);
        if (taste) {
          const weightPerTaste = totalPackageWeight / selectedTastes.length;
          // 从配方中获取对应口味的成本（元/g）
          const recipe = recipes.find(r => r.name === taste.name);
          logger.log('Found recipe for', taste.name, ':', recipe);
          const unitPrice = recipe?.costPerGram || taste.unitPrice || taste.cost || 0;
          logger.log('Unit price for', taste.name, ':', unitPrice);
          materialCost += weightPerTaste * unitPrice;
          logger.log('Material cost so far:', materialCost);
        }
      });
    }

    logger.log('Final material cost:', materialCost);

    // 计算包装成本
    const packagingCost = calculatePackagingCost(independentPackagingCount, outerPackagingCount, cartonCount);
    logger.log('Packaging cost:', packagingCost);
    logger.log('Independent packaging count:', independentPackagingCount);
    logger.log('Outer packaging count:', outerPackagingCount);
    logger.log('Carton count:', cartonCount);

    // 计算运费
    let shippingCostTotal = actualShippingCost;

    // 计算总成本
    const totalCost = materialCost + packagingCost + shippingCostTotal;

    // 计算利润
    let profit = 0;
    let profitRate = 0;
    if (actualPrice > 0) {
      profit = actualPrice - totalCost;
      profitRate = (profit / actualPrice * 100);
    }

    // 创建订单对象
    const order = {
      id: Date.now(),
      customerName,
      phoneNumber,
      orderDate,
      packageSize,
      actualPrice,
      notes,
      shippingType,
      actualShippingCost,
      independentPackagingCount,
      outerPackagingCount,
      cartonCount,
      outerPackagingType,
      cartonPackagingType,
      isFamilyBox,
      selectedTastes: selectedTastes.map(id => {
        const taste = tastes.find(t => t.id === id);
        const customization = tasteCustomizations[id] || {};
        return {
          id,
          name: taste.name,
          weight: useCustomWeights ? (tasteWeights[id] || 0) : packageSize / selectedTastes.length,
          isCustomized: customization.isCustomized || false,
          customNote: customization.customNote || '',
          needSeparateProduction: customization.needSeparateProduction || false
        };
      }),
      totalWeight,
      totalCost,
      materialCost,
      packagingCost,
      profit,
      profitRate,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      shipped: false // 初始化发货状态为未发货
    };

    logger.log('Order object to be saved:', order);

    // 使用AppContext中的addOrder方法保存订单
    try {
      addOrder(order);
      
      if (isExistingCustomer) {
        message.success('已为现有客户录入订单！');
      } else {
        message.success('已为新客户录入订单！');
      }
      
      // 记录历史记录
      DataService.history.add('packageSpecification', {
        packageSize,
        outerPackagingType,
        cartonPackagingType
      });
      
      DataService.history.add('priceHistory', {
        customerName,
        packageSize,
        actualPrice
      });
      
      // 自学习功能：保存用户手动修改的内容作为学习数据
      if (parsePreview && parsePreview.originalText) {
        logger.log('开始自学习：比较解析结果和用户修改');
        
        // 构建结构化的正确数据（作为学习目标）
        const correctData = {
          customerName: customerName,
          phoneNumber: phoneNumber,
          packageSize: packageSize,
          selectedTastes: selectedTastes.map(id => {
            const taste = tastes.find(t => t.id === id);
            return taste ? taste.name : '';
          }).filter(Boolean),
          actualPrice: actualPrice
        };
        
        // 保存学习数据：原始格式文本 -> 正确结构化数据的映射
        logger.log('检测到用户手动修改，保存学习数据');
        logger.log('原始文本格式:', parsePreview.originalText);
        logger.log('正确结构化数据:', correctData);
        
        // 保存修正记录：使用原始格式作为输入，正确数据作为输出
        await saveCorrection(
          parsePreview.originalText, 
          JSON.stringify(correctData), 
          'user_manual_correction'
        );
        
        // 保存学习统计
        await saveLearningStats({
          parsed: true,
          nameExtracted: true,
          weightExtracted: true,
          tasteExtracted: true,
          learningApplied: false,
          manualCorrection: true,
          formatLearning: true
        });
        
        logger.log('自学习数据保存成功');
      }
      
      form.resetFields();
      setSelectedTastes([]);
      setTasteWeights({}); // 清空自定义口味重量
      setUseCustomWeights(false); // 重置为不使用自定义重量
      setHasManuallyEditedPackaging(false); // 重置手动编辑标记
      setCalculation({ totalWeight: 0, totalCost: 0, profit: 0, profitRate: 0 });
      setParsePreview(null); // 清空解析预览
      
      // 滚动到页面顶部的基本信息部分
      window.scrollTo({ top: 0, behavior: 'smooth' });
      
      // 清空粘贴客户原始信息的输入框
      const pasteInput = document.querySelector('textarea[placeholder*="粘贴客户原始信息"]');
      if (pasteInput) {
        pasteInput.value = '';
      }
      
      // 清空口味输入框
      logger.log('=== 尝试清空口味输入框 ===');
      logger.log('tasteInputRef:', tasteInputRef);
      logger.log('tasteInputRef.current:', tasteInputRef.current);
      
      // 方法1：使用ref
      if (tasteInputRef.current) {
        logger.log('使用ref清空输入框');
        // 对于React组件，直接设置value可能不工作，我们跳过这一步
        // 因为表单会被重置，React会自动更新UI
        logger.log('口味输入框ref存在:', tasteInputRef.current);
      } else {
        logger.log('未找到口味输入框ref');
        
        // 方法2：使用更通用的DOM选择器
        logger.log('尝试使用DOM选择器');
        const inputs = document.querySelectorAll('input');
        logger.log('找到的input元素数量:', inputs.length);
        
        let found = false;
        inputs.forEach((input, index) => {
          logger.log(`Input ${index} placeholder:`, input.placeholder);
          if (input.placeholder.includes('输入多个口味名称')) {
            logger.log('找到口味输入框，清空它');
            input.value = '';
            // 强制触发input事件
            const event = new Event('input', { bubbles: true });
            input.dispatchEvent(event);
            found = true;
          }
        });
        
        if (found) {
          logger.log('通过DOM选择器成功清空口味输入框');
        } else {
          logger.log('未找到口味输入框');
        }
      }
      
      logger.log('=== 清空口味输入框操作完成 ===');
    } catch (error) {
      console.error('订单保存失败:', error);
      message.error('订单保存失败，请重试！');
    }
  };

  return (
    <div className="page-container">
      <h1><ShoppingCartOutlined /> 订单录入</h1>
      
      <Card>
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          initialValues={{
            orderDate: (() => {
              const now = new Date();
              // 构建本地日期时间字符串 (YYYY-MM-DDTHH:mm) 与datetime-local类型匹配
              const year = now.getFullYear();
              const month = String(now.getMonth() + 1).padStart(2, '0');
              const day = String(now.getDate()).padStart(2, '0');
              const hours = String(now.getHours()).padStart(2, '0');
              const minutes = String(now.getMinutes()).padStart(2, '0');
              return `${year}-${month}-${day}T${hours}:${minutes}`;
            })(),
            shippingType: 'default',
            independentPackagingCount: 0,
            outerPackagingCount: 0,
            cartonCount: 0,
            isFamilyBox: false
          }}
        >
          <div className="form-section">
            <h3>基本信息</h3>
            <Form.Item
              label="粘贴客户订单文本"
              extra="请直接粘贴客户发来的完整文本信息，系统将自动解析并填充表单"
            >
              <div>
                <Input.TextArea
                  ref={textareaRef}
                  placeholder="例如：张三 13800138000\n五十铃抹茶奥利奥草莓 250G 海苔咸蛋黄肉松 100G\n(厚乳草莓巴旦木，芒果生椰厚乳，香芋紫薯酸奶 共250G)\n厚乳草莓巴旦木多一点！"
                  rows={5}
                  style={{ 
                    fontSize: '14px', 
                    lineHeight: '1.5',
                    resize: 'vertical'
                  }}
                  onPaste={handlePaste}
                  onChange={handleInputChange}
                  onBlur={(e) => {
                    const inputValue = e.target.value.trim();
                    if (!inputValue) return;
                    
                    // 解析客户信息
                    const parsedData = parseCustomerInfo(inputValue);
                    
                    // 更新parsePreview状态，确保预览区域显示解析结果
                    setParsePreview(parsedData);
                    
                    // 自动填写表单
                    if (parsedData.customerName) {
                      form.setFieldsValue({ customerName: parsedData.customerName });
                    }
                    if (parsedData.packageSize) {
                      form.setFieldsValue({ packageSize: parsedData.packageSize });
                      // 调用calculateOrder函数计算包装信息
                      calculateOrder();
                    }
                    if (parsedData.selectedTastes && parsedData.selectedTastes.length > 0) {
                      setSelectedTastes(parsedData.selectedTastes);
                      // 更新口味重量
                      if (parsedData.tasteWeights) {
                        setTasteWeights(parsedData.tasteWeights);
                      }
                    }
                    
                    // 显示详细的解析结果
                    if (parsedData.success) {
                      let successMessage = '文本订单解析成功！';
                      if (parsedData.parsingDetails.nameExtraction) successMessage += ' 姓名已提取';
                      if (parsedData.parsingDetails.weightExtraction) successMessage += ' 重量已提取';
                      if (parsedData.parsingDetails.tasteExtraction) successMessage += ' 口味已提取';
                      message.success(successMessage);
                    } else {
                      let infoMessage = '解析结果可能不完整';
                      if (!parsedData.parsingDetails.nameExtraction) infoMessage += '，未提取到姓名';
                      if (!parsedData.parsingDetails.weightExtraction) infoMessage += '，未提取到重量';
                      if (!parsedData.parsingDetails.tasteExtraction) infoMessage += '，未提取到口味';
                      infoMessage += '，请检查并手动补充';
                      message.info(infoMessage);
                    }
                    
                    // 保留输入框内容，以便用户可以查看和修改
                    // 不清空输入框，让用户可以看到原始输入
                    // 也不清空parsePreview，让用户可以看到解析结果
                  }}
                />
                <div style={{ marginTop: 8, fontSize: 12, color: '#666' }}>
                  <FileTextOutlined style={{ marginRight: 4 }} />
                  请直接粘贴客户发来的完整文本订单信息，支持多行格式
                </div>
                
                {/* 解析预览区域 */}
                <div style={{ 
                  marginTop: '16px', 
                  padding: '16px', 
                  border: '1px solid rgba(255, 216, 155, 0.3)', 
                  borderRadius: '8px', 
                  backgroundColor: 'rgba(15, 20, 37, 0.8)',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)'
                }}>
                  <p style={{ marginBottom: '16px', fontSize: '16px', fontWeight: '600', color: '#ffd89b' }}>解析预览：</p>
                  
                  {parsePreview ? (
                    <>
                      {/* 解析状态 */}
                      <div style={{ marginBottom: '16px', padding: '10px', backgroundColor: parsePreview.success ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)', borderRadius: '6px', border: `1px solid ${parsePreview.success ? 'rgba(16, 185, 129, 0.3)' : 'rgba(245, 158, 11, 0.3)'}` }}>
                        <span style={{ fontSize: '14px', color: parsePreview.success ? '#10b981' : '#f59e0b' }}>
                          {parsePreview.success ? '解析成功' : '解析可能不完整'}
                        </span>
                      </div>
                      
                      {/* 解析结果详情 */}
                      <div style={{ marginBottom: '16px' }}>
                        {/* 客户姓名 */}
                      {parsePreview.customerName ? (
                        <div style={{ marginBottom: '10px', fontSize: '15px' }}>
                          <span style={{ color: '#ffd89b', marginRight: '12px' }}>客户姓名：</span>
                          <span style={{ color: '#f8f9fa', fontWeight: '600' }}>{parsePreview.customerName}</span>
                        </div>
                      ) : (
                        <div style={{ marginBottom: '10px', fontSize: '15px', color: '#9ca3af' }}>
                          <span>客户姓名：未提取到</span>
                        </div>
                      )}
                      
                      {/* 电话号码 */}
                      {parsePreview.phoneNumber ? (
                        <div style={{ marginBottom: '10px', fontSize: '15px' }}>
                          <span style={{ color: '#ffd89b', marginRight: '12px' }}>电话号码：</span>
                          <span style={{ color: '#f8f9fa', fontWeight: '600' }}>{parsePreview.phoneNumber}</span>
                        </div>
                      ) : (
                        <div style={{ marginBottom: '10px', fontSize: '15px', color: '#9ca3af' }}>
                          <span>电话号码：未提取到</span>
                        </div>
                      )}
                        
                        {/* 包装规格 */}
                        {parsePreview.packageSize > 0 ? (
                          <div style={{ marginBottom: '10px', fontSize: '15px' }}>
                            <span style={{ color: '#ffd89b', marginRight: '12px' }}>包装规格：</span>
                            <span style={{ color: '#f8f9fa', fontWeight: '600' }}>{parsePreview.packageSize}克</span>
                          </div>
                        ) : (
                          <div style={{ marginBottom: '10px', fontSize: '15px', color: '#9ca3af' }}>
                            <span>包装规格：未提取到</span>
                          </div>
                        )}
                        
                        {/* 口味选择 */}
                        {parsePreview.selectedTastes && parsePreview.selectedTastes.length > 0 ? (
                          <div style={{ marginBottom: '10px', fontSize: '15px' }}>
                            <span style={{ color: '#ffd89b', marginRight: '12px' }}>口味选择：</span>
                            <div style={{ display: 'flex', flexWrap: 'wrap', marginTop: '8px' }}>
                              {parsePreview.selectedTastes.map(tasteId => {
                                const taste = tastes.find(t => t.id === tasteId);
                                const weight = parsePreview.tasteWeights?.[tasteId] || 0;
                                return taste ? (
                                  <div key={tasteId} style={{ 
                                    padding: '6px 12px', 
                                    backgroundColor: 'rgba(59, 130, 246, 0.2)', 
                                    borderRadius: '16px', 
                                    fontSize: '14px', 
                                    marginRight: '10px', 
                                    marginBottom: '6px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    border: '1px solid rgba(59, 130, 246, 0.3)'
                                  }}>
                                    <span style={{ color: '#93c5fd' }}>{taste.name}</span>
                                    {weight > 0 && (
                                      <span style={{ marginLeft: '6px', color: '#3b82f6' }}>({weight}g)</span>
                                    )}
                                  </div>
                                ) : null;
                              })}
                            </div>
                          </div>
                        ) : (
                          <div style={{ marginBottom: '10px', fontSize: '15px', color: '#9ca3af' }}>
                            <span>口味选择：未提取到</span>
                          </div>
                        )}
                      </div>
                      
                      {/* 解析过程详情 */}
                      {parsePreview.parsingDetails && (
                        <div style={{ fontSize: '14px', color: '#d1d5db', lineHeight: '1.5', marginBottom: '16px' }}>
                          <p style={{ marginBottom: '8px', fontWeight: '600', color: '#ffd89b' }}>解析过程：</p>
                          <ul style={{ margin: 0, paddingLeft: '24px' }}>
                            {parsePreview.parsingDetails.nameExtraction && (
                              <li style={{ marginBottom: '4px' }}>姓名提取：成功</li>
                            )}
                            {parsePreview.parsingDetails.phoneExtraction && (
                              <li style={{ marginBottom: '4px' }}>电话号码提取：成功</li>
                            )}
                            {parsePreview.parsingDetails.weightExtraction && (
                              <li style={{ marginBottom: '4px' }}>重量提取：成功</li>
                            )}
                            {parsePreview.parsingDetails.tasteExtraction && (
                              <li style={{ marginBottom: '4px' }}>口味提取：成功</li>
                            )}
                            {parsePreview.parsingDetails.specialCase && (
                              <li style={{ marginBottom: '4px' }}>特殊情况处理：{parsePreview.parsingDetails.specialCase}</li>
                            )}
                            {!parsePreview.parsingDetails.nameExtraction && !parsePreview.parsingDetails.phoneExtraction && !parsePreview.parsingDetails.weightExtraction && !parsePreview.parsingDetails.tasteExtraction && (
                              <li>未提取到任何信息，请检查输入格式</li>
                            )}
                          </ul>
                        </div>
                      )}
                      
                      {/* 操作按钮 */}
                      <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                        <Button 
                          type="text" 
                          size="default" 
                          onClick={() => setParsePreview(null)}
                          style={{
                            color: '#9ca3af'
                          }}
                        >
                          清除预览
                        </Button>
                        <Button 
                          size="default" 
                          type="default"
                          onClick={() => {
                            // 一键修正功能
                            try {
                              const inputValue = textareaRef.current?.value || '';
                              if (!inputValue) return;
                              
                              // 重新解析并尝试智能修正
                              const correctedData = parseCustomerInfo(inputValue, true); // 传入true表示启用智能修正
                              setParsePreview(correctedData);
                              
                              message.success('已尝试智能修正解析结果');
                            } catch (error) {
                              console.error('一键修正失败:', error);
                              message.error('一键修正失败，请检查输入内容');
                            }
                          }}
                          style={{
                            background: 'rgba(255, 216, 155, 0.1)',
                            border: '1px solid rgba(255, 216, 155, 0.3)',
                            color: '#ffd89b'
                          }}
                        >
                          一键修正
                        </Button>
                        <Button 
                          size="default" 
                          type={parsePreview.success ? "primary" : "default"}
                          onClick={() => {
                            // 应用预览结果到表单
                            if (parsePreview.customerName) {
                              form.setFieldsValue({ customerName: parsePreview.customerName });
                            }
                            if (parsePreview.packageSize) {
                              form.setFieldsValue({ packageSize: parsePreview.packageSize });
                            }
                            if (parsePreview.selectedTastes && parsePreview.selectedTastes.length > 0) {
                              setSelectedTastes(parsePreview.selectedTastes);
                              if (parsePreview.tasteWeights) {
                                setTasteWeights(parsePreview.tasteWeights);
                              }
                            }
                            
                            // 应用后保持预览，让用户可以看到应用的结果
                            message.success('预览结果已应用到表单');
                          }}
                          style={{
                            background: parsePreview.success ? '#ffd89b' : 'rgba(255, 216, 155, 0.1)',
                            border: parsePreview.success ? '1px solid #ffd89b' : '1px solid rgba(255, 216, 155, 0.3)',
                            color: parsePreview.success ? '#000000' : '#ffd89b',
                            boxShadow: parsePreview.success ? '0 4px 20px rgba(255, 216, 155, 0.3)' : 'none'
                          }}
                        >
                          应用结果
                        </Button>
                      </div>
                    </>
                  ) : (
                    <div style={{ padding: '24px', textAlign: 'center', color: '#9ca3af' }}>
                      <p style={{ fontSize: '15px' }}>请在上方输入框中粘贴或输入订单信息，系统将自动解析并显示预览结果</p>
                    </div>
                  )}
                </div>
                

              </div>
            </Form.Item>
            
            <Form.Item
              label="客户姓名"
              name="customerName"
              rules={[{ required: true, message: '请输入客户姓名' }]}
            >
              <AutoComplete
                id="customer-name"
                name="customer-name"
                placeholder="请输入客户姓名"
                options={customerSuggestions}
                onChange={handleCustomerNameChange}
                onSelect={(value) => {
                  // 当选择一个建议时，更新表单值并标记为现有客户
                  form.setFieldsValue({ customerName: value });
                  setIsExistingCustomer(true);
                }}
                filterOption={(inputValue, option) => {
                  // 自定义过滤逻辑，不区分大小写
                  return option.value.toLowerCase().includes(inputValue.toLowerCase());
                }}
              />
            </Form.Item>

            <Form.Item
              label="电话号码"
              name="phoneNumber"
              rules={[{ pattern: /^1[3-9]\d{9}$/, message: '请输入有效的电话号码' }]}
            >
              <Input 
                id="phone-number"
                name="phone-number"
                type="tel" 
                placeholder="请输入客户电话号码"
                onChange={(e) => {
                  const value = e.target.value;
                  updateFormValues({ phoneNumber: value });
                }}
              />
            </Form.Item>

            <Form.Item
              label="订单日期"
              name="orderDate"
              rules={[{ required: true, message: '请选择订单日期' }]}
            >
              <Input id="order-date" name="order-date" type="datetime-local" />
            </Form.Item>

            <Form.Item
              label="包装规格（克）"
              name="packageSize"
              rules={[{ required: true, message: '请输入包装规格' }]}
            >
              <Input 
                id="package-size"
                name="package-size"
                type="number" 
                placeholder="请输入包装规格" 
                step="1"
                onChange={(e) => {
                  const value = parseInt(e.target.value);
                  form.setFieldsValue({ packageSize: value });
                  
                  // 当包装规格为100克时，自动勾选中奖口味
                  if (value === 100) {
                    const winningTaste = tastes.find(taste => taste.name === '中奖');
                    if (winningTaste && !selectedTastes.includes(winningTaste.id)) {
                      setSelectedTastes(prev => [...prev, winningTaste.id]);
                      setTasteWeights(prev => ({
                        ...prev,
                        [winningTaste.id]: 0
                      }));
                      message.info('已自动选择中奖口味！');
                    }
                  }
                  
                  // 更新表单值并同步到解析预览
                  updateFormValues({ packageSize: value });
                  
                  calculateOrder();
                }}
              />
            </Form.Item>




            
            {/* 隐藏字段，用于保存全家福套餐状态 */}
            <Form.Item
              name="isFamilyBox"
            >
              <Input id="is-family-box" name="is-family-box" type="hidden" />
            </Form.Item>

            <Form.Item
              label="备注"
              name="notes"
            >
              <Input.TextArea id="notes" name="notes" placeholder="请输入备注信息" rows={3} />
            </Form.Item>
          </div>

          <Divider />

          <div className="form-section">
            <h3>运费设置</h3>
            <Form.Item
              label="运费类型"
              name="shippingType"
            >
              <Radio.Group>
                <Radio.Button value="free">包邮</Radio.Button>
                <Radio.Button value="default">默认运费（¥{shippingCost}）</Radio.Button>
                <Radio.Button value="remote">偏远地区运费（¥{remoteShippingCost}）</Radio.Button>
              </Radio.Group>
            </Form.Item>
          </div>

          <Divider />

          <div className="form-section">
            <h3>包装信息</h3>
            <div className="grid-container">
              <Form.Item
              label="独立包装数量"
              name="independentPackagingCount"
            >
              <Input 
                id="independent-packaging-count" 
                name="independent-packaging-count" 
                type="number" 
                placeholder="0" 
                step="1" 
                min="0" 
                onChange={() => setHasManuallyEditedPackaging(true)} 
              />
            </Form.Item>

              <Form.Item
                label="外包装数量"
                name="outerPackagingCount"
              >
                <Input 
                  id="outer-packaging-count" 
                  name="outer-packaging-count" 
                  type="number" 
                  placeholder="0" 
                  step="1" 
                  min="0" 
                  onChange={() => setHasManuallyEditedPackaging(true)} 
                />
              </Form.Item>

              <Form.Item
                label="纸箱数量"
                name="cartonCount"
              >
                <Input 
                  id="carton-count" 
                  name="carton-count" 
                  type="number" 
                  placeholder="0" 
                  step="1" 
                  min="0" 
                  onChange={() => setHasManuallyEditedPackaging(true)} 
                />
              </Form.Item>
            </div>

            <Form.Item
              label="外包装类型"
              name="outerPackagingType"
            >
              <Select id="outer-packaging-type" name="outer-packaging-type" placeholder="选择外包装类型">
                <Select.Option value="外包装">外包装</Select.Option>
                <Select.Option value="100G包装">100G包装</Select.Option>
              </Select>
            </Form.Item>

            <Form.Item
              label="纸箱包装类型"
              name="cartonPackagingType"
            >
              <Select id="carton-packaging-type" name="carton-packaging-type" placeholder="选择纸箱包装类型">
                <Select.Option value="纸皮箱">纸皮箱</Select.Option>
                <Select.Option value="100G纸箱">100G纸箱</Select.Option>
              </Select>
            </Form.Item>
          </div>

          <Divider />

          <div className="form-section">
            <h3>口味选择</h3>
            <Space style={{ marginBottom: 16 }}>
              <Button type="primary" onClick={handleFamilyBoxSelect}>
                全家福套餐（所有口味平均分配）
              </Button>
              <Button onClick={handleNormalSelect}>
                自选口味
              </Button>
            </Space>

            <div style={{ marginBottom: 16 }}>
              <Input
                ref={tasteInputRef}
                placeholder="输入多个口味名称，用中文或英文逗号分隔，点击空白处自动选择"
                onBlur={(e) => {
                  const inputValue = e.target.value.trim();
                  if (!inputValue) return;
                  
                  // 用中文或英文逗号分隔口味名称
                  const tasteNames = inputValue.split(/[,，]/).map(name => name.trim()).filter(name => name);
                  if (tasteNames.length === 0) return;
                  
                  // 查找并选择对应的口味
                  const matchedTastes = [];
                  
                  tasteNames.forEach(name => {
                    // 精准匹配：去除首尾空格后完全匹配
                    const trimmedName = name.trim();
                    const matchedTaste = tastes.find(taste => 
                      taste.name.trim() === trimmedName
                    );
                    
                    if (matchedTaste && !selectedTastes.includes(matchedTaste.id)) {
                      matchedTastes.push(matchedTaste);
                    }
                  });
                  
                  // 更新选中的口味
                  if (matchedTastes.length > 0) {
                    const newSelectedTastes = [...selectedTastes, ...matchedTastes.map(taste => taste.id)];
                    setSelectedTastes(newSelectedTastes);
                    
                    // 更新口味重量
                    const newTasteWeights = { ...tasteWeights };
                    matchedTastes.forEach(taste => {
                      newTasteWeights[taste.id] = 0;
                    });
                    setTasteWeights(newTasteWeights);
                    
                    message.info(`已自动选择：${matchedTastes.map(taste => taste.name).join('、')}`);
                  } else {
                    message.warning('未找到匹配的口味');
                  }
                  
                  // 清空输入框
                  e.target.value = '';
                }}
                style={{ marginBottom: 16 }}
              />
            </div>

            <div style={{ marginBottom: 16 }}>
              <Checkbox 
                checked={useCustomWeights} 
                onChange={(e) => {
                  setUseCustomWeights(e.target.checked);
                  if (!e.target.checked) {
                    setTasteWeights({});
                  }
                }}
              >
                自定义口味重量
              </Checkbox>
            </div>

            <div>
              <p style={{ marginBottom: 16, color: '#666' }}>
                已选择 {selectedTastes.length} 个口味
              </p>
              <div className="taste-grid">
                {tastes.map(taste => {
                  const isSelected = selectedTastes.includes(taste.id);
                  const customization = tasteCustomizations[taste.id] || {};
                  
                  return (
                    <div key={taste.id}>
                      <div className="taste-item">
                        <Checkbox
                          className="taste-checkbox"
                          checked={isSelected}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedTastes([...selectedTastes, taste.id]);
                              // 初始化重量为0
                              setTasteWeights(prev => ({
                                ...prev,
                                [taste.id]: 0
                              }));
                            } else {
                              setSelectedTastes(selectedTastes.filter(id => id !== taste.id));
                              // 移除重量记录
                              const newWeights = { ...tasteWeights };
                              delete newWeights[taste.id];
                              setTasteWeights(newWeights);
                              // 移除定制信息
                              const newCustomizations = { ...tasteCustomizations };
                              delete newCustomizations[taste.id];
                              setTasteCustomizations(newCustomizations);
                            }
                          }}
                        />
                        <span className="taste-name">{taste.name}</span>
                        <span style={{ marginLeft: 'auto', color: '#999', fontSize: '12px' }}>
                          {(taste.unitPrice || taste.cost || 0).toFixed(2)}元/克
                        </span>
                        {useCustomWeights && isSelected && (
                          <InputNumber
                            style={{ marginLeft: 8, width: 80 }}
                            value={tasteWeights[taste.id] || 0}
                            onChange={(value) => {
                              setTasteWeights(prev => ({
                                ...prev,
                                [taste.id]: value || 0
                              }));
                            }}
                            min={0}
                            step={1}
                            placeholder="克"
                          />
                        )}
                        {isSelected && (
                          <Button
                            type="text"
                            size="small"
                            icon={<span style={{ fontSize: '16px' }}>🔧</span>}
                            onClick={() => handleOpenCustomModal(taste)}
                            style={{ marginLeft: 8, padding: '0 4px' }}
                            title="定制此口味"
                          />
                        )}
                      </div>
                      {isSelected && customization.customNote && (
                        <div style={{ 
                          marginLeft: 32, 
                          marginTop: 4, 
                          fontSize: '12px', 
                          color: '#faad14',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}>
                          <span>💬</span>
                          <span>{customization.customNote}</span>
                          {customization.needSeparateProduction && (
                            <span style={{ 
                              marginLeft: 8, 
                              padding: '0 6px', 
                              background: 'rgba(250, 173, 20, 0.1)',
                              border: '1px solid rgba(250, 173, 20, 0.3)',
                              borderRadius: '4px',
                              fontSize: '11px'
                            }}>
                              需单独制作
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <Divider />

          <div className="form-section">
            <h3>实际价格</h3>
            <Form.Item
              label="实际价格（元）"
              name="actualPrice"
              rules={[{ required: true, message: '请输入实际价格' }]}
            >
              <Input 
                id="actual-price"
                name="actual-price"
                type="number" 
                placeholder="请输入实际价格" 
                step="0.01"
              />
            </Form.Item>
          </div>

          <Divider />

          <div className="form-section">
            <h3><CalculatorOutlined /> 费用计算</h3>
            {calculation.totalWeight > 0 && (
              <Card size="small" style={{ backgroundColor: '#f6f8fa' }}>
                <Space direction="vertical" style={{ width: '100%' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>总重量：</span>
                    <strong>{calculation.totalWeight.toFixed(1)} 克</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>总成本：</span>
                    <strong>¥{calculation.totalCost.toFixed(2)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#d1d5db' }}>利润：</span>
                    <strong style={{ color: calculation.profit >= 0 ? '#10b981' : '#ef4444' }}>
                      ¥{calculation.profit.toFixed(2)}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#d1d5db' }}>利润率：</span>
                    <strong style={{ color: calculation.profitRate >= 0 ? '#10b981' : '#ef4444' }}>
                      {calculation.profitRate.toFixed(1)}%
                    </strong>
                  </div>
                </Space>
              </Card>
            )}
          </div>

          <Divider style={{ borderColor: 'rgba(255, 216, 155, 0.2)' }} />

          <Form.Item>
            <Button 
              type="primary" 
              htmlType="submit" 
              size="large" 
              block
              icon={<ShoppingCartOutlined />}
              style={{
                height: '48px',
                fontSize: '16px',
                fontWeight: 600
              }}
            >
              确认录入订单
            </Button>
          </Form.Item>
        </Form>
      </Card>

      {/* 定制面板 Modal */}
      <Modal
        title={
          <span style={{ color: '#ffd89b', fontSize: '16px' }}>
            🔧 定制此口味 - {currentCustomizingTaste?.name || ''}
          </span>
        }
        open={customModalVisible}
        onOk={handleConfirmCustom}
        onCancel={handleCancelCustom}
        width={600}
        okText="确定"
        cancelText="取消"
        className="custom-order-modal"
        style={{ top: 20 }}
        modalRender={(modal) => (
          <div style={{
            background: 'rgba(15, 20, 37, 0.98)',
            borderRadius: '8px',
            border: '1px solid rgba(255, 216, 155, 0.3)',
            overflow: 'hidden'
          }}>
            {modal}
          </div>
        )}
      >
        <div style={{ padding: '16px 0', background: 'transparent' }}>
          {/* 定制说明输入 */}
          <div style={{ marginBottom: 24 }}>
            <label style={{ display: 'block', marginBottom: 8, color: '#ffd89b', fontWeight: 'bold' }}>
              定制说明：
            </label>
            <Input.TextArea
              value={currentCustomizingTaste?.customNote || ''}
              onChange={(e) => {
                setCurrentCustomizingTaste({
                  ...currentCustomizingTaste,
                  customNote: e.target.value
                });
              }}
              placeholder="请输入定制说明，如：少糖、不要奥利奥等"
              rows={3}
              style={{ 
                fontSize: '14px',
                background: 'rgba(42, 53, 85, 0.6)',
                border: '1px solid rgba(255, 216, 155, 0.3)',
                color: '#f8f9fa'
              }}
            />
          </div>

          {/* 快速标签 */}
          <div style={{ marginBottom: 24 }}>
            <label style={{ display: 'block', marginBottom: 8, color: '#ffd89b', fontWeight: 'bold' }}>
              💡 快速标签（点击添加到说明中）：
            </label>
            <div style={{ 
              display: 'flex', 
              flexWrap: 'wrap', 
              gap: '8px',
              padding: '12px',
              background: 'rgba(42, 53, 85, 0.6)',
              borderRadius: '8px',
              border: '1px solid rgba(255, 216, 155, 0.2)'
            }}>
              {customTags.map(tag => (
                <Button
                  key={tag}
                  size="small"
                  onClick={() => handleQuickTagClick(tag)}
                  style={{
                    background: 'rgba(255, 216, 155, 0.15)',
                    border: '1px solid rgba(255, 216, 155, 0.4)',
                    color: '#ffd89b',
                    fontWeight: '500'
                  }}
                >
                  {tag}
                </Button>
              ))}
            </div>
          </div>

          {/* 添加新标签 */}
          <div style={{ marginBottom: 24 }}>
            <label style={{ display: 'block', marginBottom: 8, color: '#ffd89b', fontWeight: 'bold' }}>
              💬 添加新标签：
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <Input
                value={newTagInput}
                onChange={(e) => setNewTagInput(e.target.value)}
                placeholder="输入新标签名称"
                onPressEnter={handleAddNewTag}
                style={{ 
                  flex: 1,
                  background: 'rgba(42, 53, 85, 0.6)',
                  border: '1px solid rgba(255, 216, 155, 0.3)',
                  color: '#f8f9fa'
                }}
              />
              <Button
                type="primary"
                onClick={handleAddNewTag}
                style={{
                  background: 'rgba(255, 216, 155, 0.2)',
                  border: '1px solid rgba(255, 216, 155, 0.4)',
                  color: '#ffd89b',
                  fontWeight: '500'
                }}
              >
                + 添加为快速标签
              </Button>
            </div>
          </div>

          {/* 我的常用标签 */}
          <div style={{ marginBottom: 24 }}>
            <label style={{ display: 'block', marginBottom: 8, color: '#ffd89b', fontWeight: 'bold' }}>
              📝 我的常用标签（点击 × 删除）：
            </label>
            <div style={{ 
              display: 'flex', 
              flexWrap: 'wrap', 
              gap: '8px',
              padding: '12px',
              background: 'rgba(42, 53, 85, 0.6)',
              borderRadius: '8px',
              border: '1px solid rgba(255, 216, 155, 0.2)',
              minHeight: '60px'
            }}>
              {customTags.length > 0 ? (
                customTags.map(tag => (
                  <div
                    key={tag}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '6px 10px',
                      background: 'rgba(255, 216, 155, 0.15)',
                      border: '1px solid rgba(255, 216, 155, 0.4)',
                      borderRadius: '4px',
                      color: '#ffd89b',
                      fontSize: '13px',
                      fontWeight: '500'
                    }}
                  >
                    <span>{tag}</span>
                    <span
                      onClick={() => handleDeleteTag(tag)}
                      style={{
                        cursor: 'pointer',
                        color: '#ff4d4f',
                        fontWeight: 'bold',
                        marginLeft: '4px',
                        fontSize: '16px'
                      }}
                    >
                      ×
                    </span>
                  </div>
                ))
              ) : (
                <span style={{ color: '#999', fontSize: '13px' }}>暂无常用标签</span>
              )}
            </div>
          </div>

          {/* 是否需要单独制作 */}
          <div>
            <Checkbox
              checked={currentCustomizingTaste?.needSeparateProduction || false}
              onChange={(e) => {
                setCurrentCustomizingTaste({
                  ...currentCustomizingTaste,
                  needSeparateProduction: e.target.checked
                });
              }}
              style={{ color: '#f8f9fa' }}
            >
              <span style={{ color: '#ffd89b', fontWeight: 'bold' }}>
                ☑️ 此口味需单独制作
              </span>
            </Checkbox>
            <div style={{ marginLeft: 24, marginTop: 4, fontSize: '12px', color: '#d1d5db' }}>
              （勾选后不会与其他订单混合）
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default OrderEntry;