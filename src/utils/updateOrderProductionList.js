// updateOrderProductionList.js - 更新订单制作清单中的口味名称

/**
 * 更新订单制作清单中的口味名称
 * 将"全口味"改为"全家福"
 * 确保逻辑和计算方式与全家福一致
 */
function updateOrderProductionList() {
  try {
    // 从localStorage获取订单数据
    const orders = JSON.parse(localStorage.getItem('orders') || '[]');
    
    // 遍历所有订单
    const updatedOrders = orders.map(order => {
      // 检查订单是否有制作清单
      if (order.productionList && Array.isArray(order.productionList)) {
        // 更新制作清单中的口味名称
        const updatedProductionList = order.productionList.map(item => {
          if (item.taste === '全口味') {
            // 将"全口味"改为"全家福"
            return { ...item, taste: '全家福' };
          }
          return item;
        });
        
        // 更新订单
        return {
          ...order,
          productionList: updatedProductionList,
          // 如果订单是全口味，标记为全家福订单
          isFamilyBox: order.isFamilyBox || order.productionList.some(item => item.taste === '全口味')
        };
      }
      
      // 检查订单是否直接有taste字段
      if (order.taste === '全口味') {
        return {
          ...order,
          taste: '全家福',
          isFamilyBox: true
        };
      }
      
      // 检查订单是否有selectedTastes字段
      if (order.selectedTastes && Array.isArray(order.selectedTastes)) {
        const updatedSelectedTastes = order.selectedTastes.map(taste => {
          if (taste.name === '全口味') {
            return { ...taste, name: '全家福' };
          }
          return taste;
        });
        
        return {
          ...order,
          selectedTastes: updatedSelectedTastes,
          isFamilyBox: order.isFamilyBox || order.selectedTastes.some(taste => taste.name === '全口味')
        };
      }
      
      return order;
    });
    
    // 保存更新后的订单数据
    localStorage.setItem('orders', JSON.stringify(updatedOrders));
    
    console.log(`成功更新了 ${updatedOrders.length} 个订单中的制作清单口味名称`);
    console.log('已将"全口味"改为"全家福"，并确保逻辑和计算方式与全家福一致');
    
    return true;
  } catch (error) {
    console.error('更新订单制作清单口味名称失败:', error);
    return false;
  }
}

// 执行更新
if (typeof window !== 'undefined') {
  // 在浏览器环境中执行
  updateOrderProductionList();
} else {
  // 在Node.js环境中导出函数
  module.exports = updateOrderProductionList;
}
