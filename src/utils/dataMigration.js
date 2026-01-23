/**
 * 数据迁移脚本
 * 将原项目的localStorage数据转换为React项目可用的格式
 */

// 导出所有localStorage数据为JSON文件
function exportLocalStorageData() {
  console.log('导出localStorage数据...');
  
  // 收集所有数据
  const allData = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key) {
      try {
        const value = JSON.parse(localStorage.getItem(key));
        allData[key] = value;
      } catch (error) {
        // 处理无法解析为JSON的数据
        const value = localStorage.getItem(key);
        allData[key] = value;
      }
    }
  }
  
  // 创建下载链接
  const dataStr = JSON.stringify(allData, null, 2);
  const dataBlob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(dataBlob);
  
  // 创建下载链接并点击
  const link = document.createElement('a');
  link.href = url;
  link.download = `localStorage_backup_${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  URL.revokeObjectURL(url);
  console.log('localStorage数据导出完成');
}

// 迁移主函数
export function migrateData() {
  console.log('开始数据迁移...');
  
  // 记录迁移前的数据
  console.log('迁移前localStorage数据:', Object.keys(localStorage));
  
  // 备份原始数据
  exportLocalStorageData();
  
  try {
    // 1. 迁移订单数据
    const ordersMigrated = migrateOrders();
    console.log('订单迁移完成:', ordersMigrated);
    
    // 2. 迁移口味数据
    const tastesMigrated = migrateTastes();
    console.log('口味迁移完成:', tastesMigrated);
    
    // 3. 迁移配方数据
    const recipesMigrated = migrateRecipes();
    console.log('配方迁移完成:', recipesMigrated);
    
    // 4. 迁移原材料数据
    const materialsMigrated = migrateMaterials();
    console.log('原材料迁移完成:', materialsMigrated);
    
    // 5. 迁移购买历史记录
    const purchasesMigrated = migratePurchases();
    console.log('购买历史迁移完成:', purchasesMigrated);
    
    // 6. 迁移生产记录
    const productionRecordsMigrated = migrateProductionRecords();
    console.log('生产记录迁移完成:', productionRecordsMigrated);
    
    // 7. 迁移包装库存数据
    const packagingMigrated = migratePackaging();
    console.log('包装库存迁移完成:', packagingMigrated);
    
    // 8. 迁移系统设置数据
    const settingsMigrated = migrateSettings();
    console.log('系统设置迁移完成:', settingsMigrated);
    
    // 设置迁移完成标记，避免重复迁移
    localStorage.setItem('dataMigrated', 'true');
    
    // 记录迁移后的数据
    console.log('迁移后localStorage数据:', Object.keys(localStorage));
    
    // 验证迁移后的数据
    verifyMigration();
    
    console.log('数据迁移完成！');
    return true;
  } catch (error) {
    console.error('数据迁移失败:', error);
    console.error('错误堆栈:', error.stack);
    return false;
  }
}

// 验证迁移结果
function verifyMigration() {
  console.log('\n=== 验证迁移结果 ===');
  
  // 检查订单数据
  const orders = JSON.parse(localStorage.getItem('orders')) || [];
  console.log('迁移后订单数量:', orders.length);
  if (orders.length > 0) {
    console.log('订单数据示例:', orders[0]);
  }
  
  // 检查口味数据
  const tastes = JSON.parse(localStorage.getItem('tastes')) || [];
  console.log('迁移后口味数量:', tastes.length);
  if (tastes.length > 0) {
    console.log('口味数据示例:', tastes[0]);
  }
  
  // 检查配方数据
  const recipes = JSON.parse(localStorage.getItem('recipes')) || [];
  console.log('迁移后配方数量:', recipes.length);
  if (recipes.length > 0) {
    console.log('配方数据示例:', recipes[0]);
  }
  
  // 检查原材料数据
  const materials = JSON.parse(localStorage.getItem('materials')) || [];
  console.log('迁移后原材料数量:', materials.length);
  if (materials.length > 0) {
    console.log('原材料数据示例:', materials[0]);
  }
  
  // 检查购买历史记录
  const purchases = JSON.parse(localStorage.getItem('purchases')) || [];
  console.log('迁移后购买记录数量:', purchases.length);
  if (purchases.length > 0) {
    console.log('购买记录数据示例:', purchases[0]);
  }
  
  // 检查系统设置
  const shippingCost = localStorage.getItem('shippingCost');
  const remoteShippingCost = localStorage.getItem('remoteShippingCost');
  console.log('迁移后运费设置:', { shippingCost, remoteShippingCost });
}


// 迁移订单数据
function migrateOrders() {
  console.log('迁移订单数据...');
  
  try {
    // 从原项目获取订单数据
    const originalOrders = JSON.parse(localStorage.getItem('orders')) || [];
    
    if (originalOrders.length === 0) {
      console.log('没有原订单数据需要迁移');
      return { success: true, count: 0 };
    }
    
    console.log('原始订单数据:', originalOrders);
    
    // 转换为React项目订单格式
    const reactOrders = originalOrders.map(order => {
      // 确保订单有必要的属性，允许更灵活的字段名称
      if (!order) {
        console.log(`跳过空订单数据`);
        return null;
      }
      
      // 支持多种可能的字段名称
      const packageSize = order.packageSize || order.size || order.规格;
      const customerName = order.customerName || order.name || order.customer || order.客户;
      const actualPrice = order.actualPrice || order.price || order.totalPrice || order.售价 || 0;
      const quantity = order.quantity || order.num || order.数量 || 1;
      const orderTastes = order.tastes || order.taste || order.口味 || [];
      const createdAt = order.createdAt || order.date || order.日期 || new Date().toISOString();
      
      if (!packageSize || !customerName) {
        console.log(`跳过缺少关键信息的订单数据: ${JSON.stringify(order)}`);
        return null;
      }
      
      // 计算总重量
      const totalWeight = packageSize * quantity;
      
      // 转换口味数据
      const selectedTastes = Array.isArray(orderTastes) ? orderTastes.map(taste => ({
        id: typeof taste.id === 'string' ? taste.id : taste.id?.toString() || `taste_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        name: taste.name || taste.taste || taste.口味 || '未知口味',
        weight: taste.weight || (totalWeight / (orderTastes.length || 1)) // 平均分配重量
      })) : [{
        // 处理单个口味的情况
        id: `taste_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        name: orderTastes || '未知口味',
        weight: totalWeight
      }];
      
      // 转换订单数据
      return {
        id: typeof order.id === 'string' ? order.id : order.id?.toString() || `order_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        customerName,
        specification: `${packageSize}g`, // 转换为字符串规格
        price: actualPrice,
        profit: calculateProfit({
          ...order,
          actualPrice,
          tastes: orderTastes,
          shippingInfo: order.shippingInfo || order.shipping || order.运费信息
        }), // 计算利润
        isShipping: (order.shippingInfo && order.shippingInfo.cost > 0) || (order.shipping && order.shipping.cost > 0) || (order.运费 > 0), // 根据运费判断
        isFamilyBox: packageSize >= 500, // 500g以上视为家庭装
        selectedTastes,
        totalWeight,
        createdAt,
        updatedAt: createdAt,
        dataVersion: "2.0" // 添加数据版本号
      };
    }).filter(order => order !== null); // 过滤掉无效的订单
    
    // 保存到React项目的localStorage
    localStorage.setItem('orders', JSON.stringify(reactOrders));
    console.log(`成功迁移 ${reactOrders.length} 条订单数据`);
    return { success: true, count: reactOrders.length };
  } catch (error) {
    console.error('迁移订单数据失败:', error);
    console.error('错误堆栈:', error.stack);
    return { success: false, error: error.message };
  }
}

