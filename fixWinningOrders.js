// 在浏览器控制台中运行此脚本以修复1月3号到1月19号的中奖订单

// 定义日期范围
const startDate = dayjs('2026-01-03');
const endDate = dayjs('2026-01-19');

// 从localStorage获取所有订单
const allOrders = JSON.parse(localStorage.getItem('orders') || '[]');

console.log(`总订单数: ${allOrders.length}`);

// 筛选出1月3号到1月19号期间总量为100克且支付金额是5元的订单
const ordersToFix = allOrders.filter(order => {
  const orderDate = dayjs(order.orderDate || order.createdAt);
  const isInDateRange = orderDate.isAfter(startDate.startOf('day')) && orderDate.isBefore(endDate.endOf('day'));
  
  // 检查总量是否为100克
  const totalWeight = order.totalWeight || order.packageSize || 0;
  const is100g = Math.abs(totalWeight - 100) < 0.1; // 允许小误差
  
  // 检查支付金额是否为5元
  const price = order.actualPrice || order.price || 0;
  const is5yuan = Math.abs(price - 5) < 0.01; // 允许小误差
  
  return isInDateRange && is100g && is5yuan;
});

console.log(`找到 ${ordersToFix.length} 个需要修改为中奖口味的订单`);

// 打印需要修复的订单详情
ordersToFix.forEach(order => {
  console.log(`待修复订单: ${order.id}, 客户: ${order.customerName}, 当前口味: ${order.taste || '未知'}`);
});

// 修复每个符合条件的订单
ordersToFix.forEach(order => {
  console.log(`修复订单: ${order.id}, 客户: ${order.customerName}`);
  
  // 计算总重量
  const totalWeight = order.totalWeight || order.packageSize || 100;
  
  // 计算独立包装数量
  const independentPackagingCount = Math.ceil(totalWeight / 12.5);
  
  // 计算外包装和纸箱的选择（总量为100克，使用100G包装和100G纸箱）
  const outerPackagingType = '100G包装';
  const cartonPackagingType = '100G纸箱';
  const outerPackagingCount = 1;
  const cartonCount = 1;
  
  // 计算中奖口味的成本（根据之前的修改，中奖口味的成本和全家福一样）
  const calculateWinningTasteCost = (totalWeight) => {
    // 使用全口味平均成本
    const averageCostPerGram = 0.0175;
    return totalWeight * averageCostPerGram;
  };
  
  // 计算原材料成本
  const materialCost = calculateWinningTasteCost(totalWeight);
  
  // 计算包装成本（从截图中看到是0.72）
  const packagingCost = 0.72;
  
  // 计算总成本
  const totalCost = materialCost + packagingCost + 3; // 运费3元
  
  // 计算利润
  const profit = 5 - totalCost; // 支付金额5元
  
  // 更新订单数据
  const updatedOrder = {
    ...order,
    // 将口味改为中奖
    taste: '中奖',
    tastes: ['中奖'],
    selectedTastes: [{ id: 'winning', name: '中奖', weight: totalWeight }],
    
    // 更新包装信息
    independentPackagingCount,
    outerPackagingCount,
    cartonCount,
    outerPackagingType,
    cartonPackagingType,
    
    // 更新成本信息
    materialCost,
    packagingCost,
    actualShippingCost: 3,
    totalCost,
    profit
  };
  
  // 保存更新后的订单
  const index = allOrders.findIndex(o => o.id === order.id);
  if (index !== -1) {
    allOrders[index] = updatedOrder;
    console.log(`订单 ${order.id} 修复成功，已改为中奖口味`);
  } else {
    console.log(`订单 ${order.id} 未找到`);
  }
});

// 保存所有订单回localStorage
localStorage.setItem('orders', JSON.stringify(allOrders));
console.log('中奖订单修复完成，已保存所有订单');

// 验证修复结果
const fixedOrders = allOrders.filter(order => {
  const orderDate = dayjs(order.orderDate || order.createdAt);
  const isInDateRange = orderDate.isAfter(startDate.startOf('day')) && orderDate.isBefore(endDate.endOf('day'));
  const totalWeight = order.totalWeight || order.packageSize || 0;
  const is100g = Math.abs(totalWeight - 100) < 0.1;
  const price = order.actualPrice || order.price || 0;
  const is5yuan = Math.abs(price - 5) < 0.01;
  return isInDateRange && is100g && is5yuan;
});

console.log('修复后的订单状态:');
fixedOrders.forEach(order => {
  console.log(`订单: ${order.id}, 客户: ${order.customerName}, 口味: ${order.taste}`);
});
