// 测试数据迁移脚本
// 模拟旧版本数据并测试迁移功能

// 模拟旧版本数据
const oldData = {
  orders: [
    {
      客户: '张三',
      规格: 200,
      售价: 50,
      数量: 2,
      口味: ['原味', '草莓'],
      日期: '2023-10-01'
    },
    {
      customerName: '李四',
      packageSize: 300,
      price: 70,
      quantity: 1,
      tastes: [{ name: '巧克力', weight: 300 }],
      createdAt: '2023-10-02T00:00:00.000Z'
    }
  ],
  tastes: [
    { name: '原味', cost: 0.8 },
    { name: '草莓', cost: 1.0 },
    { name: '巧克力', cost: 1.2 }
  ],
  recipes: [
    {
      name: '经典原味',
      ingredients: [
        { material: '黄油', amount: 20 },
        { material: '棉花糖', amount: 100 },
        { material: '奶粉', amount: 20 },
        { material: '饼干', amount: 50 }
      ]
    }
  ],
  materials: [
    { name: '黄油', currentStock: 500, unit: 'g', cost: 0.1 },
    { name: '棉花糖', currentStock: 1000, unit: 'g', cost: 0.05 }
  ]
};

// 清除现有localStorage数据
function clearLocalStorage() {
  localStorage.clear();
  console.log('localStorage已清除');
}

// 设置旧版本数据到localStorage
function setOldData() {
  Object.keys(oldData).forEach(key => {
    localStorage.setItem(key, JSON.stringify(oldData[key]));
  });
  console.log('已设置旧版本数据到localStorage');
}

// 测试数据迁移
async function testMigration() {
  // 清除现有数据
  clearLocalStorage();
  
  // 设置旧版本数据
  setOldData();
  
  // 导入迁移函数
  const { migrateData, hasDataToMigrate } = await import('./src/utils/dataMigration.js');
  
  // 检查是否有需要迁移的数据
  const shouldMigrate = hasDataToMigrate();
  console.log('是否需要迁移数据:', shouldMigrate);
  
  if (shouldMigrate) {
    // 执行迁移
    const migrationResult = migrateData();
    console.log('数据迁移结果:', migrationResult);
    
    // 检查迁移后的数据
    console.log('\n=== 迁移后的数据检查 ===');
    
    // 检查订单数据
    const orders = JSON.parse(localStorage.getItem('orders'));
    console.log('迁移后订单数据:', orders);
    
    // 检查口味数据
    const tastes = JSON.parse(localStorage.getItem('tastes'));
    console.log('迁移后口味数据:', tastes);
    
    // 检查配方数据
    const recipes = JSON.parse(localStorage.getItem('recipes'));
    console.log('迁移后配方数据:', recipes);
    
    // 检查原材料数据
    const materials = JSON.parse(localStorage.getItem('materials'));
    console.log('迁移后原材料数据:', materials);
    
    // 检查数据版本
    console.log('\n=== 数据版本检查 ===');
    console.log('订单数据版本:', orders[0]?.dataVersion);
    console.log('口味数据版本:', tastes[0]?.dataVersion);
    console.log('配方数据版本:', recipes[0]?.dataVersion);
    console.log('原材料数据版本:', materials[0]?.dataVersion);
    
    // 检查迁移标记
    const migratedFlag = localStorage.getItem('dataMigrated');
    console.log('\n迁移标记:', migratedFlag);
  }
}

// 运行测试
testMigration().catch(error => {
  console.error('测试失败:', error);
});