// 计算利润
function calculateProfit(originalOrder) {
  // 原项目利润 = 实际售价 - 包装成本 - 运费成本 - 原材料成本
  let profit = originalOrder.actualPrice || 0;
  
  // 减去包装成本
  if (originalOrder.packagingCosts) {
    profit -= originalOrder.packagingCosts.totalPackagingCost || originalOrder.packagingCosts || 0;
  }
  
  // 减去运费成本
  if (originalOrder.shippingInfo) {
    profit -= originalOrder.shippingInfo.cost || originalOrder.shippingInfo || 0;
  } else if (originalOrder.shipping) {
    profit -= originalOrder.shipping.cost || originalOrder.shipping || 0;
  } else if (originalOrder.运费) {
    profit -= originalOrder.运费 || 0;
  }
  
  // 减去原材料成本 (需要根据口味和重量计算)
  const orderTastes = originalOrder.tastes || [];
  if (Array.isArray(orderTastes) && orderTastes.length > 0) {
    const totalMaterialCost = orderTastes.reduce((sum, taste) => {
      const tasteCost = taste.cost || taste.price || taste.成本 || 0;
      const tasteWeight = taste.weight || taste.amount || taste.重量 || 0;
      return sum + tasteCost * tasteWeight;
    }, 0);
    profit -= totalMaterialCost;
  }
  
  // 确保利润不为负
  return Math.max(0, profit);
}

