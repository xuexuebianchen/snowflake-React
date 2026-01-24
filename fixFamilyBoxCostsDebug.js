// 在浏览器控制台中运行此脚本以修复全家福订单的原材料成本

// 从localStorage获取所有订单
let allOrders = JSON.parse(localStorage.getItem('orders') || '[]');

console.log(`总订单数: ${allOrders.length}`);

// 直接处理指定的全家福订单（从截图中获取）
const targetOrderId = '1767434724232';

// 查找目标订单
const targetOrder = allOrders.find(order => order.id === targetOrderId);

if (targetOrder) {
  console.log(`找到目标订单: ${targetOrder.id}, 客户: ${targetOrder.customerName}, 当前原材料成本: ${targetOrder.materialCost}`);
  
  // 计算总重量
  const totalWeight = targetOrder.totalWeight || targetOrder.packageSize || 150; // 默认为150
  console.log(`计算总重量: ${totalWeight}`);
  
  // 计算全家福的原材料成本
  const averageCostPerGram = 0.0166;
  const materialCost = totalWeight * averageCostPerGram;
  console.log(`计算原材料成本: ${materialCost}`);
  
  // 计算包装成本
  const packagingCost = targetOrder.packagingCost || 0.9;
  console.log(`包装成本: ${packagingCost}`);
  
  // 计算运费
  const shippingCost = targetOrder.actualShippingCost || 3;
  console.log(`运费: ${shippingCost}`);
  
  // 计算总成本
  const totalCost = materialCost + packagingCost + shippingCost;
  console.log(`总成本: ${totalCost}`);
  
  // 计算利润
  const price = targetOrder.actualPrice || targetOrder.price || 19.9;
  const profit = price - totalCost;
  console.log(`利润: ${profit}`);
  
  // 更新订单数据
  const updatedOrder = {
    ...targetOrder,
    materialCost,
    totalCost,
    profit
  };
  
  // 替换原始订单
  const index = allOrders.findIndex(order => order.id === targetOrderId);
  if (index !== -1) {
    allOrders[index] = updatedOrder;
    console.log(`订单 ${targetOrderId} 已更新`);
    
    // 保存回localStorage
    localStorage.setItem('orders', JSON.stringify(allOrders));
    console.log('订单已保存到localStorage');
    
    // 验证保存是否成功
    const savedOrders = JSON.parse(localStorage.getItem('orders') || '[]');
    const savedOrder = savedOrders.find(order => order.id === targetOrderId);
    console.log(`保存后的订单原材料成本: ${savedOrder?.materialCost}`);
  }
} else {
  console.log(`未找到订单: ${targetOrderId}`);
  
  // 打印所有订单ID以调试
  console.log('所有订单ID:');
  allOrders.forEach(order => {
    console.log(`订单ID: ${order.id}, 客户: ${order.customerName}, 口味: ${order.taste}`);
  });
}

console.log('修复完成');
