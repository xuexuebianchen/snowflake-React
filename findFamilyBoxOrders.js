const fs = require('fs');
const path = require('path');

// 读取订单数据文件
const ordersPath = path.join(__dirname, 'snowflake-data-2026-01-23.json');

if (fs.existsSync(ordersPath)) {
  const data = JSON.parse(fs.readFileSync(ordersPath, 'utf8'));
  
  if (data.orders) {
    console.log('总订单数:', data.orders.length);
    
    // 搜索所有可能的全家福订单
    const familyBoxOrders = data.orders.filter(order => {
      // 检查多个字段
      return order.taste === '全家福' ||
             (order.tastes && order.tastes.includes('全家福')) ||
             (order.selectedTastes && order.selectedTastes.some(taste => 
               taste === '全家福' || (typeof taste === 'object' && taste.name === '全家福')
             ));
    });
    
    console.log('\n找到全家福订单数量:', familyBoxOrders.length);
    familyBoxOrders.forEach(order => {
      console.log('ID:', order.id, '客户:', order.customerName, '金额:', order.price, '口味:', order.taste);
    });
    
    // 搜索金额6元以上的订单
    const highValueOrders = data.orders.filter(order => {
      const price = order.price || order.actualPrice || 0;
      return price >= 6;
    });
    
    console.log('\n金额6元以上的订单数量:', highValueOrders.length);
    highValueOrders.slice(0, 10).forEach(order => {
      console.log('ID:', order.id, '客户:', order.customerName, '金额:', order.price, '口味:', order.taste);
    });
  }
} else {
  console.log('订单数据文件不存在');
}