// 迁移口味数据
function migrateTastes() {
  console.log('迁移口味数据...');
  
  try {
    // 从原项目获取口味数据
    const originalTastes = JSON.parse(localStorage.getItem('tastes')) || [];
    
    if (originalTastes.length === 0) {
      console.log('没有原口味数据需要迁移');
      return { success: true, count: 0 };
    }
    
    console.log('原始口味数据:', originalTastes);
    
    // 转换为React项目口味格式
    const reactTastes = originalTastes.map(taste => {
      // 确保ID是字符串
      const id = typeof taste.id === 'string' ? taste.id : taste.id?.toString() || `taste_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      return {
        id,
        name: taste.name || `口味${id}`,
        cost: taste.cost || 0.8, // 默认成本
        dataVersion: "2.0" // 添加数据版本号
      };
    });
    
    // 保存到React项目的localStorage
    localStorage.setItem('tastes', JSON.stringify(reactTastes));
    console.log(`成功迁移 ${reactTastes.length} 条口味数据`);
    return { success: true, count: reactTastes.length };
  } catch (error) {
    console.error('迁移口味数据失败:', error);
    // 即使迁移失败，也要确保有默认口味
    console.log('迁移失败，将使用默认口味');
    return { success: false, error: error.message, count: 0 };
  }
}

// 迁移配方数据
function migrateRecipes() {
  console.log('迁移配方数据...');
  
  try {
    // 从原项目获取配方数据
    const originalRecipes = JSON.parse(localStorage.getItem('recipes')) || [];
    
    if (originalRecipes.length === 0) {
      console.log('没有原配方数据需要迁移');
      return { success: true, count: 0 };
    }
    
    console.log('原始配方数据:', originalRecipes);
    
    // 转换为React项目配方格式
    const reactRecipes = originalRecipes.map((recipe, index) => {
      // 确保配方有必要的属性
      if (!recipe.name || !recipe.ingredients || !Array.isArray(recipe.ingredients)) {
        console.log(`跳过无效的配方数据: ${JSON.stringify(recipe)}`);
        return null;
      }
      
      // 计算总重量
      const totalWeight = recipe.ingredients.reduce((sum, ingredient) => {
        return sum + (ingredient.amount || 0);
      }, 0);
      
      return {
        id: (index + 1).toString(),
        name: recipe.name,
        ingredients: recipe.ingredients.map((ingredient, ingIndex) => {
          // 查找或创建原材料ID
          const materialId = `material_${(ingredient.material || 'unknown').toLowerCase().replace(/\s+/g, '_')}`;
          
          return {
            id: `${materialId}_${ingIndex}`,
            materialId,
            materialName: ingredient.material || '未知原材料',
            amount: ingredient.amount || 0
          };
        }),
        totalWeight,
        dataVersion: "2.0", // 添加数据版本号
        createdAt: recipe.createdAt || new Date().toISOString(),
        updatedAt: recipe.updatedAt || new Date().toISOString()
      };
    }).filter(recipe => recipe !== null); // 过滤掉无效的配方
    
    // 保存到React项目的localStorage
    localStorage.setItem('recipes', JSON.stringify(reactRecipes));
    console.log(`成功迁移 ${reactRecipes.length} 条配方数据`);
    return { success: true, count: reactRecipes.length };
  } catch (error) {
    console.error('迁移配方数据失败:', error);
    console.error('错误堆栈:', error.stack);
    return { success: false, error: error.message };
  }
}

// 迁移原材料数据
function migrateMaterials() {
  console.log('迁移原材料数据...');
  
  try {
    // 从原项目获取原材料相关数据
    const originalRecipes = JSON.parse(localStorage.getItem('recipes')) || [];
    const originalMaterialPurchases = JSON.parse(localStorage.getItem('materialPurchases')) || [];
    const originalMaterials = JSON.parse(localStorage.getItem('materials')) || [];
    
    console.log('原始配方数据:', originalRecipes);
    console.log('原始采购记录:', originalMaterialPurchases);
    console.log('原始原材料数据:', originalMaterials);
    
    // 提取所有原材料
    const materialMap = new Map();
    
    // 1. 从原项目的materials集合中提取原材料（包括自定义添加的材料）
    originalMaterials.forEach(material => {
      if (material && material.name) {
        const materialName = material.name;
        materialMap.set(materialName, {
          id: material.id || `material_${materialName.toLowerCase().replace(/\s+/g, '_')}`,
          name: materialName,
          currentStock: material.currentStock || 0,
          safetyStock: material.safetyStock || 100, // 默认安全库存
          unit: material.unit || 'g',
          cost: material.cost || 0,
          createdAt: material.createdAt || new Date().toISOString(),
          updatedAt: material.updatedAt || new Date().toISOString(),
          dataVersion: "2.0" // 添加数据版本号
        });
      }
    });
    
    // 2. 从配方中提取原材料
    originalRecipes.forEach(recipe => {
      if (recipe && recipe.ingredients && Array.isArray(recipe.ingredients)) {
        recipe.ingredients.forEach(ingredient => {
          if (ingredient && ingredient.material) {
            const materialName = ingredient.material;
            if (!materialMap.has(materialName)) {
              materialMap.set(materialName, {
                id: `material_${materialName.toLowerCase().replace(/\s+/g, '_')}`,
                name: materialName,
                currentStock: 0,
                safetyStock: 100, // 默认安全库存
                unit: 'g',
                cost: 0,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                dataVersion: "2.0" // 添加数据版本号
              });
            }
          }
        });
      }
    });
    
    // 3. 从采购记录中提取原材料和更新库存
    originalMaterialPurchases.forEach(purchase => {
      if (purchase && purchase.materialName) {
        const materialName = purchase.materialName;
        const purchaseQuantity = purchase.quantity || purchase.weight || 0;
        const purchasePrice = purchase.price || purchase.amount || 0;
        const purchaseDate = purchase.date || new Date().toISOString();
        
        if (!materialMap.has(materialName)) {
          // 计算单位成本
          const unitCost = purchaseQuantity > 0 ? purchasePrice / purchaseQuantity : 0;
          
          materialMap.set(materialName, {
            id: `material_${materialName.toLowerCase().replace(/\s+/g, '_')}`,
            name: materialName,
            currentStock: purchaseQuantity,
            safetyStock: 100,
            unit: 'g',
            cost: unitCost,
            createdAt: purchaseDate,
            updatedAt: purchaseDate,
            dataVersion: "2.0" // 添加数据版本号
          });
        } else {
          // 更新现有原材料的库存和成本
          const material = materialMap.get(materialName);
          material.currentStock += purchaseQuantity;
          
          // 如果有价格信息，更新成本（使用最新的价格）
          if (purchaseQuantity > 0) {
            material.cost = purchasePrice / purchaseQuantity;
          }
          
          material.updatedAt = purchaseDate;
        }
      }
    });
    
    // 转换为数组
    const reactMaterials = Array.from(materialMap.values());
    
    // 保存到React项目的localStorage
    localStorage.setItem('materials', JSON.stringify(reactMaterials));
    console.log(`成功迁移 ${reactMaterials.length} 条原材料数据`);
    return { success: true, count: reactMaterials.length };
  } catch (error) {
    console.error('迁移原材料数据失败:', error);
    console.error('错误堆栈:', error.stack);
    return { success: false, error: error.message };
  }
}

// 迁移购买历史记录
function migratePurchases() {
  console.log('迁移购买历史记录...');
  
  try {
    // 从原项目获取购买记录和原材料数据
    const originalMaterialPurchases = JSON.parse(localStorage.getItem('materialPurchases')) || [];
    const materials = JSON.parse(localStorage.getItem('materials')) || [];
    
    console.log('原始购买记录:', originalMaterialPurchases);
    console.log('已迁移的原材料:', materials);
    
    if (originalMaterialPurchases.length === 0) {
      console.log('没有购买记录需要迁移');
      return { success: true, count: 0 };
    }
    
    // 创建原材料名称到ID的映射
    const materialNameToIdMap = new Map();
    materials.forEach(material => {
      if (material && material.name) {
        materialNameToIdMap.set(material.name, material.id);
      }
    });
    
    console.log('原材料名称到ID的映射:', Object.fromEntries(materialNameToIdMap));
    
    // 转换为React项目购买记录格式
    const reactPurchases = originalMaterialPurchases.map(purchase => {
      if (!purchase || !purchase.materialName) {
        console.log(`跳过无效的购买记录: ${JSON.stringify(purchase)}`);
        return null;
      }
      
      // 查找对应的原材料ID
      const materialId = materialNameToIdMap.get(purchase.materialName);
      
      if (!materialId) {
        console.log(`找不到原材料 ${purchase.materialName} 的ID，跳过此购买记录`);
        return null;
      }
      
      return {
        id: purchase.id || `purchase_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        materialId: materialId,
        quantity: purchase.quantity || purchase.weight || 0,
        price: purchase.price || purchase.amount || 0,
        supplier: purchase.supplier || '未知供应商',
        unit: 'g',
        purchaseDate: purchase.date || new Date().toISOString(),
        note: purchase.note || '',
        createdAt: new Date().toISOString(),
        createdBy: '系统',
        dataVersion: "2.0" // 添加数据版本号
      };
    }).filter(purchase => purchase !== null); // 过滤掉无效的记录
    
    // 保存到React项目的localStorage
    localStorage.setItem('purchases', JSON.stringify(reactPurchases));
    console.log(`成功迁移 ${reactPurchases.length} 条购买记录`);
    return { success: true, count: reactPurchases.length };
  } catch (error) {
    console.error('迁移购买记录失败:', error);
    console.error('错误堆栈:', error.stack);
    return { success: false, error: error.message };
  }
}

