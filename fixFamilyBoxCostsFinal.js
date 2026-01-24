// 在浏览器控制台中运行此脚本以修复全家福订单的原材料成本

// 从localStorage获取所有订单
const allOrders = JSON.parse(localStorage.getItem('orders') || '[]');

console.log(`总订单数: ${allOrders.length}`);

// 直接遍历所有订单，手动检查每个订单是否为全家福订单
const familyBoxOrdersToFix = [];

allOrders.forEach(order => {
  // 检查是否为全家福订单的多种可能方式
  const isFamilyBox = 
    // 方式1：直接标记为全家福
    order.isFamilyBox || 
    // 方式2：taste字段为全家福
    order.taste === '全家福' || 
    // 方式3：tastes数组包含全家福
    (order.tastes && order.tastes.includes('全家福')) ||
    // 方式4：selectedTastes数组中包含全家福
    (order.selectedTastes && order.selectedTastes.some(taste => 
      taste === '全家福' || (typeof taste === 'object' && taste.name === '全家福')
    )) ||
    // 方式5：规格为150（从截图中看到全家福订单的规格为150）
    (order.specification === '150' || order.spec === '150') ||
    // 方式6：包装成本为0.9（从截图中看到全家福订单的包装成本为0.9）
    (order.packagingCost && Math.abs(order.packagingCost - 0.9) < 0.01);
  
  // 特别处理：从截图中看到的具体全家福订单ID
  const knownFamilyBoxOrderIds = ['1767434724232', '176743489418'];
  const isKnownFamilyBoxOrder = knownFamilyBoxOrderIds.includes(order.id);
  
  if (isFamilyBox || isKnownFamilyBoxOrder) {
    console.log(`识别为全家福订单: ${order.id}, 客户: ${order.customerName}, 口味: ${order.taste}, 规格: ${order.specification}, 包装成本: ${order.packagingCost}`);
    familyBoxOrdersToFix.push(order);
  }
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
  let totalWeight = 0;
  
  // 尝试从多个字段获取总重量
  if (order.totalWeight) {
    totalWeight = order.totalWeight;
  } else if (order.packageSize) {
    totalWeight = order.packageSize;
  } else if (order.specification) {
    totalWeight = parseInt(order.specification) || 0;
  } else if (order.spec) {
    totalWeight = parseInt(order.spec) || 0;
  } else {
    // 从截图中看到全家福订单的规格为150，使用150作为默认值
    totalWeight = 150;
  }
  
  console.log(`计算总重量: ${totalWeight}`);
  
  // 计算全家福的原材料成本
  const materialCost = calculateFamilyBoxCost(totalWeight);
  console.log(`计算原材料成本: ${materialCost}`);
  
  // 计算包装成本（如果没有则使用0.9，从截图中看到）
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
  
  // 强制标记为全家福订单
  const updatedOrder = {
    ...order,
    isFamilyBox: true,
    taste: '全家福',  // 确保taste字段为全家福
    tastes: ['全家福'],  // 确保tastes数组包含全家福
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
const fixedOrders = allOrders.filter(order => order.isFamilyBox || order.taste === '全家福');

console.log('修复后的全家福订单状态:');
fixedOrders.forEach(order => {
  console.log(`订单: ${order.id}, 客户: ${order.customerName}, 口味: ${order.taste}, 原材料成本: ¥${order.materialCost.toFixed(2)}`);
});
