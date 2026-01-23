// updateOrderTastes.js - 批量修改历史订单中的口味名称
import DataService from './dataService';

// 口味名称映射关系
const tasteNameMap = {
  '随机': '中奖',
  '双倍厚乳芒果': '厚乳芒果坚果',
  '四倍巧克力布朗尼': '4倍巧克力布朗尼',
  // '全口味': ''  // 用户没有明确说明要改成什么
};

// 更新历史订单中的口味名称
export const updateOrderTastes = () => {
  try {
    // 获取所有历史订单
    const orders = DataService.orders.getAll();
    
    if (orders.length === 0) {
      console.log('没有找到历史订单');
      return;
    }
    
    let updatedCount = 0;
    
    // 遍历所有订单
    orders.forEach(order => {
      // 检查订单是否有选中的口味
      if (order.selectedTastes && Array.isArray(order.selectedTastes)) {
        let orderUpdated = false;
        
        // 遍历订单中的每个口味
        order.selectedTastes.forEach(taste => {
          // 检查口味名称是否需要更新
          if (tasteNameMap[taste.name]) {
            // 更新口味名称
            taste.name = tasteNameMap[taste.name];
            orderUpdated = true;
          }
        });
        
        // 如果订单有更新，保存更新后的订单
        if (orderUpdated) {
          DataService.orders.update(order.id, order);
          updatedCount++;
        }
      }
    });
    
    console.log(`成功更新了 ${updatedCount} 个订单的口味名称`);
    return updatedCount;
  } catch (error) {
    console.error('更新订单口味名称时出错:', error);
    return 0;
  }
};

// 自动同步口味名称的函数
// 当基础设置中的口味名称改变时，调用此函数更新所有相关订单和配方
export const syncOrderTastesWithSettings = () => {
  try {
    // 获取所有口味设置
    const tasteSettings = DataService.tastes.getAll();
    
    if (tasteSettings.length === 0) {
      console.log('没有找到口味设置');
      return;
    }
    
    // 创建口味ID到名称的映射
    const tasteIdNameMap = {};
    tasteSettings.forEach(taste => {
      tasteIdNameMap[taste.id] = taste.name;
    });
    
    // 同步更新订单中的口味名称
    const orders = DataService.orders.getAll();
    let updatedOrdersCount = 0;
    
    if (orders.length > 0) {
      // 遍历所有订单
      orders.forEach(order => {
        // 检查订单是否有选中的口味
        if (order.selectedTastes && Array.isArray(order.selectedTastes)) {
          let orderUpdated = false;
          
          // 遍历订单中的每个口味
          order.selectedTastes.forEach(taste => {
            // 检查口味ID是否在设置中存在
            if (tasteIdNameMap[taste.id]) {
              // 如果订单中的口味名称与设置中的不一致，更新它
              if (taste.name !== tasteIdNameMap[taste.id]) {
                taste.name = tasteIdNameMap[taste.id];
                orderUpdated = true;
              }
            }
          });
          
          // 如果订单有更新，保存更新后的订单
          if (orderUpdated) {
            DataService.orders.update(order.id, order);
            updatedOrdersCount++;
          }
        }
      });
    }
    
    // 同步更新配方中的口味名称
    const recipes = DataService.recipes.getAll();
    let updatedRecipesCount = 0;
    
    if (recipes.length > 0) {
      // 遍历所有配方
      recipes.forEach(recipe => {
        // 查找对应的口味设置（通过名称匹配）
        const matchingTaste = tasteSettings.find(taste => taste.name === recipe.name);
        if (matchingTaste) {
          // 如果配方名称与口味名称不一致，更新配方名称
          if (recipe.name !== matchingTaste.name) {
            const updatedRecipe = {
              ...recipe,
              name: matchingTaste.name
            };
            const result = DataService.recipes.update(recipe.id, updatedRecipe);
            if (result) {
              updatedRecipesCount++;
            }
          }
        }
      });
    }
    
    console.log(`成功同步了 ${updatedOrdersCount} 个订单和 ${updatedRecipesCount} 个配方的口味名称`);
    return { orders: updatedOrdersCount, recipes: updatedRecipesCount };
  } catch (error) {
    console.error('同步口味名称时出错:', error);
    return { orders: 0, recipes: 0 };
  }
};

// 调用批量更新函数
if (typeof window !== 'undefined') {
  // 在浏览器环境中，可以通过调用 updateOrderTastes() 来执行更新
  window.updateOrderTastes = updateOrderTastes;
  window.syncOrderTastesWithSettings = syncOrderTastesWithSettings;
} else {
  // 在Node.js环境中，直接执行更新
  updateOrderTastes();
}

// 导出默认对象
const orderTasteUpdater = { updateOrderTastes, syncOrderTastesWithSettings };
export default orderTasteUpdater;