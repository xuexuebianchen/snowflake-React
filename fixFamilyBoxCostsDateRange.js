// 在浏览器控制台中运行此脚本以修复1月3号-1月19号期间的全家福订单原材料成本

// 定义日期范围
const startDate = dayjs('2026-01-03');
const endDate = dayjs('2026-01-19');

// 从localStorage获取所有订单
const allOrders = JSON.parse(localStorage.getItem('orders') || '[]');

console.log(`总订单数: ${allOrders.length}`);

// 筛选出1月3号-1月19号期间支付金额6元以上并标签为全家福的订单
const familyBoxOrdersToFix = allOrders.filter(order => {
  // 检查日期范围
  const orderDate = dayjs(order.orderDate || order.createdAt);
  const isInDateRange = orderDate.isAfter(startDate.startOf('day')) && orderDate.isBefore(endDate.endOf('day'));
  
  // 检查是否为全家福订单
  const isFamilyBox = 
    order.isFamilyBox || 
    order.taste === '全家福' || 
    (order.tastes && order.tastes.includes('全家福')) ||
    (order.selectedTastes && order.selectedTastes.some(taste => 
      taste === '全家福' || (typeof taste === 'object' && taste.name === '全家福')
    ));
  
  // 检查支付金额是否为6元以上
  const price = order.actualPrice || order.price || 0;
  const is6yuanOrMore = price >= 6;
  
  // 打印识别过程
  if (isInDateRange && isFamilyBox && is6yuanOrMore) {
    console.log(`识别为目标订单: ${order.id}, 客户: ${order.customerName}, 日期: ${order.orderDate}, 金额: ${price}, 口味: ${order.taste}`);
  }
  
  return isInDateRange && isFamilyBox && is6yuanOrMore;
});

console.log(`找到 ${familyBoxOrdersToFix.length} 个需要修复的全家福订单`);

// 计算全家福的成本
const calculateFamilyBoxCost = (totalWeight) => {
  // 使用全口味平均成本（从用户提供的信息）
  const averageCostPerGram = 0.0166;
  return totalWeight * averageCostPerGram;
};

// 修复每个全家福订单
familyBoxOrdersToFix.forEach(order => {
  console.log(`修复全家福订单: ${order.id}, 客户: ${order.customerName}`);
  
  // 计算总重量
  const totalWeight = order.totalWeight || order.packageSize || parseInt(order.specification) || 0;
  console.log(`计算总重量: ${totalWeight}`);
  
  // 计算全家福的原材料成本
  const materialCost = calculateFamilyBoxCost(totalWeight);
  console.log(`计算原材料成本: ${materialCost}`);
  
  // 计算包装成本
  const packagingCost = order.packagingCost || 0;
  console.log(`包装成本: ${packagingCost}`);
  
  // 计算运费
  const shippingCost = order.actualShippingCost || 3;
  console.log(`运费: ${shippingCost}`);
  
  // 计算总成本
  const totalCost = materialCost + packagingCost + shippingCost;
  console.log(`总成本: ${totalCost}`);
  
  // 计算利润
  const price = order.actualPrice || order.price || 0;
  const profit = price - totalCost;
  console.log(`利润: ${profit}`);
  
  // 更新订单数据
  const updatedOrder = {
    ...order,
    materialCost,
    totalCost,
    profit
  };
  
  // 保存更新后的订单
  const index = allOrders.findIndex(o => o.id === order.id);
  if (index !== -1) {
    allOrders[index] = updatedOrder;
    console.log(`全家福订单 ${order.id} 修复成功，原材料成本: ¥${materialCost.toFixed(2)}`);
  } else {
    console.log(`全家福订单 ${order.id} 未找到`);
  }
});

// 保存所有订单回localStorage
localStorage.setItem('orders', JSON.stringify(allOrders));
console.log('全家福订单成本修复完成，已保存所有订单');

// 验证修复结果
const fixedOrders = allOrders.filter(order => {
  const orderDate = dayjs(order.orderDate || order.createdAt);
  const isInDateRange = orderDate.isAfter(startDate.startOf('day')) && orderDate.isBefore(endDate.endOf('day'));
  
  const isFamilyBox = 
    order.isFamilyBox || 
    order.taste === '全家福' || 
    (order.tastes && order.tastes.includes('全家福')) ||
    (order.selectedTastes && order.selectedTastes.some(taste => 
      taste === '全家福' || (typeof taste === 'object' && taste.name === '全家福')
    ));
  
  const price = order.actualPrice || order.price || 0;
  const is6yuanOrMore = price >= 6;
  
  return isInDateRange && isFamilyBox && is6yuanOrMore;
});

console.log('修复后的订单状态:');
fixedOrders.forEach(order => {
  console.log(`订单: ${order.id}, 客户: ${order.customerName}, 原材料成本: ¥${order.materialCost.toFixed(2)}`);
});
