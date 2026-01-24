// 在浏览器控制台中运行此脚本以通过页面元素修复全家福订单

// 定义日期范围
const startDate = dayjs('2026-01-03');
const endDate = dayjs('2026-01-19');

// 步骤1：使用提供的CSS选择器获取页面元素
const cssSelector = '.ant-table-row:nth-child(6) .ant-space .ant-tag';
const familyBoxElement = document.querySelector(cssSelector);

console.log('尝试获取页面元素...');
if (familyBoxElement) {
  console.log('成功获取元素:', familyBoxElement.textContent);
  
  // 步骤2：获取包含此元素的订单行
  const orderRow = familyBoxElement.closest('.ant-table-row');
  if (orderRow) {
    console.log('找到订单行');
    
    // 步骤3：从订单行中提取订单ID
    // 注意：这里的选择器需要根据实际页面结构调整
    const orderIdElement = orderRow.querySelector('td:first-child');
    if (orderIdElement) {
      const orderId = orderIdElement.textContent.trim();
      console.log('提取到订单ID:', orderId);
      
      // 步骤4：从localStorage获取所有订单
      const allOrders = JSON.parse(localStorage.getItem('orders') || '[]');
      console.log(`总订单数: ${allOrders.length}`);
      
      // 步骤5：筛选1月3号-1月19号期间且6元以上的订单
      const ordersToFix = allOrders.filter(order => {
        // 检查日期范围
        const orderDate = dayjs(order.orderDate || order.createdAt);
        const isInDateRange = orderDate.isAfter(startDate.startOf('day')) && orderDate.isBefore(endDate.endOf('day'));
        
        // 检查支付金额是否为6元以上
        const price = order.actualPrice || order.price || 0;
        const is6yuanOrMore = price >= 6;
        
        // 检查是否包含全家福标签
        const isFamilyBox = 
          order.isFamilyBox || 
          order.taste === '全家福' || 
          (order.tastes && order.tastes.includes('全家福')) ||
          (order.selectedTastes && order.selectedTastes.some(taste => 
            taste === '全家福' || (typeof taste === 'object' && taste.name === '全家福')
          ));
        
        return isInDateRange && is6yuanOrMore && isFamilyBox;
      });
      
      console.log(`找到 ${ordersToFix.length} 个符合条件的全家福订单`);
      
      // 步骤6：修复每个订单的原材料成本
      ordersToFix.forEach(order => {
        console.log(`修复订单: ${order.id}, 客户: ${order.customerName}, 金额: ${order.actualPrice || order.price}`);
        
        // 计算总重量
        const totalWeight = order.totalWeight || order.packageSize || 150; // 默认为150
        console.log(`计算总重量: ${totalWeight}`);
        
        // 计算原材料成本
        const averageCostPerGram = 0.0166;
        const materialCost = totalWeight * averageCostPerGram;
        console.log(`计算原材料成本: ${materialCost}`);
        
        // 计算包装成本
        const packagingCost = order.packagingCost || 0.9;
        console.log(`包装成本: ${packagingCost}`);
        
        // 计算运费
        const shippingCost = order.actualShippingCost || 3;
        console.log(`运费: ${shippingCost}`);
        
        // 计算总成本和利润
        const totalCost = materialCost + packagingCost + shippingCost;
        const price = order.actualPrice || order.price || 0;
        const profit = price - totalCost;
        
        console.log(`总成本: ${totalCost}, 利润: ${profit}`);
        
        // 更新订单数据
        order.materialCost = materialCost;
        order.totalCost = totalCost;
        order.profit = profit;
        
        console.log(`订单 ${order.id} 修复成功`);
      });
      
      // 步骤7：保存更新后的订单回localStorage
      localStorage.setItem('orders', JSON.stringify(allOrders));
      console.log('所有订单已保存回localStorage');
      
      // 步骤8：验证修复结果
      const fixedOrders = allOrders.filter(order => {
        const orderDate = dayjs(order.orderDate || order.createdAt);
        const isInDateRange = orderDate.isAfter(startDate.startOf('day')) && orderDate.isBefore(endDate.endOf('day'));
        const price = order.actualPrice || order.price || 0;
        const is6yuanOrMore = price >= 6;
        const isFamilyBox = 
          order.isFamilyBox || 
          order.taste === '全家福' || 
          (order.tastes && order.tastes.includes('全家福')) ||
          (order.selectedTastes && order.selectedTastes.some(taste => 
            taste === '全家福' || (typeof taste === 'object' && taste.name === '全家福')
          ));
        return isInDateRange && is6yuanOrMore && isFamilyBox;
      });
      
      console.log('修复后的订单状态:');
      fixedOrders.forEach(order => {
        console.log(`订单: ${order.id}, 客户: ${order.customerName}, 原材料成本: ¥${order.materialCost.toFixed(2)}`);
      });
    } else {
      console.error('无法提取订单ID');
    }
  } else {
    console.error('无法找到包含此元素的订单行');
  }
} else {
  console.error('无法找到指定的元素');
  console.log('尝试使用其他方式识别全家福订单...');
  
  // 如果无法找到元素，使用备用方法
  const allOrders = JSON.parse(localStorage.getItem('orders') || '[]');
  const ordersToFix = allOrders.filter(order => {
    const orderDate = dayjs(order.orderDate || order.createdAt);
    const isInDateRange = orderDate.isAfter(startDate.startOf('day')) && orderDate.isBefore(endDate.endOf('day'));
    const price = order.actualPrice || order.price || 0;
    const is6yuanOrMore = price >= 6;
    const isFamilyBox = 
      order.isFamilyBox || 
      order.taste === '全家福' || 
      (order.tastes && order.tastes.includes('全家福')) ||
      (order.selectedTastes && order.selectedTastes.some(taste => 
        taste === '全家福' || (typeof taste === 'object' && taste.name === '全家福')
      ));
    return isInDateRange && is6yuanOrMore && isFamilyBox;
  });
  
  console.log(`找到 ${ordersToFix.length} 个符合条件的全家福订单`);
  // 后续修复逻辑与前面相同...
}

console.log('脚本执行完成');
