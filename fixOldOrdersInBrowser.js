// 在浏览器控制台中运行此脚本以修复1月3号到1月19号的订单数据

// 定义日期范围
const startDate = dayjs('2026-01-03');
const endDate = dayjs('2026-01-19');

// 从localStorage获取所有订单
const allOrders = JSON.parse(localStorage.getItem('orders') || '[]');

// 筛选出1月3号到1月19号的订单
const ordersToFix = allOrders.filter(order => {
  const orderDate = dayjs(order.orderDate || order.createdAt);
  return orderDate.isAfter(startDate.startOf('day')) && orderDate.isBefore(endDate.endOf('day'));
});

console.log(`找到 ${ordersToFix.length} 个需要修复的订单`);

// 修复每个订单
ordersToFix.forEach(order => {
  console.log(`修复订单: ${order.id}`);
  
  // 计算总重量
  const totalWeight = order.totalWeight || 0;
  
  // 计算独立包装数量
  const independentPackagingCount = Math.ceil(totalWeight / 12.5);
  
  // 计算外包装和纸箱的选择
  let outerPackagingType = '外包装';
  let cartonPackagingType = '纸皮箱';
  let outerPackagingCount = 1;
  let cartonCount = 1;
  
  if (totalWeight <= 100) {
    outerPackagingType = '100G包装';
    cartonPackagingType = '100G纸箱';
  } else if (totalWeight > 309) {
    outerPackagingCount = 2;
  }
  
  // 更新订单数据
  const updatedOrder = {
    ...order,
    actualShippingCost: 3, // 运费：3元
    independentPackagingCount,
    outerPackagingCount,
    cartonCount,
    outerPackagingType,
    cartonPackagingType
  };
  
  // 保存更新后的订单
  const index = allOrders.findIndex(o => o.id === order.id);
  if (index !== -1) {
    allOrders[index] = updatedOrder;
    console.log(`订单 ${order.id} 修复成功`);
  } else {
    console.log(`订单 ${order.id} 未找到`);
  }
});

// 保存所有订单回localStorage
localStorage.setItem('orders', JSON.stringify(allOrders));
console.log('修复完成，已保存所有订单');
