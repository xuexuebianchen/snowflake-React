// update-orders.js - 更新订单中的全口味为全家福
const fs = require('fs');
const path = require('path');

// 模拟localStorage操作
const localStorage = {
  getItem: (key) => {
    try {
      const data = fs.readFileSync(path.join(__dirname, `localStorage_${key}.json`), 'utf8');
      return data;
    } catch (error) {
      return null;
    }
  },
  setItem: (key, value) => {
    try {
      fs.writeFileSync(path.join(__dirname, `localStorage_${key}.json`), value);
      return true;
    } catch (error) {
      console.error('Error writing to localStorage:', error);
      return false;
    }
  }
};

// 从浏览器localStorage导出数据的函数
function exportLocalStorage() {
  console.log('请在浏览器控制台中运行以下代码，将localStorage数据导出：');
  console.log('');
  console.log('const orders = JSON.parse(localStorage.getItem("orders") || "[]");');
  console.log('console.log(JSON.stringify(orders));');
  console.log('');
  console.log('然后将输出的JSON数据保存到 orders.json 文件中。');
}

// 更新订单数据
function updateOrders() {
  try {
    // 从orders.json文件读取数据
    const ordersData = fs.readFileSync(path.join(__dirname, 'orders.json'), 'utf8');
    const orders = JSON.parse(ordersData);
    
    console.log(`开始更新 ${orders.length} 个订单...`);
    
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
    fs.writeFileSync(path.join(__dirname, 'updated_orders.json'), JSON.stringify(updatedOrders, null, 2));
    
    const familyBoxOrders = updatedOrders.filter(order => order.isFamilyBox).length;
    console.log(`成功更新了 ${updatedOrders.length} 个订单`);
    console.log(`其中 ${familyBoxOrders} 个被标记为全家福订单`);
    console.log('');
    console.log('请在浏览器控制台中运行以下代码，将更新后的数据导入：');
    console.log('');
    console.log('const updatedOrders = /* 粘贴 updated_orders.json 文件中的内容 */;');
    console.log('localStorage.setItem("orders", JSON.stringify(updatedOrders));');
    console.log('location.reload();');
    
  } catch (error) {
    console.error('更新失败:', error);
    exportLocalStorage();
  }
}

// 运行更新
updateOrders();