// 迁移系统设置数据
function migrateSettings() {
  console.log('迁移系统设置数据...');
  
  try {
    // 迁移运费设置
    const shippingCost = parseFloat(localStorage.getItem('shippingCost')) || 0;
    const remoteShippingCost = parseFloat(localStorage.getItem('remoteShippingCost')) || 0;
    
    localStorage.setItem('shippingCost', shippingCost);
    localStorage.setItem('remoteShippingCost', remoteShippingCost);
    
    console.log('系统设置数据迁移完成');
    return { success: true, count: 2 }; // 迁移了2个设置项
  } catch (error) {
    console.error('迁移系统设置数据失败:', error);
    return { success: false, error: error.message };
  }
}

// 迁移生产记录数据
function migrateProductionRecords() {
  console.log('迁移生产记录数据...');
  
  try {
    // 从原项目获取生产记录数据（如果有的话）
    const originalProductionRecords = JSON.parse(localStorage.getItem('productionRecords')) || [];
    
    if (originalProductionRecords.length === 0) {
      console.log('没有原生产记录数据需要迁移');
      return { success: true, count: 0 };
    }
    
    console.log('原始生产记录数据:', originalProductionRecords);
    
    // 转换为React项目生产记录格式
    const reactProductionRecords = originalProductionRecords.map(record => ({
      id: record.id || `production_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      recordNumber: record.recordNumber || `PR${Date.now()}`,
      productionDate: record.productionDate || new Date().toISOString(),
      taste: record.taste || '未知口味',
      productionWeight: record.productionWeight || 500,
      materialsUsed: record.materialsUsed || [],
      status: record.status || 'completed',
      operator: record.operator || '系统',
      note: record.note || '',
      createdAt: record.createdAt || new Date().toISOString(),
      dataVersion: "2.0" // 添加数据版本号
    }));
    
    // 保存到React项目的localStorage
    localStorage.setItem('productionRecords', JSON.stringify(reactProductionRecords));
    console.log(`成功迁移 ${reactProductionRecords.length} 条生产记录`);
    return { success: true, count: reactProductionRecords.length };
  } catch (error) {
    console.error('迁移生产记录数据失败:', error);
    console.error('错误堆栈:', error.stack);
    return { success: false, error: error.message };
  }
}

// 迁移包装库存数据
function migratePackaging() {
  console.log('迁移包装库存数据...');
  
  try {
    // 从原项目获取包装库存数据（如果有的话）
    const originalPackaging = JSON.parse(localStorage.getItem('packaging')) || [];
    
    if (originalPackaging.length === 0) {
      console.log('没有原包装库存数据需要迁移');
      return { success: true, count: 0 };
    }
    
    console.log('原始包装库存数据:', originalPackaging);
    
    // 转换为React项目包装库存格式
    const reactPackaging = originalPackaging.map(item => ({
      id: item.id || `packaging_${item.name.toLowerCase().replace(/\s+/g, '_')}`,
      name: item.name || '未知包装材料',
      type: item.type || '包装盒',
      unit: item.unit || '个',
      currentStock: item.currentStock || 0,
      safetyStock: item.safetyStock || 100,
      cost: item.cost || 0,
      isActive: item.isActive !== false,
      createdAt: item.createdAt || new Date().toISOString(),
      updatedAt: item.updatedAt || new Date().toISOString(),
      dataVersion: "2.0" // 添加数据版本号
    }));
    
    // 保存到React项目的localStorage
    localStorage.setItem('packaging', JSON.stringify(reactPackaging));
    console.log(`成功迁移 ${reactPackaging.length} 条包装库存数据`);
    return { success: true, count: reactPackaging.length };
  } catch (error) {
    console.error('迁移包装库存数据失败:', error);
    console.error('错误堆栈:', error.stack);
    return { success: false, error: error.message };
  }
}

// 计算利润函数已在上方定义，此处删除重复声明

// 检查数据版本
function checkDataVersion(data) {
  if (!data || !Array.isArray(data)) {
    return null;
  }
  
  // 获取第一条数据的版本号
  const firstItem = data.find(item => item && item.dataVersion);
  return firstItem ? firstItem.dataVersion : null;
}

// 检查是否有需要迁移的数据
export function hasDataToMigrate() {
  // 检查是否已经迁移过数据
  const hasMigrated = localStorage.getItem('dataMigrated');
  if (hasMigrated) {
    console.log('数据已经迁移过，跳过迁移提示');
    return false;
  }
  
  // 检查是否有原项目数据
  const originalOrders = JSON.parse(localStorage.getItem('orders')) || [];
  const originalTastes = JSON.parse(localStorage.getItem('tastes')) || [];
  const originalRecipes = JSON.parse(localStorage.getItem('recipes')) || [];
  const originalMaterials = JSON.parse(localStorage.getItem('materials')) || [];
  const originalMaterialPurchases = JSON.parse(localStorage.getItem('materialPurchases')) || [];
  const originalProductionRecords = JSON.parse(localStorage.getItem('productionRecords')) || [];
  const originalPackaging = JSON.parse(localStorage.getItem('packaging')) || [];
  
  // 检查是否有任何需要迁移的数据
  const hasData = (
    originalOrders.length > 0 || 
    originalTastes.length > 0 || 
    originalRecipes.length > 0 ||
    originalMaterials.length > 0 ||
    originalMaterialPurchases.length > 0 ||
    originalProductionRecords.length > 0 ||
    originalPackaging.length > 0
  );
  
  if (hasData) {
    // 检查数据版本，只有旧版本数据才需要迁移
    const ordersVersion = checkDataVersion(originalOrders);
    const tastesVersion = checkDataVersion(originalTastes);
    const recipesVersion = checkDataVersion(originalRecipes);
    const materialsVersion = checkDataVersion(originalMaterials);
    const packagingVersion = checkDataVersion(originalPackaging);
    
    console.log('数据版本检查结果:', {
      ordersVersion,
      tastesVersion,
      recipesVersion,
      materialsVersion,
      packagingVersion
    });
    
    // 如果所有数据都没有版本号或者版本号不是2.0，则需要迁移
    return !ordersVersion || ordersVersion !== "2.0" ||
           !tastesVersion || tastesVersion !== "2.0" ||
           !recipesVersion || recipesVersion !== "2.0" ||
           !materialsVersion || materialsVersion !== "2.0" ||
           !packagingVersion || packagingVersion !== "2.0";
  }
  
  return false;
}