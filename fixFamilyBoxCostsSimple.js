// 在浏览器控制台中运行此脚本以修复全家福订单的原材料成本

// 从localStorage获取所有订单
const allOrders = JSON.parse(localStorage.getItem('orders') || '[]');

console.log(`总订单数: ${allOrders.length}`);

// 直接指定需要修复的全家福订单ID（从截图中获取）
const familyBoxOrderIds = ['1767434724232', '176743489418'];

// 根据ID筛选出需要修复的订单
const familyBoxOrdersToFix = allOrders.filter(order => {
  const isFamilyBoxById = familyBoxOrderIds.includes(order.id);
  
  // 同时保留其他识别方式
  const isFamilyBoxByTag = 
    order.isFamilyBox || 
    order.taste === '全家福' || 
    (order.tastes && order.tastes.includes('全家福')) ||
    (order.selectedTastes && order.selectedTastes.some(taste => 
      taste === '全家福' || (typeof taste === 'object' && taste.name === '全家福')
    ));
  
  return isFamilyBoxById || isFamilyBoxByTag;
});

console.log(`找到 ${familyBoxOrdersToFix.length} 个全家福订单`);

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
  const totalWeight = order.totalWeight || order.packageSize || 150; // 默认为150
  console.log(`计算总重量: ${totalWeight}`);
  
  // 计算全家福的原材料成本
  const materialCost = calculateFamilyBoxCost(totalWeight);
  console.log(`计算原材料成本: ${materialCost}`);
  
  // 计算包装成本
  const packagingCost = order.packagingCost || 0.9;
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
    isFamilyBox: true,
    taste: '全家福',  // 确保taste字段为全家福
    materialCost,
    packagingCost,
    actualShippingCost: shippingCost,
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
const fixedOrders = allOrders.filter(order => familyBoxOrderIds.includes(order.id));

console.log('修复后的全家福订单状态:');
fixedOrders.forEach(order => {
  console.log(`订单: ${order.id}, 客户: ${order.customerName}, 口味: ${order.taste}, 原材料成本: ¥${order.materialCost.toFixed(2)}`);
});
